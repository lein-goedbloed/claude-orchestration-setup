# Changelog

## v1.0.1 (2026-12-07)

- Usage rule: use the weekly limit to 100%, at the latest on the last day before the reset (was: stop new work at
  98%). Unused budget does not carry over. In `template/AGENTS.md`, the lead-chat brief and `docs/WHY.md`.

## v1.0.0 (2026-12-07)

- Installable as a Claude Code plugin: `/plugin install orchestration-setup --marketplace LeinAISystems/claude-orchestration-setup`,
  then `/orchestration-setup:setup` in your project.
- Agents and skills moved to the plugin layout (`agents/`, `skills/`); the project files stay in `template/`.
- Land check finds its base (origin/main, else main) and turns red when the comparison fails.
- `weekly-usage.mjs` counts every model call once across transcript files (resumed sessions repeat calls) and says why
  when it finds no transcripts.
- Numbers recounted with every call counted once: context re-read per commit 45.9M to 17.6M over five weeks.
- Social preview image and plugin icon.

## 2026-12-07

First version, from five weekly reviews of our own setup.
