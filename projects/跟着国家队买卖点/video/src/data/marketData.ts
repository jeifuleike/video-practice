import marketRaw from '../../../../国家队操作复盘/research/market-data.json'
import etf510300Raw from '../../../research/etf-510300-qfq.json'
import factRaw from '../../../research/fact-sheet.json'
import sseFlowsRaw from '../../../research/sse-core-etf-flows.json'

export interface DailyBar {
  date: string
  open: number
  close: number
  high: number
  low: number
  volume: number
  pctChg: number | null
}

export interface DailyEtfFlow {
  date: string
  netFlowYi: number
  cumFlowYi: number
  byEtfYi: Record<string, number>
}

export const factSheet = factRaw
export const sseCoreFlows = sseFlowsRaw as {
  summary57d: {
    from: string
    to: string
    tradingDays: number
    sse7TotalYi: number
    peakDay: { date: string; netFlowYi: number }
  }
  ignition1127Sse7Yi: number
  daily: DailyEtfFlow[]
}

const allDaily = (marketRaw as { daily: DailyBar[] }).daily

export const fullSeries: DailyBar[] = allDaily.filter(d => d.date >= '2023-10-09' && d.date <= '2026-12-01')
export const earlySeries: DailyBar[] = allDaily.filter(d => d.date >= '2023-09-01' && d.date <= '2024-04-12')
export const recentSeries: DailyBar[] = allDaily.filter(d => d.date >= '2026-10-08' && d.date <= '2026-12-01')
export const preIgnitionSeries: DailyBar[] = allDaily.filter(d => d.date >= '2026-10-08' && d.date <= '2026-11-26')
export const stealth57Series: DailyBar[] = allDaily.filter(d => d.date >= '2026-09-01' && d.date <= '2026-11-26')
export const ignition12Series: DailyBar[] = allDaily.filter(d => d.date >= '2026-11-16' && d.date <= '2026-12-01')
export const round4Series: DailyBar[] = allDaily.filter(d => d.date >= '2026-09-01' && d.date <= '2026-12-01')
export const fullPreIgnitionSeries: DailyBar[] = allDaily.filter(d => d.date >= '2023-10-09' && d.date <= '2026-11-26')
export const historyCycleSeries: DailyBar[] = allDaily.filter(d => d.date >= '2023-10-09' && d.date <= '2026-06-30')
export const drawdown2026Series: DailyBar[] = allDaily.filter(d => d.date >= '2026-06-15' && d.date <= '2026-12-01')

const flowByDate = new Map(sseCoreFlows.daily.map(r => [r.date, r]))

export const stealth57DailyFlows: number[] = stealth57Series.map(d => flowByDate.get(d.date)!.netFlowYi)
export const stealth57CumFlows: number[] = stealth57Series.map(d => flowByDate.get(d.date)!.cumFlowYi)
export const ignition12DailyFlows: number[] = ignition12Series.map(d => flowByDate.get(d.date)!.netFlowYi)
export const round4DailyFlows: number[] = round4Series.map(d => flowByDate.get(d.date)!.netFlowYi)

export interface Round4DayState {
  date: string
  close: number
  netFlowYi: number
  cumFlowYi: number
  costSumYi: number
  avgCost: number
  pnlPct: number
  pnlYi: number
  hudScaleTrillion: number
}

// 3-year National Team ETF holding track (trillion RMB, anchored strictly to fact-sheet.json milestones + real SSE-7 daily curve for 2026.09-12)
const holdingAnchors: [string, number][] = [
  ['2023-10-09', 0.05],
  ['2023-12-29', 0.12],
  ['2024-06-28', 0.59],
  ['2024-12-31', 1.05],
  ['2025-06-30', 1.28],
  ['2025-12-31', 1.53],
  ['2026-01-26', 0.8],
  ['2026-06-30', 0.3],
  ['2026-08-31', 0.3],
]

const peakCum1127 = flowByDate.get('2026-11-27')!.cumFlowYi

export const fullHoldingTrack: number[] = fullSeries.map(d => {
  const realFlow = flowByDate.get(d.date)
  if (realFlow) {
    return Math.max(0.26, 0.3 + (realFlow.cumFlowYi / peakCum1127) * 0.75)
  }
  for (let i = 0; i < holdingAnchors.length - 1; i++) {
    const [d0, v0] = holdingAnchors[i]
    const [d1, v1] = holdingAnchors[i + 1]
    if (d.date >= d0 && d.date <= d1) {
      const t0 = Date.parse(d0)
      const t1 = Date.parse(d1)
      const ratio = t1 === t0 ? 0 : (Date.parse(d.date) - t0) / (t1 - t0)
      return v0 + (v1 - v0) * ratio
    }
  }
  return holdingAnchors[holdingAnchors.length - 1][1]
})

export const fullPreIgnitionHoldingTrack: number[] = fullHoldingTrack.slice(0, fullPreIgnitionSeries.length)
export const historyHoldingTrack: number[] = fullHoldingTrack.slice(0, historyCycleSeries.length)

