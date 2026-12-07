import { expect, mock, test } from 'claude-code/testing'

const BAND = {
  plugin: 'replay',
  surface: 'terminal',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: true,
    maxRows: 30,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 30 },
    view: {},
  },
} as const

const open = {
  command: 'replay',
  args: '',
  origin: { kind: 'composer' },
  presentation: { isFullscreen: false, columns: 100 },
} as const

const done = { answer: '', isAborted: false, reason: 'answer', durationMs: 1000 } as const

test('subtitles follow the task, the current tool and the recap', async ($, on) => {
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  on('tool.call', (_, e) =>
    e.tool === 'Bash' ? { isError: true, result: 'no', text: 'no' } : { result: {} },
  )

  mock.clock(on)
  await $.command.run(open)
  await $.turn.start({ text: 'Fix the login test\nmore detail', turnId: '1' })
  await $.tool.call({ tool: 'Read', file_path: '/app/src/auth.ts' })
  await $.tool.call({ tool: 'Edit', file_path: '/app/src/auth.ts', old_string: 'a', new_string: 'b' })
  await $.tool.call({ tool: 'Bash', command: 'npm test', description: 'Run the tests' })
  await $.tool.call({ tool: 'Read', file_path: '/app/helper.ts', agentId: 'sub' })

  const ui = await $.ui.mount(BAND)
  expect((await ui.find({ type: 'Text', text: /Task:/ }))?.text).toBe('Task: Fix the login test')
  expect((await ui.find({ type: 'Text', text: /Running/ }))?.text).toBe('Running: Run the tests')
  expect((await ui.find({ type: 'Text', text: /read 1/ }))?.text).toBe(
    'read 1 · edited 1 · ran 1 · 1 failed',
  )
  expect(await ui.find({ type: 'Raster' })).toBeDefined()
  await ui.unmount()

  await $.turn.complete({ ...done, turnId: '1' })
  const after = await $.ui.mount(BAND)
  expect((await after.find({ type: 'Text', text: /Done/ }))?.text).toBe('Done.')
  await after.unmount()
})

test('/replay shows a narrow box, hides it again, and animates only while shown', async ($, on) => {
  const clock = mock.clock(on)
  let frames = 0
  on('ui.blit', () => {
    frames += 1
    return { value: {} }
  })

  await $.command.run(open)
  const shown = await $.ui.mount(BAND)
  const box = await shown.find({ type: 'Box', key: 'box' })
  expect(box?.props.width).toBe(30)
  await clock.advance(600)
  expect(frames).toBeGreaterThan(1)
  await shown.unmount()

  await $.command.run(open)
  const hidden = await $.ui.mount(BAND)
  expect(await hidden.find({ type: 'Raster' })).toBeUndefined()
  const stopped = frames
  await clock.advance(600)
  expect(frames).toBe(stopped)
  await hidden.unmount()
})
