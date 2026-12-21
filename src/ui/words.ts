import type { Score } from '../data/tunes.ts'
import { lineAt, type Caption } from '../game/subtitles.ts'
import { esc, must } from './mark.ts'

export class Words {
  private current: HTMLElement
  private next: HTMLElement
  private index = -1
  private parts: HTMLElement[] = []
  private node: HTMLElement
  constructor(node: HTMLElement) {
    this.node = node
    this.current = must('.current', node)
    this.next = must('.coming', node)
  }
  private set(line: number, text: string, future: string) {
    this.index = line
    this.current.innerHTML = text
    this.next.textContent = future
    this.node.style.setProperty('--chars', String(Math.max(15, this.current.textContent.length)))
    this.parts = [...this.current.querySelectorAll<HTMLElement>('.syl')]
  }
  tune(chart: Score, pos: number) {
    let i = 0
    while (
      i + 1 < chart.lines.length &&
      pos >= Math.min(chart.lines[i]!.end, chart.lines[i + 1]!.start - 0.09)
    )
      i++
    const line = chart.lines[i]!
    if (this.index !== i) {
      let markup = '<span class="word">'
      for (let j = line.first; j <= line.last; j++) {
        const n = chart.notes[j]!
        if (j > line.first && n.space) markup += '</span> <span class="word">'
        markup += `<span class="syl">${esc(n.syllable)}</span>`
      }
      this.set(i, markup + '</span>', chart.lines[i + 1]?.text ?? '')
    }
    for (const [j, part] of this.parts.entries()) {
      const n = chart.notes[line.first + j]!
      const f = Math.max(0, Math.min(1, (pos - n.start) / (n.end - n.start)))
      const progress = Math.ceil(f * 100) + '%'
      if (part.style.getPropertyValue('--p') !== progress) part.style.setProperty('--p', progress)
      part.classList.toggle('now', f > 0 && f < 1)
    }
  }
  video(lines: Caption[], time: number, end: number) {
    if (!lines.length) return
    const n = Math.max(0, lineAt(lines, time))
    const line = lines[n]
    if (!line) return
    if (this.index !== n) this.set(n, `<span class="syl">${esc(line.text)}</span>`, lines[n + 1]?.text ?? '')
    const frac = (time - line.at) / Math.max(0.1, (lines[n + 1]?.at ?? end) - line.at)
    this.parts[0]?.style.setProperty('--p', Math.min(100, Math.max(0, frac * 100)) + '%')
  }
  reset() {
    this.index = -1
  }
}
