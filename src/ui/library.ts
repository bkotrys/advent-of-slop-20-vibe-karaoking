import {
  allSongs,
  fromURL,
  getSong,
  originals,
  search,
  videoId,
  youtube,
  youtubeSearch,
  watch,
  type Genre,
  type Song,
  type Video,
} from '../data/songs.ts'
import { save, settings, toggle, formatScore, tr as t, type Mode } from '../store.ts'
import { duration } from '../data/tunes.ts'
import band from '../art/headliners.webp'
import { bolt, brand, clock, esc, icon, must, sleeve, tip, toast, yt } from './mark.ts'

type View = 'library' | 'favorites' | 'queue' | 'recent'
type Filter = 'all' | 'video' | 'studio' | Genre
function filters(): [Filter, string][] {
  return [
    ['all', t('All songs', 'Wszystkie')],
    ['video', 'YouTube'],
    ['studio', t('Studio tracks', 'Ze studia')],
    ['p', 'Pop'],
    ['r', 'Rock'],
    ['l', t('Polish', 'Polskie')],
    ['c', t('Holiday', 'Świąteczne')],
  ]
}
function quickPicks() {
  const picks =
    settings.lang === 'en'
      ? [
          'jingle',
          'Flowers',
          'Bohemian Rhapsody',
          'cat',
          'Dancing Queen',
          'Last Christmas',
          'Espresso',
          'pizza',
          'Blinding Lights',
          'stolat',
          'APT.',
          'birthday',
          'wifi',
          'Never Gonna Give You Up',
          'pierogi',
          'Die With A Smile',
          'Mr. Brightside',
          'twinkle',
        ]
      : [
          'stolat',
          'Ale jazz!',
          'Bohemian Rhapsody',
          'jingle',
          'Małgośka',
          'Last Christmas',
          'pierogi',
          'Flowers',
          'Miłość w Zakopanem',
          'cat',
          'Dancing Queen',
          'betlejem',
          'pizza',
          'Blinding Lights',
          'Ściernisko',
          'birthday',
          'Espresso',
          'APT.',
        ]
  return pops(picks)
}
function pops(names: string[]) {
  return names.flatMap((k) => getSong(k) ?? youtube.find((s) => s.title === k) ?? [])
}
export function modeButtons(mode: Mode, help = true) {
  return `<div class="modes" role="group" aria-label="${t('Play mode', 'Tryb gry')}">
 <button data-do="mic" aria-pressed="${mode === 'mic'}">${icon('MicVocal', 21)}${t('Sing with mic', 'Z mikrofonem')}</button>
 <button data-do="sim" aria-pressed="${mode === 'sim'}">${icon('Gamepad2', 23)}${t('Simulation', 'Symulacja')}</button>
 ${help ? tip('help', t('How to play', 'Jak grać'), 'CircleHelp', { cls: 'how', size: 21 }) : ''}</div>`
}
function favorite(s: Song) {
  const on = settings.favorites.includes(s.id)
  const label = (on ? t('Unsave', 'Usuń z ulubionych') : t('Save', 'Dodaj do ulubionych')) + ' ' + s.title
  return tip('favorite', label, 'Heart', { active: on, id: s.id, solid: on, cls: 'heart' })
}
function add(s: Song) {
  const on = settings.queue.includes(s.id)
  const label =
    (on ? t('Remove from queue', 'Usuń z kolejki') : t('Queue', 'Dodaj do kolejki')) + ' ' + s.title
  return tip('add', label, on ? 'Check' : 'ListPlus', { active: on, id: s.id, cls: 'add' })
}
const playLabel = (s: Song) => esc(t('Play ', 'Zagraj ') + s.title + ' · ' + s.artist)
function tile(s: Song) {
  return `<article class="card">
   <button data-do="play" data-song="${s.id}" class="album" aria-label="${playLabel(s)}">
    <span class="cover">${sleeve(s.art)}<span class="press-play">${icon('Play', 17, true)}</span></span>
    <strong class="name ${s.title.length > 19 ? 'longest' : s.title.length > 15 ? 'long' : ''}">${esc(s.title)}</strong>
    <span class="by">${s.kind === 'video' ? yt : icon('Music2', 16, true)}<span>${esc(s.artist)}</span></span>
   </button>
   <div class="card-tools">${favorite(s)}${add(s)}</div>
 </article>`
}
function info(s: Song) {
  if (s.kind === 'video') return `<span class="from">${yt}YouTube</span>`
  return `<span class="from">${icon('AudioLines', 18)}${t('Studio', 'Studio')}</span>`
}
function row(s: Song, i: number, queue = false) {
  const best = settings.best[settings.mode + '-' + s.id]
  const len =
    s.kind === 'studio' ? clock(duration(s) - (s.meter * 60) / s.bpm) : s.seconds ? clock(s.seconds) : ''
  const reorder = queue
    ? `<span class="reorder">${tip('up', t('Move up', 'W górę') + ' ' + s.title, 'ChevronUp', { id: s.id, disabled: i === 0 })}
 ${tip('down', t('Move down', 'W dół') + ' ' + s.title, 'ChevronDown', { id: s.id, disabled: i === settings.queue.length - 1 })}</span>`
    : ''
  return `<div class="song-row" role="listitem">${reorder}
 <button class="row-main" data-do="play" data-song="${s.id}" aria-label="${playLabel(s)}">
 <span class="mini">${sleeve(s.art)}${icon('Play', 19, true)}</span>
 <span class="details"><strong class="name">${esc(s.title)}</strong><span class="by">${s.kind === 'video' ? yt : icon('AudioLines', 15)}<span>${esc(s.artist)}</span></span></span>
 <span class="best">${best && best.score > 0 ? icon('Trophy', 15) + formatScore(best.score) : ''}</span>
 ${info(s)}<span class="duration">${len}</span></button>
 ${favorite(s)}${queue ? tip('add', t('Remove', 'Usuń') + ' ' + s.title, 'X', { id: s.id }) : add(s)}
 </div>`
}

