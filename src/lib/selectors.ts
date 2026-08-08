/**
 * Computed data selectors / transforms for widgets.
 *
 * Each function takes a `ParsedReport` (or a developer) and returns
 * a dataset ready to pass to ECharts `option`.
 */

import type { Developer, ParsedReport, Ticket } from '@/types'
import {
  monthlyRequiredHours,
  totalRequiredHours,
  MONTH_NAMES_RU,
  type CalendarRange,
} from '@/lib/workCalendar'

// ─── Constants ───────────────────────────────────────────────────────────────

const HOURS_PER_DAY = 8
const WEEKDAY_NAMES_RU = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']

// ─── Team-level ─────────────────────────────────────────────────────────────

/** Bar chart: total hours per developer */
export function teamHoursPerDeveloper(report: ParsedReport) {
  return {
    names: report.developers.map((d) => d.name),
    hours: report.developers.map((d) => Math.round(d.stats.totalHours * 10) / 10),
  }
}

/** Stacked bar: hours per developer per queue */
export function teamHoursByQueue(report: ParsedReport) {
  const queues = report.queues
  const series = queues.map((q) => ({
    name: q,
    type: 'bar' as const,
    stack: 'total',
    data: report.developers.map(
      (d) => Math.round(d.stats.hoursByQueue[q] ?? 0),
    ),
  }))
  return {
    categories: report.developers.map((d) => d.name),
    series,
  }
}

/** Pie: ticket distribution by status (team-wide) */
export function teamTicketsByStatus(report: ParsedReport) {
  const statusCounts: Record<string, number> = {}
  for (const d of report.developers) {
    for (const [status, count] of Object.entries(d.stats.ticketsByStatus)) {
      statusCounts[status] = (statusCounts[status] ?? 0) + count
    }
  }
  return Object.entries(statusCounts).map(([name, value]) => ({
    name,
    value,
  }))
}

/** Pie: hours distribution by queue (team-wide) */
export function teamHoursByQueuePie(report: ParsedReport) {
  const queueHours: Record<string, number> = {}
  for (const d of report.developers) {
    for (const [q, h] of Object.entries(d.stats.hoursByQueue)) {
      queueHours[q] = (queueHours[q] ?? 0) + h
    }
  }
  return Object.entries(queueHours).map(([name, value]) => ({
    name,
    value: Math.round(value),
  }))
}

/** Line: daily total team hours */
export function teamDailyHours(report: ParsedReport) {
  const byDate: Record<string, number> = {}
  for (const d of report.developers) {
    for (const [date, hours] of Object.entries(d.stats.hoursByDate)) {
      byDate[date] = (byDate[date] ?? 0) + hours
    }
  }
  const sorted = Object.entries(byDate).sort(([a], [b]) => a.localeCompare(b))
  return {
    dates: sorted.map(([d]) => d),
    hours: sorted.map(([, h]) => Math.round(h * 100) / 100),
  }
}

/** Bar: story points per developer */
export function teamStoryPoints(report: ParsedReport) {
  return {
    names: report.developers.map((d) => d.name),
    points: report.developers.map((d) => d.stats.totalStoryPoints),
  }
}

// ─── Developer-level ────────────────────────────────────────────────────────

/** Bar: hours by day-of-week for a developer */
export function devHoursByDayOfWeek(dev: Developer) {
  const order = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
  return order.map((day) => ({
    day,
    hours: Math.round((dev.stats.hoursByDayOfWeek[day] ?? 0) * 100) / 100,
  }))
}

/** Pie: developer's tickets by status */
export function devTicketsByStatus(dev: Developer) {
  return Object.entries(dev.stats.ticketsByStatus).map(([name, value]) => ({
    name,
    value,
  }))
}

/** Pie: developer's hours by queue */
export function devHoursByQueue(dev: Developer) {
  return Object.entries(dev.stats.hoursByQueue).map(([name, value]) => ({
    name,
    value: Math.round(value),
  }))
}

/** Line: developer's daily hours (timeline) */
export function devDailyHours(dev: Developer) {
  const entries = Object.entries(dev.stats.hoursByDate).sort(([a], [b]) =>
    a.localeCompare(b),
  )
  return {
    dates: entries.map(([d]) => d),
    hours: entries.map(([, h]) => Math.round(h * 100) / 100),
  }
}

