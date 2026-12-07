---
name: setup
description: Install the orchestration setup in the current project (rules file, scripts, workflow docs), measured on this machine. Use when the user asks to set up the orchestration setup, the orchestrator workflow, or this plugin.
---

Follow `${CLAUDE_PLUGIN_ROOT}/SETUP.md` step by step, for the current project.

This is the plugin install: the agents (builder, searcher, reviewer) and the skills (review-loop, land, autoresearch,
closeout) already come with the plugin. So in SETUP step 3, copy only `${CLAUDE_PLUGIN_ROOT}/template/.` into the
project root, and skip the agents and skills copy.

The plugin folder is replaced on every update: never write anything into it.
