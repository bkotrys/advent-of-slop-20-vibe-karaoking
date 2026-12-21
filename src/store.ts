import { fromURL, getSong, type Song } from './data/songs.ts'

export type Language = 'en' | 'pl'
export type Mode = 'mic' | 'sim'
export type Performance = 'mic' | 'sim' | 'auto'
export interface RecordEntry {
  score: number
  combo: number
  played: number
  stars: number
}
export interface Settings {
  lang: Language
  mode: Mode
  favorites: string[]
  queue: string[]
  custom: Record<string, string>
  best: Record<string, RecordEntry>
  recent: string[]
  volume: number
  guide: boolean
  effects: boolean
}
const key = 'vibe-karaoke-v1'
function read(): Partial<Settings> {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}') ?? {}
  } catch {
    return {}
  }
}
const prefs = read()
if (prefs.custom && typeof prefs.custom === 'object') {
  for (const [id, title] of Object.entries(prefs.custom)) {
    if (typeof title === 'string' && /^[\w-]{11}$/.test(id)) fromURL(id, title.slice(0, 160))
  }
}
function list(ids: unknown): string[] {
  return Array.isArray(ids)
    ? [...new Set<string>(ids.filter((id) => typeof id === 'string' && getSong(id)))]
    : []
}
export const settings: Settings = {
  lang: prefs.lang === 'pl' ? 'pl' : 'en',
  mode: prefs.mode === 'sim' ? 'sim' : 'mic',
  favorites: list(prefs.favorites),
  queue: list(prefs.queue),
  recent: list(prefs.recent),
  custom: {},
  best: prefs.best && typeof prefs.best === 'object' ? prefs.best : {},
  volume: typeof prefs.volume === 'number' ? Math.max(0, Math.min(1, prefs.volume)) : 0.75,
  guide: prefs.guide !== false,
  effects: prefs.effects !== false,
}
export const tr = (en: string, pl: string) => (settings.lang === 'pl' ? pl : en)
export const formatScore = (value: number) => value.toLocaleString(tr('en-US', 'pl-PL'))
function savedTitles() {
  const custom: Record<string, string> = {}
  for (const id of [...settings.recent, ...settings.favorites, ...settings.queue]) {
    const s = getSong(id)
    if (s?.kind === 'video' && s.custom) custom[s.ids[0]!] = s.title
  }
  return custom
}
// Restore the searchable titles as soon as the songbook is constructed.
settings.custom = savedTitles()
export function save() {
  settings.custom = savedTitles()
  try {
    localStorage.setItem(key, JSON.stringify(settings))
  } catch {
    /* Private browsing can disable storage. */
  }
}
export function toggle(which: 'queue' | 'favorites', id: string) {
  const values = settings[which]
  const i = values.indexOf(id)
  if (i === -1) values.push(id)
  else values.splice(i, 1)
  save()
  return i === -1
}
export function remember(song: Song) {
  settings.recent = [song.id, ...settings.recent.filter((id) => id !== song.id)].slice(0, 30)
  settings.queue = settings.queue.filter((id) => id !== song.id)
  save()
}
export function record(song: Song, mode: Mode, score: number, combo: number, stars: number) {
  const id = mode + '-' + song.id
  const old = settings.best[id]
  const improved = !old || old.score < score
  settings.best[id] = {
    score: Math.max(score, old?.score ?? 0),
    combo: Math.max(combo, old?.combo ?? 0),
    played: (old?.played ?? 0) + 1,
    stars: Math.max(stars, old?.stars ?? 0),
  }
  save()
  return { improved, previous: old?.score ?? 0 }
}
