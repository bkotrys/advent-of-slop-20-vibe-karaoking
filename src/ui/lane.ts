import type { Judge, Target } from '../game/judge.ts'
import { keyName, semitones, type VoiceSample } from '../audio/pitch.ts'

interface Point {
  time: number
  midi: number
}
const ink = '#20192f'
const yellow = '#ffcf32'
const hot = '#ff6359'
const mint = '#7de8c3'
const pale = '#fff6df'
const tau = 2 * Math.PI

export class Lane {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private dpr = 1
  private width = 0
  private height = 0
  private observer: ResizeObserver
  private trail: Point[] = []
  private min: number
  private max: number
  private lastHit = -1e3
  private miss = false
  constructor(canvas: HTMLCanvasElement, low = 0, high = 0) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')!
    this.min = low
    this.max = high
    this.observer = new ResizeObserver(this.resize)
    this.observer.observe(canvas)
    this.resize()
  }
  hit(time: number, bad: boolean) {
    this.lastHit = time
    this.miss = bad
  }
  private resize = () => {
    this.width = this.canvas.clientWidth
    this.height = this.canvas.clientHeight
    this.dpr = Math.min(devicePixelRatio || 1, 2.25)
    this.canvas.width = Math.round(this.width * this.dpr)
    this.canvas.height = Math.round(this.height * this.dpr)
  }
  draw(time: number, judge: Judge, beat: number, voice: VoiceSample, phase = 0) {
    const { ctx: g, width: w, height: h, dpr, min, max } = this
    if (!w || !h) return
    const mic = judge.mode === 'mic'
    const tonal = mic && !!min
    const targets = judge.targets
    const ahead = Math.max(2.1, Math.min(w < 500 ? 2.45 : 3.85, beat * (w < 500 ? 4 : 7)))
    const scale = (w * 0.78) / ahead
    const marker = Math.max(62, w * 0.21)
    const x = (t: number) => marker + (t - time) * scale
    const mid = h / 2
    const y = (m: number) => (tonal ? h - 23 - ((m - min) * (h - 46)) / Math.max(1, max - min) : mid)
    const fade = Math.max(0, 1 - (time - this.lastHit) / 0.21)
    const pulse = 1 - (((((time - phase) / beat) % 1) + 1) % 1)
    const circle = (cx: number, cy: number, r: number, c: string, line = 0) => {
      g.beginPath()
      g.arc(cx, cy, r, 0, tau)
      if (line) {
        g.lineWidth = line
        g.strokeStyle = c
        g.stroke()
      } else {
        g.fillStyle = c
        g.fill()
      }
    }
    function pill(x: number, y: number, width: number, height: number, color: string, radius = height / 2) {
      g.beginPath()
      g.roundRect(x, y, width, height, radius)
      g.fillStyle = color
      g.fill()
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, w, h)
    g.fillStyle = '#161427'
    g.fillRect(0, 0, w, h)
    const lanes = tonal ? 5 : 3
    g.fillStyle = 'rgba(255,255,255,.085)'
    for (let j = 0; j < lanes; j++) g.fillRect(0, Math.round(15 + ((h - 30) * j) / (lanes - 1)), w, 1)
    const first = Math.floor((time - phase - marker / scale) / beat)
    for (let i = first; i < first + 22; i++) {
      const u = x(phase + i * beat)
      if (u > w) break
      g.fillStyle = i % 4 === 0 ? '#ffffff24' : '#ffffff0d'
      g.fillRect(Math.round(u), 0, 1, h)
    }
    g.fillStyle = '#08091652'
    g.fillRect(0, 0, marker, h)
    g.fillStyle = fade ? (this.miss ? hot : mint) : yellow
    g.fillRect(marker - 1.6, 0, 3.2, h)
    if (!tonal)
      circle(marker, mid, 21 + pulse ** 4 * 3 + fade * 3, fade ? (this.miss ? hot : mint) : yellow, 3)
    const drawItem = (target: Target) => {
      const { grade, time: t, until, midi, syllable } = target
      const left = x(t),
        end = x(until)
      if (end < -25) return
      const hit = grade && !['idle', 'miss'].includes(grade)
      const color = hit
        ? mint
        : grade === 'miss'
          ? '#ff8b89'
          : grade === 'idle'
            ? '#8880a1'
            : target === judge.next
              ? yellow
              : '#fff8eb'
      g.globalAlpha = grade && t < time - 0.15 ? 0.53 : 1
      if (tonal) {
        const len = Math.max(7, end - left - 3)
        const targetY = y(midi)
        pill(left, targetY - 7, len, 14, color)
        if (len > 30) {
          g.fillStyle = ink
          g.font = '900 11px "Nunito Sans Variable",sans-serif'
          g.textAlign = 'left'
          g.textBaseline = 'middle'
          g.fillText(keyName(midi), left + 6, targetY + 0.6)
        }
      } else {
        const r = Math.max(7, Math.min(14, beat * scale * 0.195, h * 0.185))
        if (syllable || midi) {
          const len = end - left - 9
          if (len > 2 * r) pill(left, mid - 3, len, 6, grade ? color : '#756d91')
        }
        circle(left, mid, r, ink)
        circle(left, mid, r - 1, color, 2)
        circle(left, mid, r - 5, color)
        if (h >= 94 && syllable && (end - left > 50 || syllable.length <= 3) && t >= time - 0.18) {
          g.fillStyle = color
          g.font = '800 13px "Nunito Sans Variable",sans-serif'
          g.textAlign = 'center'
          g.textBaseline = 'bottom'
          g.fillText(syllable, left, h - 4, Math.min(98, end - left - 2))
        }
      }
      g.globalAlpha = 1
    }
    for (let i = Math.max(0, judge.index - 12); i < targets.length; i++) {
      const target = targets[i]!
      if (x(target.time) > w + 50) break
      drawItem(target)
    }
    if (mic) {
      const n = judge.next
      const near = n && time >= n.time - 0.14 ? n : targets[Math.max(0, judge.index - 1)]
      const note = tonal && near?.midi ? near.midi : 0
      const delta = note ? semitones(voice.midi, note) : 0
      const value = note ? note + delta : 0
      this.trail = this.trail.filter((p) => x(p.time) > -10 && p.time < time)
      const pos = (pitch: number) => Math.max(6, Math.min(h - 6, y(pitch)))
      if (voice.hz) this.trail.push({ time, midi: value })
      g.strokeStyle = mint
      g.lineWidth = 4
      g.lineJoin = 'round'
      g.lineCap = 'round'
      g.beginPath()
      let last = -Infinity
      for (const pt of this.trail) {
        if (pt.time - last > 0.1) g.moveTo(x(pt.time), pos(pt.midi))
        else g.lineTo(x(pt.time), pos(pt.midi))
        last = pt.time
      }
      g.stroke()
      const cy = pos(value)
      const fill = voice.hz ? (Math.abs(delta) < 1.9 ? mint : hot) : pale
      circle(marker, cy, 9 + Math.min(voice.rms * 90, 10), ink)
      circle(marker, cy, 6 + Math.min(voice.rms * 90, 10), fill)
    }
    if (fade) circle(marker, mid, 24 + 16 * (1 - fade), this.miss ? hot : mint, fade * 3)
    g.fillStyle = yellow
    g.beginPath()
    g.moveTo(marker - 7, 0)
    g.lineTo(marker + 7, 0)
    g.lineTo(marker, 8)
    g.fill()
    g.beginPath()
    g.moveTo(marker - 7, h)
    g.lineTo(marker + 7, h)
    g.lineTo(marker, h - 8)
    g.fill()
  }
  destroy() {
    this.observer.disconnect()
  }
}
