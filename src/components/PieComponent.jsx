/* eslint-disable react/prop-types */
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

const colors = { paid: '#7567f8', pending: '#54c7b5', overdue: '#f5b84b' }

function PieComponent({ invoices }) {
  const data = [
    { name: 'Paid', value: invoices.paid.amount, color: colors.paid },
    { name: 'Pending', value: invoices.pending.amount, color: colors.pending },
    { name: 'Overdue', value: invoices.overdue.amount, color: colors.overdue },
  ].filter((item) => item.value > 0)
  const total = data.reduce((sum, item) => sum + item.value, 0)
  const formatAmount = (value) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value)

  return <div className="source-chart"><div className="pie-wrap">{total > 0 ? <><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" innerRadius="62%" outerRadius="88%" paddingAngle={3} stroke="none">{data.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip formatter={(value, name) => [formatAmount(value), name]} /></PieChart></ResponsiveContainer><div className="pie-center"><strong>{formatAmount(total)}</strong><span>Amount</span></div></> : <div className="resource-empty">No invoice amounts in this period.</div>}</div>{data.length > 0 && <div className="source-list">{data.map((entry) => <div className="source-item" key={entry.name}><span><i style={{ backgroundColor: entry.color }} />{entry.name}</span><strong>{formatAmount(entry.value)}</strong></div>)}</div>}</div>
}

export default PieComponent
