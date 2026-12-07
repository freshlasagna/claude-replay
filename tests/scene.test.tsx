import { expect, test } from 'claude-code/testing'

import { COLUMNS, ROWS, cellsOf } from '../hooks/scene'

const KINDS = ['idle', 'think', 'read', 'edit', 'run', 'other', 'done'] as const

test('every scene fills the canvas and moves', () => {
  const bytes = COLUMNS * ROWS * 12
  const base64Length = Math.ceil(bytes / 3) * 4

  for (const kind of KINDS) {
    const frames = [0, 1, 2, 3, 4, 5].map(frame => cellsOf(kind, frame))
    expect(frames[0]?.length).toBe(base64Length)
    expect(new Set(frames).size).toBeGreaterThan(1)
  }
})
