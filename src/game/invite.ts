import type { Mode } from '../store.ts'
import { getSong, fromURL, type Song } from '../data/songs.ts'

export interface Challenge {
  mode: Mode
  points: number
}
export interface Invitation {
  song: Song
  version: number
  mode: Mode
  points?: number
  speed: number
  transpose: number
  bpm: number
}

// Friends compare scores on the honor system. No account, voice recording,
// lyric data or other device settings are included in the URL fragment.
export function inviteURL(base: string, invite: Invitation) {
  const { song, version, mode, points, speed, transpose, bpm } = invite
  const url = new URL(base)
  url.search = ''
  const id = song.kind === 'video' ? 'yt-' + song.ids[version] : song.id
  const params = new URLSearchParams({ play: id, mode })
  if (points !== undefined) params.set('score', String(points))
  if (song.kind === 'studio') {
    if (speed !== 1) params.set('speed', String(Math.round(speed * 100)))
    if (transpose !== 0) params.set('key', String(transpose))
  } else if (bpm !== song.bpm) params.set('bpm', String(bpm))
  url.hash = params.toString()
  return url.href
}
export function readInvite(hash: string): Invitation | undefined {
  if (!hash.startsWith('#play=') || hash.length > 200) return
  const params = new URLSearchParams(hash.slice(1))
  const id = params.get('play') ?? ''
  const video = /^yt-([\w-]{11})$/.exec(id)?.[1]
  const song = video ? fromURL(video) : getSong(id)
  if (!song) return
  const version = video && song.kind === 'video' ? song.ids.indexOf(video) : 0
  const mode = params.get('mode') === 'mic' ? 'mic' : 'sim'
  function integer(key: string, min: number, max: number, fallback: number) {
    const value = params.get(key)
    if (value === null || !/^-?\d+$/.test(value)) return fallback
    const n = Number(value)
    return n >= min && n <= max ? n : fallback
  }
  const speed = integer('speed', 70, 130, 100)
  const points = integer('score', 1, 10000, 0) || undefined
  return {
    song,
    version,
    mode,
    points,
    transpose: integer('key', -5, 5, 0),
    bpm: integer('bpm', 55, 205, song.bpm),
    speed: speed % 10 === 0 ? speed / 100 : 1,
  }
}
