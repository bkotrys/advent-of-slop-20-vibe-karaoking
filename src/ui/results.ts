import type { Song } from '../data/songs.ts'
import type { Judge } from '../game/judge.ts'
import { formatScore, tr as t } from '../store.ts'
import { esc, icon, tip } from './mark.ts'
import { award, playName } from './show.ts'

export function results(
  judge: Judge,
  next: Song | undefined,
  outcome: { improved: boolean } | null,
  target?: number,
) {
  const { mode, score, stars, best, counts } = judge
  const [rank, quip] = award(stars)
  const demo = mode === 'auto'
  let title = demo ? t('Your turn!', 'Twoja kolej!') : rank
  let caption = outcome
    ? outcome.improved && score > 0
      ? t('Personal best', 'Nowy rekord')
      : playName(mode)
    : demo
      ? t('Demo finished', 'Koniec pokazu')
      : t('Practice round', 'Trening')
  if (outcome && target) {
    const gap = score - target
    caption = t('Challenge', 'Wyzwanie') + ' · ' + formatScore(target)
    title =
      gap > 0 ? t('You win!', 'Wygrywasz!') : gap < 0 ? t('Rematch?', 'Rewanż?') : t('It’s a tie!', 'Remis!')
  }
  const encore = demo ? t('Play it yourself', 'Zagraj samodzielnie') : t('Play again', 'Jeszcze raz')
  return `<div class="result" aria-live="polite">
   <div class="award-line">${icon('Trophy', 18)}${caption}</div>
   <h2>${title}</h2><p>${demo ? t('The band is warmed up. Take the mic or tap along.', 'Zespół jest rozgrzany. Chwyć mikrofon lub zagraj w rytm.') : quip}</p>
   ${
     demo
       ? ''
       : `<div class="result-stars" role="img" aria-label="${stars}/5">${Array.from({ length: 5 }, (_, i) => icon('Star', 29, i < stars)).join('')}</div>
   <div class="breakdown"><span><b>${formatScore(score)}</b>${t('Points', 'Punkty')}</span><span><b>${best}</b>${t('Best streak', 'Seria')}</span><span><b>${counts.perfect}</b>${t('Perfect', 'Idealnie')}</span></div>`
   }
   <div class="finish-actions">
   ${next ? `<button data-do="next" class="chunk primary" title="${esc(next.title)}">${icon('SkipForward', 18)}${t('Next song', 'Następny utwór')}</button>` : ''}
   <button data-do="again" class="chunk ${next ? '' : 'primary'}">${icon('RotateCcw', 17)}${encore}</button></div>
   <div class="result-links">
   ${outcome && score ? `<button data-do="challenge" class="link-button">${icon('Users', 18)}${t('Challenge a friend', 'Rzuć wyzwanie')}</button>` : ''}
   <button data-do="back" class="link-button">${icon('BookOpen', 18)}${t('Songbook', 'Śpiewnik')}</button>
   </div></div>`
}
export function challengeCard(url: string, song: Song, points: number) {
  return `<div class="dialog-top"><h2>${t('Challenge a friend', 'Rzuć wyzwanie')}</h2>${tip('dismiss', t('Close', 'Zamknij'), 'X')}</div>
 <p class="challenge-track">${esc(song.title)}</p><p class="challenge-points">${icon('Trophy', 24)} ${formatScore(points)} / ${formatScore(10000)}</p>
 <p>${t('Take turns on this device or copy a link with the song, mode, tempo and score. Your voice and pasted lyrics stay here.', 'Grajcie na zmianę na tym urządzeniu lub skopiuj link z piosenką, trybem, tempem i wynikiem. Głos i wklejony tekst zostają tutaj.')}</p>
 <input aria-label="${t('Challenge link', 'Link do wyzwania')}" readonly class="invite-url" value="${esc(url)}">
 <div class="challenge-actions">
 <button class="chunk primary" data-do="pass">${icon('Users', 19)}${t('Pass the mic', 'Przekaż mikrofon')}</button>
 <button class="chunk" data-do="copy" aria-live="polite">${icon('Link', 18)}${t('Copy link', 'Kopiuj link')}</button>
 </div>
 <p class="copy-feedback" role="status"></p>`
}
