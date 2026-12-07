import { atom, read, update } from 'claude-code'
import type { Register, Timer } from 'claude-code'

import type { Story } from '../types'
import { COLUMNS, ROWS, cellsOf } from './scene'
import { IDLE, NO_COUNTS, kindOf, lineFor, recapOf, short } from './story'

const PANE = 'replay'
const STAGE = 'stage'
const FRAME_MS = 180
const PANE_ROWS = ROWS + 3
// Width asked for when the pane docks beside the transcript.
const PANE_COLUMNS = COLUMNS + 4

const story = atom({ plugin: 'replay', key: 'story' } as const, IDLE as Story)

export const register: Register = on => {
  let timer: Timer | undefined
  let frame = 0

  const stop = () => {
    timer?.cancel()
    timer = undefined
  }

  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'replay', description: 'Watch Claude work, in pixels (again or Esc closes)', immediate: true })
    return next(e)
  })

  on('command.run', { command: 'replay' }, async $ => {
    const panes = await $.ui.panes()
    if (panes.some(pane => pane.id === PANE)) {
      stop()
      await $.ui.close({ id: PANE })
      return { text: 'Replay closed.' }
    }

    await $.ui.open({ id: PANE, title: 'replay', focus: true, closeOnEscape: true, rows: PANE_ROWS, columns: PANE_COLUMNS })
    stop()
    timer = $.clock.every(FRAME_MS, () => {
      frame += 1
      void read($, story).then(({ kind }) =>
        $.ui.blit({ requestId: PANE, key: STAGE, cells: cellsOf(kind, frame), columns: COLUMNS, rows: ROWS }),
      )
    })
    return { text: 'Replay opened. Esc or /replay closes it.' }
  })

  // The person's close mark or Esc: nothing left to animate.
  on('ui.close', { id: PANE }, ($, e, next) => {
    stop()
    return next(e)
  })

  // Subagents have turns and tools of their own: only the main session is shown.
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      const task = short(e.text)
      await update($, story, before => ({
        kind: 'think' as const,
        line: 'Thinking…',
        task: task === '' || task.startsWith('<') ? before.task : task,
        counts: NO_COUNTS,
      }))
    }
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)
    const kind = kindOf(e.tool)
    await update($, story, before => ({
      ...before,
      kind,
      line: lineFor(e.tool, e),
      counts: { ...before.counts, [kind]: before.counts[kind] + 1 },
    }))
    const result = await next(e)
    if (result.isError) {
      await update($, story, before => ({
        ...before,
        counts: { ...before.counts, failed: before.counts.failed + 1 },
      }))
    }
    return result
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      await update($, story, before => ({ ...before, kind: 'done' as const, line: e.isAborted ? 'Stopped.' : 'Done.' }))
    }
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { kind, line, task, counts } = await read($, story)
    const table = $.ui.resolve(e)
    const { Box, Text } = table
    const recap = recapOf(counts)

    return (
      <Box flexDirection="column" alignItems="center">
        {'Raster' in table ? (
          <table.Raster key={STAGE} columns={COLUMNS} rows={ROWS} cells={cellsOf(kind, frame)} />
        ) : null}
        <Text bold wrap="truncate-end">
          {line}
        </Text>
        {task === '' ? null : (
          <Text dimColor wrap="truncate-end">
            Task: {task}
          </Text>
        )}
        {recap === '' ? null : (
          <Text dimColor wrap="truncate-end">
            {recap}
          </Text>
        )}
      </Box>
    )
  })
}
