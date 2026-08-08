/**
 * Flexible xlsx importer — supports two report formats:
 *
 * 1. **Timesheet format** ("Табель (по тикетам)"):
 *    Rows grouped by section owner (name in col A).
 *    Daily hours in date columns.
 *    One ticket row per person per ticket.
 *
 * 2. **Matrix format** ("Сводный отчет"):
 *    One ticket per row.
 *    Developer names in row 2, hours in per-developer columns.
 *    No daily breakdown — just total per developer per ticket.
 *
 * The importer auto-detects the format by checking sheet name and structure.
 */

import * as XLSX from 'xlsx'
import type {
  Developer,
  ParsedReport,
  ReportMeta,
  Ticket,
  TimeEntry,
} from '@/types'

// ─── Helpers ────────────────────────────────────────────────────────────────

const DEBUG_KEYWORDS = ['баг', 'debug', 'дебаг', 'bug', 'fix', 'починить', 'исправить', 'фикс', 'отладка']

function classifyTicket(
  summary: string,
  status: string,
  ticketTypeRaw?: string,
  tagsRaw?: string,
): {
  ticketType: 'feature' | 'test' | 'bug' | 'other'
  isDebug: boolean
  tags: string[]
} {
  const tags = tagsRaw
    ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean)
    : []
  const tagUpper = tags.map((t) => t.toUpperCase())
  const typeLower = (ticketTypeRaw || '').toLowerCase()

  let ticketType: 'feature' | 'test' | 'bug' | 'other' = 'other'

  if (typeLower.includes('инцидент') || typeLower.includes('bug')) {
    ticketType = 'bug'
  } else if (typeLower.includes('новая возможность') || typeLower.includes('story') || typeLower.includes('epic')) {
    ticketType = 'feature'
  }

  if (tagUpper.some((t) => t.includes('PROD')) || tagUpper.includes('RELEASE_BLOCKER')) {
    ticketType = 'bug'
  }

  if (ticketType === 'other') {
    const summaryTags = summary.match(/\[([^\]]+)\]/g)?.map((t) => t.slice(1, -1).toUpperCase()) ?? []
    if (summaryTags.includes('PROD')) ticketType = 'bug'
    else if (summaryTags.includes('TEST')) ticketType = 'test'
    else if (summaryTags.includes('FE') || summaryTags.includes('RFFE')) ticketType = 'feature'
  }

  const isDebug =
    status === 'Отладка' ||
    tagUpper.includes('DEBUG') ||
    tagUpper.includes('2XDEBUG') ||
    DEBUG_KEYWORDS.some((kw) => summary.toLowerCase().includes(kw))

  return { ticketType, isDebug, tags }
}

function parsePerson(raw: string): { name: string; email: string; rawName: string } {
  if (!raw) return { name: '', email: '', rawName: '' }
  const match = raw.match(/^(.+?)\s*\((.+?)\)$/)
  if (match) return { name: match[1]!.trim(), email: match[2]!.trim(), rawName: raw }
  return { name: raw.trim(), email: '', rawName: raw }
}

function formatDate(date: unknown): string | null {
  if (!date) return null
  if (date instanceof Date) return date.toISOString().slice(0, 10)
  if (typeof date === 'number') {
    const d = XLSX.SSF.parse_date_code(date)
    if (d) {
      const m = String(d.m).padStart(2, '0')
      const day = String(d.d).padStart(2, '0')
      return `${d.y}-${m}-${day}`
    }
  }
  if (typeof date === 'string') return date
  return null
}

function developerId(name: string, email: string): string {
  return email || name.toLowerCase().replace(/\s+/g, '-')
}

// ─── Column mapping ─────────────────────────────────────────────────────────

interface ColumnMap {
  key: number; summary: number; executor: number; author: number
  created: number; deadline: number; completionDate: number
  fixVersions: number; parentTicket: number; qaEngineer: number
  queue: number; reviewer: number; startDate: number; status: number
  tags: number; type: number; updated: number; hoursPerDay: number
  spentTime: number; storyPoints: number; estimate: number
  known: Set<number>
}

