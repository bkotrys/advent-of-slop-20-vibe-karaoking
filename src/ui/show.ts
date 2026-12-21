import type { Song } from '../data/songs.ts'
import { watch, youtubeSearch } from '../data/songs.ts'
import { settings, formatScore, tr as t, type Performance } from '../store.ts'
import { esc, icon, sleeve, tip, yt } from './mark.ts'
import { modeButtons } from './library.ts'
import { mascot } from './mascot.ts'

export const playName = (mode: Performance) =>
  mode === 'mic'
    ? t('Sing with mic', 'Z mikrofonem')
    : mode === 'sim'
      ? t('Simulation', 'Symulacja')
      : t('Autoplay', 'Automat')
function lights() {
  const dots = Array.from(
    { length: 34 },
    (_, i) =>
      `<i style="left:${(i * 67 + 11) % 98}%;top:${(i * 33 + 12) % 96}%;--delay:${-(i % 10) * 0.28}s;--size:${2 + (i % 4)}px"></i>`,
  ).join('')
  return `<div class="lights" aria-hidden="true"><div class="dust">${dots}</div><b></b><b></b><b></b><b></b><div class="stage-floor"></div></div>`
}
const controls = () => `<div class="show-tools">
 ${tip('favorite', t('Favorite', 'Ulubione'), 'Heart', { cls: 'heart' })}
 ${tip('volume', t('Sound', 'Dźwięk'), 'Volume2', { cls: 'volume-toggle' })}
 <div class="vol-menu" hidden><label>${t('Volume', 'Głośność')}<input type="range" min="0" max="100" step="1" value="${Math.round(settings.volume * 100)}" data-input="volume"/></label></div>
 ${tip('settings', t('Settings', 'Ustawienia'), 'SlidersHorizontal')}
 ${tip('expand', t('Full screen', 'Pełny ekran'), 'Maximize', { cls: 'expand' })}
 </div>`
export function markup(s: Song, lyrics: string) {
  const stage = `<div class="performance">
   ${lights()}
   <div class="artist">${mascot()}</div>
   <div class="flash" aria-hidden="true"></div>
   <div class="stars" role="img" aria-label="${t('Stars', 'Gwiazdki')}">${icon('Star', 24, true).repeat(5)}</div>
   <div class="points"><span>${t('Score', 'Wynik')}</span><b>00000</b></div>
   <div class="combo"><span>${t('Streak', 'Seria')}</span><b>0</b></div>
   <div class="verdict"></div>
   <div class="counter"></div>
   <div class="words"><div class="current"></div><div class="coming"></div></div>
   <div class="intro"></div>
  </div>`
  const video = s.kind === 'video'
  return `<div class="theater ${video ? 'theater-video' : 'theater-studio'}">
 <header class="show-top">
  <button class="exit" data-do="back" aria-label="${t('Back to songbook', 'Wróć do śpiewnika')}">${icon('ArrowLeft', 22)}<span>${t('Songbook', 'Śpiewnik')}</span></button>
  <div class="now-song">${sleeve(s.art)}<div><h1>${esc(s.title)}</h1><p>${video ? yt : icon('AudioLines', 16)}${esc(s.artist)}</p></div></div>
  ${controls()}
 </header>
 <section class="arena">
 ${video ? `<div class="video-area"><div class="video"><div class="frame"></div><div class="offline" hidden></div></div><div class="switch-link"></div></div>` : ''}
 ${stage}
 </section>
 <div class="below" hidden>
  <div class="lane-wrap"><canvas class="lane" aria-hidden="true"></canvas></div>
  <div class="transport"><div class="progressbar"><span></span></div><time>0:00 / 0:00</time></div>
  <div class="deck">
   <div class="deck-left">
    ${tip('pause', t('Pause', 'Pauza'), 'Pause', { solid: true, cls: 'pause' })}
    ${tip('again', t('Restart', 'Od nowa'), 'RotateCcw', { cls: 'again' })}
    <span class="mode-label"></span>
   </div>
   <div class="sing">
    <button class="tap" data-do="tap"><span>${icon('Hand', 22)}${t('Tap', 'Stuknij')}</span><kbd>${t('Space', 'Spacja')}</kbd></button>
    <div class="voice"><span class="peak">${'<i></i>'.repeat(11)}</span><b></b></div>
    <div class="demo">${icon('Disc3', 21)}${t('Autoplay • demo', 'Automat • pokaz')}</div>
   </div>
   <div class="deck-right">
    ${video ? `<button data-do="sync" class="sync" title="${t('Sync beat', 'Zgraj rytm')}" aria-label="${t('Sync beat', 'Zgraj rytm')}">${icon('Drum', 18)}<span>${t('Sync beat', 'Zgraj rytm')}</span><b></b></button>` : `<button class="guide" title="${t('Melody guide', 'Melodia wzorcowa')}" aria-label="${t('Melody guide', 'Melodia wzorcowa')}" data-do="guide">${icon('Music2', 18)} <span>${t('Melody', 'Melodia')}</span><i></i></button>`}
   </div>
  </div>
 </div>
 <div class="setup"></div>
 <dialog class="box options" aria-label="${t('Settings', 'Ustawienia')}"></dialog>
 <dialog class="box challenge" aria-label="${t('Challenge a friend', 'Rzuć wyzwanie')}"></dialog>
 <dialog class="box captions" aria-labelledby="text-editor">
  <div class="dialog-top"><h2 id="text-editor">${t('Add lyrics', 'Dodaj tekst')}</h2>${tip('dismiss', t('Close', 'Zamknij'), 'X')}</div>
  <p>${t('Paste timed LRC lyrics or plain text, one line per phrase. Leave this blank to follow the video.', 'Wklej tekst LRC ze znacznikami czasu lub zwykły tekst podzielony na wersy. Zostaw puste pole, by śpiewać z filmem.')}</p>
  <textarea aria-labelledby="text-editor" rows="8" maxlength="16000" spellcheck="false" placeholder="[00:03.00] La la la&#10;[00:06.00] Meow, meow!">${esc(lyrics)}</textarea>
  <p class="small">${t('Only used in this tab.', 'Tylko w tej karcie.')}</p>
  <button data-do="text" class="chunk primary">${icon('Check')}${t('Apply', 'Zastosuj')}</button>
 </dialog>
 </div>`
}

