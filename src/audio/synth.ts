import type { Drum, Hit, Instrument } from './arrange.ts'
export const hz = (key: number) => 440 * Math.pow(2, (key - 69) / 12)
const tau = 2 * Math.PI

// Render a short drum one-shot once per kit. Seeded noise keeps the snare,
// hats and room consistent across takes, including in an OfflineAudioContext.
function sample(ctx: BaseAudioContext, kind: Drum | 'room' | 'cheer') {
  const times = {
    kick: 0.43,
    snare: 0.32,
    hat: 0.108,
    open: 0.43,
    rim: 0.21,
    crash: 1.55,
    click: 0.18,
    bells: 0.47,
    clap: 0.44,
    tom: 0.38,
    room: 1.32,
    cheer: 1.91,
  }
  const size = times[kind],
    rate = ctx.sampleRate
  const buffer = ctx.createBuffer(kind === 'room' || kind === 'cheer' ? 2 : 1, Math.ceil(rate * size), rate)
  let seed = 707
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const data = buffer.getChannelData(ch)
    let lp = 0,
      slow = 0,
      grain = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / rate,
        n = noise()
      lp += 0.52 * (n - lp)
      slow += 0.15 * (lp - slow)
      const high = n - lp,
        mid = lp - slow
      let x = 0
      const sine = (f: number) => Math.sin(tau * t * f)
      const decay = (k: number) => Math.exp(-k * t)
      switch (kind) {
        case 'kick': {
          const body = Math.sin(tau * (49 * t + 2.42 * (1 - decay(42))))
          x = 0.82 * Math.tanh(2.1 * body) * decay(10) + 0.23 * n * decay(248)
          break
        }
        case 'snare':
          x =
            1.04 * mid * decay(17) +
            0.51 * high * decay(21) +
            0.4 * Math.sin(tau * (178 * t + 0.49 * (1 - decay(51)))) * decay(32) +
            0.16 * sine(331) * decay(41)
          break
        case 'tom':
          x =
            0.38 * Math.sin(tau * (89 * t + 0.94 * (1 - decay(23)))) * decay(13) +
            0.18 * sine(224) * decay(34) +
            0.18 * mid * decay(94)
          break
        case 'rim':
          x =
            0.22 * sine(442) * decay(57) +
            0.22 * sine(792) * decay(48) +
            0.15 * sine(1730) * decay(65) +
            0.92 * mid * decay(30) +
            0.33 * high * decay(26)
          break
        case 'clap': {
          const burst = t < 0.045 ? Math.exp(-(t % 0.013) * 160) : Math.exp(-(t - 0.045) * 16)
          x = 0.93 * mid * burst + 0.13 * high * decay(12)
          break
        }
        case 'open':
        case 'hat':
        case 'crash': {
          const tail = kind === 'hat' ? 65 : kind === 'open' ? 14 : 3.9
          const ring = sine(5231) * sine(6145) + sine(8284) * sine(4994) + sine(12311) * sine(4197)
          x = (0.61 * high + 0.057 * ring + 0.1 * mid) * decay(tail)
          break
        }
        case 'click':
          x = (0.32 * sine(1440) + 0.16 * sine(980) + 0.13 * sine(2407) + 0.33 * mid) * decay(42)
          break
        case 'bells': {
          const jingle = sine(4156) + sine(4161) + sine(5750) + sine(8163)
          x = (0.044 * jingle + 0.16 * high) * (t < 0.04 ? decay(40) : Math.exp(-(t - 0.04) * 14))
          break
        }
        case 'room':
          x = (t > 0.017 ? 1 : 0) * (0.63 * slow + 0.37 * lp) * decay(5.2)
          break
        case 'cheer': {
          if (noise() > 0.9979) grain = 0.39
          grain *= 0.997
          const whistle =
            Math.sin(tau * (1220 * t + 24 * Math.sin(t * 5 + ch))) * Math.max(0, Math.sin(t * 8 - ch * 1.1))
          x =
            Math.sin(Math.PI * (t / size) ** 0.63) * (0.22 * slow + 0.045 * mid + 0.022 * whistle + grain * n)
          break
        }
      }
      data[i] = x * Math.min(1, (size - t) * 150, t * 3100)
    }
  }
  return buffer
}
const tones: Record<Instrument, number[]> = {
  bass: [1, 0.38, 0.14, 0.08, 0.019, 0.025],
  piano: [1, 0.37, 0.185, 0.067, 0.05, 0.035, 0.02, 0.014, 0.006],
  pluck: [1, 0.75, 0.19, 0.32, 0.115, 0.12, 0.021, 0.078, 0.01, 0.024],
  guitar: [1, 0.59, 0.65, 0.49, 0.59, 0.44, 0.32, 0.24, 0.31, 0.2, 0.17, 0.1, 0.12, 0.09, 0.04, 0.055],
  pad: [1, 0.39, 0.2, 0.13, 0.09, 0.05, 0.03],
  brass: [0.87, 1, 0.76, 0.53, 0.42, 0.3, 0.19, 0.13, 0.081, 0.05],
  chip: [1, 0, 0.33, 0, 0.2, 0, 0.14, 0, 0.11, 0, 0.09],
  guide: [1, 0.26, 0.092, 0.032, 0.02, 0.082, 0.016],
  chime: [1, 0.13, 0.15, 0.02, 0.06, 0.15, 0, 0, 0.06],
}
interface Envelope {
  level: number
  attack: number
  decay: number
  hold: number
  release: number
  cutoff?: number
}
const envelopes: Record<Instrument, Envelope> = {
  bass: { level: 0.28, attack: 0.006, decay: 0.14, hold: 0.44, release: 0.078, cutoff: 730 },
  piano: { level: 0.178, attack: 0.005, decay: 0.22, hold: 0.28, release: 0.23, cutoff: 5300 },
  pluck: { level: 0.19, attack: 0.003, decay: 0.12, hold: 0.18, release: 0.084, cutoff: 4200 },
  guitar: { level: 0.195, attack: 0.009, decay: 0.095, hold: 0.69, release: 0.124, cutoff: 3600 },
  pad: { level: 0.105, attack: 0.22, decay: 0.3, hold: 0.78, release: 0.33, cutoff: 1630 },
  brass: { level: 0.17, attack: 0.048, decay: 0.12, hold: 0.67, release: 0.1, cutoff: 2800 },
  chip: { level: 0.143, attack: 0.004, decay: 0.064, hold: 0.79, release: 0.026 },
  guide: { level: 0.221, attack: 0.012, decay: 0.118, hold: 0.48, release: 0.108, cutoff: 3800 },
  chime: { level: 0.189, attack: 0.005, decay: 0.196, hold: 0.12, release: 0.41 },
}

