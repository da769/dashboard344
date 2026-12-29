import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { adminApi } from '../api'
import './AdminPage.css'

const emptyStaff = { name: '', email: '', password: '', role: 'Viewer' }

export default function AdminPage() {
  const { user } = useAuth()
  const [workspaces, setWorkspaces] = useState([])
  const [workspaceName, setWorkspaceName] = useState('')
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState('')
  const [staff, setStaff] = useState(emptyStaff)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const loadWorkspaces = useCallback(async () => {
    const rows = await adminApi.workspaces()
    setWorkspaces(rows)
    setSelectedWorkspaceId((current) => current || rows[0]?.id || '')
  }, [])

  useEffect(() => {
    loadWorkspaces().catch((requestError) => setError(requestError.message))
  }, [loadWorkspaces])

  if (user?.role !== 'Admin') return <Navigate to="/" replace />

  async function createWorkspace(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const created = await adminApi.createWorkspace({ name: workspaceName })
      setWorkspaceName('')
      setSelectedWorkspaceId(created.id)
      setMessage(`Workspace “${created.name}” created.`)
      await loadWorkspaces()
      setSelectedWorkspaceId(created.id)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function createStaff(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const result = await adminApi.createUser({ ...staff, workspaceId: selectedWorkspaceId })
      setMessage(`Account created for ${result.user.name} in ${workspaces.find((item) => item.id === selectedWorkspaceId)?.name || 'the selected workspace'}.`)
      setStaff(emptyStaff)
      await loadWorkspaces()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return <div className="dashboard-page">
    <section className="welcome-row"><div><p className="eyebrow">Administration</p><h1>Workspaces and staff</h1><p className="welcome-copy">Create workspaces and staff accounts. Staff can only access records in their assigned workspace.</p></div></section>
    {error && <div className="resource-error" role="alert">{error}</div>}
    {message && <div className="resource-success" role="status">{message}</div>}
    <section className="content-grid content-grid--bottom">
      <article className="panel"><div className="panel-header"><div><h2>Create workspace</h2><p>Each workspace has isolated customers, projects, invoices, and activity.</p></div></div>
        <form className="resource-form" onSubmit={createWorkspace}>
          <label>Workspace name<input value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} minLength="2" maxLength="200" required /></label>
          <button className="primary-button" disabled={busy}>{busy ? 'Saving...' : 'Create workspace'}</button>
        </form>
      </article>
      <article className="panel"><div className="panel-header"><div><h2>Create staff account</h2><p>Set an initial password for the staff member.</p></div></div>
        <form className="resource-form" onSubmit={createStaff}>
          <label>Workspace<select value={selectedWorkspaceId} onChange={(event) => setSelectedWorkspaceId(event.target.value)} required><option value="" disabled>Select a workspace</option>{workspaces.map((workspace) => <option value={workspace.id} key={workspace.id}>{workspace.name}</option>)}</select></label>
          <label>Full name<input value={staff.name} onChange={(event) => setStaff({ ...staff, name: event.target.value })} minLength="2" maxLength="200" required /></label>
          <label>Email<input type="email" value={staff.email} onChange={(event) => setStaff({ ...staff, email: event.target.value })} maxLength="320" required /></label>
          <label>Initial password<input type="password" value={staff.password} onChange={(event) => setStaff({ ...staff, password: event.target.value })} minLength="12" maxLength="72" autoComplete="new-password" required /></label>
          <label>Role<select value={staff.role} onChange={(event) => setStaff({ ...staff, role: event.target.value })}><option value="Viewer">Viewer</option><option value="Manager">Manager</option><option value="Admin">Admin</option></select></label>
          <button className="primary-button" disabled={busy || !selectedWorkspaceId}>{busy ? 'Saving...' : 'Create account'}</button>
        </form>
      </article>
    </section>
    <section className="panel"><div className="panel-header"><div><h2>Existing workspaces</h2><p>{workspaces.length} workspace{workspaces.length === 1 ? '' : 's'}</p></div></div>{workspaces.length ? <div className="project-list">{workspaces.map((workspace) => <div className="project-row" key={workspace.id}><div className="project-info"><strong>{workspace.name}</strong><p>{workspace._count.users} staff · {workspace._count.customers} customers</p></div></div>)}</div> : <p className="resource-empty">No workspaces found.</p>}</section>
  </div>
}
