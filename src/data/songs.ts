import { videos } from './videos.ts'

export type Style =
  | 'swing'
  | 'disco'
  | 'jazz'
  | 'waltz'
  | 'rock'
  | 'dream'
  | 'ska'
  | 'folk'
  | 'ballad'
  | 'chip'
  | 'brass'
  | 'soul'
export type TuneID =
  | 'jingle'
  | 'cat'
  | 'wish'
  | 'birthday'
  | 'pizza'
  | 'twinkle'
  | 'pierogi'
  | 'betlejem'
  | 'auld'
  | 'wifi'
  | 'stolat'
  | 'tree'
export type Genre = 'p' | 'r' | 'c' | 'l'
interface Base {
  id: string
  title: string
  artist: string
  bpm: number
  art: number
  genre: Genre
}
export interface Edition extends Base {
  kind: 'studio'
  id: TuneID
  style: Style
  meter: 3 | 4
  root: number
  polish?: boolean
}
export interface Video extends Base {
  kind: 'video'
  ids: string[]
  seconds: number
  custom?: boolean
}
export type Song = Edition | Video

function track(
  id: TuneID,
  title: string,
  artist: string,
  bpm: number,
  art: number,
  style: Style,
  genre: Genre,
  root: number,
  meter: 3 | 4 = 4,
  polish = false,
): Edition {
  return { id, title, artist, bpm, art, style, genre, root, meter, polish, kind: 'studio' }
}
export const originals: Edition[] = [
  track('jingle', 'Jingle Bells', 'The Jingle Cats', 126, 0, 'swing', 'c', 60),
  track('cat', 'Cat on the Mic', 'DJ Meow', 114, 1, 'disco', 'p', 57),
  track('wish', 'We Wish You a Merry Christmas', 'Snow Day Trio', 122, 2, 'jazz', 'c', 58, 3),
  track('birthday', 'Happy Birthday', 'The Party Pups', 104, 3, 'waltz', 'p', 60, 3),
  track('pizza', 'Midnight Pizza', 'Pepperoni Riot', 136, 4, 'rock', 'r', 55),
  track('twinkle', 'Twinkle Twinkle Little Star', 'Moonbeam FM', 90, 5, 'dream', 'p', 60),
  track('pierogi', 'Pierogi Power', 'DJ Ciasto', 136, 6, 'ska', 'l', 59, 4, true),
  track('betlejem', 'Przybieżeli do Betlejem', 'Śnieżna Kapela', 128, 7, 'folk', 'c', 58, 4, true),
  track('auld', 'Auld Lang Syne', 'Midnight Club', 102, 8, 'ballad', 'p', 60),
  track('wifi', 'Ode to Wi-Fi', 'Ludwig van Modem', 116, 9, 'chip', 'p', 62),
  track('stolat', 'Sto lat', 'Orkiestra Podwórkowa', 112, 10, 'brass', 'l', 60, 4, true),
  track('tree', 'O Christmas Tree', 'The Evergreen Five', 115, 11, 'soul', 'c', 58, 3),
]
const featuredArt: Record<string, number> = {
  Flowers: 12,
  'Dancing Queen': 13,
  'Last Christmas': 14,
  'Bohemian Rhapsody': 15,
  Espresso: 16,
  'Blinding Lights': 17,
  'Mr. Brightside': 18,
  'APT.': 19,
  'Die With A Smile': 20,
  'Never Gonna Give You Up': 21,
  Małgośka: 22,
  'Rolling in the Deep': 23,
  'Ale jazz!': 13,
  'Miłość w Zakopanem': 14,
  Golden: 20,
}
const artByGenre = {
  r: [18, 15, 21, 23, 17, 22],
  c: [14, 8, 7, 0, 2, 11],
  p: [22, 16, 19, 17, 12, 23, 21, 13, 20, 15, 18],
  l: [23, 13, 20, 10, 12, 21, 22, 18, 16, 17],
}
export const youtube: Video[] = videos.map(([genre, title, artist, bpm, seconds, ids], i) => {
  const pool = artByGenre[genre]
  return {
    id: 'yt-' + ids[0],
    genre,
    title,
    artist,
    bpm,
    art: featuredArt[title] ?? pool[i % pool.length]!,
    ids,
    seconds,
    kind: 'video',
  }
})
export const allSongs: Song[] = [...originals, ...youtube]
const catalog = new Map(allSongs.map((s) => [s.id, s]))
const byID = new Map(youtube.flatMap((s) => s.ids.map((id) => [id, s] as const)))
export function getSong(id: string) {
  return catalog.get(id)
}
export function fromURL(id: string, title?: string) {
  const saved = byID.get(id)
  if (saved) return saved
  const video: Video = {
    id: 'yt-' + id,
    ids: [id],
    genre: 'p',
    title: title || 'YouTube • ' + id,
    artist: 'YouTube',
    bpm: 110,
    art: 23,
    seconds: 0,
    kind: 'video',
    custom: true,
  }
  byID.set(id, video)
  catalog.set(video.id, video)
  return video
}

