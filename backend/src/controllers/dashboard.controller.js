import { prisma } from '../config/db.js'
import { paginatedFindMany, parseRequest } from '../http.js'
import { activityQuerySchema, dashboardQuerySchema } from '../validators/dashboard.validator.js'
import { tenantWhere } from '../auth.js'

const DAY_MS = 24 * 60 * 60 * 1000
const MAX_RANGE_DAYS = 3660

function utcDay(value) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

function dateKey(date) {
  return date.toISOString().slice(0, 10)
}

function monthKey(date) {
  return date.toISOString().slice(0, 7)
}

function shiftMonth(date, amount) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + amount, 1))
}

function resolveRange(query) {
  const now = new Date()
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const end = query.to ? new Date(utcDay(query.to).getTime() + DAY_MS) : new Date(today.getTime() + DAY_MS)
  const start = query.from
    ? utcDay(query.from)
    : new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 11, 1))
  const duration = end.getTime() - start.getTime()
  return {
    start,
    end,
    today,
    previousStart: new Date(start.getTime() - duration),
    previousEnd: start,
  }
}

function amount(value) {
  return value ?? 0
}

async function getInvoiceWindow(start, end, today, user) {
  const issuedAt = { gte: start, lt: end }
  const tenant = tenantWhere(user)
  const [invoiced, paid, paidWithoutDate, pending, overdue, collected] = await Promise.all([
    prisma.invoice.aggregate({ where: { ...tenant, issuedAt }, _sum: { amount: true }, _count: { _all: true } }),
    prisma.invoice.aggregate({ where: { ...tenant, issuedAt, status: 'paid' }, _sum: { amount: true }, _count: { _all: true } }),
    prisma.invoice.aggregate({ where: { ...tenant, issuedAt, status: 'paid', paidAt: null }, _sum: { amount: true }, _count: { _all: true } }),
    prisma.invoice.aggregate({
      where: { ...tenant, issuedAt, status: 'pending', OR: [{ dueDate: null }, { dueDate: { gte: today } }] },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.invoice.aggregate({
      where: { ...tenant, issuedAt, OR: [{ status: 'overdue' }, { status: 'pending', dueDate: { lt: today } }] },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.invoice.aggregate({
      where: { ...tenant, status: 'paid', paidAt: { gte: start, lt: end } },
      _sum: { amount: true },
      _count: { _all: true },
    }),
  ])

  return {
    invoicedRevenue: amount(invoiced._sum.amount),
    invoicedCount: invoiced._count._all,
    collectedRevenue: amount(collected._sum.amount),
    collectedInvoiceCount: collected._count._all,
    paid: { count: paid._count._all, amount: amount(paid._sum.amount) },
    paidWithoutPaymentDate: { count: paidWithoutDate._count._all, amount: amount(paidWithoutDate._sum.amount) },
    pending: { count: pending._count._all, amount: amount(pending._sum.amount) },
    overdue: { count: overdue._count._all, amount: amount(overdue._sum.amount) },
  }
}

async function monthlyRows(start, end, workspaceId) {
  const firstMonth = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1))
  const afterLastMonth = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1))
  const bucketEnd = afterLastMonth < end ? shiftMonth(afterLastMonth, 1) : afterLastMonth
  const [revenue, customers, completions] = await Promise.all([
    prisma.$queryRaw`
      SELECT to_char(date_trunc('month', "paidAt"), 'YYYY-MM') AS month,
             COALESCE(SUM("amount"), 0)::double precision AS amount,
             COUNT(*)::int AS count
      FROM "Invoice"
      WHERE (${workspaceId}::text IS NULL OR "workspaceId" = ${workspaceId})
        AND "status" = 'paid' AND "paidAt" >= ${start} AND "paidAt" < ${end}
      GROUP BY 1 ORDER BY 1
    `,
    prisma.$queryRaw`
      SELECT to_char(date_trunc('month', "createdAt"), 'YYYY-MM') AS month,
             COUNT(*)::int AS count
      FROM "Customer"
      WHERE (${workspaceId}::text IS NULL OR "workspaceId" = ${workspaceId})
        AND "createdAt" >= ${start} AND "createdAt" < ${end}
      GROUP BY 1 ORDER BY 1
    `,
    prisma.$queryRaw`
      SELECT to_char(date_trunc('month', "completedAt"), 'YYYY-MM') AS month,
             COUNT(*)::int AS count
      FROM "Project"
      WHERE (${workspaceId}::text IS NULL OR "workspaceId" = ${workspaceId})
        AND "completedAt" >= ${start} AND "completedAt" < ${end}
      GROUP BY 1 ORDER BY 1
    `,
  ])

  const revenueByMonth = new Map(revenue.map((row) => [row.month, row]))
  const customersByMonth = new Map(customers.map((row) => [row.month, row.count]))
  const completionsByMonth = new Map(completions.map((row) => [row.month, row.count]))
  const baselineCustomers = await prisma.customer.count({ where: { ...(workspaceId ? { workspaceId } : {}), createdAt: { lt: start } } })

  const revenueTrend = []
  const customerGrowth = []
  const projectCompletions = []
  let cumulativeCustomers = baselineCustomers
  for (let month = firstMonth; month < bucketEnd; month = shiftMonth(month, 1)) {
    const key = monthKey(month)
    const monthlyCustomers = customersByMonth.get(key) ?? 0
    cumulativeCustomers += monthlyCustomers
    const revenueRow = revenueByMonth.get(key)
    revenueTrend.push({ month: key, collectedRevenue: revenueRow ? Number(revenueRow.amount) : 0, paidInvoices: revenueRow?.count ?? 0 })
    customerGrowth.push({ month: key, newCustomers: monthlyCustomers, cumulativeCustomers })
    projectCompletions.push({ month: key, completedProjects: completionsByMonth.get(key) ?? 0 })
  }

  return { revenueTrend, customerGrowth, projectCompletions }
}