/** Bar: developer's top tickets by hours */
export function devTopTickets(dev: Developer, limit = 10) {
  return [...dev.tickets]
    .sort((a, b) => b.totalSpent - a.totalSpent)
    .slice(0, limit)
    .map((t) => ({
      key: t.key,
      summary:
        t.summary.length > 40 ? t.summary.slice(0, 40) + '…' : t.summary,
      hours: t.totalSpent,
      status: t.status,
    }))
}

// ─── Trends ─────────────────────────────────────────────────────────────────

/** Weekly hours trend per developer — returns series for a multi-line chart.
 *  Each developer gets a line; x-axis = week labels (ISO week start date).
 */
export function trendWeeklyHoursPerDeveloper(report: ParsedReport) {
  // Collect all dates, group by ISO week
  const weekSet = new Set<string>()
  const devWeekly: Record<string, Record<string, number>> = {}

  for (const dev of report.developers) {
    devWeekly[dev.name] = {}
    for (const [date, hours] of Object.entries(dev.stats.hoursByDate)) {
      const weekStart = getISOWeekStart(date)
      weekSet.add(weekStart)
      const dw = devWeekly[dev.name]!
      dw[weekStart] =
        (dw[weekStart] ?? 0) + hours
    }
  }

  const weeks = Array.from(weekSet).sort()
  const series = report.developers.map((dev) => ({
    name: dev.name,
    data: weeks.map((w) => Math.round((devWeekly[dev.name]?.[w] ?? 0) * 10) / 10),
  }))

  return { weeks, series }
}

/** Monthly hours trend — team total per month + required per month */
export function trendMonthlyTeamHours(
  report: ParsedReport,
  calendar?: CalendarRange | null,
) {
  const monthMap: Record<string, number> = {}
  for (const dev of report.developers) {
    for (const [date, hours] of Object.entries(dev.stats.hoursByDate)) {
      const month = date.slice(0, 7) // YYYY-MM
      monthMap[month] = (monthMap[month] ?? 0) + hours
    }
  }
  const sorted = Object.entries(monthMap).sort(([a], [b]) => a.localeCompare(b))

  // Get required hours from production calendar (× number of developers)
  const required = calendar
    ? monthlyRequiredHours(calendar, report.developers.length)
    : []

  const monthLabels = sorted.map(([m]) => {
    const parts = m.split('-')
    const y = parts[0] ?? '??'
    const mo = Number(parts[1] ?? '1')
    return `${MONTH_NAMES_RU[mo - 1] ?? '???'} '${y.slice(2)}`
  })
  return {
    months: monthLabels,
    hours: sorted.map(([, h]) => Math.round(h * 10) / 10),
    required: required.map((r) => r.hours),
  }
}

/** Monthly hours per developer — multi-line chart */
export function trendMonthlyHoursPerDeveloper(report: ParsedReport) {
  const monthSet = new Set<string>()
  const devMonthly: Record<string, Record<string, number>> = {}

  for (const dev of report.developers) {
    devMonthly[dev.name] = {}
    for (const [date, hours] of Object.entries(dev.stats.hoursByDate)) {
      const month = date.slice(0, 7)
      monthSet.add(month)
      const dm = devMonthly[dev.name]!
      dm[month] =
        (dm[month] ?? 0) + hours
    }
  }

  const months = Array.from(monthSet).sort()
  const monthLabels = months.map((m) => {
    const [, mo] = m.split('-')
    const names = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек']
    return MONTH_NAMES_RU[Number(mo) - 1]
  })

  const series = report.developers.map((dev) => ({
    name: dev.name,
    data: months.map((m) =>
      Math.round((devMonthly[dev.name]?.[m] ?? 0) * 10) / 10,
    ),
  }))

  return { months: monthLabels, series }
}

