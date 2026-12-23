import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ClipboardCheck } from 'lucide-react'
import { apiGet, apiPost, asArray, fmtDate, titleCase } from '../lib/api'
import { Button, Card, CardHeader, Field, Select, Textarea, Spinner, ErrorState, EmptyState, StatusBadge, Badge, Table, Input } from '../components/ui'
import { PageHead } from '../components/Layout'
import { useToast } from '../context/AppContext'

export function AssessorCases() {
  const q = useQuery({ queryKey: ['assessor-cases'], queryFn: () => apiGet('/api/assessor/cases') })
  const [filter, setFilter] = useState('all')
  const cases = asArray(q.data, 'cases')
  const filtered = cases.filter((c: any) => filter === 'all' || (c.status || '').toLowerCase() === filter)
  const statuses = [...new Set(cases.map((c: any) => (c.status || '').toLowerCase()).filter(Boolean))]
  return <><PageHead title="Review cases" subtitle="Worker portfolios awaiting or undergoing assessor review. AI suggestions support — never replace — your judgement." />
    <div className="mb-5 grid gap-4 sm:grid-cols-3">
      {[['Total cases', cases.length], ['Pending', cases.filter((c: any) => /pending|new|submitted/i.test(c.status || '')).length],
        ['In review', cases.filter((c: any) => /review/i.test(c.status || '')).length]].map(([l, v]) =>
        <Card key={l as string} className="p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">{l}</p>
          <p className="mt-1 text-2xl font-extrabold">{v as number}</p></Card>)}
    </div>
    <Card>
      <div className="border-b border-slate-100 p-4"><Select aria-label="Filter cases by status" className="w-52" value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="all">All statuses</option>{statuses.map(s => <option key={s} value={s}>{titleCase(s)}</option>)}</Select></div>
      {q.isLoading ? <Spinner label="Loading cases…" />
        : q.isError ? <ErrorState message={(q.error as Error)?.message} onRetry={() => q.refetch()} />
        : !cases.length ? <EmptyState title="No cases assigned" message="When workers submit portfolios for review, their cases will appear here." />
        : !filtered.length ? <EmptyState title="No cases with this status" action={<Button variant="outline" onClick={() => setFilter('all')}>Show all cases</Button>} />
        : <Table head={['Worker', 'Trade', 'Evidence', 'Coverage', 'Status', 'Updated', '']}>
            {filtered.map((c: any) => <tr key={c.id} className="hover:bg-slate-50/70">
              <td className="px-5 py-3.5"><p className="font-semibold">{c.worker_name || c.worker?.full_name || c.full_name || `Case #${c.id}`}</p>
                <p className="text-xs text-slate-400">{c.worker_email || c.worker?.email || ''}</p></td>
              <td className="px-5 py-3.5 text-slate-600">{c.trade || c.worker?.trade || '—'}</td>
              <td className="px-5 py-3.5">{c.evidence_count ?? asArray(c, 'evidence').length ?? '—'}</td>
              <td className="px-5 py-3.5">{c.coverage_percent != null ? `${Math.round(Number(c.coverage_percent))}%` : '—'}</td>
              <td className="px-5 py-3.5"><StatusBadge status={c.status} /></td>
              <td className="px-5 py-3.5 text-slate-500">{fmtDate(c.updated_at || c.created_at)}</td>
              <td className="px-5 py-3.5"><Link to={`/app/assessor/cases/${c.id}`}><Button size="sm"><ClipboardCheck className="h-4 w-4" /> Review</Button></Link></td>
            </tr>)}
          </Table>}
    </Card></>
}

