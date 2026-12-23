// Asks Claude for one JSON object through the Claude Code command line (`claude -p`).
// This is the only file that knows which model decides. Set CLAUDE_BIN if `claude` is not on your PATH.
import { spawn } from 'node:child_process'

const program = process.env.CLAUDE_BIN || 'claude'
export const modelName = process.env.LINCHPIN_MODEL || 'claude-opus-5-6', effort = process.env.LINCHPIN_EFFORT || 'low'
export type Usage = { tokens: number; ms: number }

function claude(system: string, user: string): Promise<any> {
  // No tools, no project settings, no extra servers: the model sees these two texts and nothing of yours.
  const args = ['-p', '--model', modelName, '--effort', effort, '--system-prompt', system, '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--output-format', 'json']
  return new Promise((done, fail) => {
    const p = spawn(program, args)
    let out = '', err = ''
    p.stdout.setEncoding('utf8').on('data', (x) => { out += x })
    p.stderr.setEncoding('utf8').on('data', (x) => { err += x })
    p.on('error', fail).on('close', (code) => code ? fail(new Error(`claude stopped with code ${code}: ${(out + err).trim().slice(0, 300)}`)) : done(JSON.parse(out)))
    p.stdin.end(user)
  })
}

/** `keys` describes each key of the answer. The command line offers no temperature and no seed, so the same
 *  question can get two answers. Linchpin therefore never trusts a single flip; see linchpin.ts. */
export async function think<T>(system: string, user: string, keys: Record<string, string>): Promise<[T, Usage]> {
  const shape = Object.entries(keys).map(([k, v]) => `- "${k}": ${v}`).join('\n'), cost = { tokens: 0, ms: 0 }
  for (const wait of [5, 20, 40, 0]) { // again if the program did not start or the answer is not JSON
    try {
      const r = await claude(`${system}\n\nAnswer with one JSON object and nothing else. Its keys, in this order:\n${shape}`, user), u = r.usage
      cost.tokens += u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + u.output_tokens
      cost.ms += r.duration_api_ms
      return [JSON.parse(r.result.slice(r.result.indexOf('{'), r.result.lastIndexOf('}') + 1)), cost]
    } catch (e) {
      if (!wait) throw e
      console.error(String((e as Error).message)); await new Promise((ok) => setTimeout(ok, wait * 1000))
    }
  }
  throw new Error('unreachable')
}
