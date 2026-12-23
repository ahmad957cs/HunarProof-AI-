import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { FileText, Download, RefreshCw, BookOpen, ChevronDown, ChevronRight, Upload } from 'lucide-react'
import { apiGet, apiPost, asArray, downloadBlob, fmtDate, titleCase } from '../lib/api'
import { Button, Card, CardHeader, Spinner, ErrorState, EmptyState, StatusBadge, Badge, Table, ProgressBar } from '../components/ui'
import { PageHead } from '../components/Layout'
import { useToast } from '../context/AppContext'

export function Portfolio() {
  const toast = useToast(); const qc = useQueryClient()
  const q = useQuery({ queryKey: ['portfolio'], queryFn: () => apiGet('/api/portfolio') })
  const dash = useQuery({ queryKey: ['worker-dashboard'], queryFn: () => apiGet('/api/worker/dashboard') })
  const generate = useMutation({ mutationFn: () => apiPost('/api/portfolio/generate'),
    onSuccess: () => { toast('Portfolio generated. You can download it below.'); qc.invalidateQueries({ queryKey: ['portfolio'] }); qc.invalidateQueries({ queryKey: ['worker-dashboard'] }) },
    onError: (e: any) => toast(e.message || 'Portfolio generation failed.', 'error') })
  const items = asArray(q.data, 'portfolios', 'portfolio')
  const single = !items.length && q.data && (q.data as any).id ? [q.data] : items
  const cov: any = (dash.data as any)?.competency_coverage || {}
  const download = async (p: any) => {
    try { await downloadBlob(`/api/portfolio/${p.id}/download`, p.filename || `hunarproof-portfolio-${p.id}.pdf`); toast('Portfolio download started.') }
    catch (e: any) { toast(e.message || 'Download failed.', 'error') }
  }
  return <><PageHead title="Portfolio" subtitle="A structured summary of your profile, evidence and criterion coverage for assessor review."
    action={<Button loading={generate.isPending} onClick={() => generate.mutate()}><RefreshCw className="h-4 w-4" /> Generate portfolio</Button>} />
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="p-5"><FileText className="h-8 w-8 text-teal2" />
        <h2 className="mt-3 font-bold">What goes into it</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
          <li>Your profile, trade and experience</li><li>Evidence items with AI summaries</li>
          <li>Suggested criterion mappings and gaps</li><li>Clear labelling of unverified items</li></ul>
        <p className="mt-3 text-xs leading-relaxed text-slate-400">The portfolio supports assessor review. It is not a certificate and does not guarantee an assessment outcome.</p>
        {cov.coverage_percent != null && <div className="mt-4"><ProgressBar value={Number(cov.coverage_percent)} label="Current criterion coverage" /></div>}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button loading={generate.isPending} onClick={() => generate.mutate()}>Generate now</Button>
          <Link to="/app/gaps"><Button variant="outline">Check gaps first</Button></Link></div>
      </Card>
      <Card className="lg:col-span-2"><CardHeader title="Generated portfolios" subtitle="Download the latest version to share with an assessment centre" />
        {q.isLoading ? <Spinner label="Loading portfolios…" />
          : q.isError ? <ErrorState message={(q.error as Error)?.message} onRetry={() => q.refetch()} />
          : !single.length ? <EmptyState title="No portfolio generated yet"
              message="Add and process evidence first, then generate your portfolio."
              action={<div className="flex gap-2"><Link to="/app/evidence/new"><Button variant="outline"><Upload className="h-4 w-4" /> Add evidence</Button></Link>
                <Button loading={generate.isPending} onClick={() => generate.mutate()}>Generate portfolio</Button></div>} />
          : <Table head={['Portfolio', 'Status', 'Generated', 'Coverage', 'Action']}>
              {single.map((p: any) => <tr key={p.id}>
                <td className="px-5 py-3.5 font-semibold">{p.title || p.filename || `Portfolio #${p.id}`}</td>
                <td className="px-5 py-3.5"><StatusBadge status={p.status || 'ready'} /></td>
                <td className="px-5 py-3.5 text-slate-500">{fmtDate(p.created_at || p.generated_at)}</td>
                <td className="px-5 py-3.5">{p.coverage_percent != null ? `${Math.round(Number(p.coverage_percent))}%`
                  : p.summary?.coverage_percent != null ? `${Math.round(Number(p.summary.coverage_percent))}%` : '—'}</td>
                <td className="px-5 py-3.5"><Button size="sm" variant="outline" onClick={() => download(p)}><Download className="h-4 w-4" /> Download</Button></td></tr>)}
            </Table>}
        {single[0]?.summary && <div className="border-t border-slate-100 p-5">
          <h3 className="font-bold">Latest portfolio summary</h3>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
            {Object.entries(single[0].summary).filter(([, v]) => ['string', 'number'].includes(typeof v)).slice(0, 6).map(([k, v]: any) =>
              <div key={k} className="rounded-lg bg-slate-50 px-3 py-2.5"><dt className="text-xs font-bold uppercase tracking-wide text-slate-400">{titleCase(k)}</dt>
              <dd className="mt-0.5 font-semibold">{String(v)}</dd></div>)}
          </dl></div>}
      </Card>
    </div></>
}

