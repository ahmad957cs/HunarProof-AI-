import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Upload, FolderOpen, FileText, ListChecks, Briefcase, Clock, ArrowRight } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'
import { apiGet, asArray, fmtDate, titleCase } from '../lib/api'
import { Button, Card, CardHeader, LoadingCards, ErrorState, EmptyState, ProgressBar, StatusBadge, Badge } from '../components/ui'
import { PageHead } from '../components/Layout'
import { useAuth } from '../context/AppContext'

export default function Dashboard() {
  const { user } = useAuth()
  const q = useQuery({ queryKey: ['worker-dashboard'], queryFn: () => apiGet('/api/worker/dashboard') })
  if (q.isLoading) return <><PageHead title="Dashboard" subtitle="Loading your evidence overview…" /><LoadingCards n={6} /></>
  if (q.isError) return <><PageHead title="Dashboard" /><Card><ErrorState message={(q.error as Error)?.message} onRetry={() => q.refetch()} /></Card></>
  const d: any = q.data || {}
  const cov = d.competency_coverage || {}
  const covered = Number(cov.covered ?? 0), partial = Number(cov.partial ?? 0), missing = Number(cov.missing ?? 0)
  const total = Number(cov.total_criteria ?? covered + partial + missing)
  const pct = Number(cov.coverage_percent ?? (total ? Math.round((covered / total) * 100) : 0))
  const completion = Number(d.profile_completion ?? 0)
  const byStatus = d.evidence_by_status || {}
  const statusData = Object.entries(byStatus).map(([name, value]) => ({ name: titleCase(name), value: Number(value) || 0 })).filter(x => x.value > 0)
  const pie = [{ name: 'Covered', value: covered, fill: '#0D9488' }, { name: 'Partial', value: partial, fill: '#F59E0B' }, { name: 'Missing', value: missing, fill: '#E2E8F0' }].filter(x => x.value > 0)
  const outstanding = asArray(d.outstanding)
  const activity = asArray(d.recent_activity)

  return <>
    <PageHead title={`Welcome${user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}`}
      subtitle="Here is where your evidence stands against the competency criteria."
      action={<Link to="/app/evidence/new"><Button><Upload className="h-4 w-4" /> Add evidence</Button></Link>} />

    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
      <Card className="p-5"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Profile completion</p>
        <div className="mt-2 flex items-end gap-2"><span className="text-3xl font-extrabold">{Math.round(completion)}%</span></div>
        <div className="mt-3"><ProgressBar value={completion} /></div>
        {completion < 100 && <Link to="/app/profile" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-teal2-700 hover:underline">Complete your profile <ArrowRight className="h-4 w-4" /></Link>}
      </Card>
      <Card className="p-5"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Trade</p>
        <p className="mt-2 flex items-center gap-2 text-xl font-extrabold"><Briefcase className="h-5 w-5 text-teal2" />{d.trade || 'Not set yet'}</p>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500"><Clock className="h-4 w-4" />{d.years_experience != null ? `${d.years_experience} years of experience` : 'Experience not recorded'}</p>
        {!d.trade && <Link to="/app/profile" className="mt-3 inline-block text-sm font-semibold text-teal2-700 hover:underline">Set your trade</Link>}
      </Card>
      <Card className="p-5"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Evidence items</p>
        <p className="mt-2 text-3xl font-extrabold">{d.evidence_count ?? 0}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">{Object.entries(byStatus).map(([k, v]: any) => <Badge key={k} tone="slate">{titleCase(k)}: {v}</Badge>)}</div>
        <Link to="/app/evidence" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-teal2-700 hover:underline">Open library <ArrowRight className="h-4 w-4" /></Link>
      </Card>
      <Card className="p-5"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Portfolio</p>
        <div className="mt-2.5"><StatusBadge status={d.portfolio_status || 'not generated'} /></div>
        <p className="mt-2 text-sm text-slate-500">Generate a structured portfolio for assessor review when your evidence is ready.</p>
        <Link to="/app/portfolio" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-teal2-700 hover:underline">Go to portfolio <ArrowRight className="h-4 w-4" /></Link>
      </Card>
    </div>

    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <Card><CardHeader title="Competency coverage" subtitle={total ? `${covered} of ${total} criteria covered (${pct}%)` : 'No criteria assessed yet'}
        action={<Link to="/app/gaps"><Button variant="outline" size="sm">View gaps</Button></Link>} />
        <div className="p-5">
          {pie.length ? <div className="flex flex-wrap items-center gap-4">
            <div className="h-52 w-52 shrink-0" aria-label={`Coverage chart: ${covered} covered, ${partial} partial, ${missing} missing`}>
              <ResponsiveContainer><PieChart><Pie data={pie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                {pie.map(p => <Cell key={p.name} fill={p.fill} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
            <ul className="space-y-2 text-sm">
              <li><span className="mr-2 inline-block h-3 w-3 rounded bg-teal2" />Covered — <strong>{covered}</strong></li>
              <li><span className="mr-2 inline-block h-3 w-3 rounded bg-amber-500" />Partially supported — <strong>{partial}</strong></li>
              <li><span className="mr-2 inline-block h-3 w-3 rounded bg-slate-200" />Missing evidence — <strong>{missing}</strong></li>
            </ul></div>
          : <EmptyState title="No coverage data yet" message="Add and process evidence to see how it maps against the criteria."
              action={<Link to="/app/evidence/new"><Button><Upload className="h-4 w-4" /> Add your first evidence</Button></Link>} />}
          <p className="mt-3 text-xs text-slate-400">Coverage reflects AI-suggested mappings. A human assessor makes the final judgement.</p>
        </div></Card>

      <Card><CardHeader title="Evidence by status" subtitle="Processing state of your uploads" />
        <div className="p-5">{statusData.length
          ? <div className="h-52" aria-label="Bar chart of evidence by status"><ResponsiveContainer>
              <BarChart data={statusData}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="value" fill="#0F2040" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
          : <EmptyState title="No evidence yet" message="Upload photos, certificates or job records to get started."
              action={<Link to="/app/evidence/new"><Button>Add evidence</Button></Link>} />}</div></Card>
    </div>

    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <Card><CardHeader title="Outstanding items" subtitle="What still needs your attention"
        action={<Link to="/app/gaps"><Button variant="ghost" size="sm"><ListChecks className="h-4 w-4" /> Gap analysis</Button></Link>} />
        {outstanding.length ? <ul className="divide-y divide-slate-100">{outstanding.slice(0, 8).map((o: any, i: number) =>
          <li key={i} className="flex items-start justify-between gap-3 px-5 py-3.5">
            <div><p className="text-sm font-semibold">{o.title || o.criterion || o.description || o.message || String(o)}</p>
            {(o.unit || o.code) && <p className="text-xs text-slate-500">{[o.code, o.unit].filter(Boolean).join(' · ')}</p>}</div>
            <StatusBadge status={o.status || o.best_status || 'missing'} /></li>)}</ul>
        : <EmptyState title="Nothing outstanding" message="When criteria need more evidence, they will be listed here." />}</Card>

      <Card><CardHeader title="Recent activity" />
        {activity.length ? <ul className="divide-y divide-slate-100">{activity.slice(0, 8).map((a: any, i: number) =>
          <li key={i} className="px-5 py-3.5"><p className="text-sm font-medium">{a.description || a.action || a.message || a.title || String(a)}</p>
            <p className="mt-0.5 text-xs text-slate-400">{fmtDate(a.created_at || a.timestamp || a.date)}</p></li>)}</ul>
        : <EmptyState title="No activity yet" message="Uploads, processing and reviews will appear here." />}</Card>
    </div>

    <div className="mt-5 flex flex-wrap gap-3">
      <Link to="/app/evidence/new"><Button><Upload className="h-4 w-4" /> Add evidence</Button></Link>
      <Link to="/app/evidence"><Button variant="outline"><FolderOpen className="h-4 w-4" /> Evidence library</Button></Link>
      <Link to="/app/portfolio"><Button variant="outline"><FileText className="h-4 w-4" /> Generate portfolio</Button></Link>
    </div>
  </>
}
