export interface VoiceSample {
  rms: number
  hz: number
  midi: number
  confidence: number
}
export const silent: VoiceSample = { rms: 0, hz: 0, midi: 0, confidence: 0 }
export function semitones(input: number, target: number) {
  const offset = input - target
  return offset - Math.round(offset / 12) * 12
}
export const keyName = (midi: number) =>
  ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][Math.round(midi) % 12]! +
  (Math.floor(Math.round(midi) / 12) - 1)

// Normalized square difference (McLeod pitch method). Work near 12 kHz so
// pitch tracking stays inexpensive on phones. A parabolic fit refines the lag.
export class Detector {
  private frame = new Float32Array(2048)
  private corr = new Float32Array(768)
  private peaks = new Uint16Array(384)
  measure(samples: Float32Array, rate: number, gate = 0.006): VoiceSample {
    const { frame, corr, peaks } = this
    const stride = Math.max(1, Math.floor(rate / 12000))
    const length = Math.min(Math.floor(samples.length / stride), frame.length)
    const sr = rate / stride
    let mean = 0,
      power = 0
    for (let j = 0; j < length; j++) {
      let u = 0
      for (let i = 0; i < stride; i++) u += samples[j * stride + i]!
      mean += frame[j] = u / stride
    }
    mean /= length
    for (let j = 0; j < length; j++) {
      const x = frame[j]! - mean
      power += x * x
      frame[j] = x
    }
    const rms = Math.sqrt(power / length)
    if (rms < gate) return { ...silent, rms }
    const min = Math.max(2, Math.floor(sr / 1100))
    const max = Math.min(corr.length - 1, Math.floor(length * 0.48), Math.ceil(sr / 67) + 1)
    let norm = 2 * power
    corr[0] = 1
    let count = 0,
      highest = 0,
      crossed = false
    for (let lag = 1; lag <= max; lag++) {
      let product = 0
      for (let i = 0; i < length - lag; i++) product += frame[i]! * frame[i + lag]!
      norm -= frame[length - lag]! ** 2 + frame[lag - 1]! ** 2
      const v = (corr[lag] = (2 * product) / Math.max(1e-10, norm))
      const peak = corr[lag - 1]!
      if (v < 0) crossed = true
      if (lag > min && crossed && peak > v && peak >= corr[lag - 2]! && peak > 0.57) {
        highest = Math.max(peak, highest)
        peaks[count++] = lag - 1
      }
    }
    const threshold = Math.max(0.65, highest * 0.9)
    for (let i = 0; i < count; i++) {
      const lag = peaks[i]!,
        v = corr[lag]!
      if (v < threshold) continue
      const a = corr[lag - 1]!,
        b = corr[lag + 1]!
      const adjust = (b - a) / Math.max(1e-8, 2 * (2 * v - a - b))
      const hz = sr / (lag + adjust)
      if (hz < 67 || hz > 1100) continue
      // Evaluate the same fitted parabola at the fractional peak.
      const confidence = Math.min(1, v + 0.25 * (b - a) * adjust)
      return { rms, hz, midi: 69 + 12 * Math.log2(hz / 440), confidence }
    }
    return { ...silent, rms }
  }
}

export class Microphone {
  private stream?: MediaStream
  private analyser?: AnalyserNode
  private source?: MediaStreamAudioSourceNode
  private detector = new Detector()
  private frame = new Float32Array(2048)
  private floor = 0.002
  private closed = false
  private paused = false
  get available() {
    return !!this.stream?.getAudioTracks().some((a) => a.readyState === 'live')
  }
  async open(ctx: AudioContext, onEnd: () => void) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('insecure')
    const stream = await navigator.mediaDevices.getUserMedia({
      video: false,
      audio: { channelCount: 1, autoGainControl: false, noiseSuppression: true, echoCancellation: true },
    })
    if (this.closed) {
      stream.getTracks().forEach((t) => t.stop())
      return
    }
    this.stream = stream
    this.source = ctx.createMediaStreamSource(stream)
    const analyser = (this.analyser = ctx.createAnalyser())
    const size = ctx.sampleRate > 52000 ? 4096 : 2048
    analyser.fftSize = size
    this.frame = new Float32Array(size)
    this.source.connect(analyser)
    for (const a of stream.getAudioTracks()) {
      a.onended = () => {
        if (!this.closed) onEnd()
      }
      a.enabled = !this.paused
    }
  }
  read() {
    const analyser = this.analyser
    if (!analyser || this.paused) return silent
    analyser.getFloatTimeDomainData(this.frame)
    const voice = this.detector.measure(
      this.frame,
      analyser.context.sampleRate,
      Math.max(0.004, this.floor * 2.35),
    )
    if (!voice.hz) this.floor += 0.025 * (Math.min(0.011, voice.rms) - this.floor)
    return voice
  }
  pause(value: boolean) {
    this.paused = value
    this.stream?.getTracks().forEach((t) => (t.enabled = !value))
  }
  close() {
    this.closed = true
    this.stream?.getTracks().forEach((t) => t.stop())
    this.source?.disconnect()
    this.analyser?.disconnect()
    this.stream = undefined
    this.analyser = undefined
  }
}
