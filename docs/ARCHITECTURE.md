# How a decision is made, and how it is taken apart

## Making it

Three agents pass one case along. Each step is stored in Meko before the next one starts, and the next one reads it back from there.

| Step | Agent | Reads | Leaves behind |
|---|---|---|---|
| 1 | intake | the tenant's message | place and problem in a few words |
| 2 | history | three searches in the memories of this flat, and the house rules from the knowledge base | the list of memories it handed over |
| 3 | dispatch | the message, those memories, the rules | today, this week or next round, one reason, and the fact it leaned on |

The memories were written by other agents: the one that shows flats, the one that answers letters, the one that keeps the keys, the one that books repairs. None of them knew what their note would be used for.

The three searches ask about the problem, about who lives there and their health, and about earlier repairs and damage. One search was not enough: insulin does not sound like a broken fridge, so Meko rated it below its cut-off and left it out.

Because the case file is the only link between the steps, a stopped case is no special case. `resume` looks at which steps have a turn and runs the rest.

## Taking it apart

1. Read the case file. Take the message, the memories and the rules exactly as dispatch saw them.
2. Ask again with nothing removed. The answer has to be the same. If it is not, the case is marked unsteady and its result should not be trusted.
3. Ask again once for each memory, with that memory left out.
4. If the answer moved, ask the same thing once more. If it moves again, that memory carried the decision. The model has no fixed seed, so one change alone does not count.
5. If no single memory moved it, leave all of them out. If the answer still holds, the message alone was enough. If it falls, two facts were covering for each other, and pairs are tried until one is found.
6. Compare the result with the fact dispatch said it leaned on.

A case costs one more model call per memory, plus two. The case with two facts that cover for each other took nine. It runs after the decision, so nobody waits for it.

## What is stored where

- Datapack `linchpin-house`: memories about flats, one conversation per case, and one memory per finding, so that an agent can later ask which decisions rest on a fact.
- Datapack `linchpin-rules`: the house rules. Kept apart, because rules are not evidence and are never left out.
- Artifact `audit-report.md`: the report, generated from the traces.
