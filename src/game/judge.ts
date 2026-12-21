import type { Performance } from '../store.ts'
import type { Score } from '../data/tunes.ts'
import { semitones, type VoiceSample } from '../audio/pitch.ts'

export type Grade = 'perfect' | 'great' | 'good' | 'miss' | 'idle' | 'stray'
export interface Target {
  time: number
  until: number
  midi: number
  syllable: string
  grade?: Grade
}
export interface Verdict {
  grade: Grade
  points: number
  target?: Target
  delta: number
}
export function chartFor(score: Score, beat: number, transpose: number): Target[] {
  return score.notes.map((n) => ({
    time: n.start * beat,
    until: n.end * beat,
    midi: n.midi + transpose,
    syllable: n.syllable,
  }))
}
export function pulses(length: number, step: number, first = step * 4, from = 0) {
  const items: Target[] = []
  if (!Number.isFinite(length) || step < 0.1) return items
  const start = first + Math.max(0, Math.ceil((from - first) / step - 1e-5)) * step
  for (let x = start; x < length - 0.12 && items.length < 30000; x += step)
    items.push({ time: x, until: Math.min(length, x + step), midi: 0, syllable: '' })
  return items
}
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const gradeOf = (value: number): Grade =>
  value >= 0.915 ? 'perfect' : value >= 0.68 ? 'great' : value >= 0.36 ? 'good' : 'miss'
export class Judge {
  readonly mode: Performance
  readonly free: boolean
  targets: Target[]
  index = 0
  combo = 0
  best = 0
  counts: Record<Grade, number> = { perfect: 0, great: 0, good: 0, miss: 0, idle: 0, stray: 0 }
  total = 0
  private penalty = 0
  private lastTap = -Infinity
  private lastTime = -Infinity
  private tunedTime = 0
  private lastVocal = -Infinity
  private emit: (v: Verdict) => void
  constructor(mode: Performance, targets: Target[], free: boolean, emit: (v: Verdict) => void = () => {}) {
    this.mode = mode
    this.free = free && mode === 'mic'
    this.targets = targets
    this.emit = emit
  }
  get next() {
    return this.targets[this.index]
  }
  get hits() {
    return this.counts.perfect + this.counts.great + this.counts.good
  }
  get fraction() {
    return clamp((this.total - this.penalty) / Math.max(1, this.targets.length * (this.free ? 0.52 : 1)))
  }
  get score() {
    return Math.round(10000 * this.fraction)
  }
  get stars() {
    return [0.16, 0.38, 0.57, 0.76, 0.92].filter((f) => this.fraction >= f).length
  }
  private accept(target: Target, quality: number, delta: number, idle = false) {
    const before = this.score
    const grade = (target.grade = idle ? 'idle' : gradeOf(quality))
    this.counts[grade]++
    if (grade === 'idle') {
      if (target.time - this.lastVocal > 3) this.combo = 0
    } else if (grade === 'miss') this.combo = 0
    else {
      this.combo++
      this.lastVocal = target.until
      this.best = Math.max(this.combo, this.best)
      this.total += quality
    }
    this.index++
    this.tunedTime = 0
    this.emit({ target, grade, points: this.score - before, delta })
  }
  private skipLate(now: number) {
    while (this.next && now > this.next.time + 0.19) this.accept(this.next, 0, now - this.next.time)
  }
  tap(now: number) {
    const spacing = (this.next?.time ?? 0) - (this.targets[this.index - 1]?.time ?? -Infinity)
    const debounce = Math.min(0.075, Math.max(0.038, spacing * 0.4))
    if (this.mode !== 'sim' || now < this.lastTap + debounce || now < -0.21) return
    this.lastTap = now
    this.skipLate(now)
    const next = this.next
    if (!next) return
    const other = this.targets[this.index + 1]
    if (other && Math.abs(other.time - now) < Math.abs(next.time - now)) this.accept(next, 0, now - next.time)
    const target = this.next!
    const delta = now - target.time
    const distance = Math.abs(delta)
    if (distance > 0.19) {
      if (this.index > 0) {
        this.combo = 0
        this.counts.stray++
        this.penalty += 0.23
        this.emit({ grade: 'stray', points: 0, delta })
      }
      return
    }
    this.accept(target, distance <= 0.064 ? 1 : distance <= 0.121 ? 0.8 : 0.52, delta)
  }
  step(time: number, voice?: VoiceSample) {
    if (this.mode === 'auto') {
      while (this.next && time >= this.next.time) this.accept(this.next, 1, 0)
      return
    }
    if (this.mode === 'sim') {
      this.skipLate(time)
      return
    }
    // A small grace period covers the input buffer and consonant attack.
    const now = time - 0.082
    const last = Math.max(this.lastTime, now - 0.09)
    this.lastTime = now
    while (this.next && now >= this.next.time) {
      const target = this.next
      const dt = Math.max(0, Math.min(target.until, now) - Math.max(last, target.time))
      if (voice?.hz) {
        const delta = Math.abs(semitones(voice.midi, target.midi))
        const weight = this.free ? 1 : clamp((3.65 - delta) / 2.8)
        this.tunedTime += dt * weight
      }
      if (now < target.until) break
      const fraction = this.tunedTime / (target.until - target.time)
      const quality = clamp(fraction / (this.free ? 0.48 : 0.73))
      this.accept(target, quality, 0, this.free && quality < 0.36)
    }
  }
  // Rebuild only future beat markers when a YouTube player changes tempo.
  sync(seconds: number, step: number, downbeat: number, from: number) {
    const rest = pulses(seconds, step, downbeat, from)
    this.targets = this.targets.slice(0, this.index).concat(rest)
    this.tunedTime = 0
  }
}
