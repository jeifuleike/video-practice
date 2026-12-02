import concurrent.futures
import json
import pathlib
import time
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
MARKET_PATH = ROOT.parent / "国家队操作复盘" / "research" / "market-data.json"
OUT_PATH = ROOT / "research" / "sse-core-etf-flows.json"

SSE_CORE_ETFS = {
    "510300": "华泰柏瑞沪深300ETF",
    "510310": "易方达沪深300ETF",
    "510330": "华夏沪深300ETF",
    "510050": "华夏上证50ETF",
    "510500": "南方中证500ETF",
    "512100": "南方中证1000ETF",
    "588000": "华夏科创50ETF",
}

OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"


def get_json(url: str, referer: str, retries: int = 3) -> dict:
    last_err = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"Referer": referer, "User-Agent": UA})
            with OPENER.open(req, timeout=20) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception as err:
            last_err = err
            time.sleep(0.4 * (attempt + 1))
    raise RuntimeError(f"Failed {url}: {last_err}")


def fetch_sse_day(day: str) -> tuple[str, dict[str, float]]:
    url = (
        "https://query.sse.com.cn/commonQuery.do"
        "?isPagination=true&pageHelp.pageSize=2000"
        "&sqlId=COMMON_SSE_ZQPZ_ETFZL_XXPL_ETFGM_SEARCH_L"
        f"&STAT_DATE={day}"
    )
    payload = get_json(url, "https://www.sse.com.cn/")
    rows = payload.get("pageHelp", {}).get("data", [])
    out: dict[str, float] = {}
    for row in rows:
        code = str(row.get("SEC_CODE", "")).strip()
        if code in SSE_CORE_ETFS:
            out[code] = float(row["TOT_VOL"])  # unit: 万份 (10,000 shares)
    return day, out


def fetch_qq_close(code: str, start: str, end: str) -> dict[str, float]:
    sym = f"sh{code}"
    url = f"https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param={sym},day,{start},{end},120,"
    payload = get_json(url, "https://gu.qq.com/")
    node = payload["data"][sym]
    bars = node.get("day") or node.get("qfqday") or []
    return {b[0]: float(b[2]) for b in bars}


def main() -> None:
    market = json.loads(MARKET_PATH.read_text(encoding="utf-8"))
    all_dates = [d["date"] for d in market["daily"]]
    idx_start = all_dates.index("2026-09-01")
    prev_day = all_dates[idx_start - 1]
    target_dates = [d for d in all_dates[idx_start - 1 :] if d <= "2026-12-01"]
    assert target_dates[0] == prev_day and target_dates[1] == "2026-09-01"

    print(f"Fetching SSE official ETF shares for {len(target_dates)} trading days ({target_dates[0]}..{target_dates[-1]})...")
    shares_by_day: dict[str, dict[str, float]] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        for day, mp in pool.map(fetch_sse_day, target_dates):
            assert len(mp) == len(SSE_CORE_ETFS), f"{day} missing ETFs: got {sorted(mp.keys())}"
            shares_by_day[day] = mp

    print("Fetching daily closes for 7 SSE core ETFs...")
    closes_by_code = {code: fetch_qq_close(code, target_dates[0], target_dates[-1]) for code in SSE_CORE_ETFS}

    daily_rows = []
    cum_yi = 0.0
    per_etf_57 = {code: 0.0 for code in SSE_CORE_ETFS}
    for i in range(1, len(target_dates)):
        day = target_dates[i]
        prev = target_dates[i - 1]
        day_flow_yi = 0.0
        by_etf_yi = {}
        for code in SSE_CORE_ETFS:
            delta_wan = shares_by_day[day][code] - shares_by_day[prev][code]
            close = closes_by_code[code][day]
            # delta_wan * 1e4 shares * close (RMB) / 1e8 = delta_wan * close / 1e4 (亿元)
            flow_yi = (delta_wan * close) / 10000.0
            by_etf_yi[code] = round(flow_yi, 2)
            day_flow_yi += flow_yi
            if day <= "2026-11-26":
                per_etf_57[code] += flow_yi
        cum_yi += day_flow_yi
        daily_rows.append(
            {
                "date": day,
                "netFlowYi": round(day_flow_yi, 2),
                "cumFlowYi": round(cum_yi, 2),
                "byEtfYi": by_etf_yi,
            }
        )

    rows_57 = [r for r in daily_rows if r["date"] <= "2026-11-26"]
    assert len(rows_57) == 57, f"Expected 57 trading days 09-01..11-26, got {len(rows_57)}"
    total_57 = round(sum(r["netFlowYi"] for r in rows_57), 2)
    peak_day = max(rows_57, key=lambda r: r["netFlowYi"])
    row_1127 = next(r for r in daily_rows if r["date"] == "2026-11-27")

    result = {
        "schemaVersion": "1.0",
        "fetchedAt": "2026-12-02",
        "source": "上交所官方每日ETF清算总份额 (query.sse.com.cn COMMON_SSE_ZQPZ_ETFZL_XXPL_ETFGM_SEARCH_L) × 腾讯财经复权前日收盘价",
        "scopeNote": "覆盖财联社9只核心宽基中的上交所全部7只（不含深交所159915创业板ETF与159919嘉实300ETF）",
        "etfs": SSE_CORE_ETFS,
        "summary57d": {
            "from": "2026-09-01",
            "to": "2026-11-26",
            "tradingDays": len(rows_57),
            "sse7TotalYi": total_57,
            "peakDay": {"date": peak_day["date"], "netFlowYi": peak_day["netFlowYi"]},
            "perEtfYi": {k: round(v, 2) for k, v in per_etf_57.items()},
        },
        "ignition1127Sse7Yi": row_1127["netFlowYi"],
        "daily": daily_rows,
    }
    OUT_PATH.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote -> {OUT_PATH}")
    print(f"57d SSE-7 total: {total_57:.2f} 亿 | Peak day: {peak_day['date']} ({peak_day['netFlowYi']:+.2f} 亿) | 11-27 SSE-7: {row_1127['netFlowYi']:+.2f} 亿")
    for code, val in per_etf_57.items():
        print(f"  {code} {SSE_CORE_ETFS[code]}: {val:+.2f} 亿")


if __name__ == "__main__":
    main()
