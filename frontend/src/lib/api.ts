export const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://127.0.0.1:5050'
export type Role = 'worker' | 'assessor' | 'admin'
export interface User { id: number | string; email: string; full_name: string; role: Role }
export function getToken() { try { return localStorage.getItem('hunarproof_token') } catch { return null } }
export function setToken(t: string | null) { try { if (t) localStorage.setItem('hunarproof_token', t); else localStorage.removeItem('hunarproof_token') } catch { /* noop */ } }

export class ApiError extends Error { status: number; constructor(msg: string, status: number) { super(msg); this.status = status } }

async function parseError(res: Response): Promise<string> {
  try { const d: any = await res.json(); return d?.message || d?.error || d?.detail || `Request failed (${res.status})` }
  catch { return `Request failed (${res.status})` }
}

export async function api<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = { ...(opts.headers as Record<string, string> || {}) }
  if (token) headers.Authorization = `Bearer ${token}`
  if (opts.body && !(opts.body instanceof FormData) && !headers['Content-Type']) headers['Content-Type'] = 'application/json'
  let res: Response
  try { res = await fetch(`${API_BASE}${path}`, { ...opts, headers }) }
  catch { throw new ApiError(`Could not reach the HunarProof API at ${API_BASE}. Check that the backend is running.`, 0) }
  if (!res.ok) throw new ApiError(await parseError(res), res.status)
  if (res.status === 204) return undefined as T
  const ct = res.headers.get('content-type') || ''
  if (ct.includes('application/json')) return res.json()
  return (await res.text()) as unknown as T
}
export const apiGet = <T = any>(p: string) => api<T>(p)
export const apiPost = <T = any>(p: string, body?: unknown) => api<T>(p, { method: 'POST', body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined })
export const apiPut = <T = any>(p: string, body: unknown) => api<T>(p, { method: 'PUT', body: JSON.stringify(body) })
export const apiDelete = <T = any>(p: string) => api<T>(p, { method: 'DELETE' })

export async function downloadBlob(path: string, filename: string) {
  const token = getToken()
  const res = await fetch(`${API_BASE}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  if (!res.ok) throw new ApiError(await parseError(res), res.status)
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
/** Normalise list responses that may be arrays or {items|results|data:[...]} */
export function asArray<T = any>(v: any, ...keys: string[]): T[] {
  if (Array.isArray(v)) return v
  if (!v || typeof v !== 'object') return []
  for (const k of [...keys, 'items', 'results', 'data', 'evidence', 'mappings', 'cases', 'users', 'logs', 'audit_logs', 'qualifications', 'standards', 'portfolios']) {
    if (Array.isArray(v[k])) return v[k]
  }
  return []
}
export function fmtDate(v?: string | null) {
  if (!v) return '—'
  const d = new Date(v); return isNaN(d.getTime()) ? String(v) : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}
export function titleCase(s?: string | null) { return (s || '—').replace(/[_-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) }
