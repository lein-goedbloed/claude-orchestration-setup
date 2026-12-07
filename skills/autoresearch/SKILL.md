---
name: autoresearch
description: Measure-and-keep loop for one number (bundle kB, page ms, test minutes). Required for every optimisation with a target.
---

Set up once:
1. One meter: a command that prints the score. Frozen for the whole run; never edit it, a budget or a test to pass.
2. The floor: what the minimum could be from first principles (the code and data this screen needs, one network
   round trip). Write it at the top of the log. The target is the floor.
3. A ranked list of ideas, biggest estimated gain first. A baseline measurement as the first log row.

Loop: one idea per commit; measure; keep it if the score is better by more than the noise (and no guard score got
worse), keep it if equal and it deletes code, else `git reset --hard HEAD~1`. Log each try:
`commit  score  status  what was tried`. Do not stop to ask.

Stop at the floor, after three discards in a row with an empty list, or at the time box. Then run the full tests
once and report floor, baseline, final and each kept change with its gain.
