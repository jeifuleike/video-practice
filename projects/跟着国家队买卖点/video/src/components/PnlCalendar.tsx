import React, { useMemo } from 'react'
import { fonts, phoneTheme } from '../../../tokens'

const MONTHS = [
  '2023-11',
  '2023-12',
  '2024-01',
  '2024-02',
  '2024-03',
  '2024-04',
  '2024-05',
  '2024-06',
  '2024-07',
  '2024-08',
  '2024-09',
  '2024-10',
] as const

interface MonthCell {
  key: string
  date: string | null
  kind: 'empty' | 'off' | 'neg' | 'pos'
}

interface MonthBlock {
  ym: string
  label: string
  cells: MonthCell[]
}

function buildMonths(dailyPnl: [string, number][]): MonthBlock[] {
  const byDate = new Map(dailyPnl)
  return MONTHS.map(ym => {
    const [yy, mm] = ym.split('-').map(Number)
    const first = new Date(Date.UTC(yy, mm - 1, 1)).getUTCDay()
    const days = new Date(Date.UTC(yy, mm, 0)).getUTCDate()
    const cells: MonthCell[] = []
    for (let i = 0; i < (first + 6) % 7; i++) {
      cells.push({ key: `${ym}-e-${i}`, date: null, kind: 'empty' })
    }
    for (let dd = 1; dd <= days; dd++) {
      const date = `${ym}-${String(dd).padStart(2, '0')}`
      const v = byDate.get(date)
      const kind = v === undefined ? 'off' : v < 0 ? 'neg' : 'pos'
      cells.push({ key: date, date, kind })
    }
    return {
      ym,
      label: `${yy % 100}.${String(mm).padStart(2, '0')}`,
      cells,
    }
  })
}

export interface PnlCalendarProps {
  dailyPnl: [string, number][]
  /** Float 0..12 controlling month-by-month progressive color reveal */
  revealMonths?: number
  /** Optional continuous streak range [fromDate, toDate] to spotlight */
  highlightRange?: [string, string]
  highlightStrength?: number
}

export const PnlCalendar: React.FC<PnlCalendarProps> = ({
  dailyPnl,
  revealMonths = 12,
  highlightRange,
  highlightStrength = 0,
}) => {
  const blocks = useMemo(() => buildMonths(dailyPnl), [dailyPnl])

  return (
    <div style={{ padding: '0 18px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          rowGap: 13,
          columnGap: 12,
        }}
      >
        {blocks.map((m, idx) => {
          const monthProg = Math.max(0, Math.min(1, revealMonths - idx))
          const dimmedForHighlight =
            highlightStrength > 0.05 &&
            highlightRange &&
            !(m.ym >= highlightRange[0].slice(0, 7) && m.ym <= highlightRange[1].slice(0, 7))
          const blockOpacity = dimmedForHighlight ? 1 - highlightStrength * 0.62 : 1

          return (
            <div key={m.ym} style={{ opacity: blockOpacity }}>
              <div
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 18,
                  color: phoneTheme.subInkOnScreen,
                  fontWeight: 800,
                  marginBottom: 4,
                }}
              >
                {m.label}
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 14px)',
                  gap: 3,
                }}
              >
                {m.cells.map((c, ci) => {
                  if (c.kind === 'empty') {
                    return <span key={c.key} style={{ display: 'block', width: 14, height: 14 }} />
                  }
                  const threshold = ci / Math.max(1, m.cells.length)
                  const lit = monthProg > threshold
                  const inStreak =
                    highlightStrength > 0.05 &&
                    highlightRange &&
                    c.date !== null &&
                    c.date >= highlightRange[0] &&
                    c.date <= highlightRange[1] &&
                    c.kind === 'neg'

                  const bg =
                    c.kind === 'off' || !lit
                      ? phoneTheme.calendarOff
                      : c.kind === 'neg'
                        ? phoneTheme.downOnLight
                        : phoneTheme.upOnLight

                  return (
                    <span
                      key={c.key}
                      style={{
                        display: 'block',
                        width: 14,
                        height: 14,
                        borderRadius: 3,
                        backgroundColor: bg,
                        boxShadow: inStreak ? `0 0 0 ${1.5 * highlightStrength}px #F5C85B` : 'none',
                      }}
                    />
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      <div
        style={{
          padding: '11px 2px 0',
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 19,
          color: phoneTheme.subInkOnScreen,
          fontWeight: 700,
        }}
      >
        <span style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <span>
            <b style={{ color: phoneTheme.downOnLight }}>■</b> 账户浮亏
          </span>
          <span>
            <b style={{ color: phoneTheme.upOnLight }}>■</b> 账户浮盈
          </span>
        </span>
        <span style={{ fontFamily: fonts.mono }}>首年 12 个月</span>
      </div>
    </div>
  )
}
