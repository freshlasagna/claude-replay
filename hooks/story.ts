// What the subtitles say. No drawing here.
import type { Counts, Kind, Story } from '../types'

const MAX_TEXT = 70

export const NO_COUNTS: Counts = { read: 0, edit: 0, run: 0, other: 0, failed: 0 }
export const IDLE: Story = { kind: 'idle', line: 'Floating. Waiting for a task.', task: '', counts: NO_COUNTS }

type ToolKind = 'read' | 'edit' | 'run' | 'other'

const READERS = ['Read', 'Grep', 'Glob', 'WebFetch', 'WebSearch']
const EDITORS = ['Edit', 'Write', 'NotebookEdit']
const RUNNERS = ['Bash', 'PowerShell']

export const kindOf = (tool: string): ToolKind => {
  if (READERS.includes(tool)) return 'read'
  if (EDITORS.includes(tool)) return 'edit'
  if (RUNNERS.includes(tool)) return 'run'
  return 'other'
}

export const short = (text: string): string => {
  const line = (text.trim().split('\n')[0] ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ')
  const letters = Array.from(line)
  return letters.length > MAX_TEXT ? `${letters.slice(0, MAX_TEXT - 1).join('')}…` : line
}

const textOf = (input: object, key: string): string => {
  const value = (input as Record<string, unknown>)[key]
  return typeof value === 'string' ? value : ''
}

const fileOf = (input: object): string =>
  (textOf(input, 'file_path') || textOf(input, 'notebook_path')).split('/').pop() || 'a file'

export const lineFor = (tool: string, input: object): string => {
  switch (tool) {
    case 'Read':
      return short(`Reading ${fileOf(input)}`)
    case 'Edit':
    case 'NotebookEdit':
      return short(`Editing ${fileOf(input)}`)
    case 'Write':
      return short(`Writing ${fileOf(input)}`)
    case 'Grep':
    case 'Glob':
      return short(`Searching for ${textOf(input, 'pattern')}`)
    case 'WebSearch':
      return short(`Searching the web: ${textOf(input, 'query')}`)
    case 'WebFetch':
      return 'Reading a web page'
    case 'Agent':
      return short(`Sending a helper: ${textOf(input, 'description')}`)
    default:
      break
  }
  if (RUNNERS.includes(tool)) {
    // The description, or only the program's name: a command can hold a secret.
    const program = textOf(input, 'command').trim().split(/\s+/).find(word => !word.includes('=')) ?? 'a command'
    return short(`Running: ${textOf(input, 'description') || program}`)
  }
  return short(`Using ${tool.split('__').pop() ?? tool}`)
}

export const recapOf = ({ read, edit, run, other, failed }: Counts): string =>
  [
    read > 0 ? `read ${read}` : '',
    edit > 0 ? `edited ${edit}` : '',
    run > 0 ? `ran ${run}` : '',
    other > 0 ? `${other} other` : '',
    failed > 0 ? `${failed} failed` : '',
  ]
    .filter(Boolean)
    .join(' · ')
