import React from 'react'
import { Loader2, AlertTriangle, Inbox } from 'lucide-react'
import { titleCase } from '../../lib/api'

export function cn(...c: (string | false | undefined)[]) { return c.filter(Boolean).join(' ') }

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary'|'secondary'|'ghost'|'danger'|'outline'; size?: 'sm'|'md'|'lg'; loading?: boolean }
export function Button({ variant = 'primary', size = 'md', loading, className, children, disabled, ...p }: BtnProps) {
  const base = 'focus-ring inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap'
  const sizes = { sm: 'px-3 py-1.5 text-sm', md: 'px-4 py-2.5 text-sm', lg: 'px-6 py-3 text-base' }
  const vars = {
    primary: 'bg-teal2 text-white hover:bg-teal2-700 shadow-sm',
    secondary: 'bg-navy text-white hover:bg-navy-600',
    outline: 'border border-slate-300 bg-white text-navy hover:border-teal2 hover:text-teal2-700',
    ghost: 'text-navy hover:bg-navy-50',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  }
  return <button className={cn(base, sizes[size], vars[variant], className)} disabled={disabled || loading} {...p}>
    {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{children}</button>
}
export function Card({ className, children, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-2xl border border-slate-200/80 bg-white shadow-soft', className)} {...p}>{children}</div>
}
export function CardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
    <div><h2 className="font-bold text-navy">{title}</h2>{subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}</div>{action}</div>
}
export function Badge({ children, tone = 'slate' }: { children: React.ReactNode; tone?: 'slate'|'teal'|'amber'|'red'|'navy'|'green' }) {
  const tones = { slate: 'bg-slate-100 text-slate-700', teal: 'bg-teal-50 text-teal-800 ring-1 ring-teal-200', amber: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200', red: 'bg-red-50 text-red-700 ring-1 ring-red-200', navy: 'bg-navy-50 text-navy ring-1 ring-navy-100', green: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200' }
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', tones[tone])}>{children}</span>
}
export function StatusBadge({ status }: { status?: string | null }) {
  const s = (status || 'unknown').toLowerCase()
  const tone = ['covered','approved','complete','completed','verified','ready','processed','accepted','strong'].includes(s) ? 'green'
    : ['partial','pending','processing','in_review','review','suggested','moderate'].includes(s) ? 'amber'
    : ['missing','rejected','failed','error','needs_evidence','weak','insufficient'].includes(s) ? 'red'
    : ['demo','draft'].includes(s) ? 'navy' : 'slate'
  return <Badge tone={tone as any}>{titleCase(status || 'unknown')}</Badge>
}
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) =>
  <input ref={ref} className={cn('focus-ring w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy placeholder:text-slate-400', className)} {...p} />)
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) =>
  <textarea ref={ref} className={cn('focus-ring w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy placeholder:text-slate-400', className)} {...p} />)
export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(({ className, children, ...p }, ref) =>
  <select ref={ref} className={cn('focus-ring w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy', className)} {...p}>{children}</select>)

export function Field({ label, error, hint, htmlFor, children }: { label: string; error?: string; hint?: string; htmlFor?: string; children: React.ReactNode }) {
  return <div><label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-navy">{label}</label>{children}
    {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    {error && <p role="alert" className="mt-1 text-xs font-medium text-red-600">{error}</p>}</div>
}
export function Skeleton({ className }: { className?: string }) { return <div aria-hidden className={cn('animate-pulse rounded-lg bg-slate-200/70', className)} /> }
export function LoadingCards({ n = 3 }: { n?: number }) {
  return <div role="status" aria-label="Loading" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: n }).map((_, i) =>
    <Card key={i} className="p-5"><Skeleton className="h-4 w-1/3" /><Skeleton className="mt-3 h-8 w-2/3" /><Skeleton className="mt-3 h-4 w-full" /></Card>)}</div>
}
export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return <div role="status" className="flex items-center gap-2 py-10 text-sm text-slate-500"><Loader2 className="h-5 w-5 animate-spin text-teal2" />{label}</div>
}
export function EmptyState({ title, message, action }: { title: string; message?: string; action?: React.ReactNode }) {
  return <div className="flex flex-col items-center px-6 py-12 text-center">
    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-50 text-navy"><Inbox className="h-6 w-6" /></div>
    <h3 className="mt-4 font-bold text-navy">{title}</h3>{message && <p className="mt-1 max-w-md text-sm text-slate-500">{message}</p>}
    {action && <div className="mt-5">{action}</div>}</div>
}
export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return <div role="alert" className="flex flex-col items-center px-6 py-12 text-center">
    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600"><AlertTriangle className="h-6 w-6" /></div>
    <h3 className="mt-4 font-bold text-navy">Something went wrong</h3>
    <p className="mt-1 max-w-md text-sm text-slate-500">{message || 'We could not load this data. Please try again.'}</p>
    {onRetry && <Button variant="outline" className="mt-5" onClick={onRetry}>Try again</Button>}</div>
}
export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0))
  return <div>{label && <div className="mb-1.5 flex justify-between text-xs font-medium text-slate-500"><span>{label}</span><span>{Math.round(v)}%</span></div>}
    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-teal2 transition-all" style={{ width: `${v}%` }} /></div></div>
}
export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
    <thead><tr className="border-b border-slate-100 bg-slate-50/70">{head.map(h => <th key={h} className="px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">{h}</th>)}</tr></thead>
    <tbody className="divide-y divide-slate-100">{children}</tbody></table></div>
}
export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', onConfirm, onCancel, loading }: {
  open: boolean; title: string; message: string; confirmLabel?: string; onConfirm: () => void; onCancel: () => void; loading?: boolean }) {
  if (!open) return null
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4" role="dialog" aria-modal="true" aria-label={title}>
    <Card className="w-full max-w-md p-6"><h2 className="text-lg font-bold">{title}</h2><p className="mt-2 text-sm text-slate-600">{message}</p>
      <div className="mt-6 flex justify-end gap-2"><Button variant="outline" onClick={onCancel}>Cancel</Button>
      <Button variant="danger" loading={loading} onClick={onConfirm}>{confirmLabel}</Button></div></Card></div>
}
export function Logo({ light }: { light?: boolean }) {
  return <span className="inline-flex items-center gap-2.5">
    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal2 font-extrabold text-white" aria-hidden>H</span>
    <span className={cn('text-lg font-extrabold tracking-tight', light ? 'text-white' : 'text-navy')}>HunarProof <span className="text-teal2">AI</span></span></span>
}
export const DISCLAIMER = 'HunarProof AI is an independent evidence-organisation tool. It is not affiliated with NAVTTC or the NVQF, demo standards are labelled as such, and AI output does not certify competence — a qualified human assessor makes all assessment decisions.'
