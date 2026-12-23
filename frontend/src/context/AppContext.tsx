import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { CheckCircle2, XCircle, X } from 'lucide-react'
import { apiGet, getToken, setToken, type User } from '../lib/api'

// ---- Toast ----
interface Toast { id: number; kind: 'success' | 'error'; message: string }
const ToastCtx = createContext<(message: string, kind?: 'success' | 'error') => void>(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const push = useCallback((message: string, kind: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, kind, message }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4500)
  }, [])
  return <ToastCtx.Provider value={push}>{children}
    <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-[min(92vw,360px)] flex-col gap-2" aria-live="polite">
      {toasts.map(t => <div key={t.id} className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${t.kind === 'success' ? 'border-teal-200 bg-white text-navy' : 'border-red-200 bg-white text-red-700'}`}>
        {t.kind === 'success' ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal2" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0" />}
        <span className="flex-1">{t.message}</span>
        <button aria-label="Dismiss notification" onClick={() => setToasts(x => x.filter(y => y.id !== t.id))}><X className="h-4 w-4 text-slate-400" /></button>
      </div>)}
    </div></ToastCtx.Provider>
}

// ---- Auth ----
interface AuthState { user: User | null; loading: boolean; login: (token: string, user: User) => void; logout: () => void; refresh: () => Promise<void> }
const AuthCtx = createContext<AuthState>({ user: null, loading: true, login: () => {}, logout: () => {}, refresh: async () => {} })
export const useAuth = () => useContext(AuthCtx)
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const refresh = useCallback(async () => {
    if (!getToken()) { setUser(null); setLoading(false); return }
    try { const d: any = await apiGet('/api/auth/me'); setUser(d?.user ?? d) }
    catch { setToken(null); setUser(null) }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { refresh() }, [refresh])
  const login = useCallback((token: string, u: User) => { setToken(token); setUser(u); setLoading(false) }, [])
  const logout = useCallback(() => { setToken(null); setUser(null) }, [])
  return <AuthCtx.Provider value={{ user, loading, login, logout, refresh }}>{children}</AuthCtx.Provider>
}
export function homeForRole(role?: string) { return role === 'assessor' ? '/app/assessor' : role === 'admin' ? '/app/admin' : '/app/dashboard' }
