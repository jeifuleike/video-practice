const READINGS: [pattern: RegExp, reading: string][] = [
  [/[「」『』“”"]/g, ''],
  [/×/g, '乘'],
  [/(\d)\s*[~～]\s*(?=\d)/g, '$1到'],
]

export const spokenText = (text: string) =>
  READINGS.reduce((result, [pattern, reading]) => result.replace(pattern, reading), text)