export const round4States: Round4DayState[] = (() => {
  let units = 0
  let costSumYi = 0
  return round4Series.map(bar => {
    const flow = flowByDate.get(bar.date)!
    if (flow.netFlowYi > 0) {
      units += flow.netFlowYi / bar.close
      costSumYi += flow.netFlowYi
    } else if (flow.netFlowYi < 0 && units > 0) {
      const prevAvg = costSumYi / units
      const reduced = Math.min(units, -flow.netFlowYi / bar.close)
      units -= reduced
      costSumYi -= reduced * prevAvg
    }
    const avgCost = units > 0 ? costSumYi / units : bar.close
    const pnlPct = ((bar.close - avgCost) / avgCost) * 100
    const pnlYi = costSumYi * (pnlPct / 100)
    const hudScaleTrillion = Math.max(0.28, 0.3 + (flow.cumFlowYi / peakCum1127) * 0.75)
    return {
      date: bar.date,
      close: bar.close,
      netFlowYi: flow.netFlowYi,
      cumFlowYi: flow.cumFlowYi,
      costSumYi,
      avgCost,
      pnlPct,
      pnlYi,
      hudScaleTrillion,
    }
  })
})()

export const round4AvgCosts: number[] = round4States.map(s => s.avgCost)

if (
  stealth57Series.length !== 57 ||
  stealth57DailyFlows.length !== 57 ||
  ignition12Series.length !== 12 ||
  ignition12DailyFlows.length !== 12 ||
  round4Series.length !== 60 ||
  round4DailyFlows.length !== 60 ||
  round4States.length !== 60 ||
  round4AvgCosts.length !== 60 ||
  fullHoldingTrack.length !== fullSeries.length ||
  fullPreIgnitionHoldingTrack.length !== fullPreIgnitionSeries.length ||
  historyHoldingTrack.length !== historyCycleSeries.length ||
  historyCycleSeries.length !== 661 ||
  drawdown2026Series.length !== 115
) {
  throw new Error('Market series and ETF flow alignment mismatch')
}

export function findBarIndex(series: DailyBar[], date: string): number {
  const exact = series.findIndex(d => d.date === date)
  if (exact >= 0) return exact
  const next = series.findIndex(d => d.date >= date)
  return next >= 0 ? next : series.length - 1
}

export interface CalibratedSignal {
  id: 'buy-1' | 'buy-2' | 'buy-3' | 'sell-1' | 'sell-2' | 'buy-4'
  date: string
  value: number
  kind: 'buy' | 'sell' | 'mega'
  shortLabel: string
  detailLabel: string
}

// Strictly calibrated to fact-sheet.json follow prices (fixes prototype defect #3)
export const calibratedSignals: CalibratedSignal[] = [
  { id: 'buy-1', date: '2023-10-24', value: 3481.76, kind: 'buy', shortLabel: '买1', detailLabel: '23.10 开盘 3481.76' },
  { id: 'buy-2', date: '2024-02-06', value: 3311.69, kind: 'buy', shortLabel: '买2', detailLabel: '24.02 收盘 3311.69' },
  { id: 'buy-3', date: '2025-04-08', value: 3597.99, kind: 'buy', shortLabel: '买3', detailLabel: '25.04 开盘 3597.99' },
  { id: 'sell-1', date: '2026-01-26', value: 4706.96, kind: 'sell', shortLabel: '隐身卖1', detailLabel: '26.01 收 4706.96' },
  { id: 'sell-2', date: '2026-06-30', value: 4979.43, kind: 'sell', shortLabel: '隐身卖2', detailLabel: '26.06 收 4979.43' },
  { id: 'buy-4', date: '2026-11-27', value: 4063.06, kind: 'mega', shortLabel: '11-27 +4.17%', detailLabel: '收 4063.06' },
]

// V3 Pure-C hero window (2026-10-13 .. 2026-11-27, 34 trading days)
export const heroRound4Pairs = round4Series
  .map((bar, i) => ({ bar, state: round4States[i] }))
  .filter(p => p.bar.date >= '2026-10-13' && p.bar.date <= '2026-11-27')

export const round4UnderwaterDays = round4States.filter(
  s => s.date >= '2026-09-15' && s.date <= '2026-11-26' && s.pnlPct < 0,
).length

export interface Etf510300Backtest {
  totalCapitalYuan: number
  endDate: string
  endValYuan: number
  profitYuan: number
  cumReturnPct: number
  xirrPct: number
  underwaterDays: number
  firstYearTradingDays: number
  firstYearUnderwaterDays: number
  firstYearUnderwaterPct: number
  maxConsecUnderwaterDays: number
  maxConsecUnderwaterRange: [string, string]
  underwaterMonths: string[]
  worstPnlYuan: number
  worstPnlPctOfCapital: number
  worstPnlPctOfInvested: number
  worstDate: string
  peakValYuan: number
  peakDate: string
  peakToTroughMddPct: number
  mddTroughDate: string
  trades: {
    buys: { date: string; yuan: number; priceType: string; price: number }[]
    sells: { date: string; fraction: number; priceType: string; price: number }[]
  }
  dailyPnl: [string, number][]
}

export interface Etf510300QfqDataset {
  symbol: string
  name: string
  priceBasis: string
  asOf: string
  tradingDays: number
  h2Drawdown: {
    peakDate: string
    peakClose: number
    troughDate: string
    troughClose: number
    drawdownPct: number
  }
  backtests: {
    allInFollowSell: Etf510300Backtest
    tranchesFollowSell: Etf510300Backtest
    dca5000FollowSell: Etf510300Backtest
    dca10000FollowSell: Etf510300Backtest
    pyramid235FollowSell: Etf510300Backtest
    allInHoldDec01: Etf510300Backtest
    tranchesHoldDec01: Etf510300Backtest
    dca5000HoldDec01: Etf510300Backtest
    dca10000HoldDec01: Etf510300Backtest
    pyramid235HoldDec01: Etf510300Backtest
  }
}

export const etf510300Data = etf510300Raw as unknown as Etf510300QfqDataset

