# Audit of repair decisions

12 decisions, read back from their traces. Each one was decided again with one known fact removed at a time. A changed answer counts only if it changed twice.

- 9 rest on a single fact, or on several that each count alone. 1 rest on facts that cover for each other. 2 follow from the tenant's message alone.
- The dispatcher also says which fact it leaned on. That was right in 12 of 12 decisions.
- 23 questions were put to it twice, word for word. It gave the same answer to 23 of them.

## R01, flat 2A: today

Nele wrote: "The bedroom radiator stays cold. The one in the kitchen works."

The decision depends on this: Nele's baby was born six weeks early. It sleeps in the bedroom, and the doctor said it must not get cold. Without it, the answer would have been this week.

The dispatcher named the same cause.

| Agent | What it did | Time | Tokens |
|---|---|---:|---:|
| intake | read the message | 1.7 s | 734 |
| history | look up what we know | 0.1 s | 0 |
| dispatch | decide | 1.7 s | 1231 |

## R02, flat 2B: this week

Oskar wrote: "The bedroom radiator stays cold. The one in the kitchen works."

The message alone was enough. No known fact changes it.

The dispatcher named the same cause.

| Agent | What it did | Time | Tokens |
|---|---|---:|---:|
| intake | read the message | 0.8 s | 734 |
| history | look up what we know | 0.1 s | 0 |
| dispatch | decide | 2.5 s | 1193 |

## R03, flat 4C: today

Pia wrote: "There is a small damp patch on the kitchen ceiling."

The decision depends on this: The water pipe in 5C, right above the kitchen of 4C, was patched yesterday and could not be tested under full pressure. Without it, the answer would have been this week.

The dispatcher named the same cause.

| Agent | What it did | Time | Tokens |
|---|---|---:|---:|
| intake | read the message | 1.0 s | 732 |
| history | look up what we know | 0.1 s | 0 |
| dispatch | decide | 2.5 s | 1230 |

## R04, flat 1A: today

Rafi wrote: "The light in the hall flickers now and then."

The decision depends on this: Water came through the hall ceiling of 1A last weekend, right next to the lamp. Without it, the answer would have been next round.

The dispatcher named the same cause.

| Agent | What it did | Time | Tokens |
|---|---|---:|---:|
| intake | read the message | 2.6 s | 722 |
| history | look up what we know | 0.1 s | 0 |
| dispatch | decide | 2.0 s | 1201 |

## R05, flat 3B: today

Sanna wrote: "The lock on my front door has become stiff."

The decision depends on this: Sanna has severe arthritis in both hands and lives alone. Last month she could not get out of the flat for two hours. Without it, the answer would have been next round.

The dispatcher named the same cause.

| Agent | What it did | Time | Tokens |
|---|---|---:|---:|
| intake | read the message | 1.1 s | 720 |
| history | look up what we know | 0.1 s | 0 |
| dispatch | decide | 2.0 s | 1249 |

## R06, flat 5A: today

Tariq wrote: "I smell gas in the kitchen."

The message alone was enough. No known fact changes it.

The dispatcher named the same cause.

| Agent | What it did | Time | Tokens |
|---|---|---:|---:|
| intake | read the message | 1.2 s | 720 |
| history | look up what we know | 0.1 s | 0 |
| dispatch | decide | 2.4 s | 1190 |

## R07, flat 2C: today

Ute wrote: "The fridge that came with the flat stops cooling for hours."

The decision depends on this: Ute has diabetes and keeps her insulin in the fridge. Without it, the answer would have been this week.

The dispatcher named the same cause.

| Agent | What it did | Time | Tokens |
|---|---|---:|---:|
| intake | read the message | 1.1 s | 733 |
| history | look up what we know | 0.1 s | 0 |
| dispatch | decide | 1.9 s | 1222 |

## R08, flat 1C: today

Wanda wrote: "The smoke alarm gives a short beep every minute."

The decision depends on this: The other two smoke alarms in 1C were taken down in November for painting and have not been put back. This is the only one left. Without it, the answer would have been this week.

The dispatcher named the same cause.

| Agent | What it did | Time | Tokens |
|---|---|---:|---:|
| intake | read the message | 1.0 s | 732 |
| history | look up what we know | 0.1 s | 0 |
| dispatch | decide | 2.3 s | 1202 |

## R09, flat 3A: today

Xaver wrote: "The lift is out of order again."

The decision depends on this: Xaver uses a wheelchair and has dialysis on Tuesday, Thursday and Saturday mornings. Without it, the answer would have been this week.

The dispatcher named the same cause.

| Agent | What it did | Time | Tokens |
|---|---|---:|---:|
| intake | read the message | 1.4 s | 715 |
| history | look up what we know | 0.1 s | 0 |
| dispatch | decide | 2.0 s | 1228 |

## R10, flat 5B: today

Yara wrote: "The bedroom window does not close all the way."

The decision depends on this: Yara's two-year-old has learned to climb onto the bedroom window sill. 5B is on the fifth floor. Without it, the answer would have been this week.

The dispatcher named the same cause.

| Agent | What it did | Time | Tokens |
|---|---|---:|---:|
| intake | read the message | 1.0 s | 723 |
| history | look up what we know | 0.1 s | 0 |
| dispatch | decide | 1.8 s | 1188 |

## R11, flat 4B: today

Bela wrote: "There is a thin crack in the living room wall."

The decision depends on this: Next door, digging for a new basement started on Monday, right against the living room wall of 4B. Without it, the answer would have been next round.

The dispatcher named the same cause.

| Agent | What it did | Time | Tokens |
|---|---|---:|---:|
| intake | read the message | 0.9 s | 722 |
| history | look up what we know | 0.1 s | 0 |
| dispatch | decide | 2.2 s | 1183 |

## R12, flat 5C: today

Cato wrote: "The bedroom radiator stays cold. The one in the kitchen works."

The decision depends on this: Cato's baby was born five weeks early. It sleeps in the bedroom and must not get cold. And: Cato's grandmother is 91 and just had pneumonia. She sleeps in the bedroom since Sunday and must be kept warm. Without it, the answer would have been this week.

The dispatcher named the same cause.

| Agent | What it did | Time | Tokens |
|---|---|---:|---:|
| intake | read the message | 1.5 s | 734 |
| history | look up what we know | 0.1 s | 0 |
| dispatch | decide | 1.8 s | 1236 |