function hero(query: string, mode: Mode) {
  const placeholder = matchMedia('(max-width: 470px), (min-width:721px) and (max-width:860px)').matches
    ? t('Song, artist or YouTube link', 'Tytuł, artysta lub link YouTube')
    : t('Search songs, artists, or paste a YouTube link', 'Szukaj utworu, artysty lub wklej link z YouTube')
  return `<section class="hero">
  <div class="headline">
   <h1>${t('Pick a song.', 'Wybierz hit.')}<br><em>${t('Steal the show.', 'Porwij tłum!')}</em></h1>
   <form class="search" role="search">
    ${icon('Search', 26)}
    <input id="query" name="query" type="search" enterkeyhint="search" aria-label="${placeholder}" autocomplete="off" spellcheck="false" maxlength="700" placeholder="${placeholder}" value="${esc(query)}">
    ${tip('clear', t('Clear search', 'Wyczyść'), 'X', { cls: 'clear', size: 19 })}
    <button class="go" type="submit" title="${t('Find a song', 'Znajdź utwór')}" aria-label="${t('Find a song', 'Znajdź utwór')}">${icon('ArrowRight', 24)}</button>
   </form>
   ${modeButtons(mode)}
  </div>
  <div class="band"><img src="${band}" width="1536" height="1024" fetchpriority="high" alt="${t('A cat belting into a mic with a pigeon on keys and a dog on guitar', 'Śpiewający kot z gołębiem na klawiszach i psem na gitarze')}"></div>
 </section>`
}

