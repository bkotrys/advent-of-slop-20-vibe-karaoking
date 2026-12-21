import type { Song } from '../data/songs.ts'
import { getSong } from '../data/songs.ts'
import { scoreFor, type Score } from '../data/tunes.ts'
import { Playback } from '../audio/playback.ts'
import { Microphone, keyName, semitones, silent, type VoiceSample } from '../audio/pitch.ts'
import {
  settings,
  save,
  formatScore,
  tr as t,
  record,
  remember,
  toggle,
  type Mode,
  type Performance,
} from '../store.ts'
import { icon, must, clock, toast } from '../ui/mark.ts'
import { Puppet } from '../ui/mascot.ts'
import { Lane } from '../ui/lane.ts'
import { Words } from '../ui/words.ts'
import {
  ready,
  markup,
  setup,
  playName,
  options,
  paused,
  micFailure,
  switches,
  fallback,
  type Options,
} from '../ui/show.ts'
import { results, challengeCard } from '../ui/results.ts'
import { inviteURL, type Invitation, type Challenge } from './invite.ts'
import { PlayerFrame } from './youtube.ts'
import { lyrics, type Caption } from './subtitles.ts'
import { Judge, chartFor, pulses, type Verdict } from './judge.ts'
import '../ui/show.css'
import '../ui/compact.css'

const lyricSheets = new Map<string, string>()
const tempos = new Map<string, number>()
const defaults = (s: Song): Options => ({ speed: 1, transpose: 0, bpm: tempos.get(s.id) ?? s.bpm, offset: 0 })
type Phase =
  'ready' | 'loading' | 'waiting' | 'playing' | 'paused' | 'mic-error' | 'unavailable' | 'finished' | 'closed'

export function startStage(app: HTMLElement, song: Song, back: () => void, requestedID?: string) {
  const index = song.kind === 'video' && requestedID ? song.ids.indexOf(requestedID) : 0
  new Show(app, song, back, defaults(song), Math.max(0, index))
}

export function startInvite(app: HTMLElement, invite: Invitation, back: () => void) {
  const { song, version, mode, points, speed, transpose, bpm } = invite
  new Show(
    app,
    song,
    back,
    { speed, transpose, bpm, offset: 0 },
    version,
    mode,
    points ? { mode, points } : undefined,
  )
}

