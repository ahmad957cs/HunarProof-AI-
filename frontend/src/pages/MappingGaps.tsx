import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Upload, X } from 'lucide-react'
import { apiGet, asArray, titleCase } from '../lib/api'
import { Button, Card, CardHeader, Spinner, ErrorState, EmptyState, StatusBadge, Badge, Table, Select } from '../components/ui'
import { PageHead } from '../components/Layout'

const pct = (v: any) => v == null ? '—' : `${Math.round(Number(v) <= 1 ? Number(v) * 100 : Number(v))}%`

export function Mapping() {
  const q = useQuery({ queryKey: ['mappings'], queryFn: () => apiGet('/api/mappings') })
  const [filter, setFilter] = useState('all')
  const items = asArray(q.data, 'mappings')
  const filtered = items.filter((m: any) => filter === 'all' || (m.status || m.best_status || '').toLowerCase() === filter)
  const statuses = [...new Set(items.map((m: any) => (m.status || m.best_status || '').toLowerCase()).filter(Boolean))]
  return <><PageHead title="Criterion mapping" subtitle="How your evidence has been suggested against competency criteria, with confidence and limitations." />
    <Card>
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
        <Select aria-label="Filter mappings by status" className="w-52" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">All statuses</option>{statuses.map(s => <option key={s} value={s}>{titleCase(s)}</option>)}</Select>
        <span className="text-sm text-slate-500">{filtered.length} mapping{filtered.length === 1 ? '' : 's'}</span>
      </div>
      {q.isLoading ? <Spinner label="Loading mappings…" />
        : q.isError ? <ErrorState message={(q.error as Error)?.message} onRetry={() => q.refetch()} />
        : !items.length ? <EmptyState title="No mappings yet" message="Upload and process evidence, and suggested criterion mappings will appear here."
            action={<Link to="/app/evidence/new"><Button><Upload className="h-4 w-4" /> Add evidence</Button></Link>} />
        : !filtered.length ? <EmptyState title="No mappings with this status" action={<Button variant="outline" onClick={() => setFilter('all')}>Show all</Button>} />
        : <Table head={['Evidence', 'Criterion', 'Status', 'Confidence', 'Explanation & limitations']}>
            {filtered.map((m: any, i: number) => <tr key={m.id ?? i} className="align-top hover:bg-slate-50/70">
              <td className="px-5 py-3.5">{m.evidence_id
                ? <Link className="font-semibold hover:text-teal2-700 hover:underline" to={`/app/evidence/${m.evidence_id}`}>{m.evidence_title || `Evidence #${m.evidence_id}`}</Link>
                : <span className="font-semibold">{m.evidence_title || '—'}</span>}</td>
              <td className="px-5 py-3.5"><p className="font-medium">{[m.criterion_code || m.code, m.criterion_title || m.criterion].filter(Boolean).join(' — ') || '—'}</p>
                {m.unit_title && <p className="text-xs text-slate-400">{m.unit_title}</p>}</td>
              <td className="px-5 py-3.5"><StatusBadge status={m.status || m.best_status} />
                {m.assessor_status && <p className="mt-1 text-xs text-slate-500">Assessor: {titleCase(m.assessor_status)}</p>}</td>
              <td className="px-5 py-3.5 font-semibold">{pct(m.confidence)}</td>
              <td className="max-w-md px-5 py-3.5 text-slate-600">{m.explanation || '—'}
                {(m.limitations || m.limitation) && <p className="mt-1 text-xs text-amber-700">Limitation: {Array.isArray(m.limitations) ? m.limitations.join('; ') : m.limitations || m.limitation}</p>}</td>
            </tr>)}
          </Table>}
    </Card>
    <p className="mt-4 text-xs text-slate-400">Mappings are AI suggestions. Only a qualified assessor can confirm that a criterion is met.</p></>
}

