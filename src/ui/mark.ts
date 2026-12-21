import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleHelp,
  Disc3,
  Dices,
  Drum,
  ExternalLink,
  Gamepad2,
  Gauge,
  Hand,
  Headphones,
  Heart,
  History,
  Keyboard,
  Link,
  ListMusic,
  ListPlus,
  LoaderCircle,
  Maximize,
  Mic,
  MicOff,
  MicVocal,
  Minimize,
  Minus,
  Music2,
  Pause,
  PencilLine,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Search,
  Settings2,
  Shuffle,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Star,
  Timer,
  Trash2,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
  type IconNode,
} from 'lucide'
const icons = {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleHelp,
  Disc3,
  Dices,
  Drum,
  ExternalLink,
  Gamepad2,
  Gauge,
  Hand,
  Headphones,
  Heart,
  History,
  Keyboard,
  Link,
  ListMusic,
  ListPlus,
  LoaderCircle,
  Maximize,
  Mic,
  MicOff,
  MicVocal,
  Minimize,
  Minus,
  Music2,
  Pause,
  PencilLine,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Search,
  Settings2,
  Shuffle,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Star,
  Timer,
  Trash2,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
}
export type Glyph = keyof typeof icons
const svgContent = (i: IconNode) =>
  i
    .map(
      ([tag, props]) =>
        `<${tag} ${Object.entries(props)
          .map(([k, v]) => (k === 'key' ? '' : k + '="' + v + '"'))
          .join(' ')}/>`,
    )
    .join('')
const paths: Partial<Record<Glyph, string>> = {}
export const icon = (name: Glyph, size = 20, fill = false) =>
  `<svg aria-hidden="true" class="i i-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round">${(paths[name] ??= svgContent(icons[name]))}</svg>`

export const esc = (str: string) =>
  str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
export const clock = (seconds: number) => {
  const n = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
}
export const yt = `<svg class="yt" viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" rx="5.6" fill="#fa1424"/><path d="M11 5.4 19 10l-8 4.6" fill="white"/></svg>`
export const bolt = `<svg class="bolt" viewBox="0 0 36 42" aria-hidden="true"><path d="M18 2 6 22l10-1-4 18 20-25-11 2L30 2Z" fill="#ffca22" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.8"/></svg>`
export function sleeve(art: number) {
  const i = art % 12
  return `<span aria-hidden="true" class="sleeve ${art >= 12 ? 'encore' : ''}" style="--x:${((i % 4) * 100) / 3}%;--y:${Math.floor(i / 4) * 50}%"></span>`
}

export function tip(
  action: string,
  label: string,
  glyph: Glyph,
  options: {
    id?: string
    active?: boolean
    size?: number
    solid?: boolean
    cls?: string
    disabled?: boolean
  } = {},
) {
  const { id, active, size, solid, cls, disabled } = options
  return `<button type="button" class="icon-btn ${cls ?? ''}" data-do="${action}" ${id ? 'data-song="' + id + '"' : ''} ${disabled ? 'disabled' : ''} title="${esc(label)}" aria-label="${esc(label)}" ${active === undefined ? '' : 'aria-pressed="' + active + '"'}>${icon(glyph, size, solid)}</button>`
}
export const brand = `<button type="button" data-do="home" class="brand" aria-label="Mic Drop Karaoke"><img width="54" height="54" src="./mic.svg" alt=""><span>Mic<span>Drop</span></span></button>`
export function must<T extends Element = HTMLElement>(selector: string, parent: ParentNode = document): T {
  const el = parent.querySelector<T>(selector)
  if (!el) throw new Error('Missing ' + selector)
  return el
}

let timer = 0
export function toast(message: string, glyph: Glyph = 'Check') {
  let el = document.querySelector<HTMLElement>('#toast')
  if (!el) {
    el = document.createElement('div')
    el.id = 'toast'
    el.setAttribute('role', 'status')
    document.body.append(el)
  }
  el.innerHTML = icon(glyph) + esc(message)
  el.classList.add('visible')
  clearTimeout(timer)
  timer = window.setTimeout(() => el?.classList.remove('visible'), 2300)
}
