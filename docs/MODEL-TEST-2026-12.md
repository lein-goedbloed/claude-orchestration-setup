# Model test, December 2026: Sonnet 5.6 or Opus 5.6 as the builder

20 tasks from our own codebase (a commerce app), 22 to 29 December 2026. The ten larger tasks were graded by
Google's Gemini Neon, on high and xhigh effort, without model names.

## Conclusions

1. **Small, clear task with a test behind it: Sonnet, medium.** Both models solved 10 of 10; Sonnet cost less than half.
2. **Larger task with several parts: Opus, medium.** Gemini Neon preferred Opus on 10 of 10, blind.
3. **More effort did not close the gap.** Sonnet at xhigh scored 6.1 against 8.1 for Opus at medium.
4. **Hidden tests alone are not enough.** They could not tell the two models apart. The review found the difference.
5. **Use the smallest setup that does the job.** On five larger tasks a full team scored about the same as one Opus
   builder, for three times the cost. Use a team when parts can really run side by side, or when risky work needs
   separate reviewers.

6. **Sonnet stays cheaper after repairs, by less than $2 per larger task.** For that, Opus started with 4 high-severity findings
   instead of 14, and had none left after one repair round, where Sonnet still had 2.

## Results

| Small fixes, 10 tasks | Sonnet 5.6, medium | Opus 5.6, medium |
|---|---|---|
| Solved | 10 of 10 | 10 of 10 |
| Cost per task, mean | $0.30 | $0.67 |
| Cost per task, lowest to highest | $0.17 to $0.58 | $0.29 to $1.51 |

| Larger tasks, round 1 (5 tasks) | Sonnet 5.6, medium | Opus 5.6, medium | Full team |
|---|---|---|---|
| Blind grade, 1 to 10 | 7.2 | 8.9 | 8.8 |
| Findings as graded (high / medium / low) | 4 / 13 / 9 | 0 / 2 / 10 | 1 / 4 / 9 |
| Hidden tests | 22 of 22 | 22 of 22 | 22 of 22 |
| Cost | $10.28, and $3.25 for repairs | $22.95, no repair round | $68.94, its own reviews included |

The team was one Opus planner (high), 11 builder runs on both models, 8 reviewer runs and one researcher. Its price
includes its own reviews; the two single builders had none. Against the single Opus builder, the team was graded higher
on two of the five tasks and lower on three.

| Larger tasks, round 2 (5 other tasks) | Sonnet 5.6, xhigh | Opus 5.6, medium |
|---|---|---|
| Blind grade, 1 to 10 | 6.1 | 8.1 |
| Findings as graded (high / medium / low) | 14 / 22 / 11 | 4 / 14 / 23 |
| Hidden tests | all passed but one, which looked in the wrong place | the same |
| Cost of building | $20.76 | $30.24 |
| Cost of one repair round | $11.66 | $10.90 |
| Total | $32.42 | $41.14 |
| Findings left after that round (high / medium / low) | 2 / 4 / 5 | 0 / 2 / 9 |

Both repair rounds had the same order: close every high and medium finding and each low that is a real fault, on the same
newer version of the code. The gap in cost went from 31% ($20.76 against $30.24) to 21% ($32.42 against $41.14). The version we ship is the Opus one; it had a second, smaller round after that, to about $44.
Sonnet's repairs include about $0.50 for a pause at a usage limit. Neon's grades and findings
are from before the repairs. After them, a fresh Claude reviewer (Opus, xhigh) checked each version with the same questions:
that is the last row. We read both high findings in the code. Both were in database changes: one is stopped by our landing
check, the other would have held up incoming messages for a short moment.

Costs are API list prices. On a subscription you do not get this bill, you reach your limit sooner.

## Who did what, on which level

| Job | Model and effort |
|---|---|
| Briefs and hidden tests, handing out the tasks | Opus 5.6, high |
| Building, small fixes and round 1 | Sonnet 5.6, medium and Opus 5.6, medium |
| Building, round 2 | Sonnet 5.6, xhigh and Opus 5.6, medium |
| Blind grades, round 1 | Gemini Neon, xhigh for the two builders, high for the team (two days later) |
| Blind grades, round 2 | Five fresh Gemini Neon reviewers on xhigh, one per task, led by Neon on high |
| Check after the repairs of round 2 | A fresh Opus 5.6, xhigh |

