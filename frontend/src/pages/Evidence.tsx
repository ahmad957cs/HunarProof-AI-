import { useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Upload, Eye, Download, Trash2, Play, FileUp, ArrowLeft, Search } from 'lucide-react'
import { apiGet, apiPost, apiDelete, asArray, downloadBlob, fmtDate, titleCase } from '../lib/api'
import { evidenceSchema, EVIDENCE_CATEGORIES } from '../lib/schemas'
import { Button, Card, CardHeader, Field, Input, Select, Textarea, Spinner, ErrorState, EmptyState, StatusBadge, Badge, Table, ConfirmDialog } from '../components/ui'
import { PageHead } from '../components/Layout'
import { useToast } from '../context/AppContext'

function useEvidenceActions() {
  const toast = useToast(); const qc = useQueryClient()
  const invalidate = () => { qc.invalidateQueries({ queryKey: ['evidence'] }); qc.invalidateQueries({ queryKey: ['worker-dashboard'] }); qc.invalidateQueries({ queryKey: ['mappings'] }); qc.invalidateQueries({ queryKey: ['gap-analysis'] }) }
  const process = useMutation({ mutationFn: (id: any) => apiPost(`/api/evidence/${id}/process`),
    onSuccess: () => { toast('Evidence processed. Review the extraction and suggested mappings.'); invalidate() },
    onError: (e: any) => toast(e.message || 'Processing failed.', 'error') })
  const remove = useMutation({ mutationFn: (id: any) => apiDelete(`/api/evidence/${id}`),
    onSuccess: () => { toast('Evidence deleted.'); invalidate() },
    onError: (e: any) => toast(e.message || 'Could not delete evidence.', 'error') })
  const download = async (ev: any) => {
    try { await downloadBlob(`/api/evidence/${ev.id}/download`, ev.original_filename || ev.filename || `evidence-${ev.id}`) }
    catch (e: any) { toast(e.message || 'Download failed.', 'error') }
  }
  return { process, remove, download }
}

export function EvidenceList() {
  const q = useQuery({ queryKey: ['evidence'], queryFn: () => apiGet('/api/evidence') })
  const { process, remove, download } = useEvidenceActions()
  const [search, setSearch] = useState(''); const [status, setStatus] = useState('all'); const [toDelete, setToDelete] = useState<any>(null)
  const items = asArray(q.data, 'evidence')
  const filtered = items.filter((e: any) =>
    (status === 'all' || (e.status || '').toLowerCase() === status) &&
    (`${e.title || ''} ${e.category || ''} ${e.description || ''}`.toLowerCase().includes(search.toLowerCase())))
  const statuses = [...new Set(items.map((e: any) => (e.status || '').toLowerCase()).filter(Boolean))]

  return <><PageHead title="Evidence library" subtitle="Everything you have uploaded, with its processing status."
    action={<Link to="/app/evidence/new"><Button><Upload className="h-4 w-4" /> Add evidence</Button></Link>} />
    <Card>
      <div className="flex flex-wrap gap-3 border-b border-slate-100 p-4">
        <div className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input aria-label="Search evidence" placeholder="Search by title or category…" className="pl-9" value={search} onChange={e => setSearch(e.target.value)} /></div>
        <Select aria-label="Filter by status" className="w-48" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="all">All statuses</option>{statuses.map(s => <option key={s} value={s}>{titleCase(s)}</option>)}</Select>
      </div>
      {q.isLoading ? <Spinner label="Loading your evidence…" />
        : q.isError ? <ErrorState message={(q.error as Error)?.message} onRetry={() => q.refetch()} />
        : !items.length ? <EmptyState title="No evidence yet" message="Upload work photos, certificates, employer letters or job records to start building your portfolio."
            action={<Link to="/app/evidence/new"><Button><Upload className="h-4 w-4" /> Add your first evidence</Button></Link>} />
        : !filtered.length ? <EmptyState title="No matching evidence" message="Try a different search or status filter."
            action={<Button variant="outline" onClick={() => { setSearch(''); setStatus('all') }}>Clear filters</Button>} />
        : <Table head={['Title', 'Category', 'Status', 'Uploaded', 'Actions']}>
            {filtered.map((e: any) => <tr key={e.id} className="hover:bg-slate-50/70">
              <td className="px-5 py-3.5"><Link to={`/app/evidence/${e.id}`} className="font-semibold text-navy hover:text-teal2-700 hover:underline">{e.title || `Evidence #${e.id}`}</Link>
                {(e.original_filename || e.filename) && <p className="text-xs text-slate-400">{e.original_filename || e.filename}</p>}</td>
              <td className="px-5 py-3.5 text-slate-600">{e.category || '—'}</td>
              <td className="px-5 py-3.5"><StatusBadge status={e.status} /></td>
              <td className="px-5 py-3.5 text-slate-500">{fmtDate(e.created_at || e.uploaded_at)}</td>
              <td className="px-5 py-3.5"><div className="flex gap-1">
                <Link to={`/app/evidence/${e.id}`} aria-label={`View ${e.title || 'evidence'}`}><Button variant="ghost" size="sm"><Eye className="h-4 w-4" /> View</Button></Link>
                <Button variant="ghost" size="sm" onClick={() => download(e)} aria-label="Download file"><Download className="h-4 w-4" /></Button>
                <Button variant="ghost" size="sm" loading={process.isPending && process.variables === e.id}
                  onClick={() => process.mutate(e.id)} aria-label="Process evidence"><Play className="h-4 w-4" /> Process</Button>
                <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setToDelete(e)} aria-label="Delete evidence"><Trash2 className="h-4 w-4" /></Button>
              </div></td></tr>)}
          </Table>}
    </Card>
    <ConfirmDialog open={!!toDelete} title="Delete this evidence?"
      message={`“${toDelete?.title || 'This item'}” and its processing results will be permanently removed.`}
      confirmLabel="Delete" loading={remove.isPending}
      onCancel={() => setToDelete(null)} onConfirm={() => { remove.mutate(toDelete.id); setToDelete(null) }} />
  </>
}

