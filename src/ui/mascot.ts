// Original SVG puppet. Head, paw, mouth, tail and microphone have separate
// pivots so performance feedback follows the transport, even after a seek.
export function mascot() {
  return `<svg class="mascot" viewBox="0 0 450 346" aria-hidden="true" focusable="false">
 <defs>
 <pattern id="screen-tone" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
 <circle cx="2" cy="2" r="1.25" fill="#613008"/>
 </pattern>
 <clipPath id="mouth-hole"><path d="M183 150Q216 143 254 148Q263 197 221 202Q193 200 183 150Z"/></clipPath>
 </defs>
 <g stroke="#171415" stroke-linecap="round" stroke-linejoin="round" stroke-width="5.6" fill="#ff9429">
 <ellipse cx="227" cy="324" rx="154" ry="12" fill="#181329" stroke="none" opacity=".8"/>
 <g data-part="tail">
 <path d="M189 298C151 336 52 326 46 277S103 214 107 249C112 279 81 265 82 276Q87 299 161 260Z"/>
 <path d="M68 252Q87 235 105 241C96 218 52 231 48 259ZM47 281L69 284L54 296ZM90 317L98 293L105 319ZM127 316L124 297L142 315Z" fill="#1b1512" stroke="none"/>
 <path d="M52 274Q63 312 153 300L170 312Q68 341 52 274" fill="url(#screen-tone)" stroke="none"/>
 </g>
 <path d="M185 222Q134 243 145 304Q111 294 108 314Q107 330 161 325Q181 322 181 302L208 272M259 222Q305 241 300 303Q328 294 332 313Q332 329 281 324Q264 319 265 295L235 274"/>
 <path fill="#fff3cd" d="M145 304Q130 290 112 302Q99 310 107 322Q112 329 154 325L163 323Q164 310 145 304ZM302 302Q324 290 336 310Q341 330 287 325L277 322Q278 310 302 302Z"/>
 <path d="M120 324Q116 314 125 311M136 324Q132 315 140 314M322 324Q328 316 318 311M307 324Q313 315 304 312" fill="none" stroke-width="3.7"/>
 <g data-part="body">
 <g data-part="arm">
 <path d="M181 205Q109 198 81 142L44 160Q83 248 163 252"/>
 <path d="M95 168L94 195L79 171M116 188L106 212L101 182" fill="#171415" stroke="none"/>
 <path d="M49 172Q23 169 19 135Q18 120 31 116L16 78Q11 55 31 58Q41 58 45 70L56 98Q64 85 76 94L83 65Q88 46 103 51Q116 55 110 75L102 112Q106 137 90 154Q80 171 49 172Z"/>
 <path d="M31 116Q62 108 64 131Q65 147 40 146Q67 144 64 158M49 106Q50 91 61 95Q75 97 70 122Q66 130 60 126M75 100Q84 88 93 98Q101 106 88 126Q81 136 71 124" fill="none" stroke-width="4.3"/>
 <path d="M49 166L87 149 98 164 57 184Z" fill="#171415"/>
 <path d="M62 171L65 170M78 164L81 163" stroke="#fff4dd" stroke-width="6"/>
 </g>
 <path d="M170 178Q126 235 166 294C195 324 274 307 287 275Q303 227 259 177Z"/>
 <path d="M178 192L168 233L183 227Q165 274 206 290Q259 309 270 255L262 227L279 234L253 191Z" fill="#fff0c9" stroke="none"/>
 <path d="M139 209Q99 200 86 228Q102 221 116 238Q132 256 157 226L174 208Q119 207 94 185Q114 153 162 188Z" fill="#ef352d"/>
 <path d="M132 202Q104 211 115 232M164 213L132 211" fill="none" stroke-width="3.6"/>
 <path d="M141 180Q207 201 276 179L279 207Q245 238 192 251Q173 238 147 217Z" fill="#ff3d32"/>
 <path d="M147 195Q167 215 214 219L172 212Q191 223 211 224" stroke-width="3.3" fill="none"/>
 <g data-part="head">
 <path d="M132 114Q102 33 122 22Q146 15 189 54Q229 42 261 54Q304 14 320 24Q335 37 310 115L333 128L318 139L332 158L312 158Q295 208 226 212Q151 215 128 165L105 161L120 146L102 136Z"/>
 <path d="M137 83Q122 38 134 39Q147 39 166 62ZM278 62Q307 30 309 43Q310 64 300 86Z" fill="#ff7a79" stroke-width="4"/>
 <path d="M201 53L216 78L222 52L232 74L244 51M120 126L151 134L120 142ZM123 150L152 148L128 162ZM316 129L289 137L320 140ZM312 148L289 151L311 159Z" fill="#191313" stroke="none"/>
 <path d="M137 164Q130 185 190 204L250 206Q295 193 307 167L297 177Q261 197 208 193Z" stroke="none" fill="url(#screen-tone)"/>
 <path d="M156 159C155 129 186 121 219 130C248 115 293 136 276 167Q264 191 235 202Q199 215 167 177L151 181Z" fill="#fff3cf" stroke="none"/>
 <g data-part="mouth">
 <path d="M183 150Q216 143 254 148Q263 197 221 202Q193 200 183 150Z" fill="#1b1518"/>
 <g clip-path="url(#mouth-hole)">
 <path d="M187 208Q191 168 217 183Q256 166 254 208" fill="#fe6e80" stroke-width="3"/>
 <path d="M214 182L222 188" fill="none" stroke-width="3"/>
 <path d="M185 149L200 167L207 149M231 148L242 165L251 147" fill="ivory" stroke-width="3"/>
 </g></g>
 <g data-part="shades">
 <path d="M111 81Q161 72 209 91Q219 95 234 88Q273 75 330 80L326 95Q318 98 311 111Q302 135 277 134Q249 136 234 109Q222 91 209 108Q196 137 164 134Q144 135 133 113L115 95Z" fill="#161314"/>
 <path d="M139 91L164 89L145 111ZM152 115L172 90L179 91ZM253 96L281 90L259 115ZM268 119L288 90L299 90Z" fill="#fff7db" stroke="none"/>
 </g>
 <path d="M178 147Q199 168 220 145Q238 165 260 145" fill="#fff3cf" stroke-width="4"/>
 <path d="M207 134Q219 128 232 134Q231 141 220 146Q206 141 207 134Z" fill="#382025" stroke-width="3.6"/>
 <path d="M214 136L217 135" stroke="#fff6de" stroke-width="2.6"/>
 <path d="M164 150L89 139M162 156Q119 157 95 170M272 149L342 138M275 157Q307 156 341 170" fill="none" stroke-width="3.3"/>
 </g>
 <g data-part="mic">
 <path d="M303 290Q323 345 375 320Q431 287 393 257Q379 245 364 260" stroke-width="6" fill="none"/>
 <path d="M260 244Q279 224 298 221Q322 232 324 257Q303 286 271 277"/>
 <g transform="rotate(-19 297 226)">
 <path d="M283 202H311L306 297H289Z" fill="#1f1b1b"/>
 <path d="M290 278H306V288H290Z" fill="#bbb2a4" stroke-width="2.8"/>
 <rect x="268" y="146" width="57" height="77" rx="23" fill="#ded8c4"/>
 <path d="M312 154Q334 172 316 211Q309 220 295 220Q315 195 312 154Z" fill="#888a94" stroke="none"/>
 <path d="M279 162H291M273 173H291M271 184H291M273 195H291M281 206H291M302 162H315M302 173H321M302 184H322M302 195H320M302 206H313" stroke-width="5"/>
 <path d="M298 155V212" stroke="ivory" stroke-width="3"/>
 <path d="M275 233C279 217 316 213 323 230Q331 245 320 264Q313 276 289 268Q266 266 275 253C266 249 266 239 275 233Z"/>
 <path d="M275 233Q284 226 299 230M275 253Q285 246 300 250M322 229Q316 244 307 251" fill="none" stroke-width="4"/>
 </g>
 </g>
 </g>
 <g data-part="marks" stroke-width="4">
 <path d="M353 68L363 42L366 62L388 55L370 83L364 70Z" fill="#ffd12d"/>
 <path d="M370 178L380 199L400 190L383 210L400 226L376 218L363 237L366 214L344 211L365 201Z" fill="#ff8abb"/>
 <path d="M68 26L70 7M51 31L36 18M393 137L411 143M390 123L413 112" fill="none" stroke="#ffcd33" stroke-width="5"/>
 <path d="M352 103L343 116M344 94L335 102" stroke="#fff6d8" fill="none"/>
 </g>
 </g></svg>`
}