function mapColumns(headerRow: unknown[]): ColumnMap {
  const find = (...names: string[]): number => {
    const lower = names.map((n) => n.toLowerCase())
    for (let i = 0; i < headerRow.length; i++) {
      const h = String(headerRow[i] ?? '').toLowerCase().trim()
      if (lower.includes(h)) return i
    }
    return -1
  }

  const result: ColumnMap = {
    key: find('Ключ'),
    summary: find('Задача'),
    executor: find('Исполнитель'),
    author: find('Автор'),
    created: find('Создано'),
    deadline: find('Дедлайн'),
    completionDate: find('Дата завершения'),
    fixVersions: find('Исправить в версиях'),
    parentTicket: find('Родительский тикет'),
    qaEngineer: find('QA-инженер'),
    queue: find('Очередь'),
    reviewer: find('Ревьюер'),
    startDate: find('Дата начала'),
    status: find('Статус'),
    tags: find('Теги'),
    type: find('Тип'),
    updated: find('Обновлено'),
    hoursPerDay: find('Часов в день'),
    spentTime: find('Затрачено времени'),
    storyPoints: find('Story Points'),
    estimate: find('Оценка', 'Первоначальная оценка'),
    known: new Set(),
  }

  result.known = new Set(Object.values(result).filter((v) => typeof v === 'number' && v >= 0))
  return result
}

// ─── Main parser ────────────────────────────────────────────────────────────

export interface ParseOptions {
  sheetName?: string
}

export function parseXlsxReport(
  file: ArrayBuffer,
  fileName: string,
  options: ParseOptions = {},
): ParsedReport {
  const wb = XLSX.read(file, { type: 'array', cellDates: true })

  const sheetName =
    options.sheetName ??
    wb.SheetNames.find((n) => n.toLowerCase().includes('тикет') || n.toLowerCase().includes('сводн')) ??
    wb.SheetNames[0]

  if (!sheetName) throw new Error('No sheet found in workbook')
  const ws = wb.Sheets[sheetName]
  if (!ws) throw new Error(`Sheet "${sheetName}" not found`)

  const rows: unknown[][] = XLSX.utils.sheet_to_json(ws, {
    header: 1, raw: true, defval: null, blankrows: true,
  }) as unknown[][]

  // Detect format: matrix (Сводный отчет) vs timesheet (Табель)
  const isMatrix = sheetName.toLowerCase().includes('сводн') ||
    detectMatrixFormat(rows)

  if (isMatrix) {
    return parseMatrixFormat(rows, fileName, sheetName)
  }
  return parseTimesheetFormat(rows, fileName, sheetName)
}

/** Detect matrix format: row 2 has developer names as headers */
function detectMatrixFormat(rows: unknown[][]): boolean {
  const row2 = rows[1] ?? []
  // In matrix format, row 2 has names in columns 33+
  let nameCount = 0
  for (let c = 32; c < row2.length; c++) {
    const v = row2[c]
    if (typeof v === 'string' && v.trim() && !v.includes(':') && v.length > 3) {
      nameCount++
    }
  }
  return nameCount >= 5
}

// ─── Matrix format parser ───────────────────────────────────────────────────

