"""Fetch 510300.SH forward-adjusted (qfq, dividend-included) daily bars (2023-10-09..2026-12-01)
and compute exact 100,000 RMB backtests for V3 Act III (Plan A all-in vs Plan B 3+3+4 tranches,
with follow-sell vs blind-hold separated cleanly).
"""

import datetime as dt
import json
import pathlib
import time
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
MARKET_PATH = ROOT.parent / "国家队操作复盘" / "research" / "market-data.json"
OUT_PATH = ROOT / "research" / "etf-510300-qfq.json"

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
            time.sleep(0.5 * (attempt + 1))
    raise RuntimeError(f"Failed {url}: {last_err}")


def fetch_qq_bars(sym: str, start: str, end: str, fq: str) -> dict[str, dict]:
    # Tencent fqkline caps single response around ~640 bars; query in 2 chunks to be safe.
    chunks = [(start, "2025-05-31"), ("2025-06-01", end)]
    out: dict[str, dict] = {}
    for c_start, c_end in chunks:
        url = f"https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param={sym},day,{c_start},{c_end},500,{fq}"
        payload = get_json(url, "https://gu.qq.com/")
        node = payload["data"][sym]
        key = f"{fq}day" if fq else "day"
        bars = node.get(key) or node.get("day") or []
        for b in bars:
            # Tencent format: [date, open, close, high, low, volume, ...]
            d = b[0]
            if start <= d <= end:
                out[d] = {
                    "date": d,
                    "open": round(float(b[1]), 4),
                    "close": round(float(b[2]), 4),
                    "high": round(float(b[3]), 4),
                    "low": round(float(b[4]), 4),
                    "volume": round(float(b[5]), 2),
                }
    return out


def fetch_eastmoney_qfq(start: str, end: str) -> dict[str, dict]:
    beg = start.replace("-", "")
    fin = end.replace("-", "")
    url = (
        "https://push2his.eastmoney.com/api/qt/stock/kline/get"
        "?secid=1.510300&fields1=f1,f2,f3,f4,f5,f6"
        "&fields2=f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61"
        f"&klt=101&fqt=1&beg={beg}&end={fin}&lmt=1000"
    )
    payload = get_json(url, "https://quote.eastmoney.com/")
    klines = (payload.get("data") or {}).get("klines") or []
    out: dict[str, dict] = {}
    for row in klines:
        parts = row.split(",")
        d = parts[0]
        if start <= d <= end:
            out[d] = {
                "date": d,
                "open": round(float(parts[1]), 4),
                "close": round(float(parts[2]), 4),
                "high": round(float(parts[3]), 4),
                "low": round(float(parts[4]), 4),
                "volume": round(float(parts[5]), 2),
            }
    return out


def calc_xirr(cashflows: list[tuple[str, float]]) -> float:
    """cashflows: list of (YYYY-MM-DD, amount) where buys are negative and sells/terminal positive."""
    t0 = dt.date.fromisoformat(cashflows[0][0])
    times = [(dt.date.fromisoformat(d) - t0).days / 365.0 for d, _ in cashflows]
    amts = [a for _, a in cashflows]

    def npv(r: float) -> float:
        return sum(a / ((1.0 + r) ** t) for a, t in zip(amts, times))

    # Bisection over [-0.95, 5.0] for guaranteed convergence
    lo, hi = -0.95, 5.0
    v_lo = npv(lo)
    for _ in range(120):
        mid = (lo + hi) / 2.0
        v_mid = npv(mid)
        if abs(v_mid) < 1e-8:
            return mid * 100.0
        if (v_lo > 0) == (v_mid > 0):
            lo, v_lo = mid, v_mid
        else:
            hi = mid
    return ((lo + hi) / 2.0) * 100.0


