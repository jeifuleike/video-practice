import eventsFile from '../../../research/events.json'
import marketFile from '../../../research/market-data.json'

export type EventRecord = (typeof eventsFile.events)[number]
export type DailyBar = (typeof marketFile.daily)[number]

const byId = new Map<string, EventRecord>(eventsFile.events.map(e => [e.id, e]))

export const getEvent = (id: string): EventRecord => {
  const found = byId.get(id)
  if (!found) throw new Error(`Missing event record: ${id}`)
  return found
}

export const EVT_20231023 = getEvent('evt-20231023-huijin-etf')
export const EVT_20240206 = getEvent('evt-20240206-huijin-etf')

export const BENCHMARK = marketFile.benchmark

// Strictly pre-reveal series: ONLY trading days strictly BEFORE 2024-02-06 are exposed to the 45s sample chart
export const PRE_REVEAL_CSI300: DailyBar[] = marketFile.daily.filter(
  bar => bar.date >= '2024-01-02' && bar.date <= '2024-02-05',
)

export const EVENT_DAY_DATE = '2024-02-06'
export const LAST_KNOWN_BAR = PRE_REVEAL_CSI300[PRE_REVEAL_CSI300.length - 1]