function parseMatrixFormat(
  rows: unknown[][],
  fileName: string,
  sheetName: string,
): ParsedReport {
  const reportStart = formatDate(rows[0]?.[1])
  const reportEnd = formatDate(rows[0]?.[3])

  // Row 2 (index 1): developer names in columns 32+
  // Row 3 (index 2): column headers
  const headerRow = rows[2] ?? []
  const col = mapColumns(headerRow)

  // Find developer columns: row 2 has names, row 3 may have dates or empty
  const devColumns: { index: number; name: string }[] = []
  for (let c = 0; c < (rows[1] ?? []).length; c++) {
    const name = rows[1]?.[c]
    if (typeof name === 'string' && name.trim() && name !== 'Итого по тикетам, ч') {
      // Skip if row 3 also has a header here (means it's a metadata column)
      const h3 = headerRow[c]
      if (h3 && !(h3 instanceof Date)) continue
      devColumns.push({ index: c, name: name.trim() })
    }
  }

  // Find "Итого по тикетам, ч" column (last col with that header in row 2)
  let totalColIndex = -1
  for (let c = (rows[1] ?? []).length - 1; c >= 0; c--) {
    if (rows[1]?.[c] === 'Итого по тикетам, ч') {
      totalColIndex = c
      break
    }
  }

  // Find "Итого по пользователям, ч" row (row 4 usually)
  let totalRowIdx = -1
  for (let r = 3; r < Math.min(10, rows.length); r++) {
    if (rows[r]?.[0] === 'Итого по пользователям, ч') {
      totalRowIdx = r
      break
    }
  }

  // Collect tickets and build per-developer hours
  const allQueues = new Set<string>()
  const allStatuses = new Set<string>()
  const allTicketKeys = new Set<string>()
  let grandTotalHours = 0

  // Structure: developer → list of tickets
  const devTickets: Map<string, { person: { name: string; email: string; rawName: string }; tickets: Ticket[] }> = new Map()

  // Initialize developer entries
  for (const dc of devColumns) {
    const person = parsePerson(dc.name)
    const id = developerId(person.name, person.email)
    devTickets.set(id, { person, tickets: [] })
  }

  // Walk ticket rows (start after totals row)
  const startRow = totalRowIdx >= 0 ? totalRowIdx + 1 : 4
  for (let r = startRow; r < rows.length; r++) {
    const row = rows[r]
    if (!row) continue

    const keyVal = col.key >= 0 ? row[col.key] : row[0]
    if (!keyVal || keyVal === 'Ключ') continue

    const key = String(keyVal)
    const summary = col.summary >= 0 ? String(row[col.summary] ?? '') : ''
    const status = col.status >= 0 ? String(row[col.status] ?? '') : ''
    const queue = col.queue >= 0 ? String(row[col.queue] ?? '') : ''
    const tagsRaw = col.tags >= 0 ? String(row[col.tags] ?? '') : ''
    const typeRaw = col.type >= 0 ? String(row[col.type] ?? '') : ''
    const storyPoints = col.storyPoints >= 0 ? Number(row[col.storyPoints]) || 0 : 0

    allQueues.add(queue)
    allStatuses.add(status)
    allTicketKeys.add(key)

    const { ticketType, isDebug, tags } = classifyTicket(summary, status, typeRaw, tagsRaw)

    // Collect attributes (non-known columns)
    const dateColSet = new Set<number>() // no date columns in matrix format
    const attributes: Record<string, unknown> = {}
    for (let c = 0; c < headerRow.length; c++) {
      if (col.known.has(c) || c === totalColIndex || c === 0) continue
      // Skip developer columns
      if (devColumns.some((dc) => dc.index === c)) continue
      const header = headerRow[c]
      if (!header) continue
      const val = row[c]
      if (val !== null && val !== undefined && val !== '') {
        attributes[String(header)] = val
      }
    }

    // For each developer, check if they have hours on this ticket
    for (const dc of devColumns) {
      const hours = row[dc.index]
      if (typeof hours === 'number' && hours > 0) {
        const person = parsePerson(dc.name)
        const id = developerId(person.name, person.email)
        const devEntry = devTickets.get(id)
        if (!devEntry) continue

        const executorRaw = col.executor >= 0 ? String(row[col.executor] ?? '') : ''
        const authorRaw = col.author >= 0 ? String(row[col.author] ?? '') : ''
        const executor = parsePerson(executorRaw)
        const author = parsePerson(authorRaw)

        devEntry.tickets.push({
          key,
          summary,
          executor: executorRaw,
          executorName: executor.name,
          executorEmail: executor.email,
          author: authorRaw,
          authorName: author.name,
          authorEmail: author.email,
          queue,
          status,
          deadline: col.deadline >= 0 ? formatDate(row[col.deadline]) : null,
          completionDate: col.completionDate >= 0 ? formatDate(row[col.completionDate]) : null,
          startDate: col.startDate >= 0 ? formatDate(row[col.startDate]) : null,
          fixVersions: col.fixVersions >= 0 ? String(row[col.fixVersions] ?? '') : '',
          parentTicket: col.parentTicket >= 0 && row[col.parentTicket] ? String(row[col.parentTicket]) : null,
          estimate: col.estimate >= 0 ? Number(row[col.estimate]) || 0 : 0,
          storyPoints,
          totalSpent: hours,
          timeEntries: [], // No daily breakdown in matrix format
          ticketType,
          isDebug,
          tags,
          attributes,
        })

        grandTotalHours += hours
      }
    }
  }

  // Build developers array
  const developers: Developer[] = []
  for (const [, entry] of devTickets) {
    if (entry.tickets.length === 0) continue
    const id = developerId(entry.person.name, entry.person.email)
    developers.push(buildDeveloper(id, entry.person, entry.tickets))
  }

  developers.sort((a, b) => b.stats.totalHours - a.stats.totalHours)

  const meta: ReportMeta = {
    fileName,
    dateStart: reportStart,
    dateEnd: reportEnd,
    totalTickets: allTicketKeys.size,
    totalDevelopers: developers.length,
    totalHours: grandTotalHours,
    sheetName,
  }

  return {
    meta, developers,
    queues: Array.from(allQueues).sort(),
    statuses: Array.from(allStatuses).sort(),
    dateRange: { start: reportStart ?? '', end: reportEnd ?? '' },
    dates: [],
  }
}

