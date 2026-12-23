import { due, heads } from './store.js'

const retryable = new Set(['rate', 'server', 'network'])
export function failureFor(status) {
  if (status === 401) return 'auth'
  if (status === 403) return 'permission'
  if (status === 409 || status === 412) return 'conflict'
  if (status === 429) return 'rate'
  if (status === 404) return 'unavailable'
  if (status === 408 || status === 425 || status >= 500) return 'server'
  return 'invalid'
}

export function retryPlan(failure, attempts, hint, now, random) {
  if (!retryable.has(failure) || attempts >= 5) return { failure }
  const backoff = Math.min(60000, 2000 * 2 ** attempts)
  const delay = Math.floor(backoff * (0.5 + random() / 2))
  const serverTime = /^\d+$/.test(hint) ? now + Number(hint) * 1000 : Date.parse(hint)
  const next = Math.max(now + delay, serverTime || 0)
  return next <= 8640000000000000 ? { failure, next } : { failure }
}

export function nextWake(queue) {
  return Math.min(...heads(queue).map(due))
}

export async function replay(store, transport, {
  signal, online = () => navigator.onLine, now = Date.now, random = Math.random,
  locks = navigator.locks, changed = () => {},
} = {}) {
  async function drain() {
    while (!signal?.aborted && online()) {
      const op = await store.claim()
      if (!op) return
      changed()
      if (signal?.aborted) return
      let result
      try {
        result = await transport.send(op, signal)
      } catch {
        result = { failure: 'network' }
      }
      if (signal?.aborted) return // uncertain outcome, leave the leased head intact
      if (!result?.ok) {
        result = retryPlan(result?.failure || 'invalid', op.attempts, result?.retryAfter, now(), random)
      }
      await store.settle(op, result)
      changed()
      if (result.failure === 'auth') return
    }
  }
  if (locks) return locks.request('babylog-drain-' + store.actor, { ifAvailable: true },
    lock => lock ? drain() : undefined)
  return drain()
}