**Why Sonnet went to xhigh in round 2.** Medium is the default Anthropic advises to start with, so round 1 used it for both. Sonnet lost.
The owner expected Sonnet to be the right builder, so round 2 gave it a better chance: in FrontierCode 2.0 Sonnet 5.6 goes from
46.6% on medium to 52.1% on xhigh, and max adds nothing. Opus 5.6 hardly moves (56.0% to 57.6%, for 2.3 times the price), so it
stayed on medium. The two rounds had different tasks: compare grades within a round, not between rounds.

**What was built.** Round 1: erase raw customer messages when a shop leaves; limits on typed input; one trace number per sent
message; the same amounts on the quote PDF and the order page; open source licences with the app. Round 2: check what 45 server
functions receive; refuse chat files that can run code; report a nightly job that keeps failing; tell an old tab there is a new
version; a daily limit on AI cost per shop.

## How we tested

- **Small fixes:** bugs we had already fixed. Each model started from the code before the fix, with a brief that named the
  problem and the place. The original test decided.
- **Larger tasks:** open tasks from an audit, for example "check the body of 45 server functions", "a daily limit on AI
  cost per shop" and "show when a nightly job keeps failing".
- Both models got the same brief, word for word, and the same starting commit.
- The hidden tests were written before any result was read. In round 1 we ran them on the starting code first: 7 of 22
  passed there, 22 of 22 after the work. No builder saw them.
- **Gemini Neon graded the work without model names**: correct, complete, safe, simple, tested, 100 grades for the two
  builders. The reading order changed per task. In round 1 the single builders were graded on xhigh and the team on high. In
  round 2 Neon led on high, with five fresh reviewers on xhigh, one per task. A ready-made version of the brief is in
  [BLIND-REVIEW-BRIEF.md](BLIND-REVIEW-BRIEF.md).
- We checked the high-severity findings in the code. In round 1, Opus went from 2 medium findings to none and Sonnet from 4
  high to none, with 7 medium left. A reviewer is a second opinion, not the truth.

## What the tests missed, one example

One task was to refuse input that does not fit. Sonnet's check let a date of the wrong type through. The code then
treated the message as not scheduled and would send it at once. The hidden tests did not ask about that; the reviewer
did. Opus's version refused the wrong type, but still let text through that is not a date. We found that one ourselves,
later, while writing this down.

## What went wrong in the test

- One hidden database test of round 2 (failing nightly jobs) failed on both versions as it was written: it searched for the
  result in one fixed place, and each model had put it somewhere else. Of its six checks, one failed on Sonnet's version
  and three on Opus's. Opus, as the lead, read the result by hand: on both, the failing and the stopped job show by name.
  Until v1.8.2 this page said "all passed". That was not exact.
- The builders had to work without subagents. Opus used one once, to read a page with file limits. Its cost is counted.
- One small task had a wrong answer key and was replaced. One key and one hidden test were repaired, the same way for both.
- One Sonnet run started at the wrong effort level. We threw it away and started again.
- One of Sonnet's repairs in round 1 brought in a new fault, which the database check stopped.
- We publish no times: other work ran on the same laptop, and it fell asleep during a run.

## What it does not show

- Whether the same holds for your code. Do the test below.
- Anything about vague tasks, or about reviewing and planning. Those levels are still our own choice.
- One codebase, one run per task: a direction, not proof.
- Full neutrality: the briefs and hidden tests were written with Opus, which may have helped Opus a little.

## Do it yourself

1. Pick five tasks you finished before.
2. Go back to the code from before the change.
3. Give two models the same brief.
4. Run your tests, then let a fresh model review both versions without names, best of all one from another company. Use
   [BLIND-REVIEW-BRIEF.md](BLIND-REVIEW-BRIEF.md).
