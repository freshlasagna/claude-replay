// The pixel art: Claude, the tool in use and the backdrop, packed for a terminal Raster.
import type { Kind } from '../types'

export const COLUMNS = 44
export const ROWS = 11
const WIDTH = COLUMNS
// Two pixels to a cell, one above the other.
const HEIGHT = ROWS * 2

const COLORS: Record<string, number> = {
  o: 0xd97757, // Claude
  k: 0x141413, // eyes
  w: 0xd1cfc5, // helmet, paper, steel
  g: 0x73726c, // ground, shadow
  y: 0xffe0a3, // sparks
  b: 0x8c5a3c, // wood
  r: 0xc0453a, // screwdriver grip
  c: 0x6a9bcc, // lens, screen text
}

const BODY = [
  '..oooooooooooo..',
  '..oooooooooooo..',
  '..okoooooooooko.',
  '..oooooooooooooo',
  '..oooooooooooooo',
  'oooooooooooooo..',
  'oooooooooooooo..',
  '..oooooooooooo..',
]
const LEGS = [
  ['...o.o....o.o...', '...o.o....o.o...'],
  ['...o.o....o.o...', '..o..o...o..o...'],
]
const FACE = BODY.map((row, y) => (y === 2 ? '..okooooooookoo.' : row))

type Part = { x: number; y: number; art: string[] }

const HAMMER: Part[] = [
  { x: 21, y: 8, art: ['..wwww', '..wwww', '..bb..', '.bb...', 'bb....'] },
  { x: 22, y: 11, art: ['.....ww', 'bbbbbww', '.....ww', '.....ww'] },
]
const NAIL: Part = { x: 27, y: 15, art: ['.ww.', '.gg.', 'bbbbbbbb', 'bbbbbbbb'] }
const SPARKS: Part = { x: 25, y: 11, art: ['y.......y', '.y.....y', '.........', 'yy.....yy'] }
const WRENCH: Part[] = [
  { x: 22, y: 7, art: ['.....w.w', '.....w.w', '.....www', '....ww..', '...ww...', '..ww....'] },
  { x: 22, y: 10, art: ['......ww', '.....ww.', 'wwwwwww.', '.....ww.', '......ww'] },
]
const SCREEN: Part[] = [
  { x: 32, y: 6, art: ['gggggggggg', 'gkkkkkkkkg', 'gkckkkkkkg', 'gkkkkkkkkg', 'gkcccckkkg', 'gkkkkkkkkg', 'gggggggggg', '...gggg...'] },
  { x: 32, y: 6, art: ['gggggggggg', 'gkkkkkkkkg', 'gkcccccckg', 'gkkkkkkkkg', 'gkcckkkkkg', 'gkkkkkkkkg', 'gggggggggg', '...gggg...'] },
]
const PAPER: Part = { x: 29, y: 4, art: ['wwwwwwwww', 'wgggggwww', 'wwwwwwwww', 'wggggggww', 'wwwwwwwww', 'wggggwwww', 'wwwwwwwww', 'wgggggggw', 'wwwwwwwww', 'wwwwwwwww'] }
const GLASS: Part = { x: 0, y: 0, art: ['.cccc..', 'c....c.', 'c.w..c.', 'c....c.', '.cccc..', '....bb.', '.....bb'] }
const DRIVER: Part[] = [
  { x: 22, y: 11, art: ['rrrr.......', 'rrrrwwwwwww', 'rrrr.......'] },
  { x: 23, y: 11, art: ['r.r........', '.r.rwwwwwww', 'r.r........'] },
]
const SCREW: Part = { x: 34, y: 10, art: ['bbbb', 'wwbb', 'wwbb', 'bbbb', 'bbbb', 'bbbb', 'bbbb', 'bbbb', 'bbbb'] }
const HELMET: Part = {
  x: 0,
  y: 0,
  art: ['.....wwwwww.....', '...ww......ww...', '..w.......ww..w.', '.w.............w', '.w.............w', 'w..............w', 'w..............w', '.w............w.', '..wwwwwwwwwwww..'],
}
const SPARKLE = ['y.y', '.y.', 'y.y']
const STARS: ReadonlyArray<readonly [number, number]> = [[3, 3], [38, 5], [33, 17], [7, 18], [41, 12], [27, 2]]

