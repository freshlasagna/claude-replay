import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import type { Story } from '../types'
import { COLUMNS, ROWS, cellsOf } from './scene'
import { IDLE, NO_COUNTS, kindOf, lineFor, recapOf, short } from './story'

const STAGE = 'stage'
const FRAME_MS = 180
// The picture plus a border on each side.
const BOX_COLUMNS = COLUMNS + 2

const story = atom({ plugin: 'replay', key: 'story' } as const, IDLE as Story)
const isOpen = atom({ plugin: 'replay', key: 'isOpen' } as const, false)

type Screen = { frame: number; site: string | undefined; timer: Timer | undefined }

const stop = (screen: Screen) => {
  screen.timer?.cancel()
  screen.timer = undefined
}

function start($: EngineInterface, screen: Screen) {
  stop(screen)
  screen.timer = $.clock.every(FRAME_MS, () => {
    screen.frame += 1
    const requestId = screen.site
    if (requestId === undefined) return
    void read($, story).then(({ kind }) =>
      $.ui.blit({ requestId, key: STAGE, cells: cellsOf(kind, screen.frame), columns: COLUMNS, rows: ROWS }),
    )
  })
}

export const register: Register = on => {
  // `site` is where the box is drawn, as the last render named it: what a repaint addresses.
  const screen: Screen = { frame: 0, site: undefined, timer: undefined }

  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'replay', description: 'Show or hide a small box of Claude at work', immediate: true })
    // A reload drops the timer but keeps the box open.
    if (await read($, isOpen)) start($, screen)
    return next(e)
  })

  on('command.run', { command: 'replay' }, async $ => {
    const shouldOpen = !(await read($, isOpen))
    await update($, isOpen, () => shouldOpen)
    if (shouldOpen) start($, screen)
    else stop(screen)
    return { text: shouldOpen ? 'Replay shown. /replay hides it.' : 'Replay hidden.' }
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

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || !(await read($, isOpen))) return next(e)
    screen.site = e.requestId

    const { kind, line, task, counts } = await read($, story)
    const table = $.ui.resolve(e)
    const { Box, Text } = table
    const recap = recapOf(counts)

    return (
      <Box>
        <Box key="box" flexDirection="column" borderStyle="round" borderColor="#d97757" width={BOX_COLUMNS}>
          {'Raster' in table ? (
            <table.Raster key={STAGE} columns={COLUMNS} rows={ROWS} cells={cellsOf(kind, screen.frame)} />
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
      </Box>
    )
  })
}
