import '@fontsource-variable/bricolage-grotesque/standard.css'
import '@fontsource-variable/nunito-sans'
import './ui/base.css'
import './ui/library.css'
import { Library } from './ui/library.ts'
import { startStage } from './game/stage.ts'
import { must } from './ui/mark.ts'

const app = must('#app')
const library = new Library(app, (song, requested) => startStage(app, song, () => library.open(), requested))
library.open()