export function ready(song: Song, canPlay: boolean, choice = settings.mode, target?: number) {
  const title = target
    ? (target === 10000 ? t('Match ', 'Wyrównaj ') : t('Beat ', 'Pobij ')) + formatScore(target)
    : t('Ready to rock?', 'Gramy?')
  return `<div class="entrance">
  <h2>${title}</h2>
  ${modeButtons(choice, false)}
  <p>${instructions(song, choice)}</p>
  <button data-do="start" class="chunk primary start" ${canPlay ? '' : 'disabled'}>${canPlay ? icon(choice === 'mic' ? 'MicVocal' : 'Play', 23, choice === 'sim') : icon('LoaderCircle', 23)}
  ${!canPlay ? t('Loading video…', 'Wczytuję film…') : choice === 'mic' ? t('Enable mic & sing', 'Włącz mikrofon i śpiewaj') : t('Start simulation', 'Zacznij symulację')}</button>
  <button data-do="auto" class="link-button" ${canPlay ? '' : 'disabled'}>${icon('Disc3', 18)}${t('Watch demo', 'Obejrzyj pokaz')}</button>
 </div>`
}
export function instructions(song: Song, mode: Performance) {
  const v = song.kind === 'video'
  if (mode === 'mic')
    return v
      ? t(
          'Sing with the video. You earn points for keeping your voice going. Headphones help.',
          'Śpiewaj z filmem. Zdobywaj punkty za utrzymywanie głosu. Przydadzą się słuchawki.',
        )
      : t(
          'Sing the words and match the notes. Any octave works. Headphones help.',
          'Śpiewaj z tekstem i trafiaj w nuty. Pasuje każda oktawa. Przydadzą się słuchawki.',
        )
  if (mode === 'auto')
    return t(
      'Watch the band play. Demo scores aren’t saved.',
      'Zobacz, jak gra zespół. Wyniki pokazu nie są zapisywane.',
    )
  return v
    ? t(
        'Tap or hit Space on the yellow line. Use Sync beat to set the pulse. No mic needed.',
        'Stuknij lub naciśnij spację na żółtej linii. Ustaw puls przyciskiem „Zgraj rytm”. Bez mikrofonu.',
      )
    : t(
        'Tap or press Space when a dot hits the yellow line. One tap per note. No mic needed.',
        'Stuknij albo naciśnij spację, gdy kropka dotrze do żółtej linii. Raz na nutę. Bez mikrofonu.',
      )
}
export function switches(song: Song, videoId: string, hasText: boolean) {
  if (song.kind !== 'video') return ''
  return `<a target="_blank" rel="noopener" href="${watch(videoId)}">${yt}YouTube ${icon('ArrowUpRight', 15)}</a>
 ${song.ids.length > 1 ? `<button data-do="version">${icon('Shuffle', 17)}${t('Another version', 'Inna wersja')}</button>` : ''}
 <button data-do="lyrics">${icon('PencilLine', 16)}${hasText ? t('Edit lyrics', 'Edytuj tekst') : t('Add lyrics', 'Dodaj tekst')}</button>`
}
export function fallback(song: Song, videoId: string, code: number) {
  return `<h2>${t('Video unavailable', 'Film niedostępny')}</h2>
 <p>${code < 0 ? t('YouTube didn’t load. Check your connection or play a studio track.', 'Nie udało się połączyć z YouTube. Sprawdź połączenie lub wybierz utwór ze studia.') : t('YouTube can’t play this version here. Try another or switch to a studio track.', 'YouTube nie odtworzy tutaj tej wersji. Spróbuj innej lub zagraj utwór ze studia.')}</p>
 <div class="fallback-links">
 ${song.kind === 'video' && song.ids.length > 1 ? `<button class="chunk primary" data-do="version">${icon('Shuffle', 18)}${t('Try another', 'Zmień wersję')}</button>` : `<button class="chunk primary" data-do="retry">${icon('RotateCcw', 17)}${t('Retry', 'Spróbuj ponownie')}</button>`}
 <button class="chunk" data-do="studio">${icon('Music2', 17)}${t('Play Jingle Bells', 'Zagraj Jingle Bells')}</button></div>
 <a href="${watch(videoId)}" rel="noopener" target="_blank">${t('Open on YouTube', 'Otwórz na YouTube')} ${icon('ExternalLink', 16)}</a>
 <a href="${esc(youtubeSearch(song.kind === 'video' && song.custom ? '' : song.title + ' ' + song.artist))}" rel="noopener" target="_blank">${t('Find another video', 'Znajdź inny film')} ${icon('Search', 15)}</a>`
}
export interface Options {
  speed: number
  transpose: number
  bpm: number
  offset: number
}
function stepper(action: string, value: string, label: string, low: boolean, high: boolean, unit = '') {
  return `<div class="setting"><span>${label}</span><div class="stepper">
 ${tip(action + '-', t('Decrease ', 'Zmniejsz ') + label, 'Minus', { size: 17, disabled: low })}
 <b>${value}${unit}</b>
 ${tip(action + '+', t('Increase ', 'Zwiększ ') + label, 'Plus', { size: 17, disabled: high })}</div></div>`
}
const signed = (n: number) => (n > 0 ? '+' + n : String(n))
const semis = (n: number) => stepper('key', signed(n), t('Key', 'Tonacja'), n <= -5, n >= 5)
const speed = (n: number) =>
  stepper('speed', String(Math.round(n * 100)), t('Tempo', 'Tempo'), n <= 0.7, n >= 1.3, '%')
