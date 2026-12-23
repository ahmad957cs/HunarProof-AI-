import { NavLink, Navigate, Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, UserRound, FolderOpen, Upload, GitBranch, ListChecks, FileText, BookOpen, ClipboardCheck, ShieldCheck, Settings, LogOut, Menu } from 'lucide-react'
import { useState } from 'react'
import { Logo, Spinner, Badge } from './ui'
import { useAuth, homeForRole } from '../context/AppContext'
import { titleCase } from '../lib/api'

const NAV: Record<string, { to: string; label: string; icon: any }[]> = {
  worker: [
    { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/app/profile', label: 'My profile', icon: UserRound },
    { to: '/app/evidence', label: 'Evidence library', icon: FolderOpen },
    { to: '/app/evidence/new', label: 'Add evidence', icon: Upload },
    { to: '/app/mapping', label: 'Criterion mapping', icon: GitBranch },
    { to: '/app/gaps', label: 'Gap analysis', icon: ListChecks },
    { to: '/app/portfolio', label: 'Portfolio', icon: FileText },
    { to: '/app/standards', label: 'Standards library', icon: BookOpen },
    { to: '/app/settings', label: 'Settings', icon: Settings },
  ],
  assessor: [
    { to: '/app/assessor', label: 'Review cases', icon: ClipboardCheck },
    { to: '/app/standards', label: 'Standards library', icon: BookOpen },
    { to: '/app/settings', label: 'Settings', icon: Settings },
  ],
  admin: [
    { to: '/app/admin', label: 'Administration', icon: ShieldCheck },
    { to: '/app/standards', label: 'Standards library', icon: BookOpen },
    { to: '/app/settings', label: 'Settings', icon: Settings },
  ],
}

export function Protected({ roles }: { roles?: string[] }) {
  const { user, loading } = useAuth(); const loc = useLocation()
  if (loading) return <div className="flex min-h-screen items-center justify-center"><Spinner label="Checking your session…" /></div>
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  if (roles && !roles.includes(user.role)) return <Navigate to={homeForRole(user.role)} replace />
  return <Outlet />
}

export default function Layout() {
  const { user, logout } = useAuth(); const nav = useNavigate(); const [open, setOpen] = useState(false)
  if (!user) return null
  const items = NAV[user.role] || NAV.worker
  const sidebar = <div className="flex h-full flex-col">
    <Link to={homeForRole(user.role)} className="px-5 py-5" onClick={() => setOpen(false)}><Logo /></Link>
    <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Workspace">
      {items.map(i => <NavLink key={i.to} to={i.to} end={i.to === '/app/evidence' || i.to === '/app/assessor'} onClick={() => setOpen(false)}
        className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-navy text-white' : 'text-slate-600 hover:bg-navy-50 hover:text-navy'}`}>
        <i.icon className="h-5 w-5 shrink-0" />{i.label}</NavLink>)}
    </nav>
    <div className="border-t border-slate-100 p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 font-bold text-teal2-700" aria-hidden>
          {(user.full_name || user.email || '?').trim().charAt(0).toUpperCase()}</span>
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{user.full_name}</p>
          <p className="truncate text-xs text-slate-500">{user.email}</p></div>
        <Badge tone="navy">{titleCase(user.role)}</Badge>
      </div>
      <button onClick={() => { logout(); nav('/') }} className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-700">
        <LogOut className="h-4 w-4" /> Sign out</button>
    </div></div>

  return <div className="min-h-screen bg-[#F7F9FC]">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-slate-200/80 bg-white lg:block">{sidebar}</aside>
    {open && <div className="fixed inset-0 z-40 lg:hidden">
      <div className="absolute inset-0 bg-navy/50" onClick={() => setOpen(false)} />
      <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl">{sidebar}</aside></div>}
    <div className="lg:pl-72">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur sm:px-6 lg:hidden">
        <button aria-label="Open menu" onClick={() => setOpen(true)}><Menu className="h-6 w-6" /></button>
        <Logo /><span className="ml-auto"><Badge tone="navy">{titleCase(user.role)}</Badge></span>
      </header>
      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8"><Outlet /></main>
      <footer className="mx-auto max-w-7xl px-4 pb-8 text-xs leading-relaxed text-slate-400 sm:px-6">
        HunarProof AI organises evidence for human assessor review. It is not affiliated with NAVTTC/NVQF and AI output does not certify competence.</footer>
    </div></div>
}

export function PageHead({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
    <div><h1 className="text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">{title}</h1>
    {subtitle && <p className="mt-1 max-w-2xl text-sm text-slate-500">{subtitle}</p>}</div>{action}</div>
}
