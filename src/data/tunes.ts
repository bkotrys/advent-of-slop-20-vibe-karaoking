import type { Edition, TuneID } from './songs.ts'

// Lyrics use hyphens between syllables, underscores between words sung on one
// note, and ~ for a melisma. Scale degrees are one-based, x means a rest,
// and a colon changes the duration from one beat. A slash splits a chord bar.
type Phrase = [text: string, melody: string]
type Stanza = [harmony: string, phrases: Phrase[]]
export interface Note {
  start: number
  end: number
  midi: number
  word: string
  syllable: string
  space: boolean
  line: number
}
export interface Line {
  start: number
  end: number
  first: number
  last: number
  text: string
}
export interface Chord {
  start: number
  end: number
  degree: number
}
export interface Score {
  notes: Note[]
  lines: Line[]
  chords: Chord[]
  length: number
  low: number
  high: number
}
export function pitch(root: number, degree: number) {
  const offset = degree - 1
  return root + [0, 2, 4, 5, 7, 9, 11][((offset % 7) + 7) % 7]! + Math.floor(offset / 7) * 12
}
const jingleVerse: Stanza = [
  '1 1 1 4 4 5 5 1 1 1 1 4 4 5 5 1',
  [
    ['Dash-ing through the snow,', '-2 3 2 1 -2:3 x'],
    ['In a one‑-horse o-pen sleigh,', '-2:0.5 -2:0.5 -2 3 2 1 -1:2 x'],
    ['O’er the fields we go,', '-1 4 3 2 0:3 x'],
    ['Laugh-ing all the way.', '5 5 4 2 3:3 x'],
    ['Bells on bob-tails ring,', '-2 3 2 1 -2:3 x'],
    ['Mak-ing spir-its bright,', '-2 3 2 1 -1:3 x'],
    ['What fun it is to ride and sing', '-1 4 3 2 5 5 5 5'],
    ['A sleigh-ing song to-night! Oh!', '6 5 4 2 1 1 5:2'],
  ],
]
const jingleHook: Stanza = [
  '1 1 1 1 4 1 2 5 1 1 1 1 4 1 5 1',
  [
    ['Jin-gle bells, jin-gle bells,', '3 3 3:2 3 3 3:2'],
    ['Jin-gle all the way!', '3 5 1 2 3:3 x'],
    ['Oh, what fun it is to ride in a', '4 4 4 4 4 3 3 3:0.5 3:0.5'],
    ['One‑-horse o-pen sleigh, hey!', '3 2 2 3 2:2 5:2'],
    ['Jin-gle bells, jin-gle bells,', '3 3 3:2 3 3 3:2'],
    ['Jin-gle all the way!', '3 5 1 2 3:3 x'],
    ['Oh, what fun it is to ride in a', '4 4 4 4 4 3 3 3:0.5 3:0.5'],
    ['One‑-horse o-pen sleigh!', '5 5 4 2 1:3 x'],
  ],
]
const meow: Stanza = [
  '1 4 6 5 1 4 6 5 1 4 6 5 1 4 6 5 4 5 1 1',
  [
    ['Cat on the mic, paws up high!', '5 3:0.5 3:0.5 5:1.5 x:0.5 6 5 4:2'],
    ['See my tail light up the sky.', '3 3 6:1.5 6:0.5 5 3:0.5 2:1.5 x'],
    ['Nine whole lives, one big dream,', '5 3 5:2 6 5 4:1.5 x:0.5'],
    ['Sing so loud they drop the cream!', '3 3 6 6 5 2:0.5 5:1.5 x'],
    ['Me-ow, me-ow, me-ow!', '3 5:2 3 6:2 5 4'],
    ['Who’s the cool-est kit-ty now?', '6 6 8:1.5 6:0.5 5 3 2:1.5 x:0.5'],
    ['Me-ow, me-ow, me-ow!', '3 5:2 3 6:2 5 4'],
    ['I can hear the gold-fish now.', '6 6 8:1.5 6:0.5 5 4 2:2'],
    ['Take a bow, you lit-tle star!', '4 4 6:2 5 4 2 5'],
    ['Where’s my snack?', '5 3 1:4 x:2'],
  ],
]
const wish: Stanza = [
  '5 1 4 2 5 3 6 4/5 1',
  [
    ['We wish you a mer-ry Christ-mas,', 'x:2 -2 1 1:0.5 2:0.5 1:0.5 0:0.5 -1 -1'],
    ['We wish you a mer-ry Christ-mas,', '-1 2 2:0.5 3:0.5 2:0.5 1:0.5 0 -2'],
    ['We wish you a mer-ry Christ-mas,', '-2 3 3:0.5 4:0.5 3:0.5 2:0.5 1 -1'],
    ['And a hap-py New Year!', '-2:0.5 -2:0.5 -1 2 0 1:2 x'],
  ],
]
const tidings: Stanza = [
  '5 1 1 5 5 3 6 4/5 1',
  [
    ['Good tid-ings we bring', 'x:2 -2 1 1 1 0:2'],
    ['To you and your kin.', '0 1 0 -1 -2:2'],
    ['We wish you a mer-ry Christ-mas,', '-2 3 3:0.5 4:0.5 3:0.5 2:0.5 1 -1'],
    ['And a hap-py New Year!', '-2:0.5 -2:0.5 -1 2 0 1:2 x'],
  ],
]
const birthday: Stanza = [
  '5 1 5 5 1 1 4 1/5 1',
  [
    ['Hap-py birth-day to you!', 'x:2 -2:0.75 -2:0.25 -1 -2 1 0:2'],
    ['Hap-py birth-day to you!', '-2:0.75 -2:0.25 -1 -2 2 1:2'],
    ['Hap-py birth-day, dear rock star,', '-2:0.75 -2:0.25 5 3 1 0 -1'],
    ['Hap-py birth-day to you!', '4:0.75 4:0.25 3 1 2 1:2 x'],
  ],
]
const pizza: Stanza = [
  '1 1 4 5 1 1 4 5 6 4 1 5 6 4 1 5 4 5 1 1',
  [
    ['Mid-night, fridge light,', '1 1:2 x 5 5:2 x'],
    ['There’s a slice of pie in sight.', '6 6 5:1.5 4:0.5 5 4 2:2'],
    ['Cold cheese, yes please,', '1 1:2 x 5 5:2 x'],
    ['Bring that pep-per to its knees!', '6 6 5 4 5:1.5 4:0.5 2:2'],
    ['Piz-za! Piz-za!', '6 8:2 x 6 8:2 x'],
    ['Where did all my piz-za go?', '8 8 5 3 5:1.5 4:0.5 2:2'],
    ['Piz-za! Piz-za!', '6 8:2 x 6 8:2 x'],
    ['Check the dog, I think he knows.', '8 8 5 3 5 4 2:2'],
    ['Red sauce on a lit-tle nose,', '6 6 4:1.5 4:0.5 5 4 2:2'],
    ['Case closed!', '5:2 1:4 x:2'],
  ],
]
const star: Stanza = [
  '1 4/1 4/1 5/1 1/4 1/5 1/4 1/5 1 4/1 4/1 5/1',
  [
    ['Twin-kle, twin-kle, lit-tle star,', '1 1 5 5 6 6 5:2'],
    ['How I won-der what you are.', '4 4 3 3 2 2 1:2'],
    ['Up a-bove the world so high,', '5 5 4 4 3 3 2:2'],
    ['Like a dia-mond in the sky.', '5 5 4 4 3 3 2:2'],
    ['Twin-kle, twin-kle, lit-tle star,', '1 1 5 5 6 6 5:2'],
    ['How I won-der what you are.', '4 4 3 3 2 2 1:2'],
  ],
]
const pierogi: Stanza = [
  '1 5 5 1 1 5 5 1 4 1 5 1 4 1 5 1 4 1 5 1',
  [
    ['Rę-ce w_gó-rę, gar-nek gra,', '3 5 3 1 2 4 5:1.5 x:0.5'],
    ['Każ-dy tu wi-de-lec ma.', '2 4 2 0 1 3 5:1.5 x:0.5'],
    ['Ser i ziem-niak, ma-sła gram,', '3 5 3 1 2 4 5:1.5 x:0.5'],
    ['Ca-ły ta-lerz zja-dam sam!', '2 4 2 0 1 3 1:1.5 x:0.5'],
    ['Pie-ro-gi, pie-ro-gi!', '4 6 8:2 3 5 8:2'],
    ['Sa-me tań-czą mo-je no-gi!', '5 4 5 2 3 5 3 1'],
    ['Pie-ro-gi, pie-ro-gi!', '4 6 8:2 3 5 8:2'],
    ['U-cie-ka-ją spod pod-ło-gi!', '5 4 5 2 3 5 3 1'],
    ['Je-den sko-czył mi na nos,', '4 6 8 6 5 3 1:2'],
    ['Daj-cie sos!', '5 2 1:4 x:2'],
  ],
]
const auldVerse: Stanza = [
  '5 1 5 1 4 1 5 4/5 1',
  [
    ['Should auld ac-quain-tance be for-got,', 'x:3 -2 1:1.5 1:0.5 1 3 2:1.5 1:0.5 2'],
    ['And nev-er brought to mind?', '3 1:1.5 1:0.5 3 5 6:3'],
    ['Should auld ac-quain-tance be for-got,', '6 5:1.5 3:0.5 3 1 2:1.5 1:0.5 2'],
    ['And days of auld lang syne?', '3 1:1.5 -1:0.5 -1 -2 1:4'],
  ],
]
const auldChorus: Stanza = [
  '5 1 5 1 4 1 5 4/5 1',
  [
    ['For auld lang syne, my dear,', 'x:3 6 5:1.5 3:0.5 3 1 2:3'],
    ['For auld~ lang~ syne,', '3 1:1.5 1:0.5 3 5 6:3'],
    ['We’ll take a cup of kind-ness yet,', '6 5:1.5 3:0.5 3 1 2:1.5 1:0.5 2'],
    ['For auld~ lang syne.', '3 1:2 -1 -2 1:4'],
  ],
]
const wifi: Stanza = [
  '1 5 1 5 1 5 1/5 1 5/1 5/1 5/6 2/5 1 5 1/5 1',
  [
    ['Oh my Wi‑-Fi, where did you go?', '3 3 4 5 5 4 3 2'],
    ['Just one bar to watch my show.', '1 1 2 3 3:1.5 2:0.5 2:2'],
    ['All the lights are blink-ing green now,', '3 3 4 5 5 4 3 2'],
    ['Yet my cat is stuck on pause.', '1 1 2 3 2:1.5 1:0.5 1:2'],
    ['I have tried to turn it off,', '2 2 3 1 2 3 1:2'],
    ['And to turn it on once a-gain.', '2 3:0.5 4:0.5 3 2 1 2 -2:2'],
    ['Oh my Wi‑-Fi, please re-turn now,', '3 3 4 5 5 4 3 2'],
    ['I can’t read a book a-gain!', '1 1 2 3 2:1.5 1:0.5 1:2'],
  ],
]
const carolNotes = '1:0.5 0:0.5 1:0.5 2:0.5 3:0.5 2:0.5 3:0.5 4:0.5 5 6 5:2'
const betlejem: Stanza = [
  '1 1/5 1 1/5',
  [
    ['Przy-bie-że-li do Be-tle-jem pas-te-rze,', carolNotes],
    ['Gra-jąc skocz-nie Dzie-cią-tecz-ku na li-rze.', carolNotes],
  ],
]
const angels: Stanza = [
  '1 4/1 2 5 1/5 1',
  [
    ['Chwa-ła na wy-so-ko-ści,', '8:2 5 5 6 5 4 3'],
    ['Chwa-ła na wy-so-ko-ści,', '4:2 4 6 5 4 3 2'],
    ['A po-kój na zie-mi.', '3 4 5 3 2:2 1:2'],
  ],
]
const stomarch: Stanza = [
  '1 1 1 5 5 5 5 1 1 1 1 4 5 1',
  [
    ['Sto lat, sto lat,', '5 3:3 5 3:3'],
    ['Niech ży-je, ży-je nam!', '5 6 5 4 3 4:3'],
    ['Sto lat, sto lat,', '4 2:3 4 2:3'],
    ['Niech ży-je, ży-je nam!', '4 5 4 3 2 3:3'],
    ['Jesz-cze raz, jesz-cze raz,', '5 5 3:2 5 5 3:2'],
    ['Niech ży-je, ży-je nam!', '5 8 7 6 5# 6:3'],
    ['Niech ży-je nam!', '7:2 7 7 8:3 x'],
  ],
]
const treeHook: Phrase[] = [
  ['O Christ-mas tree, O Christ-mas tree,', '-2 1:1.5 1:0.5 1 2 3:1.5 3:0.5 3'],
  ['How love-ly are thy branch-es!', '3 2:0.5 3:0.5 4 0 2 1:2'],
]
const tree: Stanza = [
  '5 1 1 1 5 1 1 1 1 5 1 1 4 4 5 5 1 1 1 1 5 1',
  [
    ['', 'x:2'],
    ...treeHook,
    ...treeHook,
    ['Thy leaves are green in sum-mer-time,', '5 5 3 6 5 5 4 4:2'],
    ['And stay so green in win-ter-time.', '4 4 2 5 4 4 3 3:2'],
    ...treeHook,
    ['', 'x'],
  ],
]
const book: Record<TuneID, Stanza[]> = {
  jingle: [jingleVerse, jingleHook],
  cat: [meow],
  wish: [wish, tidings, wish],
  birthday: [birthday, birthday],
  pizza: [pizza],
  twinkle: [star],
  pierogi: [pierogi],
  betlejem: [betlejem, angels, angels, betlejem, angels, angels],
  auld: [auldVerse, auldChorus],
  wifi: [wifi],
  stolat: [stomarch, stomarch],
  tree: [tree],
}