// ─── Timesheet format parser ────────────────────────────────────────────────

function parseTimesheetFormat(
  rows: unknown[][],
  fileName: string,
  sheetName: string,
): ParsedReport {
  const reportStart = formatDate(rows[0]?.[1])
  const reportEnd = formatDate(rows[0]?.[3])

  const headerRow = rows[2] ?? []
  const col = mapColumns(headerRow)

  // Find date columns
  const dateColumns: { index: number; date: string }[] = []
  for (let c = 0; c < headerRow.length; c++) {
    const cell = headerRow[c]
    if (cell instanceof Date) {
      dateColumns.push({ index: c, date: cell.toISOString().slice(0, 10) })
    } else if (typeof cell === 'string' && /^\d{4}-\d{2}-\d{2}/.test(cell)) {
      dateColumns.push({ index: c, date: cell.slice(0, 10) })
    }
  }
  const dates = dateColumns.map((d) => d.date)

  // Find "Итого, ч" column
  let totalColIndex = -1
  for (let c = headerRow.length - 1; c >= 0; c--) {
    if (rows[1]?.[c] === 'Итого, ч') { totalColIndex = c; break }
  }

  interface SectionData { ownerName: string; entries: RawTicketEntry[] }
  const sections: SectionData[] = []
  let currentOwner: string | null = null
  let currentEntries: RawTicketEntry[] = []

  const dateColSet = new Set(dateColumns.map((d) => d.index))

  for (let r = 3; r < rows.length; r++) {
    const row = rows[r]
    if (!row) continue

    const colA = row[0]
    const colB = col.key >= 0 ? row[col.key] : row[1]

    if (colA && colA !== 'Итого, ч' && (colB === null || colB === undefined || colB === '')) {
      if (currentOwner && currentEntries.length > 0) sections.push({ ownerName: currentOwner, entries: currentEntries })
      currentOwner = String(colA)
      currentEntries = []
      continue
    }
    if (colA === 'Итого, ч') {
      if (currentOwner && currentEntries.length > 0) sections.push({ ownerName: currentOwner, entries: currentEntries })
      currentOwner = null
      currentEntries = []
      continue
    }
    if (!colB || colB === 'Ключ') continue
    if (!currentOwner) continue

    const timeEntries: TimeEntry[] = []
    let dailyTotal = 0
    for (const dc of dateColumns) {
      const val = row[dc.index]
      if (typeof val === 'number' && val > 0) {
        timeEntries.push({ date: dc.date, hours: val })
        dailyTotal += val
      }
    }

    let totalSpent = dailyTotal
    if (totalColIndex >= 0) {
      const totalVal = row[totalColIndex]
      if (typeof totalVal === 'number') totalSpent = totalVal
    }

    const executorRaw = col.executor >= 0 ? String(row[col.executor] ?? '') : ''
    const authorRaw = col.author >= 0 ? String(row[col.author] ?? '') : ''
    const queue = col.queue >= 0 ? String(row[col.queue] ?? row[0] ?? '') : String(row[0] ?? '')
    const status = col.status >= 0 ? String(row[col.status] ?? '') : ''
    const summaryStr = col.summary >= 0 ? String(row[col.summary] ?? '') : ''
    const tagsRaw = col.tags >= 0 ? String(row[col.tags] ?? '') : ''
    const typeRaw = col.type >= 0 ? String(row[col.type] ?? '') : ''
    const storyPoints = col.storyPoints >= 0 ? Number(row[col.storyPoints]) || 0 : 0

    const attributes: Record<string, unknown> = {}
    for (let c = 0; c < headerRow.length; c++) {
      if (col.known.has(c) || dateColSet.has(c) || c === totalColIndex || c === 0) continue
      const header = headerRow[c]
      if (!header) continue
      const val = row[c]
      if (val !== null && val !== undefined && val !== '') attributes[String(header)] = val
    }

    currentEntries.push({
      ticketKey: String(colB), summary: summaryStr,
      executor: executorRaw, executorName: parsePerson(executorRaw).name, executorEmail: parsePerson(executorRaw).email,
      author: authorRaw, authorName: parsePerson(authorRaw).name, authorEmail: parsePerson(authorRaw).email,
      queue, status,
      deadline: col.deadline >= 0 ? formatDate(row[col.deadline]) : null,
      completionDate: col.completionDate >= 0 ? formatDate(row[col.completionDate]) : null,
      startDate: col.startDate >= 0 ? formatDate(row[col.startDate]) : null,
      fixVersions: col.fixVersions >= 0 ? String(row[col.fixVersions] ?? '') : '',
      parentTicket: col.parentTicket >= 0 && row[col.parentTicket] ? String(row[col.parentTicket]) : null,
      storyPoints, totalSpent, timeEntries, attributes, tagsRaw, typeRaw,
    })
  }

  if (currentOwner && currentEntries.length > 0) sections.push({ ownerName: currentOwner, entries: currentEntries })

  const allQueues = new Set<string>()
  const allStatuses = new Set<string>()
  const allTicketKeys = new Set<string>()
  let grandTotalHours = 0

  const developers: Developer[] = sections.map((section) => {
    const person = parsePerson(section.ownerName)
    const id = developerId(person.name, person.email)

    const tickets: Ticket[] = section.entries.map((e) => {
      allQueues.add(e.queue); allStatuses.add(e.status); allTicketKeys.add(e.ticketKey)
      grandTotalHours += e.totalSpent

      const { ticketType, isDebug, tags } = classifyTicket(e.summary, e.status, e.typeRaw, e.tagsRaw)
      return {
        key: e.ticketKey, summary: e.summary,
        executor: e.executor, executorName: e.executorName, executorEmail: e.executorEmail,
        author: e.author, authorName: e.authorName, authorEmail: e.authorEmail,
        queue: e.queue, status: e.status,
        deadline: e.deadline, completionDate: e.completionDate, startDate: e.startDate,
        fixVersions: e.fixVersions, parentTicket: e.parentTicket,
        estimate: 0, storyPoints: e.storyPoints,
        totalSpent: e.totalSpent, timeEntries: e.timeEntries,
        ticketType, isDebug, tags, attributes: e.attributes,
      }
    })
    return buildDeveloper(id, person, tickets)
  })

  developers.sort((a, b) => b.stats.totalHours - a.stats.totalHours)

  const meta: ReportMeta = {
    fileName, dateStart: reportStart, dateEnd: reportEnd,
    totalTickets: allTicketKeys.size, totalDevelopers: developers.length,
    totalHours: grandTotalHours, sheetName,
  }

  return {
    meta, developers,
    queues: Array.from(allQueues).sort(),
    statuses: Array.from(allStatuses).sort(),
    dateRange: { start: reportStart ?? dates[0] ?? '', end: reportEnd ?? dates[dates.length - 1] ?? '' },
    dates,
  }
}

