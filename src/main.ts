import '@fontsource-variable/bricolage-grotesque/standard.css'
import '@fontsource-variable/nunito-sans'
import './ui/base.css'
import './ui/library.css'
import { Library } from './ui/library.ts'
import { startStage, startInvite } from './game/stage.ts'
import { readInvite } from './game/invite.ts'
import { must } from './ui/mark.ts'

const app = must('#app')
const library = new Library(app, (song, requested) => startStage(app, song, () => library.open(), requested))
const invitation = readInvite(location.hash)
if (invitation) {
  history.replaceState(null, '', location.pathname + location.search)
  startInvite(app, invitation, () => library.open())
} else library.open()

// Pasting a challenge URL while the songbook is open can be a same-document navigation.
window.addEventListener('hashchange', () => {
  if (readInvite(location.hash)) location.reload()
})
