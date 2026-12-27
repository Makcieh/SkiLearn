import { coachTask, hostedModel, runGemini } from './services/coachProtocol'

interface Env {
  GEMINI_API_KEY?: string
  COACH_LIMIT: { limit: (input: {key: string}) => Promise<{success: boolean}> }
}

const maxBytes = 128 * 1024
const reply = (status: number, data: unknown = {}) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })

async function readTask(request: Request) {
  if (Number(request.headers.get('content-length')) > maxBytes) return
  const reader = request.body?.getReader()
  if (!reader) return
  const decoder = new TextDecoder()
  let size = 0
  let text = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) return text + decoder.decode()
    size += value.length
    if (size > maxBytes) { await reader.cancel(); return }
    text += decoder.decode(value, {stream:true})
  }
}

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url)
    if (url.pathname !== '/api/coach') return reply(404)
    if (request.method !== 'POST') return reply(405)
    if (request.headers.get('Origin') !== url.origin) return reply(403)
    if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return reply(415)
    if (!env.GEMINI_API_KEY?.trim()) return reply(503)
    const ip = request.headers.get('CF-Connecting-IP') || 'local'
    if (!(await env.COACH_LIMIT.limit({key: 'client:' + ip})).success) return reply(429)
    const text = await readTask(request)
    if (text === undefined) return reply(413)
    let input: unknown
    try { input = JSON.parse(text) } catch { return reply(400) }
    const parsed = coachTask.safeParse(input)
    if (!parsed.success) return reply(400)
    const data = parsed.data
    if ('media' in data && data.media) {
      const { startSec, endSec } = data.media.clip
      if (endSec - startSec > 2700) return reply(413)
    }
    if (!(await env.COACH_LIMIT.limit({key: 'all'})).success) return reply(429)
    try {
      const result = await runGemini(data, env.GEMINI_API_KEY, hostedModel, true)
      return reply(200, result)
    } catch (err) {
      // Never forward upstream exception text, headers, or request context.
      const error = err as { status?: number, statusCode?: number, message?: string }
      if (/api.key.invalid|api key not valid|api key expired/i.test(error.message ?? '')) return reply(401)
      const status = error.status ?? error.statusCode ?? 502
      if (status === 504 || /timeout|timed out/i.test(error.message ?? '')) return reply(504)
      if (status === 503) return reply(503, { code: 'provider_busy' })
      return reply([400,401,403,404,429].includes(status) ? status : 502)
    }
  },
}
