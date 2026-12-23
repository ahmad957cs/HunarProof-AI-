import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { Button, Badge, StatusBadge, ProgressBar } from '../components/ui'
import { loginSchema, registerSchema, profileSchema } from '../lib/schemas'
import Landing from '../pages/Landing'
import { Login, Register } from '../pages/Auth'
import Dashboard from '../pages/Dashboard'
import { Protected } from '../components/Layout'
import { AuthProvider, ToastProvider } from '../context/AppContext'

function wrap(ui: React.ReactNode, route = '/') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}><MemoryRouter initialEntries={[route]}>
    <ToastProvider><AuthProvider>{ui}</AuthProvider></ToastProvider></MemoryRouter></QueryClientProvider>)
}
const jsonRes = (body: any, ok = true, status = 200) => Promise.resolve({
  ok, status, headers: { get: () => 'application/json' }, json: () => Promise.resolve(body), text: () => Promise.resolve(JSON.stringify(body)),
} as any)

beforeEach(() => { localStorage.clear(); vi.restoreAllMocks() })
afterEach(() => { vi.unstubAllGlobals() })

describe('UI components', () => {
  it('button renders, fires click, shows loading state', async () => {
    const onClick = vi.fn()
    render(<><Button onClick={onClick}>Save</Button><Button loading>Saving</Button></>)
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onClick).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: /Saving/ })).toBeDisabled()
  })
  it('badge and status badge render humanised labels', () => {
    render(<><Badge tone="teal">Demo standard</Badge><StatusBadge status="needs_evidence" /><StatusBadge status="covered" /></>)
    expect(screen.getByText('Demo standard')).toBeInTheDocument()
    expect(screen.getByText('Needs Evidence')).toBeInTheDocument()
    expect(screen.getByText('Covered')).toBeInTheDocument()
  })
  it('progress bar clamps value and exposes aria', () => {
    render(<ProgressBar value={140} label="Completion" />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
  })
})

describe('form schemas', () => {
  it('login requires valid email and password', () => {
    expect(loginSchema.safeParse({ email: 'nope', password: '' }).success).toBe(false)
    expect(loginSchema.safeParse({ email: 'a@b.com', password: 'x' }).success).toBe(true)
  })
  it('register rejects admin role and short passwords', () => {
    expect(registerSchema.safeParse({ full_name: 'A B', email: 'a@b.com', password: 'longenough', role: 'admin' }).success).toBe(false)
    expect(registerSchema.safeParse({ full_name: 'A B', email: 'a@b.com', password: 'short', role: 'worker' }).success).toBe(false)
    expect(registerSchema.safeParse({ full_name: 'A B', email: 'a@b.com', password: 'longenough', role: 'assessor' }).success).toBe(true)
  })
  it('profile requires trade and sane experience', () => {
    expect(profileSchema.safeParse({ trade: '', years_experience: 5 }).success).toBe(false)
    expect(profileSchema.safeParse({ trade: 'Electrician', years_experience: -1 }).success).toBe(false)
    expect(profileSchema.safeParse({ trade: 'Electrician', years_experience: '7' }).success).toBe(true)
  })
})

describe('landing & navigation', () => {
  it('renders tagline, CTAs, disclaimer and no invented claims', () => {
    vi.stubGlobal('fetch', vi.fn(() => jsonRes({}, false, 401)))
    wrap(<Landing />)
    expect(screen.getByRole('heading', { name: /Turning Practical Skills into Verifiable Evidence/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Create your evidence portfolio/i })).toHaveAttribute('href', '/register')
    expect(screen.getAllByText(/not affiliated with NAVTTC/i).length).toBeGreaterThan(0)
    expect(screen.getByText(/Human-in-the-loop, always/i)).toBeInTheDocument()
  })
  it('login form shows validation errors', async () => {
    wrap(<Routes><Route path="/login" element={<Login />} /></Routes>, '/login')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText(/valid email/i)).toBeInTheDocument()
    expect(screen.getByText(/Password is required/i)).toBeInTheDocument()
  })
  it('register only offers worker and assessor roles', () => {
    wrap(<Routes><Route path="/register" element={<Register />} /></Routes>, '/register')
    const select = screen.getByLabelText(/I am registering as/i) as HTMLSelectElement
    const values = [...select.options].map(o => o.value)
    expect(values).toEqual(['worker', 'assessor'])
  })
})

describe('protected routes & dashboard', () => {
  it('redirects unauthenticated users to login', async () => {
    wrap(<Routes>
      <Route element={<Protected roles={['worker']} />}><Route path="/app/dashboard" element={<div>Secret dashboard</div>} /></Route>
      <Route path="/login" element={<div>Login page</div>} />
    </Routes>, '/app/dashboard')
    expect(await screen.findByText('Login page')).toBeInTheDocument()
    expect(screen.queryByText('Secret dashboard')).not.toBeInTheDocument()
  })
  it('renders dashboard with mocked API data', async () => {
    localStorage.setItem('hunarproof_token', 'test-token')
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (String(url).includes('/api/auth/me')) return jsonRes({ id: 1, email: 'w@test.com', full_name: 'Test Worker', role: 'worker' })
      if (String(url).includes('/api/worker/dashboard')) return jsonRes({
        profile_completion: 80, trade: 'Electrician', years_experience: 9, evidence_count: 4,
        evidence_by_status: { processed: 3, pending: 1 },
        competency_coverage: { total_criteria: 10, covered: 6, partial: 2, missing: 2, coverage_percent: 60 },
        outstanding: [{ title: 'Customer handover records', status: 'missing' }],
        portfolio_status: 'ready',
        recent_activity: [{ description: 'Evidence processed', created_at: '2026-01-01T00:00:00Z' }],
      })
      return jsonRes({}, false, 404)
    }))
    wrap(<Dashboard />, '/app/dashboard')
    expect(await screen.findByText(/Welcome, Test/i)).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('Electrician')).toBeInTheDocument())
    expect(screen.getByText(/6 of 10 criteria covered \(60%\)/i)).toBeInTheDocument()
    expect(screen.getByText('Customer handover records')).toBeInTheDocument()
    expect(screen.getByText('Evidence processed')).toBeInTheDocument()
  })
  it('dashboard shows error state when API is unreachable', async () => {
    localStorage.setItem('hunarproof_token', 'test-token')
    vi.stubGlobal('fetch', vi.fn((url: string) =>
      String(url).includes('/api/auth/me')
        ? jsonRes({ id: 1, email: 'w@test.com', full_name: 'Test Worker', role: 'worker' })
        : Promise.reject(new Error('network'))))
    wrap(<Dashboard />, '/app/dashboard')
    expect(await screen.findByText(/Something went wrong/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Try again/i })).toBeInTheDocument()
  })
})