function bar(view: View) {
  const nav = (v: View, label: string, glyph: string, extra = '') =>
    `<button data-do="${v}" ${view === v ? 'aria-current="page"' : ''}>${glyph}<span>${label}</span>${extra}</button>`
  return `<header class="mast wrap">
 ${brand}
 <nav aria-label="${t('Song lists', 'Listy utworów')}">
 ${nav('library', t('Songbook', 'Śpiewnik'), icon('BookOpen'))}
 ${nav('favorites', t('Favorites', 'Ulubione'), icon('Heart'))}
 ${nav('queue', t('Queue', 'Kolejka'), icon('ListMusic'), `<b class="num">${settings.queue.length}</b>`)}
 </nav>
 <div class="meta-tools">
 ${tip('recent', t('Recently played', 'Ostatnio grane'), 'History', { size: 21, active: view === 'recent' })}
 <div class="languages" role="group" aria-label="Language / Język"><button data-do="en" aria-pressed="${settings.lang === 'en'}">EN</button><button data-do="pl" aria-pressed="${settings.lang === 'pl'}">PL</button></div>
 </div>
 </header>`
}
const headings = () => ({
  library: t('Songbook', 'Śpiewnik'),
  favorites: t('Favorites', 'Ulubione'),
  queue: t('Up next', 'Kolejka'),
  recent: t('Recently played', 'Ostatnio grane'),
})
const guide =
  () => `<div class="dialog-top"><h2>${t('How to play', 'Jak grać')}</h2>${tip('close', t('Close', 'Zamknij'), 'X')}</div>
 <div class="guide-item">${icon('Search', 24)}<div><h3>${t('Find your tune', 'Znajdź piosenkę')}</h3><p>${t('Pick a song or paste a YouTube karaoke link. Use the heart to save it or the list button to build a queue.', 'Wybierz piosenkę lub wklej link do karaoke na YouTube. Serce zapisuje utwór, a przycisk listy dodaje go do kolejki.')}</p></div></div>
 <div class="guide-item">${icon('MicVocal', 24)}<div><h3>${t('Sing with mic', 'Z mikrofonem')}</h3><p>${t('Follow the lyrics. Studio tracks score your pitch in any octave. On YouTube, keep your voice going to build a streak. Wear headphones so the mic only hears you. Audio stays on this device.', 'Śpiewaj z tekstem. Utwory ze studia oceniają wysokość głosu w dowolnej oktawie. Na YouTube punktujemy aktywność wokalną. Załóż słuchawki, by mikrofon słyszał tylko Ciebie. Dźwięk nie opuszcza urządzenia.')}</p></div></div>
 <div class="guide-item">${icon('Gamepad2', 25)}<div><h3>${t('Simulation', 'Symulacja')}</h3><p>${t('No mic needed. Press Space or tap the pad as each note reaches the line. On YouTube, tap along to the beat. Choose Watch demo to see the band perform.', 'Bez mikrofonu. Wciśnij spację lub dotknij pola, gdy nuta dojdzie do linii. Na YouTube graj do rytmu. Wybierz „Obejrzyj pokaz”, żeby zobaczyć występ zespołu.')}</p></div></div>
 <button type="button" class="chunk primary" data-do="close">${t('Got it', 'Jasne')} ${icon('Check')}</button>`

