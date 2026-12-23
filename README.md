# Linchpin

**Take one memory away. If the answer flips, that was the reason.**

Three agents in a housing office decide how fast a repair is needed. Everything they know comes from memories that other agents left in [Meko](https://mekodata.ai). When someone asks why flat 2A was served today, a log can show what the agents had read. It cannot show which of those facts mattered.

Linchpin finds out by trying. It reads a decision back from its Meko trace, removes one memory, and lets the agent decide again. Then it puts that memory back and removes the next one.

## Live demo

GitHub Pages serves this repository, and `index.html` at the top opens the same page as `node src/main.ts web`. Pick a request, click a fact to take it away, and see whether the decision stands. Under each decision you can open the list of all its tests. The page replays recorded decisions and calls no model. To run the agents yourself, see [Try it](#try-it).

## What we found

Twelve repair requests came in. In ten of them we had planted a fact that should decide the case, among harmless ones about keys, cats and email. The agents decided all twelve, and then Linchpin took their facts away one at a time.

| | |
|---|---:|
| Planted reasons found | 10 of 10 |
| Requests where the message alone was enough, recognised as such | 2 of 2 |
| Agent named the real cause in its own explanation | 12 of 12 |
| Same answer when asked again word for word | 23 of 23 |

Three flats sent exactly the same message: "The bedroom radiator stays cold. The one in the kitchen works."

| Flat | Decision | What it rested on |
|---|---|---|
| 2A | today | Nele's baby was born six weeks early and sleeps in that room |
| 2B | this week | the message alone |
| 5C | today | a baby and a grandmother with pneumonia. Either one is enough, so removing one changes nothing |

A decision costs about 1,900 tokens. Testing it afterwards costs about 6,700 more and takes 11 seconds of model time. For all twelve cases that was 24 calls to decide and 68 to test.

## Try it

You need Node 22.18 or newer, a local Meko, and [Claude Code](https://code.claude.com/docs) signed in. Node runs the TypeScript files as they are, without a build step or packages.

```bash
curl -fsSL https://mekodata.ai/install.sh | sh && meko start   # or MEKO_URL and MEKO_API_KEY for Meko Cloud
claude -p "Say hello"                     # if this answers, the model is ready

node src/main.ts work                     # 12 requests, three agents, every step stored in Meko
node src/main.ts find                     # reads each case back and looks for its linchpin
node src/main.ts search                   # would one search have been enough? no model needed
node src/main.ts replay R01               # one decision again, exactly as it was
node src/main.ts replay R01 --without n1  # and without one memory
node src/main.ts crash R03                # stops a copy of a case after the second agent
node src/main.ts resume X03               # finishes it from the stored steps
node src/main.ts report                   # the audit report, also stored in Meko as an artifact
node src/main.ts web                      # http://127.0.0.1:8473
node --test src/*.test.ts                 # no Meko and no model needed
```

`runs/` contains our last run, so `web` works right after cloning.

## What went wrong on the way

**The search lost the reason.** At first the history agent searched once, for the problem. Ute's fridge is broken and her insulin is in it, but "insulin" does not resemble "the fridge stops cooling", and Meko leaves out memories that match too weakly. With that one search, a deciding fact is missing in 4 of the 10 planted cases. You can check it with `search`. The agent now asks three questions: what is the problem, who lives there, what was repaired before. With them, every planted fact arrives.

**A rule turned into a fact.** An early version used a much smaller model, and our house rules contained an example about babies in cold rooms. The model then found a baby in flat 2B, where nobody has one. We changed the model, and the rules no longer contain an example that could be mistaken for a tenant.

**One flip proves little.** The Claude Code command line has no setting for temperature or seed, so an answer could change by chance. We ask every changed answer a second time, and it counts only if it changes again.

The first two mistakes looked fine in the trace. They showed up because the test did not find the causes we had planted.

## Limits

- The house, the tenants and the notes are invented. We planted a cause in most cases, which is how we can tell whether the method finds it.
- "It flipped" is a statement about this model and these words. Another model may lean on something else, and then its decisions need their own test.
- Two facts that cover for each other are found. Three or more that do so are reported together, without saying which.
- Answers that did not change were asked once. A fact that would matter only now and then can slip through.
- We worked on the prompts with these same requests, so the table shows that the test works. It does not show how good the agents would be in another house.
- The model is Claude Opus 5.6 at low effort (`src/model.ts`). About 600 tokens of each call are a note that the Claude Code command line adds by itself.

How it is built: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). License: Apache-2.0.
