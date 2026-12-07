# replay

A Claude Code mod: `/replay` opens a small window where a pixel Claude does what your session is doing, with subtitles.

| Claude is | You see |
|---|---|
| waiting | floating in a space helmet |
| thinking | dots rising |
| reading or searching | a magnifying glass over a page |
| editing | a hammer |
| running a command | a wrench and a screen |
| using another tool | a screwdriver |
| done | sparkles |

Under the picture: the current step, your task (first line of the last prompt) and a count of what was done this turn.
Run `/replay` again or press Esc to close it. The picture needs the terminal; subagents' work is not shown.

## Install

At the prompt of a terminal session:

```
/plugin install replay --marketplace freshlasagna/claude-replay
```

From a shell:

```sh
claude plugin install replay --marketplace freshlasagna/claude-replay
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with
`freshlasagna/claude-replay`, then Add plugin.

Answer `y` to add the marketplace, then pick a scope.

## About

An unofficial fan project, not affiliated with or endorsed by Anthropic. The Claude character belongs to Anthropic; the
MIT license covers this code, not that character.
