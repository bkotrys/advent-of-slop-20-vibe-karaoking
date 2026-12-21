import type { Edition, Style } from '../data/songs.ts'
import { pitch, scoreFor } from '../data/tunes.ts'
export type Drum = 'kick' | 'snare' | 'rim' | 'hat' | 'open' | 'crash' | 'clap' | 'bells' | 'click' | 'tom'
export type Instrument = 'piano' | 'bass' | 'pluck' | 'guitar' | 'pad' | 'brass' | 'chip' | 'guide' | 'chime'
export interface Hit {
  beat: number
  volume: number
  pan: number
  drum?: Drum
  voice?: Instrument
  key?: number
  sustain?: number
  syllable?: string
}
interface Groove {
  // Step patterns describe one bar at eighth-note resolution.
  kick: string
  snare: string
  bass: string
  chords: string
  keys: Instrument
  swing?: number
  open?: string
}
const grooves: Record<Style, Groove> = {
  swing: {
    kick: 'x...x...',
    snare: '..x...x.',
    bass: '1...5...',
    chords: '..x...x.',
    keys: 'piano',
    swing: 0.14,
  },
  disco: {
    kick: 'x.x.x.x.',
    snare: '..x...x.',
    bass: '181..585',
    chords: '.x.x..xx',
    keys: 'pluck',
    open: '.x...x..',
  },
  jazz: { kick: 'x.....', snare: '....x.', bass: '1...5.', chords: '..x..x', keys: 'piano', swing: 0.15 },
  waltz: { kick: 'x.....', snare: '....x.', bass: '1.....', chords: '..x.x.', keys: 'piano', swing: 0.075 },
  rock: {
    kick: 'x..xx..x',
    snare: '..x...x.',
    bass: '11115551',
    chords: 'x..xx.x.',
    keys: 'guitar',
    open: '......x.',
  },
  dream: { kick: 'x....x..', snare: '....x...', bass: '1.......', chords: 'x.......', keys: 'piano' },
  ska: {
    kick: 'x..xx...',
    snare: '..x...x.',
    bass: '1..35.83',
    chords: '.x.x.x.x',
    keys: 'pluck',
    swing: 0.025,
  },
  folk: { kick: 'x...x...', snare: '..x...x.', bass: '1...5...', chords: '..x...x.', keys: 'pluck' },
  ballad: { kick: 'x....x..', snare: '....x...', bass: '1.....5.', chords: 'x....x..', keys: 'piano' },
  chip: { kick: 'x...xx..', snare: '..x...x.', bass: '1.85.185', chords: 'x..x..x.', keys: 'chip' },
  brass: {
    kick: 'x...x...',
    snare: '..x...x.',
    bass: '1...5...',
    chords: '..x...x.',
    keys: 'brass',
    swing: 0.075,
  },
  soul: { kick: 'x....x', snare: '..x...', bass: '1...5.', chords: 'x..x..', keys: 'piano', swing: 0.16 },
}
const hitsAt = (pattern: string | undefined, step: number) => pattern?.[step] === 'x'
export function arrange(tune: Edition, transpose = 0): Hit[] {
  const score = scoreFor(tune)
  const { meter, style } = tune
  const root = tune.root + transpose
  const groove = grooves[style]
  const hits: Hit[] = []
  const drum = (beat: number, drum: Drum, volume: number, pan = 0) => hits.push({ beat, drum, volume, pan })
  const sound = (
    beat: number,
    voice: Instrument,
    key: number,
    sustain: number,
    volume: number,
    pan = 0,
    syllable?: string,
  ) => hits.push({ beat, voice, key, sustain, volume, pan, syllable })
  const soft = ['dream', 'ballad', 'waltz', 'soul'].includes(style)
  const rock = style === 'rock',
    disco = style === 'disco',
    chip = style === 'chip'
  const dance = disco || rock || chip
  const beats = score.length
  const first = score.notes[0]!
  for (let n = -meter; n < 0; n++) drum(n, 'click', n === -meter ? 0.8 : 0.57)
  sound(-meter, 'chime', first.midi + transpose, 0.8, 0.42)
  for (const note of score.notes) {
    const dur = note.end - note.start,
      key = note.midi + transpose
    const velocity = (note.start % meter === 0 ? 1.06 : 1) * (note.space ? 1 : 0.91)
    sound(note.start, 'guide', key, Math.max(0.15, dur - 0.06), velocity, 0, note.syllable)
    if (note.start % meter === 0 && style === 'swing') sound(note.start, 'chime', key + 12, 0.8, 0.21, 0.33)
  }
  let c = 0
  for (let tick = 0; tick < beats * 2; tick++) {
    const step = tick % (meter * 2),
      bar = Math.floor(tick / (meter * 2))
    const upbeat = step % 2 === 1,
      strong = !upbeat
    const time = tick / 2 + (upbeat ? (groove.swing ?? 0) : 0)
    while (score.chords[c + 1] && score.chords[c + 1]!.start <= tick / 2) c++
    const chord = score.chords[c]!
    const change = chord.start === tick / 2
    const fill = bar % 8 === 7 || bar === Math.floor(beats / meter) - 1
    const lift = bar % 8 >= 4 || time > beats * 0.62
    const beat = bar * meter + step / 2
    const human = 0.007 * Math.sin(beat * 13.4)
    const vol = (0.97 + 0.04 * Math.cos(beat * 4.25)) * (lift ? 1 : 0.9)
    function tone(degree: number, transposeOctave = 0) {
      return pitch(root, chord.degree + degree - 1) + transposeOctave * 12
    }
    function place(key: number, min: number) {
      while (key < min) key += 12
      while (key >= min + 12) key -= 12
      return key
    }
    const bass = place(tone(1), 32)
    if (hitsAt(groove.kick, step) || (fill && step === meter * 2 - 3))
      drum(time, 'kick', (soft ? 0.65 : 0.93) * vol)
    if (hitsAt(groove.snare, step)) {
      drum(
        time + 0.016,
        soft || style === 'jazz' || style === 'swing' ? 'rim' : 'snare',
        vol * (soft ? 0.52 : 0.83),
        -0.06,
      )
      if ((disco || style === 'ska' || rock) && lift) drum(time + 0.034, 'clap', vol * 0.5, 0.11)
    }
    if ((!soft || strong || lift) && (!fill || step < meter * 2 - 2)) {
      const open = hitsAt(groove.open, step) || (!soft && bar % 4 === 2 && step === meter * 2 - 1)
      drum(time + 0.009 + human, open ? 'open' : 'hat', vol * (upbeat ? 0.46 : 0.31) * (soft ? 0.6 : 1), 0.31)
    }
    if ((style === 'swing' || style === 'jazz') && (strong || lift))
      drum(time + 0.011, 'bells', vol * (strong ? 0.52 : 0.3), -0.37)
    if (step === 0 && ((bar % 8 === 0 && bar > 0) || (rock && bar === 0)))
      drum(time, 'crash', soft ? 0.29 : 0.52, -0.26)
    if (fill && !soft && step >= meter * 2 - 2) {
      drum(time, 'tom', 0.61, upbeat ? 0.32 : -0.24)
      if (upbeat) drum(time + 0.19, 'snare', 0.35, 0.1)
    }
    let degree = Number(groove.bass[step])
    if (change) degree = 1
    if (degree) {
      let len = 1
      while (step + len < meter * 2 && groove.bass[step + len] === '.') len++
      const key =
        degree === 8
          ? bass + 12
          : degree === 5
            ? bass > 40
              ? bass - 5
              : bass + 7
            : degree === 3
              ? bass + tone(3) - tone(1)
              : bass
      sound(
        time,
        'bass',
        key,
        Math.min((len / 2) * (dance ? 0.77 : 0.89), chord.end - time),
        vol * (upbeat ? 0.78 : 1),
      )
    }
    if (hitsAt(groove.chords, step) || (change && step !== 0 && soft)) {
      const keySet = rock
        ? [bass + 12, bass + 19, bass + 24]
        : [place(tone(1), 55), place(tone(3), 55), place(tone(5), 55)]
      if (['jazz', 'soul', 'disco'].includes(style)) keySet.push(place(tone(7), 60))
      const length = soft ? 1.56 : rock && step === 0 ? 0.85 : style === 'ska' ? 0.22 : 0.37
      keySet
        .sort((a, b) => a - b)
        .forEach((key, i) => {
          const pan = rock ? -0.45 : disco ? 0.36 : -0.27
          sound(
            time + 0.014 * i + 0.008,
            groove.keys,
            key,
            length,
            vol * (rock ? 0.71 : chip ? 0.47 : 0.78),
            pan + 0.04 * i,
          )
          if (rock) sound(time + 0.019 * i + 0.016, 'guitar', key + 0.065, length, 0.46 * vol, 0.52)
        })
    }
    if (change && (soft || lift || style === 'swing' || style === 'jazz') && !chip) {
      for (const [i, d] of [1, 3, 5].entries())
        sound(time, 'pad', place(tone(d), 57), chord.end - time, 0.55 * vol, i * 0.39 - 0.27)
    }
    if (chip || soft || (!rock && lift && upbeat)) {
      const deg = [1, 5, 3, 5, 8, 5, 3, 5][step]!
      const key = place(tone(deg), deg === 8 ? 72 : 62)
      sound(
        time + 0.012,
        chip ? 'chip' : soft ? 'piano' : 'pluck',
        key,
        chip ? 0.22 : 0.5,
        (soft ? 0.54 : chip ? 0.5 : 0.38) * vol,
        0.37,
      )
      if (chip) sound(time + 0.255, 'chip', place(tone(deg + 2), 71), 0.19, 0.25 * vol, -0.44)
    }
    if (style === 'brass' && fill && upbeat) sound(time, 'brass', place(tone(5), 65), 0.37, 0.5, 0.31)
  }
  drum(beats, 'crash', 0.5, -0.3)
  drum(beats, 'kick', 0.85)
  sound(beats, 'bass', root - 24, 1.4, 0.95)
  for (const [n, d] of [1, 5, 8, 10, 12].entries()) {
    sound(beats + n * 0.045, groove.keys, pitch(root - 12, d), meter * 0.67, 0.69, n * 0.15 - 0.3)
  }
  sound(beats + 0.225, 'chime', root + 12, 1.7, 0.64)
  return hits.sort((a, b) => a.beat - b.beat)
}