export function EvidenceNew() {
  const toast = useToast(); const nav = useNavigate(); const qc = useQueryClient()
  const [file, setFile] = useState<File | null>(null); const [fileError, setFileError] = useState(''); const [drag, setDrag] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ title: string; category: string; description?: string }>({ resolver: zodResolver(evidenceSchema), defaultValues: { title: '', category: '', description: '' } })

  const pick = (f: File | undefined) => {
    if (!f) return
    if (f.size > 25 * 1024 * 1024) { setFileError('File is larger than 25 MB. Please choose a smaller file.'); return }
    setFileError(''); setFile(f)
  }
  const onSubmit = async (v: any) => {
    if (!file) { setFileError('Choose a file to upload.'); return }
    const fd = new FormData(); fd.append('file', file); fd.append('title', v.title); fd.append('category', v.category)
    if (v.description) fd.append('description', v.description)
    try {
      const d: any = await apiPost('/api/evidence', fd)
      qc.invalidateQueries({ queryKey: ['evidence'] }); qc.invalidateQueries({ queryKey: ['worker-dashboard'] })
      toast('Evidence uploaded. Processing can be run from the evidence page.')
      const id = d?.id ?? d?.evidence?.id
      nav(id ? `/app/evidence/${id}` : '/app/evidence')
    } catch (e: any) { toast(e.message || 'Upload failed. Please try again.', 'error') }
  }

  return <><PageHead title="Add evidence" subtitle="Upload a photo, scan or document that shows your practical work." />
    <Card className="max-w-3xl"><form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5 p-6">
      <div>
        <span className="mb-1.5 block text-sm font-semibold">File *</span>
        <div role="button" tabIndex={0} aria-label="Choose a file to upload"
          onClick={() => inputRef.current?.click()}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click() }}
          onDragOver={e => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
          onDrop={e => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]) }}
          className={`flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${drag ? 'border-teal2 bg-teal-50' : 'border-slate-300 hover:border-teal2 hover:bg-teal-50/40'}`}>
          <FileUp className="h-9 w-9 text-teal2" />
          {file ? <><p className="mt-3 font-semibold">{file.name}</p><p className="text-sm text-slate-500">{(file.size / 1024).toFixed(0)} KB — click to choose a different file</p></>
            : <><p className="mt-3 font-semibold">Drag &amp; drop your file here, or click to browse</p>
              <p className="mt-1 text-sm text-slate-500">Photos, PDFs and documents up to 25 MB.</p></>}
        </div>
        <input ref={inputRef} type="file" className="hidden" aria-label="Evidence file"
          accept="image/*,.pdf,.doc,.docx,.txt" onChange={e => pick(e.target.files?.[0])} />
        {fileError && <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">{fileError}</p>}
      </div>
      <Field label="Title *" htmlFor="title" error={errors.title?.message} hint="A clear title helps assessors, e.g. “Rewiring a house distribution board”.">
        <Input id="title" placeholder="What does this evidence show?" {...register('title')} /></Field>
      <Field label="Category *" htmlFor="category" error={errors.category?.message}>
        <Select id="category" {...register('category')}><option value="">Choose a category…</option>
          {EVIDENCE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</Select></Field>
      <Field label="Description" htmlFor="description" error={errors.description?.message}
        hint="When and where was this work done? Who supervised or received it?">
        <Textarea id="description" rows={4} {...register('description')} /></Field>
      {isSubmitting && <p role="status" className="text-sm font-medium text-teal2-700">Uploading your evidence… please keep this page open.</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" loading={isSubmitting}><Upload className="h-4 w-4" /> Upload evidence</Button>
        <Link to="/app/evidence"><Button type="button" variant="outline" size="lg">Cancel</Button></Link>
      </div>
      <p className="text-xs leading-relaxed text-slate-400">Only upload evidence of your own work. AI processing organises and suggests; a human assessor verifies.</p>
    </form></Card></>
}

function Chips({ label, items }: { label: string; items: any[] }) {
  if (!items?.length) return null
  return <div><p className="text-xs font-bold uppercase tracking-wide text-slate-400">{label}</p>
    <div className="mt-2 flex flex-wrap gap-1.5">{items.map((x: any, i: number) =>
      <Badge key={i} tone="teal">{typeof x === 'string' ? x : x.name || x.label || String(x)}</Badge>)}</div></div>
}
function BulletBlock({ title, items, tone }: { title: string; items: any[]; tone: string }) {
  if (!items?.length) return null
  return <div className={`rounded-xl border p-4 ${tone}`}><h3 className="font-bold">{title}</h3>
    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">{items.map((x: any, i: number) =>
      <li key={i}>{typeof x === 'string' ? x : x.text || x.description || JSON.stringify(x)}</li>)}</ul></div>
}

