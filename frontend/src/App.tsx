import { Routes, Route, Link, Navigate } from 'react-router-dom'
import Landing from './pages/Landing'
import { Login, Register } from './pages/Auth'
import Layout, { Protected } from './components/Layout'
import Dashboard from './pages/Dashboard'
import Profile from './pages/Profile'
import { EvidenceList, EvidenceNew, EvidenceDetail } from './pages/Evidence'
import { Mapping, Gaps } from './pages/MappingGaps'
import { Portfolio, Standards } from './pages/PortfolioStandards'
import { AssessorCases, AssessorCaseDetail } from './pages/Assessor'
import { Admin, Settings } from './pages/AdminSettings'
import { Button, Logo } from './components/ui'
import { useAuth, homeForRole } from './context/AppContext'

function NotFound() {
  const { user } = useAuth()
  return <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F9FC] px-4 text-center">
    <Logo /><p className="mt-8 text-6xl font-extrabold text-navy">404</p>
    <h1 className="mt-3 text-2xl font-bold">Page not found</h1>
    <p className="mt-2 max-w-md text-slate-500">The page you are looking for does not exist or may have moved.</p>
    <div className="mt-6 flex gap-3"><Link to="/"><Button variant="outline">Go home</Button></Link>
      {user && <Link to={homeForRole(user.role)}><Button>Open my workspace</Button></Link>}</div></div>
}
function AppIndex() {
  const { user, loading } = useAuth()
  if (loading) return null
  return <Navigate to={user ? homeForRole(user.role) : '/login'} replace />
}

export default function App() {
  return <Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/app" element={<AppIndex />} />
    <Route element={<Protected />}>
      <Route element={<Layout />}>
        <Route element={<Protected roles={['worker']} />}>
          <Route path="/app/dashboard" element={<Dashboard />} />
          <Route path="/app/profile" element={<Profile />} />
          <Route path="/app/evidence" element={<EvidenceList />} />
          <Route path="/app/evidence/new" element={<EvidenceNew />} />
          <Route path="/app/evidence/:id" element={<EvidenceDetail />} />
          <Route path="/app/mapping" element={<Mapping />} />
          <Route path="/app/gaps" element={<Gaps />} />
          <Route path="/app/portfolio" element={<Portfolio />} />
        </Route>
        <Route element={<Protected roles={['assessor', 'admin']} />}>
          <Route path="/app/assessor" element={<AssessorCases />} />
          <Route path="/app/assessor/cases/:id" element={<AssessorCaseDetail />} />
        </Route>
        <Route element={<Protected roles={['admin']} />}>
          <Route path="/app/admin" element={<Admin />} />
        </Route>
        <Route path="/app/standards" element={<Standards />} />
        <Route path="/app/settings" element={<Settings />} />
      </Route>
    </Route>
    <Route path="*" element={<NotFound />} />
  </Routes>
}
