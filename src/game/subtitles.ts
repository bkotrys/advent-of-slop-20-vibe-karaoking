export interface Caption {
  at: number
  text: string
}
export function lyrics(text: string, duration: number): Caption[] {
  const lines = text
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  const stamps = /\[(\d{1,3}):(\d{1,2}(?:[.,]\d+)?)\]/g
  const timed: Caption[] = []
  let offset = 0
  const plain: string[] = []
  for (const line of lines) {
    const delay = line.match(/^\[offset:([+-]?\d+)\]$/i)
    if (delay) offset = Number(delay[1]) / 1000
    if (/^\[[A-Za-z]+:/.test(line)) continue
    const words = line.replace(stamps, '').trim()
    if (!words) continue
    plain.push(words)
    for (const hit of line.matchAll(stamps)) {
      const at = Number(hit[1]) * 60 + Number(hit[2]!.replace(',', '.'))
      timed.push({ at, text: words })
    }
  }
  if (timed.length)
    return timed.sort((a, b) => a.at - b.at).map((l) => ({ at: Math.max(0, l.at - offset), text: l.text }))
  const count = plain.reduce((n, line) => n + Math.max(8, line.length), 0)
  const unit = duration / count
  let at = 0
  return plain.map((text) => {
    const line = { at, text }
    at += Math.max(8, text.length) * unit
    return line
  })
}
export function lineAt(captions: Caption[], time: number) {
  let left = 0,
    right = captions.length
  while (left < right) {
    const mid = (left + right) >> 1
    if (captions[mid]!.at <= time) left = mid + 1
    else right = mid
  }
  return left - 1
}