// ─── Internal types ─────────────────────────────────────────────────────────

interface RawTicketEntry {
  ticketKey: string; summary: string
  executor: string; executorName: string; executorEmail: string
  author: string; authorName: string; authorEmail: string
  queue: string; status: string
  deadline: string | null; completionDate: string | null; startDate: string | null
  fixVersions: string; parentTicket: string | null
  storyPoints: number; totalSpent: number; timeEntries: TimeEntry[]
  attributes: Record<string, unknown>; tagsRaw: string; typeRaw: string
}

// ─── Developer aggregation ──────────────────────────────────────────────────

function buildDeveloper(
  id: string,
  person: { name: string; email: string; rawName: string },
  tickets: Ticket[],
): Developer {
  const stats = computeStats(tickets)
  const attributes: Record<string, unknown> = {}
  for (const t of tickets) {
    for (const [k, v] of Object.entries(t.attributes)) {
      if (!(k in attributes)) attributes[k] = v
    }
  }
  return { id, name: person.name, email: person.email, rawName: person.rawName, tickets, stats, attributes }
}

function computeStats(tickets: Ticket[]) {
  const totalHours = tickets.reduce((s, t) => s + t.totalSpent, 0)
  const totalStoryPoints = tickets.reduce((s, t) => s + t.storyPoints, 0)
  const ticketsByStatus: Record<string, number> = {}
  const ticketsByQueue: Record<string, number> = {}
  const hoursByQueue: Record<string, number> = {}
  const hoursByDate: Record<string, number> = {}
  const hoursByDayOfWeek: Record<string, number> = {}
  const activeDates = new Set<string>()
  let periodHours = 0
  const DAY_NAMES = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']

  for (const t of tickets) {
    ticketsByStatus[t.status] = (ticketsByStatus[t.status] ?? 0) + 1
    if (t.queue) {
      ticketsByQueue[t.queue] = (ticketsByQueue[t.queue] ?? 0) + 1
      hoursByQueue[t.queue] = (hoursByQueue[t.queue] ?? 0) + t.totalSpent
    }
    for (const te of t.timeEntries) {
      hoursByDate[te.date] = (hoursByDate[te.date] ?? 0) + te.hours
      periodHours += te.hours
      activeDates.add(te.date)
      const dow = new Date(te.date).getDay()
      const dayName = DAY_NAMES[dow] ?? '??'
      hoursByDayOfWeek[dayName] = (hoursByDayOfWeek[dayName] ?? 0) + te.hours
    }
  }

  return {
    totalTickets: tickets.length,
    totalHours,
    periodHours: Math.round(periodHours * 10) / 10,
    totalStoryPoints,
    ticketsByStatus, ticketsByQueue, hoursByQueue,
    hoursByDate, hoursByDayOfWeek,
    activeDays: activeDates.size,
    avgHoursPerTicket: tickets.length ? totalHours / tickets.length : 0,
    avgHoursPerDay: activeDates.size ? periodHours / activeDates.size : 0,
  }
}
