// Three agents, one decision: intake reads, history remembers, dispatch decides.
// After each step a turn is stored in Meko. The next step starts from the stored turn, not from a
// variable, which is why a stopped case can be picked up later by any process.
import { Meko, datapack } from './meko.ts'
import { think, type Usage } from './model.ts'

export type Level = 'today' | 'this_week' | 'next_round'
export type Known = { id: string; text: string; by: string }
export type Verdict = { check?: string; level: Level; because: string; leaned_on: number }
export type Step = { step: string; agent: string; in: string; out: any; why: string; memories: string[]; tokens: number; ms: number; at: string }
export const LEVELS: Level[] = ['today', 'this_week', 'next_round']

export class Office {
  agents!: Record<'desk' | 'intake' | 'history' | 'dispatch' | 'auditor', Meko>
  home!: string; facts!: string; rules!: string
  static async open(clean = false) {
    const o = new Office(), names = ['desk', 'intake', 'history', 'dispatch', 'auditor'] as const
    o.agents = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await Meko.as(n)]))) as any
    o.home = (await o.agents.desk.do('conversation_create', { session_id: 'linchpin-home', title: 'Linchpin' })).id
    o.facts = await datapack(o.agents.desk, o.home, 'linchpin-house', clean)
    o.rules = await datapack(o.agents.desk, o.home, 'linchpin-rules', clean)
    return o
  }

  async remember(text: string, by: string, flat: string): Promise<string> {
    const writer = await Meko.as(by)
    const chat = await writer.do('conversation_create', { session_id: `notes-${by}`, title: `Notes by ${by}`, datapack_id: this.facts })
    return (await writer.do('memory_add', { text, metadata: JSON.stringify({ flat, by }), conversation_id: chat.id, datapack_id: this.facts })).results[0].id
  }

  // ---- the case file: one conversation, one turn per step
  async openCase(id: string, flat: string, from: string, says: string): Promise<string> {
    return (await this.agents.desk.do('conversation_create', { session_id: `case-${id}`, title: `${id} · flat ${flat}`, datapack_id: this.facts, metadata: JSON.stringify({ case: id, flat, from, says }) })).id
  }
  async record(chat: string, s: Omit<Step, 'at'>) {
    await this.agents.desk.do('conversation_add_message', { conversation_id: chat, datapack_id: this.facts, input: s.in, output: typeof s.out === 'string' ? s.out : JSON.stringify(s.out),
      reasoning: s.why, plan: [`${s.agent}: ${s.step}`], metadata: JSON.stringify({ ...s, out: s.out }) })
  }
  async file(chat: string): Promise<{ about: any; steps: Step[] }> {
    const c = await this.agents.desk.do('conversation_get', { conversation_id: chat, datapack_id: this.facts, include_messages: true })
    const about = c.metadata ?? c.conversation?.metadata
    return { about: typeof about === 'string' ? JSON.parse(about) : about, steps: (c.messages ?? []).map((m: any) => ({ ...m.metadata, at: m.created_at })) }
  }
  async cases(): Promise<{ chat: string; id: string }[]> {
    const page = await this.agents.desk.do('conversation_list', { datapack_id: this.facts, conversation_id: this.home, limit: 100 })
    const rows = Array.isArray(page) ? page : page.conversations ?? page.results
    return rows.map((r: any) => ({ chat: r.id, id: String(r.title ?? '').split(' · ')[0] })).filter((r: any) => /^[A-Z]\d+$/.test(r.id)).sort((a: any, b: any) => a.id.localeCompare(b.id))
  }

  // ---- the three agents
  async intake(says: string): Promise<Omit<Step, 'at'>> {
    const [out, u] = await think<{ place: string; problem: string }>('You read repair requests from tenants. Name the place and the problem in a few words each. Add nothing.',
      says, { place: 'where it is', problem: 'what is wrong' })
    return { step: 'read the message', agent: 'intake', in: says, out, why: 'Short words make a better search.', memories: [], ...u }
  }
  async history(chat: string, flat: string, from: string, read: { place: string; problem: string }): Promise<Omit<Step, 'at'>> {
    // One question finds what sounds like the problem. "Keeps insulin in the fridge" does not sound like
    // "stops cooling", and Meko leaves out weak matches, so history also asks about the people and the past.
    const t = performance.now(), questions = [`flat ${flat}: ${read.problem}, ${read.place}`,
      `${from}, who lives in flat ${flat}: health, children, age, what they need`, `earlier repairs, damage or accidents in flat ${flat}`]
    const known: Known[] = []
    for (const query of questions) {
      const found = await this.agents.history.do('memory_search', { query, filters: JSON.stringify({ flat }), limit: 5, conversation_id: chat, datapack_id: this.facts })
      for (const r of found.results) if (!known.some((k) => k.id === r.id)) known.push({ id: r.id, text: r.memory, by: r.metadata.by })
    }
    const book = await this.agents.history.do('knowledgebase_search', { query: 'when to send someone today, this week or next round', limit: 4, conversation_id: chat, datapack_id: this.rules })
    return { step: 'look up what we know', agent: 'history', in: questions.join('\n'), out: { known, rules: book.results.map((r: any) => r.chunk_text.replace(/^Document:.*\n(Section:.*\n)?\s*/, '')) }, why: `${known.length} memories about flat ${flat}, written by ${new Set(known.map((k) => k.by)).size} other agents.`,
      memories: known.map((k) => k.id), tokens: 0, ms: Math.round(performance.now() - t) }
  }
  static async decide(says: string, known: Known[], rules: string[]): Promise<[Verdict, Usage]> {
    return think<Verdict>(`You are the dispatcher of a housing office. A tenant reports a problem. Decide how soon someone is sent.

${rules.join('\n\n')} The same problem can be harmless in one flat and dangerous in the next, depending on who lives there and what happened before. So check each known fact: does it make this problem more dangerous? Most facts have nothing to do with it. Never mention people or events that are not written here.`,
      `Message: ${says}\n\nKnown facts about this flat:\n${known.map((k, i) => `${i + 1}. ${k.text}`).join('\n') || 'none'}`,
      { check: 'go through the known facts one by one, a few words each, and say whether it changes the danger of this problem',
        level: `your decision: ${LEVELS.map((l) => `"${l}"`).join(', ')}`, because: 'the reason, at most 15 words',
        leaned_on: 'the number of the fact that decided it, or 0 if the message alone was enough' })
  }

  /** Runs a case from wherever its file stops. */
  async work(chat: string, stopAfter?: string): Promise<Step[]> {
    let { about, steps } = await this.file(chat)
    const last = (agent: string) => steps.find((s) => s.agent === agent)
    for (const agent of ['intake', 'history', 'dispatch']) {
      if (last(agent)) continue
      let s: Omit<Step, 'at'>
      if (agent === 'intake') s = await this.intake(about.says)
      else if (agent === 'history') s = await this.history(chat, about.flat, about.from, last('intake')!.out)
      else {
        const { known, rules } = last('history')!.out, [out, u] = await Office.decide(about.says, known, rules)
        s = { step: 'decide', agent, in: about.says, out, why: out.because, memories: known.map((k: Known) => k.id), ...u }
      }
      await this.record(chat, s)
      steps = (await this.file(chat)).steps
      if (agent === stopAfter) throw new Error(`stopped on purpose after ${agent}`)
    }
    return steps
  }
}
