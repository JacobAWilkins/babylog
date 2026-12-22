import { fromServer, versionValid, check } from './records'
import { failureFor } from './replay'

export function createTransport({ actor, getSession, url, apiKey, fetcher = fetch, now = Date.now }) {
  async function request(path, signal, method = 'GET', body) {
    const session = await getSession()
    if (session?.user?.id !== actor || !session.access_token ||
      !(session.expires_at * 1000 > now()) || signal?.aborted) return { failure: 'auth' }

    const controller = new AbortController()
    const stop = () => controller.abort()
    signal?.addEventListener('abort', stop)
    const timer = setTimeout(stop, 25000)
    try {
      // Never let a mutable SDK session substitute another user's bearer token.
      const response = await fetcher(url + '/rest/v1/' + path, {
        method, body: body && JSON.stringify(body), signal: controller.signal,
        credentials: 'omit', cache: 'no-store', redirect: 'error',
        headers: { apikey: apiKey, Authorization: 'Bearer ' + session.access_token,
          'Content-Type': 'application/json', Prefer: method === 'GET' ? 'count=exact' : 'return=representation' }
      })
      if (!response.ok) return { failure: failureFor(response.status), retryAfter: response.headers.get('Retry-After') }
      const data = await response.json()
      if (signal?.aborted || (await getSession())?.user?.id !== actor) return { failure: 'auth' }
      return { data, range: response.headers.get('Content-Range') }
    } catch {
      return { failure: 'network' }
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', stop)
    }
  }

  async function list(table, order, signal, filter = '') {
    const rows = []
    while (true) {
      const result = await request(table + '?select=*&order=' + order + '&limit=500&offset=' + rows.length + filter, signal)
      check(!result.failure && Array.isArray(result.data), result.failure || 'invalid')
      const total = result.range?.split('/')[1]
      check(/^\d+$/.test(total), 'unavailable')
      rows.push(...result.data)
      if (rows.length === Number(total)) return rows
      check(result.data.length > 0 && rows.length < Number(total), 'conflict')
    }
  }

  return {
    async snapshot(signal) {
      const memberships = await list('caregivers', 'baby_id.asc', signal,
        '&user_id=eq.' + encodeURIComponent(actor) + '&status=eq.active')
      const shared = new Set(memberships.filter(m => m.user_id === actor && m.status === 'active').map(m => m.baby_id))
      const profiles = (await list('babies', 'created_at.asc,id.asc', signal))
        .filter(row => row.user_id === actor || shared.has(row.id))
      const activities = profiles.length ? await list('activities', 'date.desc,id.asc', signal) : []
      return fromServer(profiles, activities)
    },
    async send(op, signal) {
      if (op.actor !== actor) return { failure: 'auth' }
      const create = op.type === 'create'
      const remove = op.type === 'delete'
      if (!create && !versionValid(op.base)) return { failure: 'conflict' }
      if (remove && op.table === 'babies') {
        const result = await request('rpc/delete_baby_if_current', signal, 'POST', {
          operation_id: op.opId, target_id: op.id, expected_version: op.base
        })
        if (result.failure) return result
        return result.data?.deleted === true && result.data.operation_id === op.opId
          ? { ok: true } : { failure: 'conflict' }
      }
      const params = new URLSearchParams({ select: 'id,updated_at' })
      if (!create) {
        params.set('id', 'eq.' + op.id)
        params.set('updated_at', 'eq.' + op.base)
        if (op.table === 'activities') params.set('baby_id', 'eq.' + op.babyId)
      }
      const body = create ? { ...op.payload, id: op.id, user_id: actor } : op.payload
      if (create && op.table === 'activities') body.baby_id = op.babyId
      const result = await request(op.table + '?' + params, signal,
        create ? 'POST' : remove ? 'DELETE' : 'PATCH', remove ? undefined : body)
      if (result.failure) return result
      const rows = result.data
      if (!Array.isArray(rows) || rows.length !== 1 || rows[0]?.id !== op.id) return { failure: 'conflict' }
      const version = rows[0].updated_at
      if (!remove && (!versionValid(version) || version === op.base)) return { failure: 'conflict' }
      return { ok: true, version }
    }
  }
}
