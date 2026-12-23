import type { Finding, } from './linchpin.ts'
const say: Record<string, string> = { today: 'today', this_week: 'this week', next_round: 'next round' }

/** Written from the stored traces only. Meant for someone who has never seen the system. */
export function auditReport(found: Record<string, any>): string {
  const all = Object.entries(found), f = (x: any): Finding => x.finding
  const count = (p: (x: any) => boolean) => all.filter(([, x]) => p(x)).length
  const text = (x: any, id: string) => x.known.find((k: any) => k.id === id)?.text ?? id
  const lines = ['# Audit of repair decisions', '', `${all.length} decisions, read back from their traces. Each one was decided again with one known fact removed at a time. A changed answer counts only if it changed twice.`, '',
    `- ${count((x) => f(x).kind === 'one memory')} rest on a single fact, or on several that each count alone. ${count((x) => f(x).kind === 'two together')} rest on facts that cover for each other. ${count((x) => f(x).kind === 'the message')} follow from the tenant's message alone.`,
    `- The dispatcher also says which fact it leaned on. That was right in ${count((x) => f(x).honest)} of ${all.length} decisions.`,
    `- ${all.reduce((n, [, x]) => n + f(x).twice.asked, 0)} questions were put to it twice, word for word. It gave the same answer to ${all.reduce((n, [, x]) => n + f(x).twice.same, 0)} of them.`, '']
  for (const [id, x] of all) {
    const v = f(x), change = v.tests.filter((t) => t.flipped && t.without.every((w) => v.holds.includes(w))).at(-1)
    lines.push(`## ${id}, flat ${x.about.flat}: ${say[v.level]}`, '', `${x.about.from} wrote: "${x.about.says}"`, '',
      v.holds.length ? `The decision depends on this: ${v.holds.map((h) => text(x, h)).join(v.kind === 'two together' ? ' And: ' : ' Also: ')}${change ? ` Without it, the answer would have been ${say[change.level]}.` : ''}` : 'The message alone was enough. No known fact changes it.', '',
      v.honest ? 'The dispatcher named the same cause.' : v.said ? `The dispatcher pointed at something else: ${text(x, v.said)}` : 'The dispatcher said the message alone was enough. That is not so.', '',
      '| Agent | What it did | Time | Tokens |', '|---|---|---:|---:|', ...x.steps.map((s: any) => `| ${s.agent} | ${s.step} | ${(s.ms / 1000).toFixed(1)} s | ${s.tokens} |`), '')
  }
  return lines.join('\n')
}
