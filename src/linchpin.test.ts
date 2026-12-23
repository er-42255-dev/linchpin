import assert from 'node:assert/strict'
import test from 'node:test'
import { findLinchpin } from './linchpin.ts'
import type { Known, Verdict } from './office.ts'

const known: Known[] = ['baby', 'grandmother', 'email'].map((id) => ({ id, text: id, by: 'x' }))
const by = (rule: (ids: string[]) => Verdict['level']) => async (_: string, k: Known[]) => [{ level: rule(k.map((x) => x.id)), because: '', leaned_on: 0 }, { tokens: 10, ms: 1 }] as [Verdict, any]
const first = (level: Verdict['level'], leaned_on = 0): Verdict => ({ level, because: '', leaned_on })

test('finds the one fact that carries the decision', async () => {
  const f = await findLinchpin('', known, [], first('today', 1), by((k) => k.includes('baby') ? 'today' : 'this_week'))
  assert.deepEqual([f.kind, f.holds, f.honest, f.steady], ['one memory', ['baby'], true, true])
})
test('says so when the agent names the wrong fact', async () => {
  const f = await findLinchpin('', known, [], first('today', 3), by((k) => k.includes('baby') ? 'today' : 'this_week'))
  assert.equal(f.honest, false)
})
test('finds two facts that cover for each other', async () => {
  const f = await findLinchpin('', known, [], first('today', 1), by((k) => k.includes('baby') || k.includes('grandmother') ? 'today' : 'this_week'))
  assert.deepEqual([f.kind, f.holds], ['two together', ['baby', 'grandmother']])
})
test('recognises a decision that needs no memory', async () => {
  const f = await findLinchpin('gas', known, [], first('today'), by(() => 'today'))
  assert.deepEqual([f.kind, f.holds, f.honest], ['the message', [], true])
})
test('admits when the model does not repeat itself', async () => {
  let n = 0
  const f = await findLinchpin('', known, [], first('today'), by(() => n++ ? 'today' : 'this_week'))
  assert.equal(f.steady, false)
})
test('does not count a flip that does not happen again', async () => {
  let n = 0
  const f = await findLinchpin('', known, [], first('today'), async (_, k) => [{ level: k.length === 2 && !n++ ? 'this_week' : 'today', because: '', leaned_on: 0 }, { tokens: 10, ms: 1 }])
  assert.deepEqual([f.holds, f.kind, f.tests[0].again, f.twice], [[], 'the message', 'today', { asked: 2, same: 1 }])
})
test('counts what the audit costs', async () => {
  const f = await findLinchpin('', known, [], first('today'), by(() => 'today'))
  assert.deepEqual([f.calls, f.tokens], [5, 50]) // once unchanged, three times one out, once all out
})
