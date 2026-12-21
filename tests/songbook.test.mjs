import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  allSongs,
  originals,
  youtube,
  videoId,
  fromURL,
  getSong,
  search,
  youtubeSearch,
} from '../src/data/songs.ts'
import { scoreFor, duration } from '../src/data/tunes.ts'
import { arrange } from '../src/audio/arrange.ts'
import { lyrics, lineAt } from '../src/game/subtitles.ts'

test('all catalog entries and alternate performances have valid, distinct IDs', () => {
  assert.equal(allSongs.length, new Set(allSongs.map((s) => s.id)).size)
  const used = new Set()
  for (const s of youtube) {
    assert.ok(s.title && s.artist && s.ids.length)
    assert.ok(s.seconds > 0 && s.seconds < 600)
    for (const id of s.ids) {
      assert.match(id, /^[a-zA-Z0-9_-]{11}$/)
      assert.equal(used.has(id), false, 'Duplicate video ' + id)
      assert.equal(fromURL(id), s)
      used.add(id)
    }
    assert.equal(getSong(s.id), s)
  }
})

test('links can be shared from desktop, mobile, Music, Shorts and private embeds', () => {
  const id = 'AaB9xyz_Q-e'
  for (const url of [
    id,
    'youtu.be/' + id + '?si=blabla',
    'https://youtube.com/watch?t=3&v=' + id,
    'https://music.youtube.com/watch?v=' + id + '&list=PL42',
    'https://www.youtube.com/shorts/' + id + '?feature=share',
    'https://www.youtube-nocookie.com/embed/' + id,
    'https://m.youtube.com/live/' + id,
  ])
    assert.equal(videoId(url), id)
  for (const url of [
    'youtube.com.evil.net/watch?v=' + id,
    'https://youtu.be/%22bad',
    'https://youtube.com/playlist?list=' + id,
    'javascript:alert(1)',
    'ed sheeran',
    'Abracadabra',
    '123456789012',
  ])
    assert.equal(videoId(url), undefined)
  const custom = fromURL(id)
  assert.equal(getSong(custom.id), custom)
  assert.equal(custom.custom, true)
})
test('search folds Polish diacritics and punctuation, tolerates small mistakes and keeps names first', () => {
  for (const [query, title] of [
    ['malgoska', 'Małgośka'],
    ['pierogi', 'Pierogi Power'],
    ['Przez twe oczy zielone', 'Przez twe oczy zielone'],
    ['ed sheeran perfect', 'Perfect'],
    ['karaoke   blinding lights', 'Blinding Lights'],
    ['QUEEN bohemian', 'Bohemian Rhapsody'],
    ['dancign queeen', 'Dancing Queen'],
    ['Ludwig', 'Ode to Wi-Fi'],
    ['apt', 'APT.'],
  ])
    assert.equal(search(query)[0]?.title, title, query)
  assert.ok(search('Queen')[0].artist === 'Queen')
  assert.deepEqual(search('unlisted-band-9x0'), [])
  const url = new URL(youtubeSearch('A&B + friends'))
  assert.equal(url.host, 'www.youtube.com')
  assert.equal(url.searchParams.get('search_query'), 'A&B + friends karaoke')
  assert.equal(new URL(youtubeSearch('Already karaoke')).searchParams.get('search_query'), 'Already karaoke')
})

test('every sung syllable is on the score and all accompaniments land on the final bar', () => {
  for (const song of originals) {
    const score = scoreFor(song)
    assert.ok(score.low > 40 && score.high < 83, song.id)
    assert.ok(duration(song) > 20 && duration(song) < 100)
    assert.equal(score.chords.at(-1).end, score.length)
    assert.equal(score.length % song.meter, 0)
    for (const [i, n] of score.notes.entries()) {
      assert.ok(n.start < n.end && n.end <= score.length)
      assert.ok(!i || score.notes[i - 1].end <= n.start)
      assert.ok(score.lines[n.line].first <= i && i <= score.lines[n.line].last)
    }
    for (const line of score.lines) {
      const words = score.notes
        .slice(line.first, line.last + 1)
        .map((n) => (n.space ? ' ' : '') + n.syllable)
        .join('')
        .trim()
      assert.equal(words, line.text, song.id)
    }
    for (const delta of [-5, 0, 5]) {
      const hits = arrange(song, delta)
      for (const [i, h] of hits.entries()) {
        if (i > 0) assert.ok(h.beat >= hits[i - 1].beat)
        assert.ok(h.volume > 0 && Math.abs(h.pan) <= 1)
        if (h.voice)
          assert.ok(h.sustain > 0 && h.key > 20 && h.key < 108, song.title + ' ' + JSON.stringify(h))
      }
      const melody = hits.filter((h) => h.voice === 'guide')
      assert.equal(melody.length, score.notes.length)
      for (const [i, h] of melody.entries()) {
        assert.equal(h.beat, score.notes[i].start)
        assert.equal(h.key, score.notes[i].midi + delta)
      }
    }
  }
})
test('LRC time, repeated stamps, global offset, plain and empty lyrics', () => {
  const lines = lyrics('[ar:Band]\n[offset:100]\n[00:03.6][00:09.10]Again\n[00:01,25]First', 14)
  assert.deepEqual(
    lines.map((l) => l.text),
    ['First', 'Again', 'Again'],
  )
  assert.deepEqual(
    lines.map((l) => l.at),
    [1.15, 3.5, 9],
  )
  assert.equal(lineAt(lines, 0), -1)
  assert.equal(lineAt(lines, 3.5), 1)
  assert.equal(lineAt(lines, 99), 2)
  assert.equal(lyrics('yes\nno', 80)[1].at, 40)
  assert.deepEqual(lyrics('', 80), [])
})
test('long lyrics fit on phones without shifting later timestamps or losing words', () => {
  const phrase = 'The cat came back with a very small hat, playing a solo on the keyboard'
  const lines = lyrics('[00:10] ' + phrase + '\n[00:20] And so it goes', 30)
  assert.equal(lines.length, 3)
  assert.equal(lines[0].at, 10)
  assert.ok(lines[1].at > 10 && lines[1].at < 20)
  assert.equal(lines[2].at, 20)
  assert.equal(
    lines
      .slice(0, 2)
      .map((l) => l.text)
      .join(' '),
    phrase,
  )
  const unbroken = '🎸'.repeat(90)
  const units = lyrics(unbroken, 20)
  assert.equal(units.map((l) => l.text).join(''), unbroken)
  assert.ok(units.every((l) => Array.from(l.text).length <= 40))
  assert.ok(lyrics(phrase, 20).every((l) => l.text.length <= 40))
})
test('saved links can be found again when their YouTube title arrives asynchronously', () => {
  const song = fromURL('7X_aj8QyG9v')
  assert.equal(search('a karaoke puppy', [song]).length, 0)
  song.title = 'A puppy at the piano'
  assert.equal(search('a karaoke puppy', [song])[0], song)
})
test('saved YouTube titles return on reload, even before the next browser write', async (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const id = 'K2i9npn_Q21'
  const title = 'The returning cat'
  let value = JSON.stringify({ custom: { [id]: title }, favorites: ['yt-' + id] })
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => value,
      setItem: (_, json) => {
        value = json
      },
    },
  })
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  })
  const { settings, toggle } = await import('../src/store.ts')
  assert.equal(settings.custom[id], title)
  assert.equal(getSong('yt-' + id).title, title)
  toggle('favorites', 'yt-' + id)
  assert.deepEqual(settings.custom, {})
  assert.deepEqual(JSON.parse(value).custom, {})
})
