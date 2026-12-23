/* eslint-disable react/prop-types */
import { useEffect, useMemo, useState } from 'react'
import { customersApi, invoicesApi, projectsApi } from '../api'
import { useAuth } from '../AuthContext'

function useCollection(api, filters) {
  const [result, setResult] = useState({ data: [], pagination: null })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const key = JSON.stringify(filters)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    api.list(JSON.parse(key), { signal: controller.signal })
      .then((response) => setResult(response))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [api, key, revision])

  return { ...result, loading, error, reload: () => setRevision((value) => value + 1) }
}

function useMutation() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function run(action) {
    setBusy(true)
    setError('')
    try {
      await action()
      return true
    } catch (requestError) {
      setError(requestError.message)
      return false
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, setError, run }
}

function PageHeading({ title, description }) {
  return <div className="resource-heading"><div><p className="eyebrow">Management</p><h1>{title}</h1><p>{description}</p></div></div>
}

function ErrorState({ message, onRetry }) {
  return <div className="resource-error" role="alert"><span>{message}</span>{onRetry && <button className="text-button" onClick={onRetry}>Retry</button>}</div>
}

function EmptyState({ children }) {
  return <div className="resource-empty">{children}</div>
}

function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.totalPages <= 1) return null
  return <div className="resource-pagination"><span>{pagination.total} records</span><div><button disabled={pagination.page <= 1} onClick={() => onPage(pagination.page - 1)}>Previous</button><span>Page {pagination.page} of {pagination.totalPages}</span><button disabled={pagination.page >= pagination.totalPages} onClick={() => onPage(pagination.page + 1)}>Next</button></div></div>
}

function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(value))
}

function canWrite(role) { return role === 'Admin' || role === 'Manager' }

export function CustomersPage() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', status: 'active' })
  const list = useCollection(customersApi, { page, limit: 10, q: search, status })
  const mutation = useMutation()
  const writable = canWrite(user.role)

  function startEdit(customer) {
    setEditing(customer.id)
    setForm({ name: customer.name, email: customer.email, status: customer.status })
    mutation.setError('')
  }
  function resetForm() {
    setEditing(null)
    setForm({ name: '', email: '', status: 'active' })
    mutation.setError('')
  }
  async function submit(event) {
    event.preventDefault()
    const saved = await mutation.run(() => editing
      ? customersApi.update(editing, form)
      : customersApi.create(form))
    if (saved) { resetForm(); list.reload() }
  }

  return <section className="resource-page">
    <PageHeading title="Customers" description="Manage customer records and account status." />
    {writable && <form className="panel resource-form" onSubmit={submit}>
      <div className="resource-form-heading"><h2>{editing ? 'Edit customer' : 'Add customer'}</h2>{editing && <button type="button" className="text-button" onClick={resetForm}>Cancel edit</button>}</div>
      <label>Name<input required minLength="2" maxLength="200" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
      <label>Email<input required type="email" maxLength="320" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
      <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
      <button className="primary-button" disabled={mutation.busy}>{mutation.busy ? 'Saving…' : editing ? 'Save changes' : 'Add customer'}</button>
      {mutation.error && <ErrorState message={mutation.error} />}
    </form>}
    <section className="panel resource-table-panel">
      <div className="resource-toolbar"><label className="resource-search">Search<input value={search} onChange={(event) => { setPage(1); setSearch(event.target.value) }} placeholder="Name or email" /></label><label>Status<select value={status} onChange={(event) => { setPage(1); setStatus(event.target.value) }}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label></div>
      {list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : list.loading ? <p className="state-message">Loading customers…</p> : list.data.length === 0 ? <EmptyState>No customers match these filters.</EmptyState> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Name</th><th>Email</th><th>Status</th><th>Added</th>{writable && <th>Actions</th>}</tr></thead><tbody>{list.data.map((customer) => <tr key={customer.id}><td><strong>{customer.name}</strong></td><td>{customer.email}</td><td><span className={`status-pill status-pill--${customer.status}`}>{customer.status}</span></td><td>{formatDate(customer.createdAt)}</td>{writable && <td className="row-actions"><button onClick={() => startEdit(customer)}>Edit</button>{user.role === 'Admin' && <button className="danger-text" onClick={async () => { if (window.confirm(`Delete ${customer.name}?`)) { const ok = await mutation.run(() => customersApi.remove(customer.id)); if (ok) list.reload() } }}>Delete</button>}</td>}</tr>)}</tbody></table></div>}
      <Pagination pagination={list.pagination} onPage={setPage} />
    </section>
  </section>
}

