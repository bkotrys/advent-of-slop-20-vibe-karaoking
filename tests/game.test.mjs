import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Detector, semitones, silent } from '../src/audio/pitch.ts'
import { hz } from '../src/audio/synth.ts'
import { chartFor, Judge, pulses } from '../src/game/judge.ts'
import { fromURL, getSong, originals, youtube } from '../src/data/songs.ts'
import { inviteURL, readInvite } from '../src/game/invite.ts'
import { scoreFor } from '../src/data/tunes.ts'

const vocal = (midi) => ({ midi, hz: hz(midi), rms: 0.15, confidence: 1 })
test('pitch detection keeps the fundamental in the presence of harmonics and rejects noise', () => {
  const detector = new Detector()
  let seed = 127
  const random = () => {
    seed = Math.imul(seed, 48271) >>> 0
    return seed / 2147483648 - 1
  }
  for (const rate of [44100, 48000, 96000]) {
    const n = rate === 96000 ? 4096 : 2048
    assert.equal(detector.measure(new Float32Array(n), rate).hz, 0)
    assert.equal(
      detector.measure(
        Float32Array.from({ length: n }, () => random() * 0.2),
        rate,
      ).hz,
      0,
    )
    for (const key of [37, 43, 50, 53, 60, 67, 69, 76, 80, 84]) {
      const samples = Float32Array.from({ length: n }, (_, i) => {
        const phase = (i * Math.PI * 2 * hz(key)) / rate
        return (
          0.29 * Math.sin(phase) +
          0.19 * Math.sin(phase * 2) +
          0.066 * Math.cos(phase * 3) +
          0.018 * random() +
          0.01
        )
      })
      const p = detector.measure(samples, rate)
      assert.ok(Math.abs(p.midi - key) < 0.15, JSON.stringify({ p, key, rate }))
      assert.ok(p.confidence > 0.94)
    }
  }
  assert.equal(semitones(44, 68), 0)
  assert.equal(semitones(83, 60), -1)
})
test('simulator matches one dot per tap at either speed, autoplay cannot miss', () => {
  for (const tune of originals) {
    for (const factor of [0.7, 1.3]) {
      const b = 60 / (tune.bpm * factor),
        chart = scoreFor(tune)
      const sim = new Judge('sim', chartFor(chart, b, 0), false)
      const auto = new Judge('auto', chartFor(chart, b, 0), false)
      for (const [i, n] of chart.notes.entries()) {
        const at = n.start * b + (i % 2 ? 0.025 : -0.03)
        sim.step(at)
        sim.tap(at)
        sim.tap(at + 0.001)
        auto.step(n.start * b)
      }
      for (const j of [sim, auto]) {
        assert.equal(j.hits, chart.notes.length)
        assert.equal(j.score, 10000)
        assert.equal(j.best, j.hits)
        assert.equal(j.stars, 5)
      }
    }
  }
})
test('mistiming and mashing break the streak', () => {
  const judge = new Judge('sim', pulses(8, 0.5, 0), false)
  judge.tap(-0.7)
  assert.equal(judge.index, 0)
  judge.tap(0.02)
  judge.tap(0.58)
  judge.tap(1.13)
  assert.equal(judge.counts.perfect, 1)
  assert.equal(judge.counts.great, 1)
  assert.equal(judge.counts.good, 1)
  assert.equal(judge.best, 3)
  judge.tap(1.25)
  assert.equal(judge.combo, 0)
  assert.equal(judge.counts.stray, 1)
  judge.step(10)
  assert.equal(judge.counts.miss, 13)
  assert.ok(judge.score < 1600)
})
test('mic scores syllable duration in any octave, without rewarding silence or distant notes', () => {
  for (const shift of [0, -12, 12, 5, null]) {
    const targets = chartFor(scoreFor(originals[0]), 0.41, 3)
    const judge = new Judge('mic', targets, false)
    for (let now = -1; now < targets.at(-1).until + 1; now += 0.016) {
      const key = judge.next?.midi ?? 0
      judge.step(now, shift == null ? silent : vocal(key + shift))
    }
    assert.equal(judge.score, shift === null || shift === 5 ? 0 : 10000)
    assert.equal(judge.index, targets.length)
  }
})
test('YouTube voice mode rewards singing, leaves rests alone, and ignores time jumps', () => {
  const judge = new Judge('mic', pulses(10, 0.5, 0), true)
  for (let tick = 0; tick < 670; tick++) judge.step(tick / 60, tick < 180 ? silent : vocal(64))
  assert.ok(judge.counts.idle > 0)
  assert.ok(judge.hits >= 13)
  assert.equal(judge.score, 10000)
  const skipped = new Judge('mic', pulses(12, 0.5, 0), true)
  skipped.step(14, vocal(60))
  assert.equal(skipped.score, 0)
  assert.deepEqual(pulses(12, 0), [])
  assert.deepEqual(pulses(Infinity, 0.6), [])
})
test('sync keeps judged beats and replaces only the future pulse', () => {
  const judge = new Judge('sim', pulses(12, 0.5, 0), true)
  judge.tap(0)
  judge.tap(0.5)
  judge.sync(12, 0.7, 1.1, 1.6)
  assert.equal(judge.index, 2)
  assert.equal(judge.combo, 2)
  assert.equal(judge.next.time, 1.8)
  judge.tap(1.8)
  assert.equal(judge.combo, 3)
})
test('a challenge shares just the selected song, settings and target, even on a subpath', () => {
  const song = getSong('cat')
  const base = 'https://example.org/advent/?q=private#previous'
  const invite = { song, version: 0, mode: 'mic', points: 8790, speed: 0.7, transpose: -4, bpm: song.bpm }
  const link = inviteURL(base, { ...invite, lyrics: 'private', offset: 45 })
  assert.equal(link, 'https://example.org/advent/#play=cat&mode=mic&score=8790&speed=70&key=-4')
  assert.deepEqual(readInvite(new URL(link).hash), invite)
  assert.equal(readInvite('#play=cat').mode, 'sim')
  assert.equal(readInvite('#play=tree&mode=mic&score=10000').points, 10000)
})
test('links preserve the exact YouTube version and pulse including user-supplied videos', () => {
  for (const song of [youtube.find((s) => s.ids.length > 1), fromURL('x7L4M3kP_Aa', 'My private title')]) {
    const version = song.ids.length - 1
    const invite = { song, version, mode: 'sim', points: 4500, speed: 1, transpose: 0, bpm: 144 }
    const link = inviteURL('https://example.org/', invite)
    assert.equal(link, 'https://example.org/#play=yt-' + song.ids[version] + '&mode=sim&score=4500&bpm=144')
    assert.deepEqual(readInvite(new URL(link).hash), invite)
  }
})
test('invalid game links and out of range values fall back safely', () => {
  for (const hash of [
    '',
    '#x=foo',
    '#play=spotify',
    '#play=yt-abc',
    '#play=yt-%3Cscript%3E',
    '#+',
    '#play=cat' + 'a'.repeat(200),
  ])
    assert.equal(readInvite(hash), undefined)
  const song = getSong('twinkle')
  assert.deepEqual(readInvite('#play=twinkle&mode=auto&score=10001&bpm=0&speed=99&key=7'), {
    song,
    version: 0,
    mode: 'sim',
    points: undefined,
    speed: 1,
    transpose: 0,
    bpm: song.bpm,
  })
})