def simulate(
    bars: list[dict],
    buys: list[tuple[str, float, str | float]],
    sells: list[tuple[str, float, str]],
    end_date: str,
) -> dict:
    """buys: (date, yuan, 'open'|'close'|limit_price); sells: (date, fraction_of_units, 'open'|'close')."""
    by_date = {b["date"]: b for b in bars}
    buy_map: dict[str, list[tuple[float, str | float]]] = {}
    for d, amt, ptype in buys:
        assert d in by_date, f"Missing buy date {d}"
        buy_map.setdefault(d, []).append((amt, ptype))
    sell_map: dict[str, list[tuple[float, str]]] = {}
    for d, frac, ptype in sells:
        assert d in by_date, f"Missing sell date {d}"
        sell_map.setdefault(d, []).append((frac, ptype))

    total_capital = sum(amt for _, amt, _ in buys)
    units = 0.0
    cash = total_capital
    invested = 0.0
    cashflows: list[tuple[str, float]] = []
    daily_curve = []

    active = [b for b in bars if b["date"] >= buys[0][0] and b["date"] <= end_date]
    peak_val = total_capital
    peak_date = buys[0][0]
    mdd_pct = 0.0
    mdd_trough_date = buys[0][0]

    for b in active:
        d = b["date"]
        for amt, ptype in buy_map.get(d, []):
            price = float(ptype) if isinstance(ptype, (int, float)) else b[ptype]
            units += amt / price
            cash -= amt
            invested += amt
            cashflows.append((d, -amt))
        for frac, ptype in sell_map.get(d, []):
            price = b[ptype]
            sold_u = units * frac
            proceeds = sold_u * price
            units -= sold_u
            cash += proceeds
            cashflows.append((d, proceeds))

        val = cash + units * b["close"]
        pnl = val - total_capital
        if val > peak_val:
            peak_val = val
            peak_date = d
        dd = (val - peak_val) / peak_val * 100.0
        if dd < mdd_pct:
            mdd_pct = dd
            mdd_trough_date = d
        daily_curve.append(
            {
                "date": d,
                "val": round(val, 2),
                "pnl": round(pnl, 2),
                "invested": round(invested, 2),
                "pnlPctOfCapital": round(pnl / total_capital * 100.0, 2),
                "pnlPctOfInvested": round(pnl / invested * 100.0, 2) if invested > 0 else 0.0,
            }
        )

    if units > 1e-9:
        terminal_proceeds = units * active[-1]["close"]
        cashflows.append((end_date, terminal_proceeds))
        end_val = cash + terminal_proceeds
    else:
        end_val = cash

    # Underwater stats
    under_days = [r for r in daily_curve if r["pnl"] < 0]
    first_year = [r for r in daily_curve if r["date"] <= "2024-10-24"]
    first_year_under = [r for r in first_year if r["pnl"] < 0]

    cur_streak = 0
    cur_start = ""
    max_streak = 0
    max_streak_range = ["", ""]
    for r in daily_curve:
        if r["pnl"] < 0:
            if cur_streak == 0:
                cur_start = r["date"]
            cur_streak += 1
            if cur_streak > max_streak:
                max_streak = cur_streak
                max_streak_range = [cur_start, r["date"]]
        else:
            cur_streak = 0

    worst = min(daily_curve, key=lambda r: r["pnl"])
    under_months = sorted({r["date"][:7] for r in under_days})
    profit = end_val - total_capital
    xirr = calc_xirr(cashflows)

    return {
        "totalCapitalYuan": round(total_capital),
        "endDate": end_date,
        "endValYuan": round(end_val),
        "profitYuan": round(profit),
        "cumReturnPct": round(profit / total_capital * 100.0, 2),
        "xirrPct": round(xirr, 2),
        "underwaterDays": len(under_days),
        "firstYearTradingDays": len(first_year),
        "firstYearUnderwaterDays": len(first_year_under),
        "firstYearUnderwaterPct": round(len(first_year_under) / max(1, len(first_year)) * 100.0, 1),
        "maxConsecUnderwaterDays": max_streak,
        "maxConsecUnderwaterRange": max_streak_range,
        "underwaterMonths": under_months,
        "worstPnlYuan": round(worst["pnl"]),
        "worstPnlPctOfCapital": worst["pnlPctOfCapital"],
        "worstPnlPctOfInvested": worst["pnlPctOfInvested"],
        "worstDate": worst["date"],
        "peakValYuan": round(peak_val),
        "peakDate": peak_date,
        "peakToTroughMddPct": round(mdd_pct, 2),
        "mddTroughDate": mdd_trough_date,
        "trades": {
            "buys": [
                {
                    "date": d,
                    "yuan": a,
                    "priceType": "limit" if isinstance(pt, (int, float)) else pt,
                    "price": round(float(pt), 4) if isinstance(pt, (int, float)) else by_date[d][pt],
                }
                for d, a, pt in buys
            ],
            "sells": [{"date": d, "fraction": f, "priceType": pt, "price": by_date[d][pt]} for d, f, pt in sells],
        },
        "dailyPnl": [[r["date"], r["pnl"]] for r in daily_curve],
    }


