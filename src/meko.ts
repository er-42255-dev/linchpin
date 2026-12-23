// Meko over MCP. One instance per agent, so every read and write carries that agent's name.
import { execFileSync } from 'node:child_process'
import { homedir } from 'node:os'

type Json = Record<string, any>
const endpoint = process.env.MEKO_URL || 'http://127.0.0.1:7777/mcp'
let secret: string | undefined

export class Meko {
  private session?: string
  private turn = 0
  private agent: string
  constructor(agent: string) { this.agent = agent }

  static async as(agent: string): Promise<Meko> {
    const me = new Meko(agent)
    secret ??= process.env.MEKO_API_KEY || execFileSync(`${homedir()}/.local/bin/meko`, ['token']).toString().trim().split(/\s/).at(-1)
    await me.request('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: `linchpin/${agent}`, version: '1.0.0' } })
    await me.request('notifications/initialized')
    return me
  }

  private async request(method: string, params?: Json): Promise<Json> {
    const note = method.startsWith('notifications/')
    const headers: Record<string, string> = { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' }
    if (this.session) headers['Mcp-Session-Id'] = this.session
    const answer = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', method, params, id: note ? undefined : ++this.turn }) })
    this.session = answer.headers.get('Mcp-Session-Id') || this.session
    const raw = await answer.text()
    if (note) return {}
    if (!answer.ok) throw new Error(`Meko answered ${answer.status} to ${method}`)
    const message: Json = JSON.parse(raw.startsWith('{') ? raw : raw.split(/^data:/m).at(-1)!)
    if (message.error) throw new Error(message.error.message)
    return message.result
  }

  async do<T = any>(tool: string, input: Json): Promise<T> {
    const result = await this.request('tools/call', { name: tool, arguments: { agent_id: this.agent, ...input } })
    const text: string = result.content[0].text
    const data = result.isError ? {} : JSON.parse(text)
    if (result.isError || data?.error) throw new Error(`${tool}: ${text.slice(0, 250)}`) // some refusals come without the flag
    return data
  }

  async has(tool: string) { return (await this.request('tools/list', {})).tools.some((t: Json) => t.name === tool) }
}

export async function datapack(meko: Meko, chat: string, name: string, clean = false): Promise<string> {
  const { datapacks = [] } = await meko.do('datapack_search', { name, conversation_id: chat })
  if (clean) for (const old of datapacks) await meko.do('datapack_delete', { datapack_id: old.datapack_id, conversation_id: chat })
  if (!clean && datapacks[0]) return datapacks[0].datapack_id
  const made = await meko.do('datapack_create', { name, conversation_id: chat }), row = made.datapack ?? made
  return row.datapack_id ?? row.id
}