export function Standards() {
  const q = useQuery({ queryKey: ['standards'], queryFn: () => apiGet('/api/standards') })
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const quals = asArray(q.data, 'qualifications', 'standards')
  return <><PageHead title="Standards library" subtitle="Qualification units and criteria your evidence is mapped against. Demo standards are labelled and are not official NVQF documents." />
    {q.isLoading ? <Spinner label="Loading standards…" />
      : q.isError ? <Card><ErrorState message={(q.error as Error)?.message} onRetry={() => q.refetch()} /></Card>
      : !quals.length ? <Card><EmptyState title="No standards available" message="No qualification standards have been loaded yet. Please check back or contact your assessment centre." /></Card>
      : <div className="space-y-5">{quals.map((qual: any, qi: number) => {
          const units = asArray(qual, 'units')
          const isDemo = /demo|sample|illustrative/i.test(`${qual.verification_status || ''} ${qual.title || ''}`) || qual.is_demo
          return <Card key={qual.id ?? qi}>
            <CardHeader title={qual.title || `Qualification ${qi + 1}`}
              subtitle={[qual.level && `Level ${qual.level}`, qual.trade].filter(Boolean).join(' · ') || undefined}
              action={<div className="flex gap-2">{isDemo && <Badge tone="amber">Demo standard</Badge>}
                <StatusBadge status={qual.verification_status || (isDemo ? 'demo' : 'available')} /></div>} />
            <div className="divide-y divide-slate-100">
              {units.length ? units.map((u: any, ui: number) => {
                const key = `${qi}-${ui}`; const criteria = asArray(u, 'criteria'); const expanded = open[key] ?? ui === 0
                return <div key={u.id ?? ui}>
                  <button className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-50/70"
                    aria-expanded={expanded} onClick={() => setOpen(o => ({ ...o, [key]: !expanded }))}>
                    <span className="font-semibold"><BookOpen className="mr-2 inline h-4 w-4 text-teal2" />{[u.code, u.title].filter(Boolean).join(' — ')}</span>
                    <span className="flex items-center gap-2 text-sm text-slate-400">{criteria.length} criteria
                      {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</span></button>
                  {expanded && (criteria.length
                    ? <ul className="space-y-2 px-5 pb-5">{criteria.map((c: any, ci: number) =>
                        <li key={c.id ?? ci} className="rounded-lg border border-slate-100 px-4 py-3">
                          <p className="text-sm"><strong>{c.code || ''}</strong> {c.description || c.title}</p>
                          {c.required_evidence && <p className="mt-1 text-xs text-slate-500">Required evidence: {Array.isArray(c.required_evidence) ? c.required_evidence.join(', ') : c.required_evidence}</p>}
                        </li>)}</ul>
                    : <p className="px-5 pb-5 text-sm text-slate-500">No criteria listed for this unit.</p>)}
                </div>})
              : <p className="p-5 text-sm text-slate-500">No units listed for this qualification.</p>}
            </div></Card>})}</div>}
    <p className="mt-4 text-xs leading-relaxed text-slate-400">HunarProof AI is not affiliated with NAVTTC or the NVQF. Always confirm current official requirements with your assessment centre.</p></>
}