def main() -> None:
    market = json.loads(MARKET_PATH.read_text(encoding="utf-8"))
    ref_dates = [d["date"] for d in market["daily"] if "2023-10-09" <= d["date"] <= "2026-12-01"]

    print("Fetching sh510300 qfq (forward-adjusted, dividend-included) & unadjusted bars...")
    qfq_map = fetch_qq_bars("sh510300", "2023-10-09", "2026-12-01", "qfq")
    raw_map = fetch_qq_bars("sh510300", "2023-10-09", "2026-12-01", "")

    source_desc = "腾讯财经前复权日线 (web.ifzq.gtimg.cn fqkline qfq，含分红复投折算)"
    if len(qfq_map) < len(ref_dates):
        print(f"Tencent returned {len(qfq_map)}/{len(ref_dates)} bars; trying Eastmoney fqt=1...")
        qfq_map = fetch_eastmoney_qfq("2023-10-09", "2026-12-01")
        source_desc = "东方财富前复权日线 (push2his.eastmoney.com fqt=1，含分红复投折算)"

    missing = [d for d in ref_dates if d not in qfq_map]
    assert not missing, f"Missing {len(missing)} trading dates in 510300 qfq: {missing[:10]}"
    bars = [qfq_map[d] for d in ref_dates]

    # Verify qfq truly incorporates dividends (2023-10-24 qfq price must be lower than unadjusted raw price)
    raw_2310 = raw_map.get("2023-10-24", {}).get("open")
    qfq_2310 = qfq_map["2023-10-24"]["open"]
    raw_2612 = raw_map.get("2026-12-01", {}).get("close")
    qfq_2612 = qfq_map["2026-12-01"]["close"]
    print(f"Dividend check -> 2023-10-24 open: raw={raw_2310} vs qfq={qfq_2310} | 2026-12-01 close: raw={raw_2612} vs qfq={qfq_2612}")
    assert raw_2310 is None or qfq_2310 < raw_2310, "qfq open on 2023-10-24 should be lower than raw open due to dividends!"

    buys_all_in = [("2023-10-24", 100000.0, "open")]
    buys_tranches = [
        ("2023-10-24", 30000.0, "open"),
        ("2024-02-06", 30000.0, "close"),
        ("2025-04-08", 40000.0, "open"),
    ]
    def make_monthly_dca(count: int, per_yuan: float) -> list[tuple[str, float, str]]:
        out: list[tuple[str, float, str]] = []
        yy, mm = 2023, 10
        for k in range(count):
            target = f"{yy:04d}-{mm:02d}-24"
            bar = next(b for b in bars if b["date"] >= target)
            out.append((bar["date"], per_yuan, "open" if k == 0 else "close"))
            mm += 1
            if mm > 12:
                mm = 1
                yy += 1
        assert len(out) == count and sum(a for _, a, _ in out) == 100000.0
        return out

    buys_dca5000 = make_monthly_dca(20, 5000.0)
    buys_dca10000 = make_monthly_dca(10, 10000.0)

    # V4 locked strategy: 2-3-5 pyramid limit-order grid (0% -> 20k, -5% -> 30k, -10% -> 50k; ex-ante rule, no hindsight)
    p0_qfq = qfq_map["2023-10-24"]["open"]
    buys_pyramid235: list[tuple[str, float, str | float]] = [("2023-10-24", 20000.0, "open")]
    pyramid_levels = [(-0.05, 30000.0), (-0.10, 50000.0)]
    lvl_idx = 0
    for b in [x for x in bars if "2023-10-24" < x["date"] <= "2026-06-30"]:
        while lvl_idx < len(pyramid_levels):
            drop_pct, amt = pyramid_levels[lvl_idx]
            trig = round(p0_qfq * (1.0 + drop_pct), 4)
            if b["low"] <= trig:
                fill = min(b["open"], trig)
                buys_pyramid235.append((b["date"], amt, fill))
                lvl_idx += 1
            else:
                break
    assert len(buys_pyramid235) == 3 and sum(a for _, a, _ in buys_pyramid235) == 100000.0

    sells_split = [
        ("2026-01-26", 0.5, "close"),
        ("2026-06-30", 1.0, "close"),
    ]

    bt_all_in_sell = simulate(bars, buys_all_in, sells_split, "2026-06-30")
    bt_tranches_sell = simulate(bars, buys_tranches, sells_split, "2026-06-30")
    bt_dca5000_sell = simulate(bars, buys_dca5000, sells_split, "2026-06-30")
    bt_dca10000_sell = simulate(bars, buys_dca10000, sells_split, "2026-06-30")
    bt_pyramid235_sell = simulate(bars, buys_pyramid235, sells_split, "2026-06-30")
    bt_all_in_hold = simulate(bars, buys_all_in, [], "2026-12-01")
    bt_tranches_hold = simulate(bars, buys_tranches, [], "2026-12-01")
    bt_dca5000_hold = simulate(bars, buys_dca5000, [], "2026-12-01")
    bt_dca10000_hold = simulate(bars, buys_dca10000, [], "2026-12-01")
    bt_pyramid235_hold = simulate(bars, buys_pyramid235, [], "2026-12-01")

    # Also compute H2 2026 peak-to-trough drawdown on 510300.SH qfq
    h2_bars = [b for b in bars if b["date"] >= "2026-06-01"]
    h2_peak = max(h2_bars, key=lambda b: b["close"])
    after_peak = [b for b in h2_bars if b["date"] >= h2_peak["date"]]
    h2_trough = min(after_peak, key=lambda b: b["close"])
    h2_mdd_pct = round((h2_trough["close"] - h2_peak["close"]) / h2_peak["close"] * 100.0, 2)

    result = {
        "schemaVersion": "1.0",
        "symbol": "510300.SH",
        "name": "华泰柏瑞沪深300ETF",
        "priceBasis": "前复权（含分红再投资折算），不含交易佣金与滑点",
        "fetchedAt": dt.date.today().isoformat(),
        "asOf": "2026-12-01",
        "source": source_desc,
        "tradingDays": len(bars),
        "dividendVerification": {
            "date20231024OpenRaw": raw_2310,
            "date20231024OpenQfq": qfq_2310,
            "date20261201CloseRaw": raw_2612,
            "date20261201CloseQfq": qfq_2612,
        },
        "h2Drawdown": {
            "peakDate": h2_peak["date"],
            "peakClose": h2_peak["close"],
            "troughDate": h2_trough["date"],
            "troughClose": h2_trough["close"],
            "drawdownPct": h2_mdd_pct,
        },
        "backtests": {
            "allInFollowSell": bt_all_in_sell,
            "tranchesFollowSell": bt_tranches_sell,
            "dca5000FollowSell": bt_dca5000_sell,
            "dca10000FollowSell": bt_dca10000_sell,
            "pyramid235FollowSell": bt_pyramid235_sell,
            "allInHoldDec01": bt_all_in_hold,
            "tranchesHoldDec01": bt_tranches_hold,
            "dca5000HoldDec01": bt_dca5000_hold,
            "dca10000HoldDec01": bt_dca10000_hold,
            "pyramid235HoldDec01": bt_pyramid235_hold,
        },
        "daily": bars,
    }

    OUT_PATH.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"\nWrote {OUT_PATH} ({len(bars)} bars)")
    for k, v in result["backtests"].items():
        summary = {fk: fv for fk, fv in v.items() if fk not in ("dailyPnl", "trades")}
        print(f"\n[{k}]", json.dumps(summary, ensure_ascii=False))
    print("\n[h2Drawdown]", json.dumps(result["h2Drawdown"], ensure_ascii=False))


if __name__ == "__main__":
    main()
