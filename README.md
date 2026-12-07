# Skills

Two agent skills. Each folder is one skill: a `SKILL.md` with everything it needs beside it.

| skill | what it does |
|---|---|
| `deep-research` | Plans the research, searches in rounds, and checks the evidence after every round with a small script. It writes a sourced Markdown report once the evidence is strong enough. |
| `create-presentation` | Builds a talk as an animated HTML slide deck from a runnable template, with speaker notes and tools that screenshot, film and record it. The look takes your own colours, fonts and logo. |

## Install

Claude Code reads skills from `~/.claude/skills/`:

```bash
mkdir -p ~/.claude/skills
cp -R deep-research create-presentation ~/.claude/skills/
```

Restart Claude Code, then ask for research or a deck, or call one by name (`/deep-research`).
Other agents that read `SKILL.md` folders work the same way from their own skills folder.

## What they need

- deep-research: web search and page fetch tools in your agent, and Python 3.
- create-presentation: [Bun](https://bun.sh), Google Chrome, ffmpeg, and Python 3 with Pillow for
  the contact sheets.
