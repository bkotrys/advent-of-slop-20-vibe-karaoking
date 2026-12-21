import { arrange, type Hit } from './arrange.ts'
import { Synth } from './synth.ts'
import type { Edition } from '../data/songs.ts'

export class Playback {
  readonly ctx: AudioContext
  readonly synth: Synth
  private beat = 0
  private base = 0
  private timer = 0
  private index = 0
  private hits: Hit[] = []
  constructor() {
    this.ctx = new AudioContext({ latencyHint: 'interactive' })
    this.synth = new Synth(this.ctx)
  }
  async resume() {
    if (this.ctx.state !== 'running') await this.ctx.resume()
  }
  pause() {
    if (this.ctx.state !== 'closed') void this.ctx.suspend()
  }
  start(tune: Edition, speed: number, transpose: number) {
    this.beat = 60 / (tune.bpm * speed)
    this.hits = arrange(tune, transpose)
    this.base = this.ctx.currentTime + this.beat * tune.meter + 0.1
    this.schedule()
    this.timer = window.setInterval(this.schedule, 39)
  }
  // Schedule against the audio clock. Animation draws the same timeline
  // with a small output-latency correction, including after pauses.
  time() {
    const lag = (this.ctx.baseLatency || 0) + (this.ctx.outputLatency || 0)
    return this.ctx.currentTime - this.base - Math.min(0.25, lag)
  }
  private schedule = () => {
    const now = this.ctx.currentTime
    while (this.index < this.hits.length) {
      const hit = this.hits[this.index]!
      const at = this.base + hit.beat * this.beat
      if (at > now + 0.21) break
      if (at > now - 0.09) this.synth.play(hit, this.base, this.beat)
      this.index++
    }
    if (this.index === this.hits.length) this.stopMusic()
  }
  stopMusic() {
    clearInterval(this.timer)
  }
  close() {
    this.stopMusic()
    if (this.ctx.state !== 'closed') void this.ctx.close()
  }
}