/** Cumulative hours over time — team burn-up + planned line */
export function trendCumulativeTeamHours(
  report: ParsedReport,
  calendar?: CalendarRange | null,
) {
  const byDate: Record<string, number> = {}
  for (const dev of report.developers) {
    for (const [date, hours] of Object.entries(dev.stats.hoursByDate)) {
      byDate[date] = (byDate[date] ?? 0) + hours
    }
  }
  const sorted = Object.entries(byDate).sort(([a], [b]) => a.localeCompare(b))
  let cum = 0
  const cumulative = sorted.map(([, h]) => (cum += h))

  // Build cumulative required-hours line from production calendar
  let reqCum = 0
  const requiredCumulative: number[] = []
  if (calendar) {
    for (const [date] of sorted) {
      const dayInfo = calendar.days.get(date)
      if (dayInfo) {
        reqCum += dayInfo.hours * report.developers.length
      }
      requiredCumulative.push(Math.round(reqCum * 10) / 10)
    }
  }

  return {
    dates: sorted.map(([d]) => d),
    hours: cumulative.map((h) => Math.round(h * 10) / 10),
    required: requiredCumulative,
  }
}

/** Moving average (7-day rolling) of team daily hours */
export function trendRollingAvgTeamHours(report: ParsedReport, windowSize = 7) {
  const daily = teamDailyHours(report)
  const rolling: number[] = []
  for (let i = 0; i < daily.hours.length; i++) {
    const start = Math.max(0, i - windowSize + 1)
    const slice = daily.hours.slice(start, i + 1)
    const avg = slice.reduce((s, v) => s + v, 0) / slice.length
    rolling.push(Math.round(avg * 10) / 10)
  }
  return { dates: daily.dates, daily: daily.hours, rolling }
}

/** Heatmap data: developer × weekday intensity (hours) */
export function trendDevWeekdayHeatmap(report: ParsedReport) {
  const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
  let maxVal = 0

  const cells: { dev: string; day: string; hours: number }[] = []
  for (const dev of report.developers) {
    for (const dayName of weekdays) {
      const h = dev.stats.hoursByDayOfWeek[dayName] ?? 0
      cells.push({ dev: dev.name, day: dayName, hours: Math.round(h * 10) / 10 })
      if (h > maxVal) maxVal = h
    }
  }
  return { weekdays, devs: report.developers.map((d) => d.name), cells, max: maxVal }
}

// ─── Estimation accuracy (SP vs actual) ─────────────────────────────────────

/** Scatter plot: SP (planned) vs totalSpent (actual) per ticket, team-wide. */
export function estimateScatterTeam(report: ParsedReport) {
  const data: { name: string; items: [number, number, string, string][] }[] = []
  for (const dev of report.developers) {
    const items: [number, number, string, string][] = []
    for (const t of dev.tickets) {
      if (t.storyPoints > 0 && t.totalSpent > 0) {
        items.push([
          t.storyPoints,
          Math.round(t.totalSpent * 10) / 10,
          t.key,
          t.summary.length > 50 ? t.summary.slice(0, 50) + '…' : t.summary,
        ])
      }
    }
    if (items.length > 0) {
      data.push({ name: dev.name, items })
    }
  }
  // Find max SP for ideal-line range
  let maxSP = 0
  for (const d of data) for (const [sp] of d.items) if (sp > maxSP) maxSP = sp
  return { series: data, maxSP }
}

/** Per-developer estimation accuracy: avg ratio, over/under count. */
export function estimateAccuracyPerDeveloper(report: ParsedReport) {
  return report.developers
    .map((dev) => {
      const withBoth = dev.tickets.filter(
        (t) => t.storyPoints > 0 && t.totalSpent > 0,
      )
      if (withBoth.length === 0) {
        return {
          name: dev.name,
          totalSP: 0,
          totalHours: 0,
          ratio: 0,
          avgRatio: 0,
          overCount: 0,
          underCount: 0,
          onTrackCount: 0,
          total: 0,
        }
      }
      const totalSP = withBoth.reduce((s, t) => s + t.storyPoints, 0)
      const totalHours = withBoth.reduce((s, t) => s + t.totalSpent, 0)
      const ratios = withBoth.map((t) => t.totalSpent / t.storyPoints)
      const avgRatio = ratios.reduce((s, r) => s + r, 0) / ratios.length
      let over = 0, under = 0, onTrack = 0
      for (const t of withBoth) {
        const ratio = t.totalSpent / t.storyPoints
        if (ratio > 1.15) over++
        else if (ratio < 0.85) under++
        else onTrack++
      }
      return {
        name: dev.name,
        totalSP: Math.round(totalSP),
        totalHours: Math.round(totalHours),
        ratio: totalSP > 0 ? Math.round((totalHours / totalSP) * 100) / 100 : 0,
        avgRatio: Math.round(avgRatio * 100) / 100,
        overCount: over,
        underCount: under,
        onTrackCount: onTrack,
        total: withBoth.length,
      }
    })
    .filter((d) => d.total > 0)
}