export function ProjectsPage() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null)
  const [customers, setCustomers] = useState([])
  const [customerError, setCustomerError] = useState('')
  const [form, setForm] = useState({ name: '', customerId: '', status: 'planned', progress: 0, dueDate: '' })
  const list = useCollection(projectsApi, { page, limit: 10, q: search, status })
  const mutation = useMutation()
  const writable = canWrite(user.role)

  useEffect(() => {
    customersApi.list({ limit: 100 }).then((result) => setCustomers(result.data)).catch((error) => setCustomerError(error.message))
  }, [])
  function resetForm() {
    setEditing(null)
    setForm({ name: '', customerId: '', status: 'planned', progress: 0, dueDate: '' })
    mutation.setError('')
  }
  function startEdit(project) {
    setEditing(project.id)
    setForm({ name: project.name, customerId: project.customerId, status: project.status, progress: project.progress, dueDate: project.dueDate ? project.dueDate.slice(0, 10) : '' })
    mutation.setError('')
  }
  async function submit(event) {
    event.preventDefault()
    const data = { ...form, progress: Number(form.progress), dueDate: form.dueDate || null }
    const saved = await mutation.run(() => editing ? projectsApi.update(editing, data) : projectsApi.create(data))
    if (saved) { resetForm(); list.reload() }
  }

  return <section className="resource-page">
    <PageHeading title="Projects" description="Track delivery status, progress, and due dates." />
    {writable && <form className="panel resource-form" onSubmit={submit}>
      <div className="resource-form-heading"><h2>{editing ? 'Edit project' : 'Add project'}</h2>{editing && <button type="button" className="text-button" onClick={resetForm}>Cancel edit</button>}</div>
      <label>Project name<input required minLength="2" maxLength="200" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
      <label>Customer<select required value={form.customerId} onChange={(event) => setForm({ ...form, customerId: event.target.value })}><option value="">Select a customer</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select></label>
      <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="planned">Planned</option><option value="in_progress">Ongoing</option><option value="completed">Completed</option></select></label>
      <label>Progress (%)<input type="number" min="0" max="100" required value={form.progress} onChange={(event) => setForm({ ...form, progress: event.target.value })} /></label>
      <label>Due date<input type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></label>
      <button className="primary-button" disabled={mutation.busy || customers.length === 0}>{mutation.busy ? 'Saving…' : editing ? 'Save changes' : 'Add project'}</button>
      {(customerError || mutation.error) && <ErrorState message={customerError || mutation.error} />}
    </form>}
    <section className="panel resource-table-panel">
      <div className="resource-toolbar"><label className="resource-search">Search<input value={search} onChange={(event) => { setPage(1); setSearch(event.target.value) }} placeholder="Project name" /></label><label>Status<select value={status} onChange={(event) => { setPage(1); setStatus(event.target.value) }}><option value="">All statuses</option><option value="planned">Planned</option><option value="in_progress">Ongoing</option><option value="completed">Completed</option></select></label></div>
      {list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : list.loading ? <p className="state-message">Loading projects…</p> : list.data.length === 0 ? <EmptyState>No projects match these filters.</EmptyState> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Project</th><th>Customer</th><th>Status</th><th>Progress</th><th>Due</th>{writable && <th>Actions</th>}</tr></thead><tbody>{list.data.map((project) => <tr key={project.id}><td><strong>{project.name}</strong></td><td>{project.customer?.name || '—'}</td><td><span className={`status-pill status-pill--${project.status}`}>{project.status.replace('_', ' ')}</span></td><td><div className="table-progress"><div><span style={{ width: `${project.progress}%` }} /></div><small>{project.progress}%</small></div></td><td>{formatDate(project.dueDate)}</td>{writable && <td className="row-actions"><button onClick={() => startEdit(project)}>Edit</button>{user.role === 'Admin' && <button className="danger-text" onClick={async () => { if (window.confirm(`Delete ${project.name}?`)) { const ok = await mutation.run(() => projectsApi.remove(project.id)); if (ok) list.reload() } }}>Delete</button>}</td>}</tr>)}</tbody></table></div>}
      <Pagination pagination={list.pagination} onPage={setPage} />
    </section>
  </section>
}

