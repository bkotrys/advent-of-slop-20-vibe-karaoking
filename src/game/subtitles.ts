export interface Caption {
  at: number
  text: string
}
// Short phrases leave enough room for both the current and upcoming line
// on a phone. Keep every word and respect the next explicit timestamp.
function wrap(line: string) {
  const phrases: string[] = []
  let current = ''
  for (const word of line.split(/\s+/)) {
    if (
      current &&
      (current.length + word.length >= 40 || (current.length >= 23 && /[.,!?…]$/.test(current)))
    ) {
      phrases.push(current)
      current = ''
    }
    const letters = Array.from(word)
    while (letters.length > 40) phrases.push(letters.splice(0, 40).join(''))
    current += (current ? ' ' : '') + letters.join('')
  }
  if (current) phrases.push(current)
  return phrases
}
function spread(parts: string[], at: number, end: number): Caption[] {
  const count = parts.reduce((n, part) => n + Math.max(8, part.length), 0)
  const unit = Math.max(0, end - at) / Math.max(1, count)
  return parts.map((text) => {
    const line = { at, text }
    at += Math.max(8, text.length) * unit
    return line
  })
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
    if (delay && Number.isFinite(Number(delay[1]))) offset = Number(delay[1]) / 1000
    if (/^\[[A-Za-z]+:/.test(line)) continue
    const words = line.replace(stamps, '').trim()
    if (!words) continue
    plain.push(words)
    for (const hit of line.matchAll(stamps)) {
      const at = Number(hit[1]) * 60 + Number(hit[2]!.replace(',', '.'))
      timed.push({ at, text: words })
    }
  }
  if (!timed.length) return spread(plain.flatMap(wrap), 0, duration)
  const ordered = timed
    .sort((a, b) => a.at - b.at)
    .map((line) => ({ ...line, at: Math.max(0, line.at - offset) }))
  return ordered.flatMap(({ at, text }, i) => spread(wrap(text), at, ordered[i + 1]?.at ?? duration))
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