// A small singing synthesizer. Two groups of harmonics emphasize vowel
// resonances. The melody glides into a note before adding gentle vibrato.
function vowel(syllable: string) {
  const vowel = syllable
    .normalize('NFD')
    .toLowerCase()
    .match(/[aeiouy]/)?.[0]
  if (vowel === 'i' || vowel === 'y') return [350, 2230]
  if (vowel === 'e') return [540, 2020]
  if (vowel === 'o') return [500, 965]
  if (vowel === 'u') return [375, 857]
  return [790, 1270]
}
function singingWave(midi: number, text: string) {
  const [first = 650, second = 1200] = vowel(text)
  return Array.from({ length: 24 }, (_, i) => {
    const f = hz(midi) * (i + 1)
    const peak = (center: number, bw: number) => Math.exp(-(((f - center) / bw) ** 2))
    return (
      (0.6 / (i + 1) + 0.72 * peak(first, 230) + 0.31 * peak(second, 305) + 0.092 * peak(2780, 380)) /
      (1 + f / 3100)
    )
  })
}
export class Synth {
  readonly ctx: BaseAudioContext
  readonly volume: GainNode
  readonly melody: GainNode
  private dry: GainNode
  private room: ConvolverNode
  private samples = new Map<string, AudioBuffer>()
  private waves = new Map<string, PeriodicWave>()
  private singing = false
  constructor(ctx: BaseAudioContext) {
    this.ctx = ctx
    this.volume = ctx.createGain()
    this.volume.gain.value = 0.75
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -14
    compressor.knee.value = 12
    compressor.ratio.value = 4
    compressor.attack.value = 0.003
    compressor.release.value = 0.145
    this.dry = ctx.createGain()
    this.dry.gain.value = 1.27
    this.melody = ctx.createGain()
    this.melody.connect(this.dry)
    this.dry.connect(compressor).connect(this.volume).connect(ctx.destination)
    this.room = ctx.createConvolver()
    this.room.buffer = sample(ctx, 'room')
    const wet = ctx.createGain()
    wet.gain.value = 0.29
    this.melody.connect(this.room)
    this.room.connect(wet).connect(compressor)
  }
  setVolume(value: number) {
    this.volume.gain.setTargetAtTime(value, this.ctx.currentTime, 0.018)
  }
  setGuide(guide: boolean, vocal: boolean) {
    this.melody.gain.setTargetAtTime(guide ? 1 : 0, this.ctx.currentTime, 0.032)
    this.singing = vocal
  }
  private shape(voice: Instrument, key: number, syllable: string) {
    const sing = voice === 'guide' && this.singing
    const id = sing ? 'vox' + key + vowel(syllable).join('/') : voice
    let wave = this.waves.get(id)
    if (wave) return wave
    const harmonics = sing ? singingWave(key, syllable) : tones[voice]
    const im = new Float32Array([0, ...harmonics])
    wave = this.ctx.createPeriodicWave(new Float32Array(im.length), im)
    this.waves.set(id, wave)
    return wave
  }
  private route(node: AudioNode, pan: number, room: boolean, lead = false) {
    let last = node
    if (pan && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner()
      p.pan.value = pan
      last = last.connect(p)
    }
    last.connect(lead ? this.melody : this.dry)
    if (room && !lead) last.connect(this.room)
  }
  private drum(kind: Drum | 'cheer', at: number, volume: number, pan: number) {
    let buffer = this.samples.get(kind)
    if (!buffer) {
      buffer = sample(this.ctx, kind)
      this.samples.set(kind, buffer)
    }
    const source = this.ctx.createBufferSource(),
      gain = this.ctx.createGain()
    source.buffer = buffer
    gain.gain.value = volume
    source.connect(gain)
    this.route(gain, pan, ['snare', 'clap', 'rim', 'click', 'tom'].includes(kind))
    source.start(at)
  }
  note(
    voice: Instrument,
    key: number,
    at: number,
    duration: number,
    velocity: number,
    pan = 0,
    syllable = '',
  ) {
    const context = this.ctx
    const env = envelopes[voice]
    const lead = voice === 'guide',
      sing = lead && this.singing
    const g = context.createGain()
    const osc = context.createOscillator()
    const frequency = hz(key)
    osc.setPeriodicWave(this.shape(voice, key, syllable))
    const length = Math.max(0.035, duration)
    const level = env.level * velocity * (sing ? 1.12 : 1)
    const a = Math.min(length * 0.5, env.attack)
    const d = Math.min(length, env.decay + a)
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(level, at + a)
    g.gain.exponentialRampToValueAtTime(level * env.hold, at + d)
    g.gain.setValueAtTime(level * env.hold, at + length)
    g.gain.exponentialRampToValueAtTime(0.00001, at + length + env.release)
    osc.frequency.setValueAtTime(
      frequency * (sing ? 0.928 : voice === 'bass' ? 1.026 : voice === 'brass' ? 0.976 : 1),
      at,
    )
    osc.frequency.exponentialRampToValueAtTime(frequency, at + Math.min(length * 0.3, sing ? 0.072 : 0.034))
    if (lead && length > 0.32) {
      const trem = context.createOscillator(),
        depth = context.createGain()
      trem.frequency.value = 5.35
      depth.gain.setValueAtTime(0, at + 0.18)
      depth.gain.linearRampToValueAtTime(sing ? 19 : 7, at + 0.31)
      trem.connect(depth).connect(osc.detune)
      trem.start(at)
      trem.stop(at + length + env.release)
    }
    if (env.cutoff) {
      const lpf = context.createBiquadFilter()
      lpf.type = 'lowpass'
      lpf.Q.value = 0.52
      lpf.frequency.setValueAtTime(env.cutoff, at)
      lpf.frequency.exponentialRampToValueAtTime(
        Math.max(frequency * 1.8, env.cutoff * (sing ? 0.9 : voice === 'guitar' ? 0.68 : 0.33)),
        at + d,
      )
      osc.connect(lpf).connect(g)
    } else osc.connect(g)
    this.route(g, pan, voice !== 'bass', lead)
    osc.start(at)
    osc.stop(at + length + env.release + 0.01)
  }
  play(hit: Hit, start: number, beat: number) {
    const at = Math.max(this.ctx.currentTime, start + hit.beat * beat)
    if (hit.drum) this.drum(hit.drum, at, hit.volume, hit.pan)
    else if (hit.voice)
      this.note(hit.voice, hit.key!, at, hit.sustain! * beat, hit.volume, hit.pan, hit.syllable)
  }
  feedback(combo: number) {
    const at = this.ctx.currentTime
    this.drum(combo % 10 === 0 ? 'clap' : 'hat', at, 0.39, 0)
    if (combo > 0 && combo % 10 === 0) {
      this.note('chime', 76, at, 0.13, 0.47)
      this.note('chime', 81, at + 0.09, 0.26, 0.4)
    }
  }
  finale(root: number, stars: number) {
    const now = this.ctx.currentTime + 0.015
    const keys = stars > 1 ? [0, 4, 7, 12, 16, 19, 24] : [0, 4, 7, 12]
    keys.forEach((v, i) => this.note('piano', root + v, now + i * 0.09, 0.5, 0.75))
    this.drum('cheer', now + 0.25, 0.76, 0)
    this.drum('crash', now + 0.36, 0.49, -0.13)
  }
}
