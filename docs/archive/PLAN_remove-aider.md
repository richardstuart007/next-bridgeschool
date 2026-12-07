# PLAN_remove-aider — next-bridgeschool

## Title
Remove leftover Aider files and the out-of-date .nvmrc

## Background / agreed decisions
- Aider is not used (user only uses Claude). Its files in this project are left over from the
  local-LLM (Ollama) setup, which is being removed on this PC in the pc-setup session.
- `.nvmrc` says Node 22; Node 26 is now the only Node on this PC and nothing reads the file.
  User agreed (2026-12-07) to delete it.

## Plan
- [x] 1. Delete `.aider.conf.yml`, `.aider.chat.history.md`, `.aider.input.history`,
      `.aider.tags.cache.v4/` from the project root (untracked — ignored by the global `.aider*`
      pattern).
- [x] 2. Delete `.nvmrc` (tracked — shows as a deletion in git).

## Changes
- Deleted the 4 Aider files/folders (not in git, so no diff).
- Deleted `.nvmrc`.
- 2026-12-07: checked this PC (DESKTOP-52I55MD) for other Aider/Ollama leftovers — none: no
  `aider-chat` in Python 3.12, no `aider`/`ollama` command, no Ollama folders, PATH entry, env
  var, process or winget entry, no `.aider*` files in home or other repos. Deleted the outdated
  `project_local_llm_setup.md` memory note (and its MEMORY.md line) in `memory/c--Users-richa`.
