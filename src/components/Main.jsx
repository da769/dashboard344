import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FaCalendarAlt, FaCheckCircle, FaClock, FaPlus, FaUsers } from 'react-icons/fa'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { dashboardApi, projectsApi } from '../api'
import PieComponent from './PieComponent'
import CustomerGrowthChart from './CustomerGrowthChart'

function utcDate(date) {
  return date.toISOString().slice(0, 10)
}

function getRange(range) {
  const today = new Date()
  const end = utcDate(today)
  if (range === 'year') return { from: `${today.getUTCFullYear()}-01-01`, to: end }
  if (range === '30days') {
    const start = new Date(today)
    start.setUTCDate(start.getUTCDate() - 29)
    return { from: utcDate(start), to: end }
  }
  return {}
}

function formatAmount(value) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value ?? 0)
}

function formatMonth(value) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(new Date(`${value}-01T00:00:00Z`))
}

function formatWhen(value) {
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000)
  const units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]]
  const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit)
  }
  return 'Just now'
}

function changeLabel(value) {
  if (value === null || value === undefined) return 'No prior baseline'
  return `${value > 0 ? '+' : ''}${value}% vs previous period`
}

function Main() {
  const navigate = useNavigate()
  const [range, setRange] = useState('year')
  const [data, setData] = useState(null)
  const [projects, setProjects] = useState([])
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    Promise.all([
      dashboardApi.summary(getRange(range), { signal: controller.signal }),
      projectsApi.list({ page: 1, limit: 3 }, { signal: controller.signal }),
      dashboardApi.activity({ ...getRange(range), page: 1, limit: 4 }, { signal: controller.signal }),
    ])
      .then(([summary, projectResult, activityResult]) => {
        setData(summary)
        setProjects(projectResult.data)
        setActivities(activityResult.data)
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [range, revision])

  if (loading && !data) return <div className="dashboard-page"><p className="state-message">Loading your business dashboard…</p></div>
  if (error && !data) return <div className="dashboard-page"><div className="resource-error" role="alert">{error}<button className="text-button" onClick={() => setRevision((value) => value + 1)}>Retry</button></div></div>
  if (!data) return null

  const cards = [
    { label: 'Collected revenue', value: formatAmount(data.invoices.collectedRevenue), note: changeLabel(data.comparison.change.collectedRevenue.percent), icon: '$', tone: 'purple' },
    { label: 'Total customers', value: data.customers.total.toLocaleString(), note: `${data.customers.active} active · ${data.customers.inactive} inactive`, icon: FaUsers, tone: 'blue' },
    { label: 'Open projects', value: (data.projects.ongoing + data.projects.planned).toLocaleString(), note: `${data.projects.completed} completed · ${data.projects.completionRate}% completion`, icon: FaCheckCircle, tone: 'orange' },
    { label: 'Pending invoices', value: formatAmount(data.invoices.pending.amount), note: `${data.invoices.pending.count} pending · ${data.invoices.overdue.count} overdue`, icon: FaClock, tone: 'green' },
  ]
  const revenue = data.charts.revenueTrend
  const activity = activities

  return <div className="dashboard-page">
    <section className="welcome-row"><div><p className="eyebrow">Business overview · {data.period.from} to {data.period.to}</p><h1>Your business at a glance</h1><p className="welcome-copy">Live performance from your connected workspace.</p></div><button className="primary-button" onClick={() => navigate('/projects')}><FaPlus /> Create new</button></section>
    {error && <div className="resource-error" role="alert">{error}<button className="text-button" onClick={() => setRevision((value) => value + 1)}>Retry</button></div>}
    <section className="stat-grid">{cards.map(({ label, value, note, icon: Icon, tone }) => <article className="stat-card" key={label}><div className={`stat-icon stat-icon--${tone}`}>{typeof Icon === 'function' ? <Icon /> : Icon}</div><div className="stat-content"><p>{label}</p><h2>{value}</h2><small className="stat-note">{note}</small></div></article>)}</section>
    <section className="content-grid content-grid--wide"><article className="panel revenue-panel"><div className="panel-header"><div><h2>Collected revenue</h2><p>Monthly payments recorded in the database</p></div><label className="select-button">{range === 'year' ? 'This year' : range === '30days' ? 'Last 30 days' : 'Last 12 months'} <FaCalendarAlt /><select aria-label="Dashboard date range" value={range} onChange={(event) => setRange(event.target.value)}><option value="year">This year</option><option value="30days">Last 30 days</option><option value="12months">Last 12 months</option></select></label></div><div className="chart-wrap">{revenue.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={revenue} margin={{ top: 12, right: 4, left: -20, bottom: 0 }}><defs><linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7567f8" stopOpacity={0.22} /><stop offset="100%" stopColor="#7567f8" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#edf0f5" /><XAxis dataKey="month" tickFormatter={formatMonth} axisLine={false} tickLine={false} tick={{ fill: '#8b93a7', fontSize: 12 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#8b93a7', fontSize: 12 }} tickFormatter={(value) => new Intl.NumberFormat(undefined, { notation: 'compact' }).format(value)} /><Tooltip labelFormatter={formatMonth} formatter={(value) => [formatAmount(value), 'Collected']} contentStyle={{ border: 0, borderRadius: 10, boxShadow: '0 8px 24px rgba(30, 42, 70, .12)' }} /><Area type="monotone" dataKey="collectedRevenue" name="Collected revenue" stroke="#7567f8" strokeWidth={3} fill="url(#revenueFill)" /></AreaChart></ResponsiveContainer> : <p className="resource-empty">No paid invoices in this period.</p>}</div></article><article className="panel revenue-source-panel"><div className="panel-header"><div><h2>Invoice status</h2><p>Current period by invoice amount</p></div></div><PieComponent invoices={data.invoices} /></article></section>
    <section className="content-grid content-grid--growth"><CustomerGrowthChart data={data.charts.customerGrowth} /></section>
    <section className="content-grid content-grid--bottom"><article className="panel projects-panel"><div className="panel-header"><div><h2>Recent projects</h2><p>Progress and upcoming deadlines</p></div><button className="text-button" onClick={() => navigate('/projects')}>View all</button></div>{loading ? <p className="state-message">Refreshing projects…</p> : projects.length === 0 ? <p className="resource-empty">No projects yet.</p> : <div className="project-list">{projects.map((project, index) => <div className="project-row" key={project.id}><div className={`project-avatar project-avatar--${['purple', 'blue', 'orange'][index % 3]}`}>{project.name.charAt(0)}</div><div className="project-info"><div className="project-title"><strong>{project.name}</strong><span>{project.progress}%</span></div><p>{project.customer?.name || 'Customer'} <span>·</span> Due {project.dueDate ? new Date(project.dueDate).toLocaleDateString() : 'not set'}</p><div className="progress-track"><div className={`progress-fill progress-fill--${['purple', 'blue', 'orange'][index % 3]}`} style={{ width: `${project.progress}%` }} /></div></div></div>)}</div>}</article><article className="panel activity-panel"><div className="panel-header"><div><h2>Recent activity</h2><p>Latest recorded business updates</p></div></div>{activity.length === 0 ? <p className="resource-empty">No recent activity.</p> : <div className="activity-list">{activity.slice(0, 4).map((item, index) => <div className="activity-item" key={item.id}><div className={`activity-icon activity-icon--${['green', 'blue', 'orange'][index % 3]}`}><FaCheckCircle /></div><p><strong>{item.type.replaceAll('_', ' ')}</strong><span>{item.message}</span><small>{formatWhen(item.createdAt)}</small></p></div>)}</div>}</article></section>
  </div>
}

export default Main