export function EvidenceDetail() {
  const { id } = useParams(); const { process, remove, download } = useEvidenceActions(); const nav = useNavigate()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const q = useQuery({ queryKey: ['evidence', id], queryFn: () => apiGet(`/api/evidence/${id}`) })
  if (q.isLoading) return <Spinner label="Loading evidence…" />
  if (q.isError) return <Card><ErrorState message={(q.error as Error)?.message} onRetry={() => q.refetch()} /></Card>
  const e: any = q.data?.evidence ?? q.data ?? {}
  const ex: any = e.extraction || e.extracted || {}
  const mappings = asArray(e.mappings, 'mappings')
  const confidence = ex.confidence ?? e.confidence
  const list = (...vals: any[]) => { for (const v of vals) if (Array.isArray(v) && v.length) return v; return [] }

  return <>
    <Link to="/app/evidence" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-teal2-700"><ArrowLeft className="h-4 w-4" /> Evidence library</Link>
    <PageHead title={e.title || `Evidence #${id}`} subtitle={[e.category, fmtDate(e.created_at || e.uploaded_at)].filter(Boolean).join(' · ')}
      action={<div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => download(e)}><Download className="h-4 w-4" /> Download</Button>
        <Button loading={process.isPending} onClick={() => process.mutate(id, { onSuccess: () => q.refetch() })}><Play className="h-4 w-4" /> {ex && Object.keys(ex).length ? 'Re-process' : 'Process with AI'}</Button>
        <Button variant="ghost" className="text-red-600 hover:bg-red-50" onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" /> Delete</Button>
      </div>} />
    <div className="mb-5 flex flex-wrap items-center gap-2"><StatusBadge status={e.status} />
      {e.original_filename && <Badge tone="slate">{e.original_filename}</Badge>}
      {confidence != null && <Badge tone="navy">AI confidence: {Math.round(Number(confidence) <= 1 ? Number(confidence) * 100 : Number(confidence))}%</Badge>}
      {(ex.language || e.language) && <Badge tone="slate">Language: {titleCase(ex.language || e.language)}</Badge>}</div>
    {e.description && <Card className="mb-5 p-5"><h2 className="font-bold">Your description</h2><p className="mt-1.5 text-sm leading-relaxed text-slate-600">{e.description}</p></Card>}

    {!ex || !Object.keys(ex).length
      ? <Card><EmptyState title="Not processed yet" message="Run AI processing to extract text, identify activities and tools, and suggest criterion mappings."
          action={<Button loading={process.isPending} onClick={() => process.mutate(id, { onSuccess: () => q.refetch() })}><Play className="h-4 w-4" /> Process with AI</Button>} /></Card>
      : <div className="space-y-5">
          {(ex.summary || e.summary) && <Card><CardHeader title="AI summary" subtitle="What this evidence appears to show" />
            <p className="p-5 text-sm leading-relaxed text-slate-700">{ex.summary || e.summary}</p></Card>}
          <Card><CardHeader title="Extracted details" />
            <div className="grid gap-5 p-5 sm:grid-cols-3">
              <Chips label="Activities" items={list(ex.activities, e.activities)} />
              <Chips label="Tools & equipment" items={list(ex.tools, e.tools)} />
              <Chips label="Tasks" items={list(ex.tasks, e.tasks)} />
            </div>
            {!(list(ex.activities).length || list(ex.tools).length || list(ex.tasks).length) &&
              <p className="px-5 pb-5 text-sm text-slate-500">No activities, tools or tasks were identified in this item.</p>}
          </Card>
          <div className="grid gap-5 lg:grid-cols-3">
            <BulletBlock title="What it shows" items={list(ex.shows, ex.demonstrates, e.shows)} tone="border-emerald-200 bg-emerald-50/50" />
            <BulletBlock title="What it suggests" items={list(ex.suggests, e.suggests)} tone="border-amber-200 bg-amber-50/50" />
            <BulletBlock title="Still unverified" items={list(ex.unverified, ex.limitations, e.unverified)} tone="border-red-200 bg-red-50/50" />
          </div>
          {(ex.extracted_text || ex.text || e.extracted_text) && <Card><CardHeader title="Extracted text" subtitle="Text read from the uploaded file" />
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap p-5 font-sans text-sm leading-relaxed text-slate-700">{ex.extracted_text || ex.text || e.extracted_text}</pre></Card>}
        </div>}

    <Card className="mt-5"><CardHeader title="Suggested criterion mappings" subtitle="AI suggestions only — an assessor confirms or overrides each one"
      action={<Link to="/app/mapping"><Button variant="outline" size="sm">All mappings</Button></Link>} />
      {mappings.length ? <Table head={['Criterion', 'Status', 'Confidence', 'Explanation']}>
        {mappings.map((m: any, i: number) => <tr key={m.id ?? i}>
          <td className="px-5 py-3.5"><p className="font-semibold">{m.criterion_code || m.code || ''} {m.criterion_title || m.criterion || m.title || ''}</p>
            {m.unit_title && <p className="text-xs text-slate-400">{m.unit_title}</p>}</td>
          <td className="px-5 py-3.5"><StatusBadge status={m.status || m.best_status} /></td>
          <td className="px-5 py-3.5">{m.confidence != null ? `${Math.round(Number(m.confidence) <= 1 ? Number(m.confidence) * 100 : Number(m.confidence))}%` : '—'}</td>
          <td className="px-5 py-3.5 text-slate-600">{m.explanation || '—'}</td></tr>)}
      </Table> : <EmptyState title="No mappings yet" message="Process this evidence to generate suggested criterion mappings." />}
    </Card>
    <ConfirmDialog open={confirmDelete} title="Delete this evidence?" message="This item and its processing results will be permanently removed."
      confirmLabel="Delete" loading={remove.isPending} onCancel={() => setConfirmDelete(false)}
      onConfirm={() => remove.mutate(id, { onSuccess: () => nav('/app/evidence') })} />
  </>
}