function percentChange(current, previous) {
  if (previous === 0) return current === 0 ? 0 : null
  return Math.round(((current - previous) / previous) * 10000) / 100
}

export async function getSummary(request, reply) {
  const query = parseRequest(dashboardQuerySchema, request.query, reply, 'Invalid dashboard date range')
  if (!query) return
  const range = resolveRange(query)
  const workspaceId = request.user.role === 'Admin' ? null : request.user.workspaceId
  const tenant = tenantWhere(request.user)
  if (range.end.getTime() - range.start.getTime() > MAX_RANGE_DAYS * DAY_MS) {
    return reply.code(400).send({ error: 'Date range cannot exceed 10 years' })
  }

  const [customerTotal, customerStatuses, projectGroups, currentWindow, previousWindow,
    newCustomers, previousNewCustomers, completedProjects, previousCompletedProjects,
    trends, recentActivities] = await Promise.all([
    prisma.customer.count({ where: tenant }),
    prisma.customer.groupBy({ by: ['status'], where: tenant, _count: { _all: true } }),
    prisma.project.groupBy({ by: ['status'], where: tenant, _count: { _all: true }, _avg: { progress: true } }),
    getInvoiceWindow(range.start, range.end, range.today, request.user),
    getInvoiceWindow(range.previousStart, range.previousEnd, range.today, request.user),
    prisma.customer.count({ where: { ...tenant, createdAt: { gte: range.start, lt: range.end } } }),
    prisma.customer.count({ where: { ...tenant, createdAt: { gte: range.previousStart, lt: range.previousEnd } } }),
    prisma.project.count({ where: { ...tenant, completedAt: { gte: range.start, lt: range.end } } }),
    prisma.project.count({ where: { ...tenant, completedAt: { gte: range.previousStart, lt: range.previousEnd } } }),
    monthlyRows(range.start, range.end, workspaceId),
    prisma.activity.findMany({
      where: { ...tenant, createdAt: { gte: range.start, lt: range.end } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 10,
    }),
  ])

  const customersByStatus = Object.fromEntries(customerStatuses.map((row) => [row.status, row._count._all]))
  const projectsByStatus = Object.fromEntries(projectGroups.map((row) => [row.status, row._count._all]))
  const totalProjects = projectGroups.reduce((sum, row) => sum + row._count._all, 0)
  const completedCount = projectsByStatus.completed ?? 0
  const ongoingCount = projectsByStatus.in_progress ?? 0
  const plannedCount = projectsByStatus.planned ?? 0
  const otherCustomerCount = customerTotal - (customersByStatus.active ?? 0) - (customersByStatus.inactive ?? 0)
  const averageProgress = totalProjects
    ? Math.round(projectGroups.reduce((sum, row) => sum + (row._avg.progress ?? 0) * row._count._all, 0) / totalProjects * 100) / 100
    : 0

  return {
    period: {
      from: dateKey(range.start),
      to: dateKey(new Date(range.end.getTime() - DAY_MS)),
      previousFrom: dateKey(range.previousStart),
      previousTo: dateKey(new Date(range.previousEnd.getTime() - DAY_MS)),
    },
    customers: {
      total: customerTotal,
      active: customersByStatus.active ?? 0,
      inactive: customersByStatus.inactive ?? 0,
      other: otherCustomerCount,
      newInPeriod: newCustomers,
    },
    projects: {
      total: totalProjects,
      completed: completedCount,
      ongoing: ongoingCount,
      planned: plannedCount,
      other: totalProjects - completedCount - ongoingCount - plannedCount,
      completionRate: totalProjects ? Math.round((completedCount / totalProjects) * 10000) / 100 : 0,
      averageProgress,
      completedInPeriod: completedProjects,
    },
    invoices: {
      issuedCount: currentWindow.invoicedCount,
      invoicedRevenue: currentWindow.invoicedRevenue,
      collectedRevenue: currentWindow.collectedRevenue,
      paid: currentWindow.paid,
      paidWithoutPaymentDate: currentWindow.paidWithoutPaymentDate,
      pending: currentWindow.pending,
      overdue: currentWindow.overdue,
    },
    comparison: {
      previousPeriod: {
        newCustomers: previousNewCustomers,
        invoicedRevenue: previousWindow.invoicedRevenue,
        collectedRevenue: previousWindow.collectedRevenue,
        completedProjects: previousCompletedProjects,
      },
      change: {
        newCustomers: { absolute: newCustomers - previousNewCustomers, percent: percentChange(newCustomers, previousNewCustomers) },
        invoicedRevenue: { absolute: currentWindow.invoicedRevenue - previousWindow.invoicedRevenue, percent: percentChange(currentWindow.invoicedRevenue, previousWindow.invoicedRevenue) },
        collectedRevenue: { absolute: currentWindow.collectedRevenue - previousWindow.collectedRevenue, percent: percentChange(currentWindow.collectedRevenue, previousWindow.collectedRevenue) },
        completedProjects: { absolute: completedProjects - previousCompletedProjects, percent: percentChange(completedProjects, previousCompletedProjects) },
      },
    },
    charts: trends,
    recentActivities,
  }
}

export async function listActivity(request, reply) {
  const query = parseRequest(activityQuerySchema, request.query, reply, 'Invalid activity query')
  if (!query) return
  const range = resolveRange(query)
  if (range.end.getTime() - range.start.getTime() > MAX_RANGE_DAYS * DAY_MS) {
    return reply.code(400).send({ error: 'Date range cannot exceed 10 years' })
  }
  return paginatedFindMany(prisma.activity, {
    where: {
      ...tenantWhere(request.user),
      createdAt: { gte: range.start, lt: range.end },
      ...(query.q ? { OR: [
        { type: { contains: query.q, mode: 'insensitive' } },
        { message: { contains: query.q, mode: 'insensitive' } },
      ] } : {}),
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    page: query.page,
    limit: query.limit,
  })
}