export function InvoicesPage() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [customers, setCustomers] = useState([])
  const [customerError, setCustomerError] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ customerId: '', amount: '', status: 'pending', dueDate: '', paidAt: '' })
  const list = useCollection(invoicesApi, { page, limit: 10, q: search, status })
  const mutation = useMutation()
  const writable = canWrite(user.role)

  useEffect(() => {
    customersApi.list({ limit: 100 }).then((result) => setCustomers(result.data)).catch((error) => setCustomerError(error.message))
  }, [])
  function resetForm() {
    setEditing(null)
    setForm({ customerId: '', amount: '', status: 'pending', dueDate: '', paidAt: '' })
    mutation.setError('')
  }
  function startEdit(invoice) {
    setEditing(invoice.id)
    setForm({
      customerId: invoice.customerId,
      amount: String(invoice.amount),
      status: invoice.status,
      dueDate: invoice.dueDate ? invoice.dueDate.slice(0, 10) : '',
      paidAt: invoice.paidAt ? invoice.paidAt.slice(0, 10) : '',
    })
    mutation.setError('')
  }
  async function submit(event) {
    event.preventDefault()
    const data = { customerId: form.customerId, amount: Number(form.amount), status: form.status, dueDate: form.dueDate || null }
    if (form.status === 'paid' && form.paidAt) data.paidAt = form.paidAt
    const saved = await mutation.run(() => editing ? invoicesApi.update(editing, data) : invoicesApi.create(data))
    if (saved) { resetForm(); list.reload() }
  }

  const formattedAmount = useMemo(() => (value) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value), [])
  return <section className="resource-page">
    <PageHeading title="Invoices" description="Review invoice status, due dates, and recorded payments." />
    {writable && <form className="panel resource-form" onSubmit={submit}>
      <div className="resource-form-heading"><h2>{editing ? 'Edit invoice' : 'Create invoice'}</h2>{editing && <button type="button" className="text-button" onClick={resetForm}>Cancel edit</button>}</div>
      <label>Customer<select required value={form.customerId} onChange={(event) => setForm({ ...form, customerId: event.target.value })}><option value="">Select a customer</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select></label>
      <label>Amount<input type="number" min="1" step="1" required value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></label>
      <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="pending">Pending</option><option value="overdue">Overdue</option><option value="paid">Paid</option></select></label>
      <label>Due date<input type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></label>
      {form.status === 'paid' && <label>Paid date<input type="date" value={form.paidAt} onChange={(event) => setForm({ ...form, paidAt: event.target.value })} /></label>}
      <button className="primary-button" disabled={mutation.busy || customers.length === 0}>{mutation.busy ? 'Saving…' : editing ? 'Save changes' : 'Create invoice'}</button>
      {(customerError || mutation.error) && <ErrorState message={customerError || mutation.error} />}
    </form>}
    <section className="panel resource-table-panel">
      <div className="resource-toolbar"><label className="resource-search">Search<input value={search} onChange={(event) => { setPage(1); setSearch(event.target.value) }} placeholder="Customer name or email" /></label><label>Status<select value={status} onChange={(event) => { setPage(1); setStatus(event.target.value) }}><option value="">All statuses</option><option value="pending">Pending</option><option value="overdue">Overdue</option><option value="paid">Paid</option></select></label></div>
      {list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : list.loading ? <p className="state-message">Loading invoices…</p> : list.data.length === 0 ? <EmptyState>No invoices match these filters.</EmptyState> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Customer</th><th>Amount</th><th>Status</th><th>Issued</th><th>Due</th><th>Paid</th>{writable && <th>Actions</th>}</tr></thead><tbody>{list.data.map((invoice) => <tr key={invoice.id}><td><strong>{invoice.customer?.name || '—'}</strong></td><td>{formattedAmount(invoice.amount)}</td><td><span className={`status-pill status-pill--${invoice.status}`}>{invoice.status}</span></td><td>{formatDate(invoice.issuedAt)}</td><td>{formatDate(invoice.dueDate)}</td><td>{formatDate(invoice.paidAt)}</td>{writable && <td className="row-actions"><button onClick={() => startEdit(invoice)}>Edit</button><button onClick={async () => { const nextStatus = invoice.status === 'paid' ? 'pending' : 'paid'; const ok = await mutation.run(() => invoicesApi.update(invoice.id, { status: nextStatus })); if (ok) list.reload() }}>{invoice.status === 'paid' ? 'Mark pending' : 'Mark paid'}</button>{user.role === 'Admin' && <button className="danger-text" onClick={async () => { if (window.confirm('Delete this invoice?')) { const ok = await mutation.run(() => invoicesApi.remove(invoice.id)); if (ok) list.reload() } }}>Delete</button>}</td>}</tr>)}</tbody></table></div>}
      {mutation.error && <ErrorState message={mutation.error} />}
      <Pagination pagination={list.pagination} onPage={setPage} />
    </section>
  </section>
}