const stamp = (pixels: string[], { x, y, art }: Part): void => {
  art.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx += 1) {
      const color = row[dx]
      const px = x + dx
      const py = y + dy
      if (color && color !== '.' && px >= 0 && px < WIDTH && py >= 0 && py < HEIGHT) {
        pixels[py * WIDTH + px] = color
      }
    }
  })
}

const partsOf = (kind: Kind, frame: number): Part[] => {
  const beat = Math.floor(frame / 2) % 2
  const isFloating = kind === 'idle' || kind === 'done'
  const bob = isFloating ? [0, 0, 1, 2, 2, 1][frame % 6]! : beat
  const x = isFloating || kind === 'think' ? 14 : 6
  const y = isFloating ? 7 + bob : 9 + (kind === 'think' ? 0 : bob)
  // Floating legs paddle; working legs stay planted.
  const legs = LEGS[isFloating ? beat : 0]!
  const claude: Part = { x, y, art: [...(frame % 24 === 23 ? BODY.map(r => r.replaceAll('k', 'o')) : FACE), ...legs] }
  const ground: Part = { x: 0, y: 19, art: ['g'.repeat(WIDTH)] }

  switch (kind) {
    case 'edit':
      return [ground, claude, NAIL, HAMMER[beat]!, ...(beat === 1 ? [SPARKS] : [])]
    case 'run':
      return [ground, claude, SCREEN[beat]!, WRENCH[beat]!]
    case 'read':
      return [ground, claude, PAPER, { ...GLASS, x: 26 + [0, 2, 4, 6, 4, 2][frame % 6]!, y: 5 + (frame % 4) }]
    case 'other':
      return [ground, claude, SCREW, DRIVER[frame % 2]!]
    case 'think': {
      const dots = Array.from({ length: 1 + (Math.floor(frame / 2) % 3) }, (_, i) => ({ x: 28 + i * 4, y: 6 - i * 2, art: ['yy', 'yy'] }))
      return [ground, claude, ...dots]
    }
    default: {
      const stars = STARS.map(([sx, sy], i): Part => ({ x: sx, y: sy, art: (frame + i * 2) % 8 < 3 ? SPARKLE : ['...', '.g.'] }))
      return [...stars, claude, ...(kind === 'idle' ? [{ ...HELMET, x, y: y - 4 }] : [])]
    }
  }
}

const UPPER = 0x2580
const LOWER = 0x2584
const SPACE = 0x20
const DEFAULT = 0x01000000

/** One frame as Raster cells: base64 of a `[glyph, foreground, background]` triplet per cell. */
export const cellsOf = (kind: Kind, frame: number): string => {
  const pixels: string[] = new Array<string>(WIDTH * HEIGHT).fill('.')
  partsOf(kind, frame).forEach(part => stamp(pixels, part))

  const words = new Uint32Array(COLUMNS * ROWS * 3)
  for (let row = 0; row < ROWS; row += 1) {
    for (let column = 0; column < COLUMNS; column += 1) {
      const top = COLORS[pixels[row * 2 * WIDTH + column]!]
      const bottom = COLORS[pixels[(row * 2 + 1) * WIDTH + column]!]
      const cell =
        top !== undefined
          ? [UPPER, top, bottom ?? DEFAULT]
          : bottom !== undefined
            ? [LOWER, bottom, DEFAULT]
            : [SPACE, DEFAULT, DEFAULT]
      words.set(cell, (row * COLUMNS + column) * 3)
    }
  }
  return new Uint8Array(words.buffer).toBase64()
}
