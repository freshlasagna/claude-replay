import { expect, mock, test } from 'claude-code/testing'

const PANE = {
  plugin: 'replay',
  surface: 'terminal',
  component: 'Pane',
  requestId: 'replay',
  props: {
    title: 'replay',
    isFocused: false,
    bodyColumns: 48,
    placement: 'inline',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

const done = { answer: '', isAborted: false, reason: 'answer', durationMs: 1000 } as const

test('subtitles follow the task, the current tool and the recap', async ($, on) => {
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  on('tool.call', (_, e) =>
    e.tool === 'Bash' ? { isError: true, result: 'no', text: 'no' } : { result: {} },
  )

  await $.turn.start({ text: 'Fix the login test\nmore detail', turnId: '1' })
  await $.tool.call({ tool: 'Read', file_path: '/app/src/auth.ts' })
  await $.tool.call({ tool: 'Edit', file_path: '/app/src/auth.ts', old_string: 'a', new_string: 'b' })
  await $.tool.call({ tool: 'Bash', command: 'npm test', description: 'Run the tests' })
  await $.tool.call({ tool: 'Read', file_path: '/app/helper.ts', agentId: 'sub' })

  const ui = await $.ui.mount(PANE)
  expect((await ui.find({ type: 'Text', text: /Task:/ }))?.text).toBe('Task: Fix the login test')
  expect((await ui.find({ type: 'Text', text: /Running/ }))?.text).toBe('Running: Run the tests')
  expect((await ui.find({ type: 'Text', text: /read 1/ }))?.text).toBe(
    'read 1 · edited 1 · ran 1 · 1 failed',
  )
  expect(await ui.find({ type: 'Raster' })).toBeDefined()
  await ui.unmount()

  await $.turn.complete({ ...done, turnId: '1' })
  const after = await $.ui.mount(PANE)
  expect((await after.find({ type: 'Text', text: /Done/ }))?.text).toBe('Done.')
  await after.unmount()
})

test('/replay opens the window, then closes it, and animates only while open', async ($, on) => {
  const clock = mock.clock(on)
  let isOpen = false
  let frames = 0
  on('ui.panes', () => ({ value: isOpen ? [{ id: 'replay', title: 'replay', isShown: true, isFocused: false, isPlaced: true }] : [] }))
  on('ui.open', () => {
    isOpen = true
    return { value: { isPlaced: true } }
  })
  on('ui.close', () => {
    isOpen = false
    return { value: undefined }
  })
  on('ui.blit', () => {
    frames += 1
    return { value: {} }
  })

  const run = () =>
    $.command.run({
      command: 'replay',
      args: '',
      origin: { kind: 'composer' },
      presentation: { isFullscreen: false, columns: 100 },
    })

  await run()
  expect(isOpen).toBe(true)
  await clock.advance(600)
  expect(frames).toBeGreaterThan(1)

  await run()
  expect(isOpen).toBe(false)
  const stopped = frames
  await clock.advance(600)
  expect(frames).toBe(stopped)
})
