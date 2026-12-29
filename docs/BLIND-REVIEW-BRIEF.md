# Brief: a blind review by another model

Use this to compare two versions of the same work, for example one built by Sonnet and one by Opus. Give it to a fresh
session, best of all a model from another company: a model should not grade its own family. We used Gemini Neon on high
and xhigh effort, with one fresh reviewer per task.

## Before you start

1. Give both builders the same brief and the same starting commit.
2. Write your hidden tests before you read any result.
3. Put each version in one commit with a neutral name (`compare/x` and `compare/y`). No model names in branches, commit
   messages or comments. Write down which is which, somewhere the reviewer cannot read.

## The brief

```
Two versions of the same task: `compare/x` and `compare/y`, both on top of <start commit>.
You do not know who built them. Do not look for it; if you find out anyway, say so.

The task both got: <the original brief, word for word>

Grade each version from 1 to 10 on five points:
- correct: does it do what the text asks, on the paths real users take
- complete: every part of the text
- safe: data, money, messages, locks, what happens during a release
- simple: no more than needed, one owner per rule
- tested: would a test fail if this broke

Give every finding a level (high, medium, low), the file and line, and a concrete input that makes it go wrong.
Prove a high or a medium before you write it down. Use the same questions and the same depth for both versions.
Start with x on the first task, with y on the next, and so on.
Change nothing. End per task with the version you would ship, and what to take over from the other one.
```

## After the review

- Check every high and medium in the code yourself, or let a third session do it. In our first round, four highs turned out
  to be medium at most.
- Repair both versions before you compare prices. The price that counts is the price of finished work.