class Show {
  private choice: Mode
  private challenge?: Challenge
  private get target() {
    return this.challenge?.mode === this.choice ? this.challenge.points : undefined
  }
  private app: HTMLElement
  private song: Song
  private back: () => void
  private prefs: Options
  private phase: Phase = 'ready'
  private abort = new AbortController()
  private animation = 0
  private mode: Performance = settings.mode
  private audio?: Playback
  private mic?: Microphone
  private player?: PlayerFrame
  private version = 0
  private ready = false
  private time = 0
  private length = 0
  private beat = 0
  private downbeat = 0
  private syncs: number[] = []
  private score?: Score
  private judge?: Judge
  private puppet: Puppet
  private lane?: Lane
  private words: Words
  private captions: Caption[] = []
  private lastGrade = -Infinity
  private lastDraw = 0
  private lastClock = ''
  private lastKey = ''
  private lastPower = 0
  private unranked = false
  private resumeAfter = false
  private nativePause = false
  private starting = false
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  private q = <T extends HTMLElement = HTMLElement>(selector: string) => must<T>(selector, this.app)
  private get videoId() {
    return this.song.kind === 'video' ? this.song.ids[this.version]! : this.song.id
  }
  private get sheet() {
    return lyricSheets.get(this.videoId) ?? ''
  }
  constructor(
    app: HTMLElement,
    song: Song,
    back: () => void,
    prefs: Options,
    version = 0,
    choice = settings.mode,
    challenge?: Challenge,
  ) {
    document.documentElement.lang = settings.lang
    this.choice = choice
    this.challenge = challenge
    this.app = app
    this.song = song
    this.back = back
    this.prefs = prefs
    this.version = version
    this.app.className = 'show'
    this.app.innerHTML = markup(song, this.sheet)
    this.puppet = new Puppet(this.app)
    this.words = new Words(this.q('.performance .words'))
    this.q('.theater').dataset.state = 'ready'
    this.q('.expand').hidden = !document.fullscreenEnabled
    this.heart()
    this.renderReady()
    const { signal } = this.abort
    this.app.addEventListener('click', this.click, { signal })
    this.app.addEventListener('input', this.change, { signal })
    this.app.addEventListener('pointerdown', this.pointer, { signal })
    document.addEventListener('keydown', this.key, { signal })
    document.addEventListener('visibilitychange', this.visibility, { signal })
    document.addEventListener(
      'fullscreenchange',
      () => (this.q('.expand').innerHTML = icon(document.fullscreenElement ? 'Minimize' : 'Maximize')),
      { signal },
    )
    window.addEventListener('pagehide', this.sleep, { signal })
    for (const dialog of app.querySelectorAll('dialog')) {
      dialog.addEventListener(
        'close',
        () => {
          if (this.resumeAfter && this.phase === 'paused') {
            this.resumeAfter = false
            void this.resume()
          }
        },
        { signal },
      )
    }
    if (song.kind === 'video') {
      this.updateLinks()
      this.player = new PlayerFrame(this.q('.frame'), this.videoId, {
        ready: () => {
          if (this.phase === 'unavailable') return
          this.ready = true
          this.title()
          this.renderReady()
        },
        state: this.state,
        error: this.error,
        blocked: () => this.waitForPlayer(),
      })
    }
    this.animation = requestAnimationFrame(this.draw)
    window.scrollTo(0, 0)
  }
  private setPhase(phase: Phase) {
    this.phase = phase
    this.q('.theater').dataset.state = phase
  }
  private title() {
    const s = this.song
    if (s.kind !== 'video' || !s.custom || !this.player?.name) return
    s.title = this.player.name.slice(0, 160)
    this.q('.now-song h1').textContent = s.title
    save()
  }
  private heart() {
    const on = settings.favorites.includes(this.song.id)
    const btn = this.q('.heart')
    btn.setAttribute('aria-pressed', String(on))
    btn.innerHTML = icon('Heart', 20, on)
  }
  private updateLinks() {
    if (this.song.kind !== 'video') return
    this.q('.switch-link').innerHTML = switches(this.song, this.videoId, !!this.sheet)
  }
  private error = (code: number) => {
    if (this.phase === 'finished' || this.phase === 'closed') return
    this.setPhase('unavailable')
    this.audio?.close()
    this.mic?.close()
    this.player?.destroy()
    this.q('.below').hidden = true
    this.q('.frame').hidden = true
    const alt = this.q('.offline')
    alt.hidden = false
    alt.innerHTML = fallback(this.song, this.videoId, code)
    this.q('.intro').innerHTML = ''
    this.q('.setup').innerHTML = ''
  }
  // The interval before the first PLAYING event can include a pre-roll.
  // Show manual controls only if the player signals that autoplay was blocked.
  private cuePlayer(restart: boolean) {
    this.setPhase('waiting')
    this.mic?.pause(true)
    this.q('.intro').innerHTML = `<div class="entrance" role="status">
      <div class="soundwave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
      <h2>${t('On standby', 'Za chwilę')}</h2>
      <p>${t('Scoring starts with the song, after any ads. If the video is paused, press Play in the player.', 'Punkty liczymy od początku piosenki, po ewentualnych reklamach. Jeśli film jest wstrzymany, uruchom go w odtwarzaczu.')}</p>
      <button class="link-button" data-do="again">${icon('X', 17)}${t('Cancel', 'Anuluj')}</button>
    </div>`
    this.player?.play(restart)
  }
  private waitForPlayer() {
    if (this.phase !== 'waiting') return
    this.q('.intro').innerHTML =
      `<div class="entrance"><h2>${t('Press play', 'Włącz film')}</h2><p>${t('Start the YouTube video to join in.', 'Naciśnij przycisk odtwarzania na filmie YouTube.')}</p><button class="chunk primary" data-do="play-video">${icon('Play', 17, true)}${t('Play video', 'Odtwórz film')}</button></div>`
  }
  private renderReady() {
    if (this.phase !== 'ready') return
    this.q('.intro').innerHTML = ready(
      this.song,
      this.song.kind === 'studio' || this.ready,
      this.choice,
      this.target,
    )
    this.q('.setup').innerHTML = setup(this.song, this.prefs, this.choice)
    this.q('.theater').dataset.mode = this.choice
  }
  private layoutOptions() {
    this.q('.options').innerHTML = options(this.song, this.prefs, !!this.judge, !!this.sheet)
  }
  private state = (value: number) => {
    if (this.phase === 'closed' || this.phase === 'unavailable' || this.phase === 'finished') return
    this.title()
    if (value === 1) {
      if (this.phase === 'waiting') {
        if (!this.judge) this.begin()
        else this.run()
      } else if (this.phase === 'paused') {
        if (document.hidden || this.app.querySelector('dialog[open]')) this.player?.pause()
        else void this.resume()
      }
    } else if (value === 2 && this.phase === 'playing' && this.time < this.length - 0.28) {
      this.nativePause = true
      this.pause()
    } else if (value === 0 && this.judge) {
      this.finish()
    }
  }
  private async start(mode: Performance) {
    if (this.phase !== 'ready' && this.phase !== 'mic-error') return
    this.mode = mode
    this.setPhase('loading')
    this.q('.theater').dataset.mode = mode
    this.q('.setup').innerHTML = ''
    this.q('.intro').innerHTML = `<div class="entrance">
   <h2>${mode === 'mic' ? t('Mic check', 'Próba głosu') : t('Get ready!', 'Przygotuj się!')}</h2>
   <p>${mode === 'mic' ? t('Allow microphone access in your browser. Your voice stays on this device.', 'Zezwól na dostęp do mikrofonu w przeglądarce. Głos zostaje na urządzeniu.') : t('Tuning the band…', 'Strojenie instrumentów…')}</p>
   <button class="link-button" data-do="again">${icon('X', 17)}${t('Cancel', 'Anuluj')}</button></div>`
    const player = this.player
    if (player?.playing) player.pause()
    try {
      if (!this.audio) this.audio = new Playback()
      const { audio } = this
      audio.synth.setVolume(settings.volume)
      audio.synth.setGuide(settings.guide, mode === 'auto')
      const awake = audio.resume()
      if (mode === 'mic') {
        this.mic = new Microphone()
        await Promise.all([awake, this.mic.open(audio.ctx, this.noMic)])
      } else await awake
      if (this.phaseChanged()) return
      if (player) {
        player.setVolume(settings.volume)
        this.cuePlayer(true)
      } else this.begin()
    } catch (error) {
      if (this.phaseChanged()) return
      if (mode === 'mic') this.noMic()
      else {
        console.error(error)
        this.again()
        toast(t('Audio could not start. Try again.', 'Nie udało się włączyć dźwięku. Spróbuj ponownie.'))
      }
    }
  }
  private phaseChanged() {
    return this.phase !== 'loading'
  }
  private noMic = () => {
    if (['finished', 'closed', 'unavailable'].includes(this.phase)) return
    this.setPhase('mic-error')
    this.mic?.close()
    this.player?.pause()
    this.audio?.close()
    this.audio = undefined
    this.judge = undefined
    this.downbeat = 0
    this.syncs = []
    this.unranked = false
    this.lastKey = ''
    this.q('.verdict').textContent = ''
    this.lastGrade = -Infinity
    this.lastClock = ''
    this.words.reset()
    this.q('.below').hidden = true
    this.q('.intro').innerHTML = micFailure()
  }
  private begin() {
    const { song, prefs, mode } = this
    if (song.kind === 'video') {
      const length = this.player?.duration || song.seconds
      if (!length || !Number.isFinite(length)) {
        window.setTimeout(() => {
          if (this.phase === 'waiting' && this.player?.playing) this.begin()
        }, 250)
        return
      }
      this.length = length
      this.beat = 60 / prefs.bpm
      this.time = this.player?.position ?? 0
      this.captions = lyrics(this.sheet, length)
      this.judge = new Judge(mode, pulses(length, this.beat), true, this.verdict)
    } else {
      this.score = scoreFor(song)
      this.beat = 60 / (song.bpm * prefs.speed)
      this.length = (this.score.length + song.meter) * this.beat
      this.time = -song.meter * this.beat
      this.judge = new Judge(mode, chartFor(this.score, this.beat, prefs.transpose), false, this.verdict)
      this.audio!.start(song, prefs.speed, prefs.transpose)
    }
    if (mode !== 'auto') remember(song)
    this.q('.below').hidden = false
    this.q('.mode-label').innerHTML =
      this.target && mode !== 'auto'
        ? icon('Trophy', 18) + t('Target ', 'Cel ') + formatScore(this.target)
        : (mode === 'mic' ? icon('Mic', 18) : icon('Gamepad2', 19)) + playName(mode)
    this.q('.words').hidden = song.kind === 'video' && !this.captions.length
    this.q('.theater').classList.toggle('has-words', this.captions.length > 0)
    this.updateDeck()
    this.lane?.destroy()
    this.lane = new Lane(
      this.q<HTMLCanvasElement>('.lane'),
      this.score ? this.score.low + prefs.transpose : 0,
      this.score ? this.score.high + prefs.transpose : 0,
    )
    this.run()
  }
  private run() {
    this.setPhase('playing')
    this.q('.intro').innerHTML = ''
    this.pauseButton(false)
    this.updateScore()
    if (document.hidden || this.app.querySelector('dialog[open]')) {
      this.resumeAfter = !document.hidden
      this.pause()
    } else this.mic?.pause(false)
  }
  private updateDeck() {
    const guide = this.app.querySelector('.guide')
    guide?.setAttribute('aria-pressed', String(settings.guide))
    const bpm = this.app.querySelector('.sync b')
    if (bpm) bpm.textContent = String(this.prefs.bpm)
  }
  private pauseButton(paused: boolean) {
    const btn = this.q('.pause')
    btn.innerHTML = icon(paused ? 'Play' : 'Pause', 20, true)
    const label = paused ? t('Resume', 'Graj dalej') : t('Pause', 'Pauza')
    btn.setAttribute('aria-label', label)
    btn.title = label
  }
  private pause() {
    if (this.phase !== 'playing') return
    this.setPhase('paused')
    this.pauseButton(true)
    if (this.player && !this.nativePause) this.player.pause()
    this.nativePause = false
    this.mic?.pause(true)
    this.audio?.pause()
    this.q('.intro').innerHTML = paused(this.mode)
  }
  private async resume() {
    if (this.phase !== 'paused' || this.starting) return
    this.starting = true
    try {
      await this.audio?.resume()
      if (this.phase !== 'paused') return
      if (this.player && !this.player.playing) {
        this.cuePlayer(false)
      } else this.run()
    } finally {
      this.starting = false
    }
  }
  private visibility = () => {
    if (document.hidden) {
      this.resumeAfter = false
      this.pause()
    }
  }
  private sleep = () => {
    if (this.mic?.available) this.noMic()
    else this.pause()
  }
  private draw = (stamp: number) => {
    if (this.phase === 'closed') return
    this.animation = requestAnimationFrame(this.draw)
    if (this.phase !== 'playing' || !this.judge) {
      if ((stamp - this.lastDraw > 36 && !this.reduced) || this.lastDraw === 0) {
        this.lastDraw = stamp
        this.puppet.animate(stamp / 760, 0.48 + 0.32 * Math.sin(stamp / 230), 0.64)
      }
      return
    }
    const { player, audio, beat, length, score, judge } = this
    if (player && !player.playing) return
    const time = score ? audio!.time() : player!.position
    if (player && Math.abs(time - this.time) > 1.3 && stamp - this.lastDraw < 1100) {
      // Rehearsals can be scrubbed in either direction. A seek starts a
      // fresh, unranked run so rewinding cannot inflate a personal best.
      this.time = time
      this.unranked = true
      const down = Math.max(beat * 4, this.downbeat)
      this.judge = new Judge(this.mode, pulses(length, beat, down, time), true, this.verdict)
      this.updateScore()
      this.q('.mode-label').textContent = t('Practice', 'Próba')
      this.lastGrade = -Infinity
      this.q('.verdict').textContent = ''
      this.lastDraw = stamp
      return
    }
    this.time = time
    const voice = this.mic?.read() ?? silent
    judge.step(time, voice)
    if (score && time >= length) {
      this.finish()
      return
    }
    if (stamp - this.lastDraw < 14) return
    this.lastDraw = stamp
    const at = (time - this.downbeat) / beat
    const musicalPos = time / beat
    const prev = judge.targets[Math.max(0, judge.index - 1)]
    const target = this.mode === 'mic' ? judge.next : prev
    const active = target && time >= target.time - 0.02 && time < target.until && target.grade !== 'miss'
    const hit = Math.max(0, 1 - (time - this.lastGrade) * 3.1)
    const output =
      this.mode === 'mic'
        ? Math.min(1, Math.sqrt(voice.rms) * 3.7)
        : active
          ? 0.57 + 0.26 * Math.cos(at * 5)
          : hit * 0.8
    this.lastPower += (Math.max(output, 0.1) - this.lastPower) * 0.39
    this.puppet.animate(at, this.lastPower, Math.min(1, 0.27 + judge.combo * 0.05 + hit * 0.3))
    if (this.mode === 'mic') this.vocal(voice)
    this.lane?.draw(time, judge, beat, voice, this.downbeat)
    if (score) this.words.tune(score, musicalPos)
    else if (this.captions.length) this.words.video(this.captions, time - this.prefs.offset / 10, length)
    const left = score
      ? Math.ceil(-musicalPos)
      : Math.min(4, Math.ceil(((judge.next?.time ?? time) - time) / beat))
    const text =
      left > 0 && judge.index === 0
        ? String(Math.min(left, this.song.kind === 'studio' ? this.song.meter : 4))
        : ''
    if (this.q('.counter').textContent !== text) this.q('.counter').textContent = text
    this.q('.progressbar span').style.transform = `scaleX(${Math.max(0, Math.min(1, time / length))})`
    const label = clock(time) + ' / ' + clock(length)
    if (label !== this.lastClock) {
      this.lastClock = label
      this.q('time').textContent = label
    }
    if (!this.reduced) this.q('.tap').style.setProperty('--beat', String((1 - (((at % 1) + 1) % 1)) ** 5))
  }
  private vocal(voice: VoiceSample) {
    const b = this.q('.voice b')
    const high = this.judge?.next?.midi
    const off = high ? semitones(voice.midi, high) : 0
    const key = !voice.hz
      ? t('Sing!', 'Śpiewaj!')
      : keyName(voice.midi) +
        (off > 1.3 ? t(' · Lower', ' · Niżej') : off < -1.3 ? t(' · Higher', ' · Wyżej') : '')
    if (key !== this.lastKey) {
      this.lastKey = key
      b.textContent = key
    }
    const value = Math.min(1, Math.sqrt(voice.rms) * 3.3)
    this.q('.peak').style.setProperty('--power', String(value))
    this.q('.voice').classList.toggle('voiced', !!voice.hz)
  }
  private verdict = (hit: Verdict) => {
    const { grade, delta } = hit
    if (grade === 'idle') return
    const combo = this.judge!.combo
    this.lastGrade = this.time
    this.updateScore()
    const bad = grade === 'miss' || grade === 'stray'
    const label = {
      perfect: t('Perfect!', 'Idealnie!'),
      great: t('Great!', 'Super!'),
      good: t('Nice!', 'Nieźle!'),
      miss: this.mode === 'mic' ? t('Keep singing!', 'Śpiewaj dalej!') : t('Miss', 'Pudło'),
      stray: t('Too soon', 'Za wcześnie'),
    }[grade]
    const detail =
      this.mode === 'sim' && grade === 'good'
        ? delta > 0
          ? t('Late', 'Za późno')
          : t('Early', 'Za wcześnie')
        : label
    const pop = this.q('.verdict')
    pop.textContent = combo > 0 && combo % 10 === 0 ? combo + t(' in a row!', ' z rzędu!') : detail
    pop.dataset.result = grade
    if (!this.reduced) {
      pop.getAnimations().forEach((a) => a.cancel())
      pop.animate(
        [
          { opacity: 0, transform: 'translateY(7px) scale(.8) rotate(-5deg)' },
          { opacity: 1, transform: 'translateY(0) scale(1.05) rotate(-5deg)', offset: 0.18 },
          { opacity: 1, transform: 'translateY(-3px) rotate(-5deg)', offset: 0.71 },
          { opacity: 0, transform: 'translateY(-13px) rotate(-5deg)' },
        ],
        { duration: 570, fill: 'forwards' },
      )
    }
    this.lane?.hit(this.time, bad)
    if (!bad && settings.effects && (this.mode === 'sim' || combo % 10 === 0))
      this.audio?.synth.feedback(combo)
    if (!bad && !this.reduced && (grade === 'perfect' || combo % 10 === 0))
      this.burst(combo % 10 === 0 ? 19 : 5)
  }
  private burst(count: number) {
    const area = this.q('.flash')
    const colors = ['#ff765e', '#ffca26', '#81e0bb', '#ffe6ab', '#d6a1ff']
    for (let i = 0; i < count; i++) {
      const p = document.createElement('i')
      p.style.backgroundColor = colors[i % colors.length]!
      area.append(p)
      const dir = Math.random() > 0.5 ? 1 : -1
      const x = (30 + Math.random() * 160) * dir
      const y = 30 + Math.random() * 120
      const r = dir * (210 + Math.random() * 540)
      const motion = p.animate(
        Array.from({ length: 13 }, (_, i) => {
          const u = i / 12
          return {
            opacity: Math.min(1, 3 - 3 * u),
            transform: `translate(${x * (0.42 + 0.85 * u)}px,${-4 * u * (1 - u) * y + u * u * 80}px) rotate(${r * u}deg)`,
          }
        }),
        { duration: 620 + Math.random() * 450 },
      )
      motion.onfinish = () => p.remove()
    }
  }
  private updateScore() {
    const judge = this.judge!
    this.q('.points b').textContent = String(judge.score).padStart(5, '0')
    this.q('.combo b').textContent = '×' + judge.combo
    this.q('.stars').setAttribute('aria-label', t('Stars', 'Gwiazdki') + ' ' + judge.stars + '/5')
    this.app.querySelectorAll('.stars svg').forEach((el, i) => el.classList.toggle('lit', i < judge.stars))
  }
  private tap() {
    if (this.phase !== 'playing' || this.mode !== 'sim' || (this.player && !this.player.playing)) return
    const now = this.player?.position ?? this.audio!.time()
    this.judge?.tap(now)
    const btn = this.q('.tap')
    if (!this.reduced)
      btn.animate(
        [
          { transform: 'translateY(4px)', boxShadow: '0 0 #171212', background: '#80eaba' },
          { transform: 'translateY(0)' },
        ],
        { duration: 134 },
      )
  }
  private sync() {
    if (!this.player || this.phase !== 'playing') return
    const time = this.player.position
    const gap = time - (this.syncs.at(-1) ?? -Infinity)
    if (gap > 1.18) this.syncs = []
    if (gap < 0.262) return
    this.syncs.push(time)
    if (this.syncs.length > 5) this.syncs.shift()
    if (this.syncs.length > 1) {
      const average = (time - this.syncs[0]!) / (this.syncs.length - 1)
      this.prefs.bpm = Math.max(55, Math.min(205, Math.round(60 / average)))
      this.beat = 60 / this.prefs.bpm
      tempos.set(this.song.id, this.prefs.bpm)
    }
    this.downbeat = time
    this.judge?.sync(this.length, this.beat, time, time + this.beat * 0.5)
    this.updateDeck()
    const b = this.q('.sync b')
    b.textContent = this.syncs.length < 4 ? this.syncs.length + '/4' : this.prefs.bpm + ' ✓'
  }
  private finish() {
    if (!this.judge || this.phase === 'closed' || this.phase === 'finished') return
    const { judge, song, mode } = this
    this.setPhase('finished')
    this.audio?.stopMusic()
    this.player?.destroy()
    this.mic?.close()
    this.lane?.destroy()
    this.q('.below').hidden = true
    this.q('.setup').innerHTML = ''
    this.q('.words').hidden = true
    const result =
      mode === 'auto' || this.unranked ? null : record(song, mode, judge.score, judge.best, judge.stars)
    const next = getSong(settings.queue[0] ?? '')
    this.q('.intro').innerHTML = results(judge, next, result, this.target)
    if (settings.effects) this.audio?.synth.finale(song.kind === 'studio' ? song.root : 60, judge.stars)
    if (!this.reduced) this.burst(54)
  }
  private adjust(action: string) {
    const delta = action.endsWith('+') ? 1 : -1
    const p = this.prefs
    switch (action.slice(0, -1)) {
      case 'bpm':
        p.bpm = Math.max(55, Math.min(205, p.bpm + delta))
        this.beat = 60 / p.bpm
        tempos.set(this.song.id, p.bpm)
        if (this.judge) {
          this.downbeat = this.time
          this.judge.sync(this.length, this.beat, this.time + this.beat, this.time)
          this.updateDeck()
        }
        break
      case 'key':
        p.transpose = Math.max(-5, Math.min(5, p.transpose + delta))
        break
      case 'speed':
        p.speed = Math.round(Math.max(0.7, Math.min(1.3, p.speed + delta / 10)) * 10) / 10
        break
      case 'offset':
        p.offset = Math.max(-300, Math.min(300, p.offset + delta * 5))
        break
    }
    if (this.phase === 'ready') this.q('.setup').innerHTML = setup(this.song, p, this.choice)
    if (this.q<HTMLDialogElement>('.options').open) this.layoutOptions()
  }
  private openDialog(selector: string) {
    this.resumeAfter = this.phase === 'playing'
    if (this.resumeAfter) this.pause()
    if (selector === '.options') this.layoutOptions()
    if (selector === '.captions') this.q<HTMLTextAreaElement>('.captions textarea').value = this.sheet
    this.q<HTMLDialogElement>(selector).showModal()
  }
  private async copyInvite() {
    const input = this.q<HTMLInputElement>('.invite-url')
    const button = this.q('.challenge [data-do="copy"]')
    const feedback = this.q('.challenge .copy-feedback')
    try {
      await navigator.clipboard.writeText(input.value)
      button.innerHTML = icon('Check', 18) + t('Copied!', 'Skopiowano!')
    } catch {
      input.focus()
      input.select()
      feedback.textContent = t(
        'Select Copy on the highlighted link.',
        'Wybierz „Kopiuj” na zaznaczonym linku.',
      )
    }
  }
  private change = (e: Event) => {
    const node = e.target
    if (!(node instanceof HTMLInputElement) || node.dataset.input !== 'volume') return
    settings.volume = Number(node.value) / 100
    this.audio?.synth.setVolume(settings.volume)
    this.player?.setVolume(settings.volume)
    this.q<HTMLInputElement>('.vol-menu input').value = node.value
    this.q('.volume-toggle').innerHTML = icon(settings.volume ? 'Volume2' : 'VolumeX')
    save()
  }
  private pointer = (e: PointerEvent) => {
    if (!(e.target instanceof Element)) return
    if (e.target.closest('[data-do="tap"]') && e.button === 0 && e.isPrimary) {
      this.tap()
      e.preventDefault()
    }
    if (!e.target.closest('.vol-menu,.volume-toggle')) this.q('.vol-menu').hidden = true
  }
  private click = (e: MouseEvent) => {
    const action =
      e.target instanceof Element ? e.target.closest<HTMLButtonElement>('[data-do]')?.dataset.do : undefined
    if (!action) return
    if (/^(speed|key|bpm|offset)[+-]$/.test(action)) {
      const keyboard = e.detail === 0
      this.adjust(action)
      if (keyboard)
        this.app
          .querySelector<HTMLButtonElement>(
            `.options[open] [data-do="${action}"],.theater:not(:has(dialog[open])) .setup [data-do="${action}"]`,
          )
          ?.focus()
      return
    }
    switch (action) {
      case 'challenge': {
        if (this.phase !== 'finished' || !this.judge?.score || this.mode === 'auto' || this.unranked) return
        const url = inviteURL(location.href, {
          song: this.song,
          mode: this.mode,
          points: this.judge.score,
          version: this.version,
          ...this.prefs,
        })
        this.q('.challenge').innerHTML = challengeCard(url, this.song, this.judge.score)
        this.openDialog('.challenge')
        break
      }
      case 'copy':
        void this.copyInvite()
        break
      case 'pass':
        if (this.judge?.score && this.mode !== 'auto') {
          this.challenge = { mode: this.mode, points: this.judge.score }
          this.again()
        }
        break
      case 'back':
        this.leave()
        break
      case 'mic':
      case 'sim':
        this.choice = settings.mode = action
        save()
        this.renderReady()
        break
      case 'start':
        void this.start(this.choice)
        break
      case 'simulate':
        this.choice = settings.mode = 'sim'
        save()
        void this.start('sim')
        break
      case 'auto':
        void this.start('auto')
        break
      case 'retry':
      case 'again':
        this.again()
        break
      case 'favorite':
        toggle('favorites', this.song.id)
        this.heart()
        break
      case 'guide':
      case 'effects':
        settings[action] = !settings[action]
        save()
        this.updateDeck()
        this.audio?.synth.setGuide(settings.guide, this.mode === 'auto')
        if (this.q<HTMLDialogElement>('.options').open) this.layoutOptions()
        break
      case 'play-video':
        this.player?.play()
        break
      case 'pause':
        this.phase === 'paused' ? void this.resume() : this.pause()
        break
      case 'resume':
        void this.resume()
        break
      case 'settings':
        this.openDialog('.options')
        break
      case 'lyrics':
        this.openDialog('.captions')
        break
      case 'text': {
        const text = this.q<HTMLTextAreaElement>('.captions textarea').value.trim()
        if (text) lyricSheets.set(this.videoId, text)
        else lyricSheets.delete(this.videoId)
        this.captions = lyrics(text, this.length)
        this.q('.words').hidden = !this.captions.length
        this.q('.theater').classList.toggle('has-words', this.captions.length > 0)
        this.words.reset()
        this.updateLinks()
        this.q<HTMLDialogElement>('.captions').close()
        break
      }
      case 'dismiss':
        this.q<HTMLDialogElement>('dialog[open]').close()
        break
      case 'volume':
        this.q('.vol-menu').hidden = !this.q('.vol-menu').hidden
        break
      case 'sync':
        this.sync()
        break
      case 'expand':
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
        else
          void this.app
            .requestFullscreen()
            .catch(() => toast(t('Full screen unavailable', 'Pełny ekran niedostępny')))
        break
      case 'next':
        this.again(getSong(settings.queue[0] ?? ''))
        break
      case 'studio':
        this.again(getSong('jingle'))
        break
      case 'tap':
        if (!e.detail) this.tap()
        break
      case 'version':
        if (this.song.kind === 'video') this.again(this.song, (this.version + 1) % this.song.ids.length)
        break
    }
    if (e.detail && e.target instanceof Element) e.target.closest('button')?.blur()
  }
  private key = (e: KeyboardEvent) => {
    if (this.app.querySelector('dialog[open]') || e.metaKey || e.altKey || e.ctrlKey) return
    if (e.key === 'Escape') {
      if (!this.q('.vol-menu').hidden) {
        this.q('.vol-menu').hidden = true
        return
      }
      if (this.phase === 'playing') this.pause()
      else this.leave()
    }
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLButtonElement ||
      e.target instanceof HTMLTextAreaElement
    )
      return
    const space = e.code === 'Space'
    if (!space && e.key !== 'Enter' && e.key.toLowerCase() !== 'p') return
    e.preventDefault()
    if (e.repeat) return
    if (
      this.phase === 'ready' &&
      this.choice === 'sim' &&
      (space || e.key === 'Enter') &&
      (this.ready || this.song.kind === 'studio')
    ) {
      void this.start('sim')
      return
    }
    if (this.phase === 'paused') {
      void this.resume()
      return
    }
    if (this.phase !== 'playing') return
    if (space && this.mode === 'sim') this.tap()
    else this.pause()
  }
  private again(song = this.song, version = this.version) {
    const same = song.id === this.song.id
    this.destroy()
    new Show(
      this.app,
      song,
      this.back,
      same ? this.prefs : defaults(song),
      same ? version : 0,
      same ? this.choice : settings.mode,
      same && version === this.version ? this.challenge : undefined,
    )
  }
  private leave() {
    this.destroy()
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    this.back()
  }
  private destroy() {
    this.phase = 'closed'
    cancelAnimationFrame(this.animation)
    this.abort.abort()
    this.player?.destroy()
    this.mic?.close()
    this.lane?.destroy()
    this.audio?.close()
  }
}
