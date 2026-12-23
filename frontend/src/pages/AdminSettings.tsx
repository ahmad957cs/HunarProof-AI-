import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Users, FolderOpen, ClipboardCheck, FileText, Search } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { apiGet, apiPut, asArray, fmtDate, titleCase, API_BASE } from '../lib/api'
import { LANGUAGES } from '../lib/schemas'
import { Button, Card, CardHeader, Field, Input, Select, Spinner, ErrorState, EmptyState, Badge, Table } from '../components/ui'
import { PageHead } from '../components/Layout'
import { useAuth, useToast } from '../context/AppContext'

export function Admin() {
  const toast = useToast(); const qc = useQueryClient()
  const stats = useQuery({ queryKey: ['admin-stats'], queryFn: () => apiGet('/api/admin/stats') })
  const users = useQuery({ queryKey: ['admin-users'], queryFn: () => apiGet('/api/admin/users') })
  const logs = useQuery({ queryKey: ['admin-audit'], queryFn: () => apiGet('/api/admin/audit-logs') })
  const config = useQuery({ queryKey: ['admin-config'], queryFn: () => apiGet('/api/admin/config') })
  const [search, setSearch] = useState('')
  const setRole = useMutation({ mutationFn: ({ id, role }: any) => apiPut(`/api/admin/users/${id}/role`, { role }),
    onSuccess: () => { toast('User role updated.'); qc.invalidateQueries({ queryKey: ['admin-users'] }); qc.invalidateQueries({ queryKey: ['admin-stats'] }) },
    onError: (e: any) => toast(e.message || 'Could not update role.', 'error') })
  const s: any = stats.data || {}
  const userList = asArray(users.data, 'users').filter((u: any) =>
    `${u.full_name || ''} ${u.email || ''} ${u.role || ''}`.toLowerCase().includes(search.toLowerCase()))
  const logList = asArray(logs.data, 'audit_logs', 'logs')
  const chart = [
    { name: 'Workers', value: Number(s.workers ?? s.users_by_role?.worker ?? 0) },
    { name: 'Assessors', value: Number(s.assessors ?? s.users_by_role?.assessor ?? 0) },
    { name: 'Evidence', value: Number(s.evidence_count ?? s.total_evidence ?? 0) },
    { name: 'Portfolios', value: Number(s.portfolio_count ?? s.total_portfolios ?? 0) },
    { name: 'Reviews', value: Number(s.review_count ?? s.total_reviews ?? 0) },
  ].filter(x => x.value > 0)
  const cards = [
    { label: 'Total users', value: s.total_users ?? s.users_count, icon: Users },
    { label: 'Evidence items', value: s.evidence_count ?? s.total_evidence, icon: FolderOpen },
    { label: 'Review cases', value: s.case_count ?? s.total_cases ?? s.cases, icon: ClipboardCheck },
    { label: 'Portfolios', value: s.portfolio_count ?? s.total_portfolios, icon: FileText },
  ]
  return <><PageHead title="Administration" subtitle="Platform overview, user roles, audit trail and system configuration." />
    {stats.isLoading ? <Spinner label="Loading platform statistics…" />
      : stats.isError ? <Card className="mb-5"><ErrorState message={(stats.error as Error)?.message} onRetry={() => stats.refetch()} /></Card>
      : <><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(c =>
          <Card key={c.label} className="p-5"><c.icon className="h-6 w-6 text-teal2" />
            <p className="mt-3 text-3xl font-extrabold">{c.value ?? '—'}</p>
            <p className="text-sm text-slate-500">{c.label}</p></Card>)}</div>
        {chart.length > 0 && <Card className="mt-5"><CardHeader title="Platform activity" />
          <div className="h-64 p-5"><ResponsiveContainer><BarChart data={chart}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} /><Tooltip />
            <Bar dataKey="value" fill="#0D9488" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>}</>}

    <Card className="mt-5"><CardHeader title="Users & roles" subtitle="Changing a role takes effect on the user's next sign-in"
      action={<div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input aria-label="Search users" placeholder="Search users…" className="w-56 pl-9" value={search} onChange={e => setSearch(e.target.value)} /></div>} />
      {users.isLoading ? <Spinner label="Loading users…" />
        : users.isError ? <ErrorState message={(users.error as Error)?.message} onRetry={() => users.refetch()} />
        : !userList.length ? <EmptyState title="No users found" message="Try a different search." />
        : <Table head={['User', 'Role', 'Joined', 'Change role']}>
            {userList.map((u: any) => <tr key={u.id}>
              <td className="px-5 py-3.5"><p className="font-semibold">{u.full_name || '—'}</p><p className="text-xs text-slate-400">{u.email}</p></td>
              <td className="px-5 py-3.5"><Badge tone="navy">{titleCase(u.role)}</Badge></td>
              <td className="px-5 py-3.5 text-slate-500">{fmtDate(u.created_at)}</td>
              <td className="px-5 py-3.5"><Select aria-label={`Role for ${u.email}`} className="w-40" value={u.role}
                disabled={setRole.isPending}
                onChange={e => { if (e.target.value !== u.role) setRole.mutate({ id: u.id, role: e.target.value }) }}>
                <option value="worker">Worker</option><option value="assessor">Assessor</option><option value="admin">Admin</option>
              </Select></td></tr>)}
          </Table>}</Card>

    <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
      <Card><CardHeader title="Audit log" subtitle="Recent recorded actions" />
        {logs.isLoading ? <Spinner label="Loading audit log…" />
          : logs.isError ? <ErrorState message={(logs.error as Error)?.message} onRetry={() => logs.refetch()} />
          : !logList.length ? <EmptyState title="No audit entries" />
          : <ul className="max-h-[480px] divide-y divide-slate-100 overflow-y-auto">{logList.slice(0, 50).map((l: any, i: number) =>
              <li key={l.id ?? i} className="px-5 py-3"><p className="text-sm font-medium">{l.action || l.event || l.description || 'Action'}</p>
                <p className="text-xs text-slate-400">{[l.actor || l.user_email || l.user, l.entity || l.resource, fmtDate(l.created_at || l.timestamp)].filter(Boolean).join(' · ')}</p>
                {l.details && <p className="mt-0.5 text-xs text-slate-500">{typeof l.details === 'string' ? l.details : JSON.stringify(l.details)}</p>}</li>)}</ul>}
      </Card>
      <Card><CardHeader title="System configuration" subtitle="Read-only values reported by the API" />
        {config.isLoading ? <Spinner label="Loading configuration…" />
          : config.isError ? <ErrorState message={(config.error as Error)?.message} onRetry={() => config.refetch()} />
          : <dl className="divide-y divide-slate-100">{Object.entries((config.data as any)?.config ?? config.data ?? {})
              .filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v))
              .map(([k, v]: any) => <div key={k} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                <dt className="font-medium text-slate-500">{titleCase(k)}</dt><dd className="break-all text-right font-semibold">{String(v)}</dd></div>)}
              {!Object.keys((config.data as any) || {}).length && <p className="p-5 text-sm text-slate-500">No configuration values reported.</p>}
            </dl>}
      </Card>
    </div></>
}

