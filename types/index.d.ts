export type Kind = 'idle' | 'think' | 'read' | 'edit' | 'run' | 'other' | 'done'

export type Counts = { read: number; edit: number; run: number; other: number; failed: number }

export type Story = { kind: Kind; line: string; task: string; counts: Counts }

declare module 'claude-code' {
  interface PluginState {
    replay: { story: Story; isOpen: boolean }
  }
}