/** Developer's worst over-budget tickets */
export function estimateDevOverBudget(dev: Developer, limit = 10) {
  return dev.tickets
    .filter((t) => t.storyPoints > 0 && t.totalSpent > 0 && t.totalSpent - t.storyPoints > 0)
    .map((t) => ({
      key: t.key,
      summary: t.summary.length > 35 ? t.summary.slice(0, 35) + '…' : t.summary,
      sp: t.storyPoints,
      hours: Math.round(t.totalSpent * 10) / 10,
      ratio: Math.round((t.totalSpent / t.storyPoints) * 100) / 100,
      overflow: Math.round((t.totalSpent - t.storyPoints) * 10) / 10,
    }))
    .sort((a, b) => b.overflow - a.overflow)
    .slice(0, limit)
}

// ─── Required vs tracked hours ───────────────────────────────────────────────

/** Count weekdays (Mon–Fri) between two ISO dates inclusive. */
export function countWeekdays(from: string, to: string): number {
  const start = new Date(from)
  const end = new Date(to)
  let count = 0
  const d = new Date(start)
  while (d <= end) {
    const dow = d.getDay()
    if (dow >= 1 && dow <= 5) count++
    d.setDate(d.getDate() + 1)
  }
  return count
}

/** Required vs tracked hours per developer.
 *  Uses production calendar if available, otherwise counts weekdays.
 */
export function requiredVsTracked(
  report: ParsedReport,
  hoursPerDay = HOURS_PER_DAY,
  calendar?: CalendarRange | null,
) {
  const from = report.dateRange.start
  const to = report.dateRange.end
  if (!from || !to) return []

  // Calculate required hours using production calendar
  let requiredPerDev: number
  if (calendar) {
    requiredPerDev = totalRequiredHours(calendar)
  } else {
    const weekdays = countWeekdays(from, to)
    requiredPerDev = weekdays * hoursPerDay
  }

  return report.developers.map((dev) => {
    const tracked = Math.round(dev.stats.totalHours)
    const periodTracked = Math.round(dev.stats.periodHours)
    const delta = tracked - requiredPerDev
    const utilization = requiredPerDev > 0 ? Math.round((tracked / requiredPerDev) * 100) : 0
    return {
      name: dev.name,
      required: requiredPerDev,
      tracked,
      periodTracked,
      delta,
      utilization,
      activeDays: dev.stats.activeDays,
      avgDailyTracked:
        dev.stats.activeDays > 0
          ? Math.round((tracked / dev.stats.activeDays) * 10) / 10
          : 0,
    }
  })
}

// ─── Utility helpers ────────────────────────────────────────────────────────

function getISOWeekStart(dateStr: string): string {
  const date = new Date(dateStr)
  const day = date.getDay() || 7 // Sunday = 7
  date.setDate(date.getDate() - day + 1) // Monday of this week
  return date.toISOString().slice(0, 10)
}

// ─── Features vs Bugs / Debug ────────────────────────────────────────────────