export function Gaps() {
  const q = useQuery({ queryKey: ['gap-analysis'], queryFn: () => apiGet('/api/gap-analysis') })
  const [selected, setSelected] = useState<any>(null)
  if (q.isLoading) return <><PageHead title="Gap analysis" /><Spinner label="Analysing coverage…" /></>
  if (q.isError) return <><PageHead title="Gap analysis" /><Card><ErrorState message={(q.error as Error)?.message} onRetry={() => q.refetch()} /></Card></>
  const data: any = q.data || {}
  const units = asArray(data, 'units', 'matrix', 'qualifications')
  const summary = data.summary || data.coverage || data.competency_coverage || {}

  return <><PageHead title="Gap analysis" subtitle="Every criterion, its current evidence status, and what would close the gap. Select a criterion for detail."
    action={<Link to="/app/evidence/new"><Button><Upload className="h-4 w-4" /> Add evidence</Button></Link>} />
    {(summary.total_criteria != null || summary.covered != null) && <div className="mb-5 grid gap-4 sm:grid-cols-4">
      {[['Total criteria', summary.total_criteria], ['Covered', summary.covered], ['Partial', summary.partial], ['Missing', summary.missing]].map(([l, v]: any) =>
        <Card key={l} className="p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">{l}</p>
          <p className="mt-1 text-2xl font-extrabold">{v ?? '—'}</p></Card>)}
    </div>}
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_380px]">
      <div className="space-y-5">
        {!units.length ? <Card><EmptyState title="No gap analysis yet"
          message="Once a qualification standard is assigned and evidence is processed, the criterion matrix will appear here."
          action={<Link to="/app/standards"><Button variant="outline">Browse standards</Button></Link>} /></Card>
        : units.map((u: any, ui: number) => {
          const criteria = asArray(u, 'criteria')
          return <Card key={u.id ?? ui}><CardHeader title={[u.code, u.title].filter(Boolean).join(' — ') || `Unit ${ui + 1}`}
            subtitle={u.qualification_title || u.qualification || undefined}
            action={<Badge tone="slate">{criteria.length} criteria</Badge>} />
            {criteria.length ? <ul className="divide-y divide-slate-100">{criteria.map((c: any, ci: number) => {
              const st = c.best_status || c.status || (c.missing ? 'missing' : 'unknown')
              const active = selected && selected._key === `${ui}-${ci}`
              return <li key={c.id ?? ci}><button onClick={() => setSelected({ ...c, _unit: u, _key: `${ui}-${ci}` })}
                aria-pressed={!!active}
                className={`flex w-full items-start justify-between gap-3 px-5 py-3.5 text-left transition hover:bg-teal-50/50 ${active ? 'bg-teal-50' : ''}`}>
                <span><span className="text-sm font-semibold">{[c.code, c.description || c.title].filter(Boolean).join(' — ')}</span>
                {c.required_evidence && <span className="mt-0.5 block text-xs text-slate-400">Needs: {Array.isArray(c.required_evidence) ? c.required_evidence.join(', ') : c.required_evidence}</span>}</span>
                <span className="flex shrink-0 flex-col items-end gap-1"><StatusBadge status={st} />
                {c.assessor_status && <span className="text-xs text-slate-400">Assessor: {titleCase(c.assessor_status)}</span>}</span>
              </button></li>})}</ul>
            : <p className="p-5 text-sm text-slate-500">No criteria listed for this unit.</p>}
          </Card>})}
      </div>

      <Card className="xl:sticky xl:top-6">
        <CardHeader title="Criterion detail" action={selected && <button aria-label="Close detail" onClick={() => setSelected(null)}><X className="h-5 w-5 text-slate-400" /></button>} />
        {!selected ? <EmptyState title="Select a criterion" message="Choose any row in the matrix to see its supporting evidence, explanation and what is missing." />
        : <div className="space-y-4 p-5">
            <div><p className="font-bold">{[selected.code, selected.description || selected.title].filter(Boolean).join(' — ')}</p>
              <p className="mt-1 text-xs text-slate-400">{[selected._unit?.code, selected._unit?.title].filter(Boolean).join(' — ')}</p>
              <div className="mt-2.5 flex flex-wrap gap-2"><StatusBadge status={selected.best_status || selected.status || (selected.missing ? 'missing' : 'unknown')} />
              {selected.assessor_status && <Badge tone="navy">Assessor: {titleCase(selected.assessor_status)}</Badge>}
              {selected.confidence != null && <Badge tone="slate">Confidence {pct(selected.confidence)}</Badge>}</div></div>
            {selected.explanation && <div><h3 className="text-sm font-bold">Explanation</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{selected.explanation}</p></div>}
            {(selected.missing === true || selected.missing_evidence || selected.gap) && <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
              <h3 className="text-sm font-bold text-amber-900">What is still needed</h3>
              <p className="mt-1 text-sm text-amber-800">{typeof selected.missing === 'string' ? selected.missing
                : selected.missing_evidence || selected.gap || selected.required_evidence || 'Further evidence is required for this criterion.'}</p></div>}
            <div><h3 className="text-sm font-bold">Supporting evidence</h3>
              {asArray(selected, 'evidence', 'evidence_items', 'mappings').length
                ? <ul className="mt-2 space-y-2">{asArray(selected, 'evidence', 'evidence_items', 'mappings').map((ev: any, i: number) =>
                    <li key={i} className="rounded-lg border border-slate-100 px-3 py-2 text-sm">
                      {(ev.evidence_id || ev.id) ? <Link className="font-semibold hover:text-teal2-700 hover:underline"
                        to={`/app/evidence/${ev.evidence_id || ev.id}`}>{ev.title || ev.evidence_title || `Evidence #${ev.evidence_id || ev.id}`}</Link>
                        : <span className="font-semibold">{ev.title || String(ev)}</span>}
                      <span className="ml-2"><StatusBadge status={ev.status || ev.best_status} /></span>
                      {ev.explanation && <p className="mt-1 text-xs text-slate-500">{ev.explanation}</p>}</li>)}</ul>
                : <p className="mt-1 text-sm text-slate-500">No evidence is mapped to this criterion yet.</p>}
            </div>
            <Link to="/app/evidence/new"><Button className="w-full"><Upload className="h-4 w-4" /> Add evidence for this criterion</Button></Link>
          </div>}
      </Card>
    </div></>
}
