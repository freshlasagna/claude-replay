// The pixel art: Claude, the tool in use and the backdrop, packed for a terminal Raster.
import type { Kind } from '../types'

export const COLUMNS = 28
export const ROWS = 8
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
  '.ooooooooo.',
  '.okoooooko.',
  '.oooooooooo',
  'oooooooooo.',
  '.ooooooooo.',
]
const BLINK = BODY.map(row => row.replaceAll('k', 'o'))
const LEGS = [
  ['..o.o.o.o..', '..o.o.o.o..'],
  ['..o.o.o.o..', '.o..o.o..o.'],
]

type Part = { x: number; y: number; art: string[] }

const HAMMER: Part[] = [
  { x: 14, y: 6, art: ['..www', '..www', '.b...', 'b....'] },
  { x: 14, y: 8, art: ['....ww', 'bbbbww', '....ww'] },
]
const NAIL: Part = { x: 17, y: 11, art: ['.ww.', 'bbbbbb', 'bbbbbb'] }
const SPARKS: Part = { x: 15, y: 8, art: ['y......y', '.y....y.', '........', 'y......y'] }
const WRENCH: Part[] = [
  { x: 13, y: 6, art: ['....w.w', '....www', '...ww..', '..ww...'] },
  { x: 14, y: 8, art: ['....ww', 'wwwww.', '....ww'] },
]
const SCREEN: Part[] = [
  { x: 20, y: 6, art: ['gggggggg', 'gkkkkkkg', 'gkckkkkg', 'gkkkkkkg', 'gkcccckg', 'gggggggg', '..gggg..'] },
  { x: 20, y: 6, art: ['gggggggg', 'gkkkkkkg', 'gkcccckg', 'gkkkkkkg', 'gkcckkkg', 'gggggggg', '..gggg..'] },
]
const PAPER: Part = { x: 18, y: 4, art: ['wwwwwww', 'wgggwww', 'wwwwwww', 'wggggww', 'wwwwwww', 'wgggwww', 'wwwwwww', 'wgggggw', 'wwwwwww'] }
const GLASS: Part = { x: 0, y: 0, art: ['.ccc..', 'c...c.', 'c...c.', '.ccc..', '....b.', '.....b'] }
const DRIVER: Part[] = [
  { x: 14, y: 8, art: ['rrr......', 'rrrwwwwww', 'rrr......'] },
  { x: 14, y: 8, art: ['r.r......', '.r.wwwwww', 'r.r......'] },
]
const SCREW: Part = { x: 23, y: 8, art: ['bbb', 'wbb', 'wbb', 'bbb', 'bbb', 'bbb'] }
const HELMET: Part = {
  x: 0,
  y: 0,
  art: ['....wwwww....', '..ww.....ww..', '.w.......ww.w', 'w...........w', 'w...........w', '.w.........w.', '..wwwwwwwww..'],
}
const SPARKLE = ['y.y', '.y.', 'y.y']
const STARS: ReadonlyArray<readonly [number, number]> = [[1, 2], [23, 3], [22, 12], [2, 12], [25, 8], [18, 0]]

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
  const bob = isFloating ? [0, 0, 1, 2, 2, 1][frame % 6]! : 0
  const x = isFloating ? 8 : kind === 'think' ? 6 : 3
  const y = isFloating ? 5 + bob : 7
  // Floating legs paddle; working legs stay planted.
  const legs = LEGS[isFloating ? beat : 0]!
  const claude: Part = { x, y, art: [...(frame % 24 === 23 ? BLINK : BODY), ...legs] }
  const ground: Part = { x: 0, y: 14, art: ['g'.repeat(WIDTH)] }

  switch (kind) {
    case 'edit':
      return [ground, claude, NAIL, HAMMER[beat]!, ...(beat === 1 ? [SPARKS] : [])]
    case 'run':
      return [ground, claude, SCREEN[beat]!, WRENCH[beat]!]
    case 'read':
      return [ground, claude, PAPER, { ...GLASS, x: 15 + [0, 1, 3, 5, 3, 1][frame % 6]!, y: 4 + (frame % 4) }]
    case 'other':
      return [ground, claude, SCREW, DRIVER[frame % 2]!]
    case 'think': {
      const dots = Array.from({ length: 1 + (Math.floor(frame / 2) % 3) }, (_, i) => ({ x: 18 + i * 3, y: 5 - i * 2, art: ['yy', 'yy'] }))
      return [ground, claude, ...dots]
    }
    default: {
      const stars = STARS.map(([sx, sy], i): Part => ({ x: sx, y: sy, art: (frame + i * 2) % 8 < 3 ? SPARKLE : ['...', '.g.'] }))
      // The helmet sits around the head, one pixel wider than the body on each side.
      return [...stars, claude, ...(kind === 'idle' ? [{ ...HELMET, x: x - 1, y: y - 3 }] : [])]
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