const bpm = (n: number) => stepper('bpm', String(n), t('Beat', 'Rytm'), n <= 55, n >= 205, ' BPM')
export function setup(song: Song, prefs: Options, choice = settings.mode) {
  const best = settings.best[choice + '-' + song.id]
  return `<div class="setup-row">${song.kind === 'studio' ? semis(prefs.transpose) + speed(prefs.speed) : bpm(prefs.bpm)}
 ${best ? `<p class="best-result">${icon('Trophy', 18)}${t('Best', 'Rekord')} ${formatScore(best.score)}</p>` : ''}</div>
 <p class="privacy">${choice === 'mic' ? icon('Headphones', 17) + t('Mic audio stays on your device. Nothing is recorded.', 'Dźwięk mikrofonu zostaje na urządzeniu. Niczego nie nagrywamy.') : icon('Gamepad2', 19) + t('Play with a keyboard, mouse or touchscreen.', 'Graj klawiaturą, myszką lub na ekranie dotykowym.')}</p>`
}
export function options(song: Song, prefs: Options, playing: boolean, hasText: boolean) {
  const studio = song.kind === 'studio'
  return `<div class="dialog-top"><h2>${t('Sound & timing', 'Dźwięk i rytm')}</h2>${tip('dismiss', t('Close', 'Zamknij'), 'X')}</div>
  <div class="setting"><label for="music-volume">${t('Volume', 'Głośność')}</label><input id="music-volume" type="range" min="0" max="100" step="1" value="${Math.round(settings.volume * 100)}" data-input="volume"/></div>
  <div class="setting">${t('Sound effects', 'Efekty dźwiękowe')}<button class="toggle" aria-label="${t('Sound effects', 'Efekty dźwiękowe')}" data-do="effects" aria-pressed="${settings.effects}">${settings.effects ? t('On', 'Wł.') : t('Off', 'Wył.')}</button></div>
  ${studio ? `<div class="setting">${t('Melody guide', 'Melodia wzorcowa')}<button class="toggle" aria-label="${t('Melody guide', 'Melodia wzorcowa')}" data-do="guide" aria-pressed="${settings.guide}">${settings.guide ? t('On', 'Wł.') : t('Off', 'Wył.')}</button></div>` : ''}
  ${studio ? (playing ? '' : semis(prefs.transpose) + speed(prefs.speed)) : bpm(prefs.bpm)}
  ${hasText ? stepper('offset', signed(prefs.offset / 10), t('Lyric delay', 'Opóźnienie tekstu'), prefs.offset <= -300, prefs.offset >= 300, ' s') : ''}
  <p>${studio ? (playing ? t('Restart to change the key or tempo.', 'Aby zmienić tonację lub tempo, zacznij od nowa.') : t('Change the key in semitones, or slow down to learn the song.', 'Zmień tonację o półtony lub zwolnij, by nauczyć się utworu.')) : t('The game beat is approximate. Tap Sync beat four times along with the song to align it. The video itself stays at its original tempo.', 'Rytm gry jest orientacyjny. Kliknij „Zgraj rytm” cztery razy w takt piosenki. Film zachowa oryginalne tempo.')}</p>
  <button class="chunk primary" data-do="dismiss">${t('Done', 'Gotowe')} ${icon('Check')}</button>`
}
export function micFailure() {
  return `<div class="entrance"><h2>${t('No mic yet', 'Brak mikrofonu')}</h2>
  <p>${t('Check microphone access in your browser, or jump straight into tap mode.', 'Sprawdź dostęp do mikrofonu w przeglądarce lub zagraj od razu bez niego.')}</p>
  <button data-do="simulate" class="chunk primary">${icon('Gamepad2')}${t('Play simulation', 'Zagraj w symulację')}</button>
  <button data-do="again" class="link-button">${icon('RotateCcw', 17)}${t('Try again', 'Spróbuj ponownie')}</button></div>`
}
export function paused(mode: Performance) {
  return `<div class="entrance"><h2>${t('Intermission', 'Przerwa')}</h2>
  <p>${playName(mode)}</p>
  <button data-do="resume" class="chunk primary">${icon('Play', 20, true)}${t('Resume', 'Graj dalej')}</button>
  <button data-do="again" class="link-button">${icon('RotateCcw', 17)}${t('Restart', 'Od nowa')}</button></div>`
}

export function award(stars: number) {
  return [
    [
      t('Sound check', 'Próba dźwięku'),
      t('The mic is on. The cat has questions.', 'Mikrofon działa. Kot ma kilka pytań.'),
    ],
    [
      t('Shower soloist', 'Gwiazda prysznica'),
      t('The shampoo bottles want an encore.', 'Szampony proszą o bis.'),
    ],
    [
      t('Sofa headliner', 'Gwiazda kanapy'),
      t('The dog stayed for the whole song.', 'Pies został do końca utworu.'),
    ],
    [
      t('Local legend', 'Lokalna legenda'),
      t('The neighbors just requested a duet.', 'Sąsiedzi proszą o duet.'),
    ],
    [
      t('Crowd favorite', 'Ulubieniec publiki'),
      t('The pigeon left the keyboard to dance.', 'Gołąb rzucił klawisze i poszedł tańczyć.'),
    ],
    [
      t('Mic drop!', 'Scena jest Twoja!'),
      t('The cat gave you all nine standing ovations.', 'Kot bił brawo przez dziewięć żyć.'),
    ],
  ][stars]!
}