export function Settings() {
  const { user } = useAuth(); const toast = useToast()
  const [lang, setLang] = useState(() => { try { return localStorage.getItem('hunarproof_language') || 'English' } catch { return 'English' } })
  const saveLang = () => { try { localStorage.setItem('hunarproof_language', lang) } catch { /* noop */ } toast('Language preference saved on this device.') }
  return <><PageHead title="Settings" subtitle="Your account and preferences." />
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Card><CardHeader title="Account" />
        <dl className="space-y-4 p-5 text-sm">
          {[['Name', user?.full_name], ['Email', user?.email], ['Role', titleCase(user?.role)], ['User ID', user?.id]].map(([l, v]: any) =>
            <div key={l} className="flex justify-between gap-4"><dt className="font-medium text-slate-500">{l}</dt><dd className="font-semibold">{v ?? '—'}</dd></div>)}
        </dl>
        {user?.role === 'worker' && <div className="border-t border-slate-100 p-5">
          <Link to="/app/profile"><Button variant="outline">Edit worker profile</Button></Link></div>}
      </Card>
      <Card><CardHeader title="Preferences" />
        <div className="space-y-5 p-5">
          <Field label="Preferred language (this device)" htmlFor="language"
            hint="Stored locally in your browser. Your profile language is set separately.">
            <Select id="language" value={lang} onChange={e => setLang(e.target.value)}>
              {LANGUAGES.map(l => <option key={l}>{l}</option>)}</Select></Field>
          <Button onClick={saveLang}>Save preference</Button>
          <div className="rounded-xl bg-slate-50 p-4 text-sm">
            <p className="font-bold">API connection</p>
            <p className="mt-1 break-all text-slate-600">Base URL: <code className="font-mono text-[13px]">{API_BASE}</code></p>
            <p className="mt-1 text-xs text-slate-400">Configured with the VITE_API_BASE_URL environment variable at build time.</p>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">HunarProof AI is not affiliated with NAVTTC/NVQF. Demo standards are labelled, and AI output does not certify competence — a human assessor decides.</p>
        </div></Card>
    </div></>
}