export function AssessorCaseDetail() {
  const { id } = useParams(); const toast = useToast(); const qc = useQueryClient()
  const q = useQuery({ queryKey: ['assessor-case', id], queryFn: () => apiGet(`/api/assessor/cases/${id}`) })
  const [form, setForm] = useState({ action: 'comment', comment: '', evidence_id: '', mapping_id: '', quality_rating: '', override_status: '', decision: '' })
  const submit = useMutation({
    mutationFn: () => {
      const body: any = { action: form.action }
      if (form.comment.trim()) body.comment = form.comment.trim()
      if (form.evidence_id) body.evidence_id = isNaN(Number(form.evidence_id)) ? form.evidence_id : Number(form.evidence_id)
      if (form.mapping_id) body.mapping_id = isNaN(Number(form.mapping_id)) ? form.mapping_id : Number(form.mapping_id)
      if (form.quality_rating) body.quality_rating = Number(form.quality_rating)
      if (form.override_status) body.override_status = form.override_status
      if (form.decision) body.decision = form.decision
      return apiPost(`/api/assessor/cases/${id}/reviews`, body)
    },
    onSuccess: () => { toast('Review recorded.'); setForm(f => ({ ...f, comment: '' }))
      qc.invalidateQueries({ queryKey: ['assessor-case', id] }); qc.invalidateQueries({ queryKey: ['assessor-cases'] }) },
    onError: (e: any) => toast(e.message || 'Could not record the review.', 'error'),
  })
  if (q.isLoading) return <Spinner label="Loading case…" />
  if (q.isError) return <Card><ErrorState message={(q.error as Error)?.message} onRetry={() => q.refetch()} /></Card>
  const c: any = q.data?.case ?? q.data ?? {}
  const worker: any = c.worker || c.profile || {}
  const evidence = asArray(c, 'evidence', 'evidence_items')
  const mappings = asArray(c, 'mappings')
  const reviews = asArray(c, 'reviews', 'review_history', 'history')
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  return <>
    <Link to="/app/assessor" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-teal2-700"><ArrowLeft className="h-4 w-4" /> Review cases</Link>
    <PageHead title={worker.full_name || c.worker_name || `Case #${id}`}
      subtitle={[worker.trade || c.trade, worker.city, c.coverage_percent != null && `${Math.round(Number(c.coverage_percent))}% coverage`].filter(Boolean).join(' · ')}
      action={<StatusBadge status={c.status} />} />

    <div className="grid items-start gap-5 xl:grid-cols-[1fr_400px]">
      <div className="space-y-5">
        <Card><CardHeader title="Worker profile" />
          <dl className="grid gap-4 p-5 text-sm sm:grid-cols-3">
            {[['Email', worker.email || c.worker_email], ['Trade', worker.trade || c.trade],
              ['Experience', worker.years_experience != null ? `${worker.years_experience} years` : null],
              ['City', worker.city], ['Occupation', worker.current_occupation], ['Goal', worker.qualification_goal]]
              .map(([l, v]: any) => <div key={l}><dt className="text-xs font-bold uppercase tracking-wide text-slate-400">{l}</dt>
                <dd className="mt-0.5 font-medium">{v || '—'}</dd></div>)}
          </dl>
          {worker.bio && <p className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">{worker.bio}</p>}
        </Card>

        <Card><CardHeader title="Evidence" subtitle={`${evidence.length} item${evidence.length === 1 ? '' : 's'} submitted`} />
          {evidence.length ? <ul className="divide-y divide-slate-100">{evidence.map((e: any) =>
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
              <div><p className="text-sm font-semibold">{e.title || `Evidence #${e.id}`}</p>
                <p className="text-xs text-slate-400">{[e.category, fmtDate(e.created_at)].filter(Boolean).join(' · ')}</p>
                {(e.summary || e.extraction?.summary) && <p className="mt-1 max-w-xl text-sm text-slate-600">{e.summary || e.extraction.summary}</p>}</div>
              <StatusBadge status={e.status} /></li>)}</ul>
          : <EmptyState title="No evidence in this case" message="The worker has not submitted evidence yet." />}</Card>

        <Card><CardHeader title="Suggested mappings" subtitle="AI suggestions with confidence — confirm, override or request more evidence" />
          {mappings.length ? <Table head={['Criterion', 'Evidence', 'AI status', 'Confidence', 'Explanation']}>
            {mappings.map((m: any, i: number) => <tr key={m.id ?? i} className="align-top">
              <td className="px-5 py-3.5 font-medium">{[m.criterion_code || m.code, m.criterion_title || m.criterion].filter(Boolean).join(' — ') || '—'}</td>
              <td className="px-5 py-3.5">{m.evidence_title || (m.evidence_id ? `#${m.evidence_id}` : '—')}</td>
              <td className="px-5 py-3.5"><StatusBadge status={m.status || m.best_status} />
                {m.assessor_status && <p className="mt-1 text-xs text-slate-500">Assessor: {titleCase(m.assessor_status)}</p>}</td>
              <td className="px-5 py-3.5">{m.confidence != null ? `${Math.round(Number(m.confidence) <= 1 ? Number(m.confidence) * 100 : Number(m.confidence))}%` : '—'}</td>
              <td className="max-w-sm px-5 py-3.5 text-slate-600">{m.explanation || '—'}</td></tr>)}
          </Table> : <EmptyState title="No mappings" message="No criterion mappings have been generated for this case." />}</Card>

        <Card><CardHeader title="Review history" />
          {reviews.length ? <ul className="divide-y divide-slate-100">{reviews.map((r: any, i: number) =>
            <li key={r.id ?? i} className="px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-2"><Badge tone="navy">{titleCase(r.action || r.decision || 'review')}</Badge>
                {r.quality_rating != null && <Badge tone="slate">Quality {r.quality_rating}/5</Badge>}
                {r.override_status && <Badge tone="amber">Override: {titleCase(r.override_status)}</Badge>}
                <span className="text-xs text-slate-400">{r.assessor_name || r.reviewer || ''} · {fmtDate(r.created_at)}</span></div>
              {r.comment && <p className="mt-1.5 text-sm text-slate-600">{r.comment}</p>}</li>)}</ul>
          : <EmptyState title="No reviews yet" message="Your comments, evidence requests and decisions will be recorded here." />}</Card>
      </div>

      <Card className="xl:sticky xl:top-6"><CardHeader title="Record a review" subtitle="Every action is saved to the case history" />
        <form className="space-y-4 p-5" onSubmit={e => {
          e.preventDefault()
          if (form.action === 'comment' && !form.comment.trim()) { toast('Write a comment before submitting.', 'error'); return }
          if (form.action === 'override' && !form.override_status) { toast('Choose an override status.', 'error'); return }
          if (form.action === 'decision' && !form.decision) { toast('Choose a decision.', 'error'); return }
          submit.mutate()
        }}>
          <Field label="Action" htmlFor="action"><Select id="action" value={form.action} onChange={e => set('action', e.target.value)}>
            <option value="comment">Add comment</option>
            <option value="request_evidence">Request further evidence</option>
            <option value="quality_rating">Rate evidence quality</option>
            <option value="override">Override AI mapping status</option>
            <option value="decision">Record case decision</option>
          </Select></Field>
          <Field label="Comment" htmlFor="comment" hint="Visible in the case history. Be specific about what is needed.">
            <Textarea id="comment" rows={4} value={form.comment} onChange={e => set('comment', e.target.value)}
              placeholder="e.g. Photo shows correct isolation, but a test record is needed for criterion 2.3." /></Field>
          {evidence.length > 0 && <Field label="Related evidence (optional)" htmlFor="evidence_id">
            <Select id="evidence_id" value={form.evidence_id} onChange={e => set('evidence_id', e.target.value)}>
              <option value="">Whole case</option>{evidence.map((e: any) => <option key={e.id} value={e.id}>{e.title || `Evidence #${e.id}`}</option>)}</Select></Field>}
          {mappings.length > 0 && <Field label="Related mapping (optional)" htmlFor="mapping_id">
            <Select id="mapping_id" value={form.mapping_id} onChange={e => set('mapping_id', e.target.value)}>
              <option value="">None</option>{mappings.map((m: any, i: number) =>
                <option key={m.id ?? i} value={m.id ?? ''}>{[m.criterion_code || m.code, m.criterion_title || m.criterion].filter(Boolean).join(' — ') || `Mapping ${i + 1}`}</option>)}</Select></Field>}
          {(form.action === 'quality_rating' || form.quality_rating) && <Field label="Quality rating (1–5)" htmlFor="quality_rating">
            <Input id="quality_rating" type="number" min={1} max={5} value={form.quality_rating} onChange={e => set('quality_rating', e.target.value)} /></Field>}
          {form.action === 'override' && <Field label="Override status" htmlFor="override_status">
            <Select id="override_status" value={form.override_status} onChange={e => set('override_status', e.target.value)}>
              <option value="">Choose…</option><option value="covered">Covered</option><option value="partial">Partial</option>
              <option value="missing">Missing</option><option value="rejected">Rejected</option></Select></Field>}
          {form.action === 'decision' && <Field label="Decision" htmlFor="decision">
            <Select id="decision" value={form.decision} onChange={e => set('decision', e.target.value)}>
              <option value="">Choose…</option><option value="approved">Approved for next stage</option>
              <option value="needs_more_evidence">Needs more evidence</option><option value="rejected">Not approved</option>
              <option value="in_review">Keep in review</option></Select></Field>}
          <Button type="submit" className="w-full" size="lg" loading={submit.isPending}>Submit review</Button>
          <p className="text-xs leading-relaxed text-slate-400">Your decision is recorded with your name and timestamp. AI output alone never certifies a worker.</p>
        </form></Card>
    </div></>
}