/** Monthly feature vs bug counts + capacity on fixes */
export function trendFeatureBugCapacity(report: ParsedReport) {
  const monthData: Record<string, { features: number; bugs: number; test: number; other: number; debugHours: number; featureHours: number; totalHours: number }> = {}

  for (const dev of report.developers) {
    for (const t of dev.tickets) {
      const firstEntry = t.timeEntries[0]
      const month = firstEntry
        ? firstEntry.date.slice(0, 7)
        : (t.completionDate || t.startDate || '').slice(0, 7)
      if (!month) continue

      if (!monthData[month]) {
        monthData[month] = { features: 0, bugs: 0, test: 0, other: 0, debugHours: 0, featureHours: 0, totalHours: 0 }
      }

      if (t.ticketType === 'feature') monthData[month].features++
      else if (t.ticketType === 'bug') monthData[month].bugs++
      else if (t.ticketType === 'test') monthData[month].test++
      else monthData[month].other++

      const hours = t.totalSpent
      monthData[month].totalHours += hours
      if (t.isDebug || t.ticketType === 'bug') {
        monthData[month].debugHours += hours
      }
      if (t.ticketType === 'feature') {
        monthData[month].featureHours += hours
      }
    }
  }

  const sorted = Object.entries(monthData).sort(([a], [b]) => a.localeCompare(b))
  return {
    months: sorted.map(([m]) => {
      const [, mo] = m.split('-')
      return `${MONTH_NAMES_RU[Number(mo) - 1]}`
    }),
    features: sorted.map(([, d]) => d.features),
    bugs: sorted.map(([, d]) => d.bugs),
    test: sorted.map(([, d]) => d.test),
    debugHours: sorted.map(([, d]) => Math.round(d.debugHours * 10) / 10),
    featureHours: sorted.map(([, d]) => Math.round(d.featureHours * 10) / 10),
    debugPct: sorted.map(([, d]) =>
      d.totalHours > 0 ? Math.round((d.debugHours / d.totalHours) * 100) : 0,
    ),
  }
}

/** Debug percentage per developer (team-level) */
export function teamDebugPercentage(report: ParsedReport) {
  return report.developers
    .map((dev) => {
      const total = dev.tickets.reduce((s, t) => s + t.totalSpent, 0)
      const debug = dev.tickets
        .filter((t) => t.isDebug || t.ticketType === 'bug')
        .reduce((s, t) => s + t.totalSpent, 0)
      const features = dev.tickets
        .filter((t) => t.ticketType === 'feature')
        .reduce((s, t) => s + t.totalSpent, 0)
      return {
        name: dev.name,
        totalHours: Math.round(total * 10) / 10,
        debugHours: Math.round(debug * 10) / 10,
        featureHours: Math.round(features * 10) / 10,
        debugPct: total > 0 ? Math.round((debug / total) * 100) : 0,
        featurePct: total > 0 ? Math.round((features / total) * 100) : 0,
        ticketCount: dev.tickets.length,
        debugTicketCount: dev.tickets.filter((t) => t.isDebug || t.ticketType === 'bug').length,
      }
    })
    .filter((d) => d.totalHours > 0)
    .sort((a, b) => b.debugPct - a.debugPct)
}

/** Debug percentage for a single developer */
export function devDebugBreakdown(dev: Developer) {
  const total = dev.tickets.reduce((s, t) => s + t.totalSpent, 0)
  const debug = dev.tickets
    .filter((t) => t.isDebug || t.ticketType === 'bug')
    .reduce((s, t) => s + t.totalSpent, 0)
  const features = dev.tickets
    .filter((t) => t.ticketType === 'feature')
    .reduce((s, t) => s + t.totalSpent, 0)
  const test = dev.tickets
    .filter((t) => t.ticketType === 'test')
    .reduce((s, t) => s + t.totalSpent, 0)
  const other = total - debug - features - test

  return {
    totalHours: Math.round(total * 10) / 10,
    debugHours: Math.round(debug * 10) / 10,
    featureHours: Math.round(features * 10) / 10,
    testHours: Math.round(test * 10) / 10,
    otherHours: Math.round(other * 10) / 10,
    debugPct: total > 0 ? Math.round((debug / total) * 100) : 0,
    featurePct: total > 0 ? Math.round((features / total) * 100) : 0,
  }
}

// ─── Utility (filters) ──────────────────────────────────────────────────────

/** Filter tickets by criteria */
export function filterTickets(
  tickets: Ticket[],
  filters: {
    queue?: string
    status?: string
    dateFrom?: string
    dateTo?: string
  },
): Ticket[] {
  return tickets.filter((t) => {
    if (filters.queue && t.queue !== filters.queue) return false
    if (filters.status && t.status !== filters.status) return false
    if (filters.dateFrom || filters.dateTo) {
      const hasInRange = t.timeEntries.some((te) => {
        if (filters.dateFrom && te.date < filters.dateFrom) return false
        if (filters.dateTo && te.date > filters.dateTo) return false
        return true
      })
      if (!hasInRange) return false
    }
    return true
  })
}
