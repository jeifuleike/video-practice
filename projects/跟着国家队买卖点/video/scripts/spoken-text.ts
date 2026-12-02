import { pronunciationMap } from '../../tokens'

const ENTRIES = Object.entries(pronunciationMap).sort((a, b) => b[0].length - a[0].length)

export function spokenText(displayText: string): string {
  let out = displayText
  for (const [raw, spoken] of ENTRIES) {
    out = out.split(raw).join(spoken)
  }
  return out
}