const cache = new Map<TuneID, Score>()
export function scoreFor(tune: Edition): Score {
  const existing = cache.get(tune.id)
  if (existing) return existing
  const notes: Note[] = [],
    lines: Line[] = [],
    chords: Chord[] = []
  let pos = 0,
    bar = 0
  for (const [harmony, phrases] of book[tune.id]) {
    for (const degrees of harmony.split(' ')) {
      const parts = degrees.split('/')
      const value = tune.meter / parts.length
      for (const d of parts) {
        chords.push({ start: bar, end: bar + value, degree: Number(d) })
        bar += value
      }
    }
    for (const [text, melody] of phrases) {
      const first = notes.length
      const syllables = text.split(' ').flatMap((word) =>
        word
          .replaceAll('~', '-~')
          .split('-')
          .map((syllable, index) => ({
            word: word.replace(/[-~]/g, '').replaceAll('_', ' '),
            syllable: syllable.replace('~', '').replaceAll('_', ' '),
            space: index === 0,
          })),
      )
      let vocal = 0
      for (const symbol of melody.split(' ')) {
        const [name = 'x', len = '1'] = symbol.split(':')
        const end = pos + Number(len)
        if (name !== 'x') {
          const syl = syllables[vocal++]
          if (!syl) throw new Error('Missing syllable on ' + text + ' @' + vocal)
          const midi = pitch(tune.root, Number.parseInt(name, 10)) + Number(name.endsWith('#'))
          notes.push({ start: pos, end, midi, line: lines.length, ...syl })
        }
        pos = end
      }
      if (!text) continue
      if (syllables.length !== vocal) throw new Error('Extra syllable on ' + text + ' @' + vocal)
      lines.push({
        first,
        last: notes.length - 1,
        start: notes[first]!.start,
        end: notes.at(-1)!.end,
        text: text.replace(/[-~]/g, '').replaceAll('_', ' '),
      })
    }
    if (pos !== bar) throw new Error(tune.id + ' · ' + pos + ' beats of melody / ' + bar + ' of chords')
  }
  const pitches = notes.map((n) => n.midi)
  const score: Score = {
    notes,
    lines,
    chords,
    length: pos,
    low: Math.min(...pitches),
    high: Math.max(...pitches),
  }
  cache.set(tune.id, score)
  return score
}
export const duration = (tune: Edition, speed = 1) =>
  ((scoreFor(tune).length + tune.meter * 2) * 60) / (tune.bpm * speed)