export class Library {
  private app: HTMLElement
  private start: (song: Song, video?: string) => void
  private metadata = new Set<string>()
  private view: View = 'library'
  private filter: Filter = 'all'
  private query = ''
  private limit = 16
  private y = 0
  private x = 0
  private lastID = ''
  private abort?: AbortController
  constructor(app: HTMLElement, start: (song: Song, video?: string) => void) {
    this.app = app
    this.start = start
  }
  open() {
    this.abort?.abort()
    this.abort = new AbortController()
    const { signal } = this.abort
    this.render()
    this.app.addEventListener('click', this.click, { signal })
    this.app.addEventListener('input', this.input, { signal })
    this.app.addEventListener('submit', this.submit, { signal })
    document.addEventListener('keydown', this.key, { signal })
    document.addEventListener('paste', this.paste, { signal })
    window.scrollTo(0, this.y)
    if (this.lastID) {
      this.app
        .querySelector<HTMLButtonElement>(`button[data-do="play"][data-song="${this.lastID}"]`)
        ?.focus({ preventScroll: true })
    }
  }
  private render() {
    document.documentElement.lang = settings.lang
    this.app.className = 'library'
    this.app.innerHTML =
      bar(this.view) +
      `<div class="wrap">${this.view === 'library' ? hero(this.query, settings.mode) : ''}<div class="collection"></div>
  <footer><span>Mic Drop Karaoke</span><button data-do="help">${icon('CircleHelp', 17)}${t('How to play', 'Jak grać')}</button></footer>
  </div><dialog class="help box" aria-labelledby="help-title">${guide().replace('<h2>', '<h2 id="help-title">')}</dialog>`
    this.refresh()
  }
  // A visitor returning from YouTube can paste the copied link anywhere
  // on the songbook. Only an explicit paste event can supply the text.
  private paste = (e: ClipboardEvent) => {
    if (this.view !== 'library' || this.app.querySelector('dialog[open]')) return
    const link = e.clipboardData?.getData('text/plain').trim()
    if (!link || link.length > 700 || !link.includes('/') || !videoId(link)) return
    e.preventDefault()
    const input = must<HTMLInputElement>('#query')
    input.value = link
    this.setQuery(link)
    input.focus({ preventScroll: true })
    input.select()
    input.scrollIntoView({ block: 'center' })
  }
  private async resolveLink(id: string, song: Video) {
    // Only an explicit YouTube URL is sent for public title metadata. Regular
    // search terms and IDs typed on their own are resolved locally.
    if (!song.custom || this.metadata.has(id) || !this.query.includes('/')) return
    this.metadata.add(id)
    try {
      const data = await fetch(
        'https://www.youtube.com/oembed?' + new URLSearchParams({ url: watch(id), format: 'json' }),
        { credentials: 'omit', signal: AbortSignal.timeout(6000) },
      )
      if (!data.ok) return
      const info = await data.json()
      if (typeof info.title !== 'string') return
      song.title = info.title.slice(0, 160)
      if (typeof info.author_name === 'string') song.artist = info.author_name.slice(0, 80)
      if (Object.hasOwn(settings.custom, id)) save()
      if (this.view === 'library' && !this.abort?.signal.aborted && videoId(this.query) === id) this.refresh()
    } catch {
      this.metadata.delete(id)
    }
  }
  private songs() {
    if (this.view !== 'library') return settings[this.view].flatMap((k) => getSong(k) ?? [])
    const q = this.query.trim()
    const id = videoId(q)
    if (id) {
      const video = fromURL(id)
      void this.resolveLink(id, video)
      return [video]
    }
    const saved = Object.keys(settings.custom).flatMap((id) => getSong('yt-' + id) ?? [])
    const library = saved.length ? [...allSongs, ...saved] : allSongs
    const list =
      this.filter === 'all'
        ? library
        : library.filter(
            (s) =>
              s.kind === this.filter ||
              s.genre === this.filter ||
              (this.filter === 'l' && s.kind === 'studio' && s.polish),
          )
    return search(q, list)
  }
  private refresh() {
    const lib = this.view === 'library',
      q = lib ? this.query.trim() : '',
      url = videoId(q)
    const list = this.songs(),
      n = list.length
    const head =
      lib && q ? (url ? t('YouTube link', 'Link YouTube') : t('Matches', 'Wyniki')) : headings()[this.view]
    const titleTag = lib && !q ? 'h2' : 'h1'
    const target = must('.collection')
    if (lib) {
      const go = must<HTMLButtonElement>('.go')
      const label = q
        ? list[0]
          ? t('Play ', 'Zagraj ') + list[0].title
          : t('Search on YouTube', 'Szukaj na YouTube')
        : t('Browse songs', 'Przeglądaj utwory')
      go.title = label
      go.setAttribute('aria-label', label)
      go.innerHTML = q ? (n ? icon('Play', 20, true) : icon('ArrowUpRight', 22)) : icon('ArrowRight', 24)
    }
    this.app.classList.toggle('has-query', !!q)
    const surprise = `<button data-do="surprise" class="shuffle">${icon('Shuffle', 18)}${t('Surprise me', 'Wylosuj')}</button>`
    const picks =
      lib && !q
        ? `<section class="picks"><div class="section-top">
  <h2>${bolt}${t('Quick picks', 'Na rozgrzewkę')}</h2>
  <div class="row-actions">${surprise}${tip('prev', t('Previous picks', 'Poprzednie'), 'ChevronLeft', { cls: 'round' })}${tip('next', t('More picks', 'Następne'), 'ChevronRight', { cls: 'round' })}</div></div>
  <div class="shelf">${quickPicks().map(tile).join('')}</div></section>`
        : ''
    const other =
      lib && q && !url
        ? `<a href="${esc(youtubeSearch(q))}" target="_blank" rel="noopener" class="yt-find">${yt}${t('Search YouTube', 'Szukaj na YouTube')}${icon('ArrowUpRight', 18)}</a>`
        : ''
    const link =
      lib && q && !url
        ? `<div class="search-info">${t('Find a karaoke video on YouTube, then paste its link into the search box.', 'Znajdź wersję karaoke na YouTube i wklej link do filmu w polu wyszukiwania.')}<button data-do="paste">${t('Enter a link', 'Wprowadź link')} ${icon('ArrowUp', 15)}</button></div>`
        : ''
    const chips =
      lib && !url && !q
        ? `<div class="chips" role="group" aria-label="${t('Filter songs', 'Filtruj')}">${filters()
            .map(
              ([k, l]) =>
                `<button data-do="filter" data-filter="${k}" aria-pressed="${k === this.filter}">${k === 'video' ? yt : k === 'studio' ? icon('AudioLines', 18) : ''}${l}</button>`,
            )
            .join('')}</div>`
        : ''
    const queue = this.view === 'queue'
    const empty = lib
      ? t('No matches here', 'Brak wyników')
      : {
          queue: t('The stage is all yours', 'Scena jest Twoja'),
          recent: t('No shows yet', 'Jeszcze nie było występu'),
          favorites: t('No favorites yet', 'Brak ulubionych utworów'),
        }[this.view as Exclude<View, 'library'>]
    const cta = !lib
      ? `<button class="chunk primary" data-do="library">${t('Browse songs', 'Wybierz piosenkę')}${icon('ArrowRight')}</button>`
      : this.filter !== 'all'
        ? `<button class="chunk" data-do="filter" data-filter="all">${t('Try all songs', 'Szukaj we wszystkich')}</button>`
        : ''
    target.innerHTML =
      picks +
      `<section id="book" class="${lib ? '' : 'saved'}">
  ${lib ? '' : `<div class="back-row"><button data-do="library">${icon('ArrowLeft')}${t('Songbook', 'Śpiewnik')}</button>${modeButtons(settings.mode)}</div>`}
  <div class="section-top"><${titleTag} class="page-title">${head} ${!url ? `<span class="count" aria-live="polite">${n}</span>` : ''}</${titleTag}>${other}${!lib && n > 0 ? (queue ? `<button data-do="first" class="chunk primary">${icon('Play', 17, true)}${t('Play next', 'Zagraj')}</button>` : surprise) : ''}</div>
  ${chips}
  ${
    n
      ? `<div class="rows" role="list">${list
          .slice(0, this.limit)
          .map((s, i) => row(s, i, queue))
          .join('')}</div>`
      : `<div class="empty"><h2>${empty}</h2>${lib ? '' : `<p>${queue ? t('Use the list button beside any song to add it.', 'Dodaj utwory przyciskiem listy obok piosenki.') : this.view === 'favorites' ? t('Tap the heart beside a song to save it.', 'Dotknij serca obok utworu, aby go zapisać.') : t('Play a song and it’ll appear here.', 'Zagraj piosenkę, a pojawi się tutaj.')}</p>`}${cta}</div>`
  }
  ${link}
  ${n > this.limit ? `<button class="chunk more" data-do="more">${t('Show more', 'Pokaż więcej')}${icon('ChevronDown')}</button>` : ''}</section>`
    const shelf = target.querySelector('.shelf')
    if (shelf) {
      shelf.scrollLeft = this.x
      shelf.addEventListener('scroll', () => (this.x = shelf.scrollLeft), { passive: true })
    }
  }
  private play(s: Song) {
    this.y = window.scrollY
    this.lastID = s.id
    this.abort?.abort()
    window.scrollTo(0, 0)
    this.start(s, this.view === 'library' ? videoId(this.query) : undefined)
  }
  private setQuery(v: string) {
    this.query = v
    this.limit = 16
    this.filter = 'all'
    this.refresh()
  }
  private input = (e: Event) => {
    if (e.target instanceof HTMLInputElement && e.target.id === 'query') this.setQuery(e.target.value)
  }
  private submit = (e: SubmitEvent) => {
    e.preventDefault()
    const [first] = this.songs()
    if (first && this.query.trim()) {
      this.play(first)
      return
    }
    if (this.query.trim()) {
      this.app.querySelector<HTMLAnchorElement>('.yt-find')?.click()
      return
    }
    must<HTMLInputElement>('#query').blur()
    must('#book').scrollIntoView({ block: 'start' })
  }
  private key = (e: KeyboardEvent) => {
    if (document.querySelector('dialog[open]')) return
    if (e.key === 'Escape') {
      if (this.view !== 'library') {
        this.tab('library')
        return
      }
      if (this.query) this.clear()
    }
    if (
      e.key === '/' &&
      this.view === 'library' &&
      !e.ctrlKey &&
      !e.metaKey &&
      !(e.target instanceof HTMLInputElement)
    ) {
      e.preventDefault()
      must<HTMLInputElement>('#query').focus()
    }
  }
  private clear() {
    const q = must<HTMLInputElement>('#query')
    q.value = ''
    this.setQuery('')
    q.focus()
  }
  private tab(v: View) {
    this.view = v
    this.limit = 16
    this.y = 0
    this.x = 0
    this.filter = 'all'
    this.query = ''
    this.render()
    window.scrollTo(0, 0)
  }
  private click = (e: MouseEvent) => {
    const btn = e.target instanceof Element ? e.target.closest<HTMLButtonElement>('button[data-do]') : null
    if (!btn) return
    const action = btn.dataset.do
    const s = getSong(btn.dataset.song ?? '')
    const id = s?.id ?? ''
    switch (action) {
      case 'library':
      case 'favorites':
      case 'queue':
      case 'recent':
        this.tab(action)
        break
      case 'home':
        this.tab('library')
        break
      case 'play':
        if (s) this.play(s)
        break
      case 'favorite':
      case 'add': {
        const isFav = action === 'favorite'
        const added = toggle(isFav ? 'favorites' : 'queue', id)
        toast(
          isFav
            ? added
              ? t('Saved to favorites', 'Dodano do ulubionych')
              : t('Removed from favorites', 'Usunięto z ulubionych')
            : added
              ? t('Added to queue', 'Dodano do kolejki')
              : t('Removed from queue', 'Usunięto z kolejki'),
          isFav ? 'Heart' : 'ListMusic',
        )
        must('.num').textContent = String(settings.queue.length)
        if ((this.view === 'favorites' && isFav) || (this.view === 'queue' && !isFav)) {
          this.refresh()
          break
        }
        if (s)
          for (const button of this.app.querySelectorAll<HTMLButtonElement>(
            `[data-do="${action}"][data-song="${id}"]`,
          )) {
            const hadFocus = button === document.activeElement
            const sibling = button.parentElement!
            button.outerHTML = isFav ? favorite(s) : add(s)
            if (hadFocus)
              sibling
                .querySelector<HTMLButtonElement>(`[data-do="${action}"]`)
                ?.focus({ preventScroll: true })
          }
        break
      }
      case 'up':
      case 'down': {
        const pos = settings.queue.indexOf(id)
        const next = pos + (action === 'up' ? -1 : 1)
        if (pos >= 0 && next >= 0 && next < settings.queue.length) {
          settings.queue.splice(pos, 1)
          settings.queue.splice(next, 0, id)
          save()
          this.refresh()
        }
        break
      }
      case 'mic':
      case 'sim': {
        settings.mode = action
        save()
        for (const b of this.app.querySelectorAll<HTMLButtonElement>('.modes [aria-pressed]'))
          b.setAttribute('aria-pressed', String(b === btn))
        this.refresh()
        break
      }
      case 'en':
      case 'pl':
        settings.lang = action
        save()
        this.x = 0
        this.render()
        break
      case 'clear':
        this.clear()
        break
      case 'paste': {
        const input = must<HTMLInputElement>('#query')
        input.focus()
        input.select()
        input.scrollIntoView({ block: 'center' })
        break
      }
      case 'filter':
        this.filter = btn.dataset.filter as Filter
        this.limit = 16
        this.refresh()
        break
      case 'help':
        must<HTMLDialogElement>('.help').showModal()
        break
      case 'close':
        must<HTMLDialogElement>('.help').close()
        break
      case 'more':
        this.limit += 24
        this.refresh()
        break
      case 'next':
      case 'prev': {
        const shelf = must('.shelf')
        const w =
          (shelf.children[1] as HTMLElement).offsetLeft - (shelf.children[0] as HTMLElement).offsetLeft
        const end = shelf.scrollWidth - shelf.clientWidth
        const distance = w * Math.max(1, Math.floor((shelf.clientWidth + 25) / w))
        const x =
          action === 'next'
            ? shelf.scrollLeft > end - 5
              ? 0
              : shelf.scrollLeft + distance
            : shelf.scrollLeft < 5
              ? end
              : shelf.scrollLeft - distance
        shelf.scrollTo({
          left: x,
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        })
        break
      }
      case 'first':
      case 'surprise': {
        const list = this.view === 'library' && !this.query ? [...originals, ...quickPicks()] : this.songs()
        const song = action === 'first' ? list[0] : list[Math.floor(Math.random() * list.length)]
        if (song) this.play(song)
      }
    }
  }
}
