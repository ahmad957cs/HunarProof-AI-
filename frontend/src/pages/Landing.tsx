import { Link } from 'react-router-dom'
import { ArrowRight, Camera, FileSearch, ListChecks, UserCheck, ShieldCheck, FolderOpen, Building2, HardHat, ScanText, GitBranch, AlertCircle, CheckCircle2, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Badge, Logo, ProgressBar, StatusBadge, DISCLAIMER } from '../components/ui'
import { useAuth, homeForRole } from '../context/AppContext'

function PreviewMock() {
  return <Card className="overflow-hidden text-left">
    <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
      <span className="h-2.5 w-2.5 rounded-full bg-slate-300" /><span className="h-2.5 w-2.5 rounded-full bg-slate-300" /><span className="h-2.5 w-2.5 rounded-full bg-teal-400" />
      <span className="ml-2 text-xs font-medium text-slate-500">HunarProof AI — evidence overview (illustrative preview)</span></div>
    <div className="grid gap-4 p-5 sm:grid-cols-3">
      <div className="sm:col-span-2">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Competency coverage</p>
        <div className="mt-3 space-y-3">
          <ProgressBar value={72} label="Criteria with supporting evidence" />
          <ProgressBar value={45} label="Criteria partially supported" />
        </div>
        <div className="mt-5 space-y-2">
          {[['Safe isolation of circuits', 'covered'], ['Testing & fault finding', 'partial'], ['Customer handover records', 'missing']].map(([t, s]) =>
            <div key={t} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm"><span className="font-medium">{t}</span><StatusBadge status={s} /></div>)}
        </div>
      </div>
      <div className="rounded-xl bg-navy p-4 text-white">
        <p className="text-xs font-bold uppercase tracking-wide text-teal-300">Next step</p>
        <p className="mt-2 text-sm leading-relaxed">Add a job record showing customer handover, or request assessor guidance.</p>
        <Badge tone="teal">Human review required</Badge>
        <p className="mt-4 text-xs text-slate-300">AI suggests mappings. A qualified assessor decides.</p>
      </div>
    </div></Card>
}

export default function Landing() {
  const { user } = useAuth(); const [open, setOpen] = useState(false)
  const steps = [
    { icon: Camera, t: 'Add your evidence', d: 'Upload work photos, certificates, employer letters, job records and training documents from your phone or computer.' },
    { icon: ScanText, t: 'AI reads and organises', d: 'Text is extracted, activities, tools and tasks are identified, and each item is summarised in plain language.' },
    { icon: GitBranch, t: 'Mapped to criteria', d: 'Evidence is suggested against competency criteria with a confidence level, explanation and known limitations.' },
    { icon: UserCheck, t: 'Assessor reviews', d: 'A qualified human assessor checks the portfolio, requests more evidence where needed, and makes the decision.' },
  ]
  return <div className="min-h-screen bg-white">
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link to="/" aria-label="HunarProof AI home"><Logo /></Link>
        <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 lg:flex" aria-label="Main">
          <a href="#how" className="hover:text-teal2-700">How it works</a><a href="#workers" className="hover:text-teal2-700">For workers</a>
          <a href="#centres" className="hover:text-teal2-700">For assessment centres</a><a href="#ai" className="hover:text-teal2-700">AI &amp; human review</a>
        </nav>
        <div className="hidden items-center gap-2 sm:flex">
          {user ? <Link to={homeForRole(user.role)}><Button>Open my workspace <ArrowRight className="h-4 w-4" /></Button></Link>
            : <><Link to="/login"><Button variant="ghost">Sign in</Button></Link><Link to="/register"><Button>Get started</Button></Link></>}
        </div>
        <button className="lg:hidden" aria-label="Toggle menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div>
      {open && <nav className="space-y-1 border-t border-slate-100 px-4 py-3 lg:hidden" aria-label="Mobile">
        {[['#how','How it works'],['#workers','For workers'],['#centres','For assessment centres'],['#ai','AI & human review']].map(([h,l]) =>
          <a key={h} href={h} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 font-medium hover:bg-navy-50">{l}</a>)}
        <div className="flex gap-2 pt-2"><Link to="/login" className="flex-1"><Button variant="outline" className="w-full">Sign in</Button></Link>
        <Link to="/register" className="flex-1"><Button className="w-full">Get started</Button></Link></div></nav>}
    </header>

    <section className="bg-gradient-to-b from-navy-50/70 via-white to-white">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
        <div>
          <Badge tone="teal"><ShieldCheck className="h-3.5 w-3.5" /> Evidence organisation for skilled workers</Badge>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-navy sm:text-5xl">Turning Practical Skills into <span className="text-teal2-700">Verifiable Evidence.</span></h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">Years of hands-on work often leave little paperwork. HunarProof AI helps you gather what proof you have, understand what it shows against competency criteria, see what is still missing, and present a clear portfolio to a human assessor.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register"><Button size="lg">Create your evidence portfolio <ArrowRight className="h-5 w-5" /></Button></Link>
            <a href="#how"><Button size="lg" variant="outline">See how it works</Button></a>
          </div>
          <ul className="mt-8 space-y-2 text-sm text-slate-600">
            {['Free to start building your portfolio', 'Works with photos, scans and documents you already have', 'Every AI suggestion is checked by a human assessor'].map(x =>
              <li key={x} className="flex gap-2"><CheckCircle2 className="h-5 w-5 shrink-0 text-teal2" />{x}</li>)}
          </ul>
        </div>
        <PreviewMock />
      </div>
    </section>

    <section id="how" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <h2 className="text-center text-3xl font-extrabold tracking-tight">How it works</h2>
      <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">Four clear steps — from scattered proof of work to a portfolio an assessor can actually review.</p>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => <Card key={s.t} className="p-6">
          <div className="flex items-center justify-between"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal2-700"><s.icon className="h-6 w-6" /></span>
          <span className="text-sm font-extrabold text-slate-300">0{i + 1}</span></div>
          <h3 className="mt-4 font-bold">{s.t}</h3><p className="mt-2 text-sm leading-relaxed text-slate-600">{s.d}</p></Card>)}
      </div>
    </section>

    <section className="bg-[#F7F9FC] py-16"><div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-2">
      <Card id="workers" className="p-8">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy"><HardHat className="h-6 w-6" /></span>
        <h2 className="mt-4 text-2xl font-extrabold">For workers</h2>
        <ul className="mt-4 space-y-3 text-slate-600">
          {['See exactly which criteria your evidence supports — and which need more proof', 'Plain-language explanations of what each document shows, suggests, or cannot verify', 'A gap list that turns “get certified” into concrete next steps', 'A downloadable portfolio you can share with an assessment centre'].map(x =>
            <li key={x} className="flex gap-2.5"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal2" /><span>{x}</span></li>)}
        </ul>
        <Link to="/register" className="mt-6 inline-block"><Button>Start as a worker</Button></Link>
      </Card>
      <Card id="centres" className="p-8">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy"><Building2 className="h-6 w-6" /></span>
        <h2 className="mt-4 text-2xl font-extrabold">For assessment centres &amp; assessors</h2>
        <ul className="mt-4 space-y-3 text-slate-600">
          {['Cases arrive pre-organised: evidence, extracted text and suggested criterion mappings in one place', 'Confidence levels, explanations and limitations shown for every AI suggestion', 'Request further evidence, rate quality, override suggestions and record decisions with an audit trail', 'You stay in control — the system never certifies anyone'].map(x =>
            <li key={x} className="flex gap-2.5"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal2" /><span>{x}</span></li>)}
        </ul>
        <Link to="/register" className="mt-6 inline-block"><Button variant="secondary">Register as an assessor</Button></Link>
      </Card>
    </div></section>

    <section id="ai" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="grid items-start gap-10 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">What the AI does — and what it does not</h2>
          <p className="mt-4 leading-relaxed text-slate-600">The AI is an organiser, not an examiner. It reads documents, identifies activities, tools and tasks, and suggests how evidence may relate to competency criteria. Each suggestion carries a confidence level and its limitations, so nothing is presented as more certain than it is.</p>
          <div className="mt-6 space-y-4">
            {[{ icon: FileSearch, t: 'Extraction & summarising', d: 'Text, language, activities, tools and tasks are pulled from your uploads and summarised.' },
              { icon: ListChecks, t: 'Criterion mapping & gap analysis', d: 'Covered, partial and missing criteria are shown in a clear matrix with explanations.' },
              { icon: AlertCircle, t: 'Honest uncertainty', d: 'What evidence shows, what it merely suggests, and what remains unverified are kept separate.' },
              { icon: FolderOpen, t: 'Portfolio generation', d: 'A structured, downloadable portfolio is assembled for assessor review.' }].map(x =>
              <div key={x.t} className="flex gap-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal2-700"><x.icon className="h-5 w-5" /></span>
                <div><h3 className="font-bold">{x.t}</h3><p className="mt-1 text-sm text-slate-600">{x.d}</p></div></div>)}
          </div>
        </div>
        <div className="rounded-2xl bg-navy p-8 text-white">
          <UserCheck className="h-9 w-9 text-teal-300" />
          <h3 className="mt-4 text-2xl font-extrabold">Human-in-the-loop, always</h3>
          <p className="mt-3 leading-relaxed text-slate-300">No certificate, grade or competence decision is ever issued by this software. A qualified assessor reviews the evidence, can override any AI suggestion, request more proof, and records the final decision. That separation is the product, not a footnote.</p>
          <ul className="mt-5 space-y-2.5 text-sm text-slate-200">
            {['Assessor override on every mapping', 'Requests for further evidence built in', 'Full review history and audit trail'].map(x =>
              <li key={x} className="flex gap-2"><CheckCircle2 className="h-5 w-5 shrink-0 text-teal-300" />{x}</li>)}
          </ul>
        </div>
      </div>
    </section>

    <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
      <div className="rounded-3xl bg-gradient-to-r from-navy to-navy-600 px-6 py-12 text-center text-white sm:px-12">
        <h2 className="text-3xl font-extrabold tracking-tight">Your skills are real. Make the evidence match.</h2>
        <p className="mx-auto mt-3 max-w-xl text-slate-300">Create an account, add your first piece of evidence, and see where you stand against the criteria.</p>
        <Link to="/register" className="mt-7 inline-block"><Button size="lg">Get started free <ArrowRight className="h-5 w-5" /></Button></Link>
      </div>
    </section>

    <footer className="border-t border-slate-100 bg-[#F7F9FC]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div><Logo /><p className="mt-3 max-w-sm text-sm text-slate-500">Turning Practical Skills into Verifiable Evidence.</p></div>
          <nav className="flex gap-10 text-sm" aria-label="Footer">
            <div className="space-y-2"><p className="font-bold">Product</p><a className="block text-slate-600 hover:text-teal2-700" href="#how">How it works</a><a className="block text-slate-600 hover:text-teal2-700" href="#ai">AI &amp; human review</a></div>
            <div className="space-y-2"><p className="font-bold">Account</p><Link className="block text-slate-600 hover:text-teal2-700" to="/login">Sign in</Link><Link className="block text-slate-600 hover:text-teal2-700" to="/register">Register</Link></div>
          </nav>
        </div>
        <p className="mt-8 border-t border-slate-200 pt-5 text-xs leading-relaxed text-slate-500">{DISCLAIMER}</p>
        <p className="mt-2 text-xs text-slate-400">© {new Date().getFullYear()} HunarProof AI.</p>
      </div>
    </footer>
  </div>
}
