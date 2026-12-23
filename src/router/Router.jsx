import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import App from '../App'
import { LoginPage, RegisterPage, RequireAuth } from '../components/AuthPages'

const Main = lazy(() => import('../components/Main'))
const CustomersPage = lazy(() => import('../components/ResourcePages').then((module) => ({ default: module.CustomersPage })))
const ProjectsPage = lazy(() => import('../components/ResourcePages').then((module) => ({ default: module.ProjectsPage })))
const InvoicesPage = lazy(() => import('../components/ResourcePages').then((module) => ({ default: module.InvoicesPage })))

const Router = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/" element={<RequireAuth><App /></RequireAuth>}>
          <Route index element={<Suspense fallback={<p className="state-message">Loading dashboard…</p>}><Main /></Suspense>} />
          <Route path="customers" element={<Suspense fallback={<p className="state-message">Loading customers…</p>}><CustomersPage /></Suspense>} />
          <Route path="projects" element={<Suspense fallback={<p className="state-message">Loading projects…</p>}><ProjectsPage /></Suspense>} />
          <Route path="invoices" element={<Suspense fallback={<p className="state-message">Loading invoices…</p>}><InvoicesPage /></Suspense>} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default Router
