import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
import App from '../App'
import { LoginPage, RequireAuth } from '../components/AuthPages'

const Main = lazy(() => import('../components/Main'))
const CustomersPage = lazy(() => import('../components/ResourcePages').then((module) => ({ default: module.CustomersPage })))
const ProjectsPage = lazy(() => import('../components/ResourcePages').then((module) => ({ default: module.ProjectsPage })))
const InvoicesPage = lazy(() => import('../components/ResourcePages').then((module) => ({ default: module.InvoicesPage })))
const AdminPage = lazy(() => import('../components/AdminPage'))

const Router = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<Navigate to="/login" replace />} />
      <Route path="/" element={<RequireAuth><App /></RequireAuth>}>
        <Route index element={<Suspense fallback={<p className="state-message">Loading dashboard...</p>}><Main /></Suspense>} />
        <Route path="customers" element={<Suspense fallback={<p className="state-message">Loading customers...</p>}><CustomersPage /></Suspense>} />
        <Route path="projects" element={<Suspense fallback={<p className="state-message">Loading projects...</p>}><ProjectsPage /></Suspense>} />
        <Route path="invoices" element={<Suspense fallback={<p className="state-message">Loading invoices...</p>}><InvoicesPage /></Suspense>} />
        <Route path="admin" element={<Suspense fallback={<p className="state-message">Loading administration...</p>}><AdminPage /></Suspense>} />
      </Route>
    </Routes>
  </BrowserRouter>
)

export default Router
