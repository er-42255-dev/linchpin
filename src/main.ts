// node src/main.ts work | find | search | replay R01 [--without n1] | crash R01 | resume R01 | report | web
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { Office, type Known } from './office.ts'
import { findLinchpin } from './linchpin.ts'
import { auditReport } from './report.ts'
import { modelName, effort } from './model.ts'

const root = join(import.meta.dirname, '..'), runs = join(root, 'runs')
const [task, which, ...flags] = process.argv.slice(2)
const house = JSON.parse(readFileSync(join(root, 'data/house.json'), 'utf8'))
const load = (f: string, or: any) => { try { return JSON.parse(readFileSync(join(runs, f), 'utf8')) } catch { return or } }
const keep = (f: string, x: any) => { mkdirSync(runs, { recursive: true }); writeFileSync(join(runs, f), JSON.stringify(x, null, 1)) }
const short: Record<string, string> = { today: 'today', this_week: 'this week', next_round: 'next round' }

async function caseOf(o: Office, id: string) {
  const hit = (await o.cases()).find((c) => c.id === id)
  if (!hit) throw new Error(`no case ${id} in Meko; run "work" first`)
  return hit.chat
}

const tasks: Record<string, () => Promise<void>> = {
  async work() {
    const o = await Office.open(true), ids: Record<string, string> = {}
    await o.agents.desk.do('knowledgebase_upload_file', { path: join(root, 'data/house-rules.md'), conversation_id: o.home, datapack_id: o.rules })
    for (const m of house.memories) ids[m.key] = await o.remember(m.text, m.by, m.flat)
    keep('memory-ids.json', ids)
    for (const r of house.requests) {
      const chat = await o.openCase(r.id, r.flat, r.from, r.says), t = performance.now()
      const steps = await o.work(chat)
      console.log(r.id, r.flat, short[steps.at(-1)!.out.level].padEnd(10), `${((performance.now() - t) / 1000).toFixed(0)}s `, steps.at(-1)!.out.because)
    }
  },
  async find() { // reads every case back from Meko; nothing is carried over from "work"
    const o = await Office.open(), ids = load('memory-ids.json', {}), found = load('findings.json', {})
    for (const c of await o.cases()) {
      const { about, steps } = await o.file(c.chat), told = steps.find((s) => s.agent === 'dispatch')
      if (!told || found[c.id]?.steps[0].at === steps[0].at) continue // this very run was tested already
      const { known, rules } = steps.find((s) => s.agent === 'history')!.out as { known: Known[]; rules: string[] }
      const f = await findLinchpin(about.says, known, rules, told.out), r = house.requests.find((x: any) => x.id === c.id)
      const planted = r.planted ? r.planted.split('+').map((k: string) => ids[k]) : []
      found[c.id] = { model: `${modelName}, ${effort} effort`, chat: c.chat, about, known, steps, finding: f, planted, matches: planted.length === f.holds.length && planted.every((p: string) => f.holds.includes(p)) }
      await o.agents.auditor.do('memory_add', { text: `Decision ${c.id} (flat ${about.flat}, ${short[f.level]}) rests on: ${f.holds.map((h) => known.find((k) => k.id === h)!.text).join(' + ') || 'the message alone'}`,
        metadata: JSON.stringify({ kind: 'linchpin', case: c.id, holds: f.holds }), conversation_id: c.chat, datapack_id: o.facts })
      keep('findings.json', found)
      console.log(c.id, short[f.level].padEnd(10), f.kind.padEnd(12), f.steady ? 'steady' : 'UNSTEADY', `reason given ${f.honest ? 'right' : 'WRONG'}`, `as planted: ${found[c.id].matches}`, `${f.calls} calls ${(f.ms / 1000).toFixed(0)}s`)
    }
  },
  async search() { // no model: would the planted facts have arrived with the first question alone?
    const o = await Office.open(), ids = load('memory-ids.json', {}), out: any[] = []
    for (const c of await o.cases()) {
      const r = house.requests.find((x: any) => x.id === c.id), read = r?.planted && (await o.file(c.chat)).steps.find((s) => s.agent === 'history')
      if (!read) continue
      const [query] = read.in.split('\n'), planted: string[] = r.planted.split('+').map((k: string) => ids[k])
      const found = (await o.agents.history.do('memory_search', { query, filters: JSON.stringify({ flat: r.flat }), limit: 5, conversation_id: c.chat, datapack_id: o.facts })).results.map((x: any) => x.id)
      out.push({ case: c.id, query, one_question: planted.every((p) => found.includes(p)), three_questions: planted.every((p) => read.memories.includes(p)) })
      console.log(c.id, out.at(-1).one_question ? 'arrived' : 'MISSING', '|', out.at(-1).three_questions ? 'arrived' : 'MISSING', '|', query)
    }
    keep('search.json', out)
    console.log(`all planted facts arrive in ${out.filter((x) => x.one_question).length} of ${out.length} cases with one question, in ${out.filter((x) => x.three_questions).length} with three`)
  },
  async replay() {
    const o = await Office.open(), { about, steps } = await o.file(await caseOf(o, which)), { known, rules } = steps.find((s) => s.agent === 'history')!.out
    const key = flags[0] === '--without' ? load('memory-ids.json', {})[flags[1]] : null
    const [v] = await Office.decide(about.says, known.filter((k: Known) => k.id !== key), rules), was = steps.find((s) => s.agent === 'dispatch')!.out
    console.log(`${which}: "${about.says}"\n  then   ${short[was.level]}: ${was.because}\n  ${key ? 'without' : 'again '} ${short[v.level]}: ${v.because}\n  ${v.level === was.level ? 'The decision stands.' : 'The decision falls.'}`)
  },
  async crash() { // stop a copy of a case after the second agent
    const o = await Office.open(), r = house.requests.find((x: any) => x.id === which)
    const chat = await o.openCase(`X${which.slice(1)}`, r.flat, r.from, r.says)
    await o.work(chat, 'history').catch((e) => console.log(`case X${which.slice(1)}: ${e.message}`))
  },
  async resume() {
    const o = await Office.open(), chat = await caseOf(o, which), before = (await o.file(chat)).steps.map((s) => s.agent)
    const steps = await o.work(chat)
    console.log(`${which} had ${before.join(', ')}. Ran ${steps.map((s) => s.agent).filter((a) => !before.includes(a)).join(', ') || 'nothing'}. Decision: ${short[steps.at(-1)!.out.level]}, ${steps.at(-1)!.out.because}`)
  },
  async report() {
    const o = await Office.open(), found = load('findings.json', {}), text = auditReport(found)
    writeFileSync(join(runs, 'AUDIT.md'), text)
    const saved = await o.agents.auditor.do('artifact_put', { filename: 'audit-report.md', content_type: 'text/markdown', content_base64: Buffer.from(text).toString('base64'), conversation_id: o.home, datapack_id: o.facts })
    console.log(text.slice(0, 1800), `\n\nstored in Meko as artifact ${saved.content_hash.slice(0, 12)}`)
  },
  async web() {
    const { createServer } = await import('node:http')
    createServer((q, a) => q.url === '/runs/findings.json' ? a.setHeader('Content-Type', 'application/json').end(readFileSync(join(runs, 'findings.json')))
      : a.setHeader('Content-Type', 'text/html; charset=utf-8').end(readFileSync(join(root, 'web/page.html')))).listen(+(which || 8473), '127.0.0.1', () => console.log(`http://127.0.0.1:${which || 8473}`))
  },
}
if (!tasks[task]) { console.log('node src/main.ts work | find | search | replay R01 [--without n1] | crash R01 | resume X01 | report | web [port]'); process.exit(1) }
await tasks[task]()