export function videoId(query: string): string | undefined {
  const source = query.trim()
  if (/^[A-Za-z0-9_-]{11}$/.test(source) && /[0-9_-]/.test(source)) return source
  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(source) ? source : 'https://' + source)
  } catch {
    return
  }
  const path = url.pathname.split('/').filter(Boolean)
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '').toLowerCase()
  let id: string | null | undefined
  if (host === 'youtu.be') id = path[0]
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (path[0] === 'watch') id = url.searchParams.get('v')
    if (['shorts', 'embed', 'live', 'v'].includes(path[0] ?? '')) id = path[1]
  }
  if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) return id
}
export function youtubeSearch(query: string) {
  const term = query.trim().replace(/\s+/g, ' ')
  const suffix = /karaok/i.test(term) ? '' : ' karaoke'
  return (
    'https://www.youtube.com/results?' +
    new URLSearchParams({ search_query: (term + suffix).trim() }).toString()
  )
}
export const watch = (id: string) => 'https://www.youtube.com/watch?v=' + encodeURIComponent(id)
export function normalize(value: string) {
  return value
    .toLowerCase()
    .replaceAll('ł', 'l')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[’'‘ʻ.]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

function closeMatch(a: string, b: string) {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false
  if (a.length > b.length) return closeMatch(b, a)
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue
    if (a.length < b.length) return a.slice(i) === b.slice(i + 1)
    return (
      a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
    )
  }
  return true
}
const keys = new WeakMap<Song, { title: string; artist: string; text: string; words: string[] }>()
function index(s: Song) {
  let key = keys.get(s)
  // A pasted video's initial ID can be replaced by its public YouTube title.
  if (!key || (s.kind === 'video' && s.custom)) {
    const title = normalize(s.title),
      artist = normalize(s.artist)
    const text = title + ' ' + artist
    key = { title, artist, text, words: text.split(' ') }
    keys.set(s, key)
  }
  return key
}
export function search(query: string, base: Song[] = allSongs): Song[] {
  const q = normalize(query)
    .replace(/\b(karaoke|lyrics|youtube|sing along|z tekstem)\b/g, '')
    .trim()
  if (!q) return base
  const tokens = q.split(/ +/)
  const matches: { song: Song; rank: number }[] = []
  for (const song of base) {
    const { title, artist, text, words } = index(song)
    let rank =
      title === q
        ? 120
        : artist === q
          ? 105
          : title.startsWith(q)
            ? 95
            : artist.startsWith(q)
              ? 85
              : text.includes(q)
                ? 75
                : 65
    for (const t of tokens) {
      if (text.includes(t)) continue
      if (words.some((w) => closeMatch(t, w))) rank -= 10
      else {
        rank = 0
        break
      }
    }
    if (rank > 0) matches.push({ song, rank })
  }
  return matches.sort((a, b) => b.rank - a.rank).map((m) => m.song)
}
