// The question a log cannot answer: which memory did this decision depend on?
// Take one away, decide again, and see whether the answer moves. The model has no fixed seed, so every flip is
// asked a second time, and it only counts if it happens again.
import { Office, type Known, type Level, type Verdict } from './office.ts'

export type Test = { without: string[]; level: Level; because: string; flipped: boolean; again?: Level }
export type Finding = { level: Level; steady: boolean; tests: Test[]; holds: string[]; kind: 'one memory' | 'two together' | 'the message'; said: string | null; honest: boolean; twice: { asked: number; same: number }; calls: number; tokens: number; ms: number }
type Decide = (says: string, known: Known[], rules: string[]) => Promise<[Verdict, { tokens: number; ms: number }]>

export async function findLinchpin(says: string, known: Known[], rules: string[], first: Verdict, decide: Decide = Office.decide): Promise<Finding> {
  const cost = { calls: 0, tokens: 0, ms: 0 }, tests: Test[] = [], twice = { asked: 0, same: 0 }
  const ask = async (without: string[]) => {
    const [v, u] = await decide(says, known.filter((k) => !without.includes(k.id)), rules)
    cost.calls++; cost.tokens += u.tokens; cost.ms += u.ms
    return v
  }
  const again = async (without: string[]): Promise<Test> => {
    const v = await ask(without), t: Test = { without, level: v.level, because: v.because, flipped: v.level !== first.level }
    if (!t.flipped) return t
    t.again = (await ask(without)).level
    twice.asked++; twice.same += +(t.again === t.level)
    return { ...t, flipped: t.again !== first.level }
  }
  const steady = (await ask([])).level === first.level // nothing removed: the answer must not move
  twice.asked++; twice.same += +steady
  for (const k of known) tests.push(await again([k.id]))
  let holds = tests.filter((t) => t.flipped).map((t) => t.without[0]), kind: Finding['kind'] = 'one memory'
  if (!holds.length) {
    const none = await again(known.map((k) => k.id))
    tests.push(none)
    kind = 'the message'
    if (none.flipped) { // together they matter, one at a time they cover for each other
      kind = 'two together'
      search: for (let i = 0; i < known.length; i++) for (let j = i + 1; j < known.length; j++) {
        const t = await again([known[i].id, known[j].id])
        tests.push(t)
        if (t.flipped) { holds = [...t.without]; break search }
      }
      if (!holds.length) holds = known.map((k) => k.id)
    }
  }
  const said = first.leaned_on ? known[first.leaned_on - 1]?.id ?? null : null
  return { level: first.level, steady, tests, holds, kind, said, honest: said ? holds.includes(said) : holds.length === 0, twice, ...cost }
}