export class Puppet {
  private parts: Record<string, SVGElement>
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  constructor(parent: HTMLElement) {
    this.parts = Object.fromEntries(
      Array.from(parent.querySelectorAll<SVGElement>('[data-part]')).map((el) => [el.dataset.part, el]),
    )
  }
  animate(beat: number, power: number, energy: number) {
    const b = beat * Math.PI
    const bounce = (1 - Math.cos(2 * b)) / 2
    const x = this.reduced ? 0 : Math.sin(b * 0.5)
    const damp = this.reduced ? 0 : 1
    const force = (0.5 + energy * 0.5) * damp
    const open = this.reduced ? 0.56 : 0.14 + 0.86 * Math.min(1, power)
    const rotate = (part: string, degrees: number, cx: number, cy: number, extra = '') =>
      this.parts[part]?.setAttribute('transform', `${extra} rotate(${degrees} ${cx} ${cy})`)
    rotate('body', x * 3, 220, 286, `translate(0 ${-bounce * 10 * force})`)
    rotate('head', x * 6 + Math.sin(b) * 5 * damp, 220, 166, `translate(0 ${-bounce * 5 * force})`)
    rotate('shades', Math.sin(b) * 1.5 * force, 221, 100)
    rotate('arm', Math.sin(b) * 13 * force - 2, 165, 216)
    rotate('tail', Math.sin(b * 0.5) * 13 * force, 172, 285)
    rotate('mic', Math.cos(b + 0.5) * 7 * force - 3 * power, 270, 240)
    rotate('marks', x * 4, 220, 140)
    this.parts.mouth?.setAttribute('transform', `translate(0 ${150 * (1 - open)}) scale(1 ${open})`)
  }
}
