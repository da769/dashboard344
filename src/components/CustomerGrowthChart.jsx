/* eslint-disable react/prop-types */
import { Area, AreaChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

function formatMonth(value) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(new Date(`${value}-01T00:00:00Z`))
}

function CustomerGrowthChart({ data }) {
  return <article className="panel customer-growth-panel">
    <div className="panel-header"><div><h2>Customer growth</h2><p>New customers and cumulative total by month</p></div></div>
    <div className="chart-wrap">{data.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ top: 12, right: 4, left: -20, bottom: 0 }}><defs><linearGradient id="customerFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#54c7b5" stopOpacity={0.2} /><stop offset="100%" stopColor="#54c7b5" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#edf0f5" /><XAxis dataKey="month" tickFormatter={formatMonth} axisLine={false} tickLine={false} tick={{ fill: '#8b93a7', fontSize: 11 }} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#8b93a7', fontSize: 11 }} /><Tooltip labelFormatter={formatMonth} contentStyle={{ border: 0, borderRadius: 10, boxShadow: '0 8px 24px rgba(30, 42, 70, .12)' }} /><Area type="monotone" dataKey="cumulativeCustomers" name="Total customers" stroke="#54c7b5" strokeWidth={2} fill="url(#customerFill)" /><Line type="monotone" dataKey="newCustomers" name="New customers" stroke="#7567f8" strokeWidth={2} dot={false} /></AreaChart></ResponsiveContainer> : <p className="resource-empty">No customer growth data in this period.</p>}</div>
  </article>
}

export default CustomerGrowthChart
