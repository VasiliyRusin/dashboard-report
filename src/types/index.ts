/**
 * Core domain types for the dashboard.
 *
 * The data model is designed so developer attributes are fully dynamic —
 * any column from the xlsx (present or future) can be captured without
 * changing the type definitions.
 */

/**
 * A single time-tracking entry for one ticket on one day.
 */
export interface TimeEntry {
  date: string // ISO date 'YYYY-MM-DD'
  hours: number
}

/**
 * A ticket / task row extracted from the xlsx.
 *
 * IMPORTANT: In the timesheet file, each row represents ONE PERSON's
 * time on a ticket (the section owner / Developer). The `executor*`
 * fields come from the ticket metadata (col F "Исполнитель") and may
 * differ from the person who actually logged the hours.
 *
 * All xlsx metadata columns beyond the well-known set are captured in
 * `attributes` so the importer can collect every available field without
 * schema changes.
 */
export interface Ticket {
  key: string // e.g. 'FGSAGIMA-7606'
  summary: string // Task title
  executor: string // Ticket assignee metadata 'Name(email)'
  executorName: string
  executorEmail: string
  author: string
  authorName: string
  authorEmail: string
  queue: string // 'FGS Agima' | 'Eukanuba Development' | ...
  status: string // 'Закрыт' | 'В работе' | ...
  deadline: string | null
  completionDate: string | null
  startDate: string | null
  fixVersions: string
  parentTicket: string | null
  estimate: number
  storyPoints: number
  totalSpent: number // sum of all daily entries
  timeEntries: TimeEntry[]
  /** 'feature' | 'test' | 'bug' | 'other' — derived from Тип, Теги, or summary */
  ticketType: 'feature' | 'test' | 'bug' | 'other'
  /** True if tags contain Debug/2xDebug, status is Отладка, or summary has debug keywords */
  isDebug: boolean
  /** Parsed tags from Теги column (comma-separated) */
  tags: string[]
  attributes: Record<string, unknown> // all remaining columns
}

/**
 * Aggregated ticket stats per developer.
 */
export interface DeveloperStats {
  totalTickets: number
  totalHours: number
  /** Hours tracked within the report date range (from daily cells only) */
  periodHours: number
  totalStoryPoints: number
  ticketsByStatus: Record<string, number>
  ticketsByQueue: Record<string, number>
  hoursByQueue: Record<string, number>
  hoursByDate: Record<string, number>
  hoursByDayOfWeek: Record<string, number>
  avgHoursPerTicket: number
  avgHoursPerDay: number
  activeDays: number
}

/**
 * A developer with all their tickets and computed stats.
 *
 * `attributes` stores any additional person-level data the importer
 * was able to extract, supporting fully dynamic fields.
 */
export interface Developer {
  id: string // derived from email or name
  name: string
  email: string
  rawName: string // original 'Name(email)' string
  tickets: Ticket[]
  stats: DeveloperStats
  attributes: Record<string, unknown>
}

/**
 * The complete parsed dataset.
 */
export interface ParsedReport {
  meta: ReportMeta
  developers: Developer[]
  queues: string[]
  statuses: string[]
  dateRange: { start: string; end: string }
  dates: string[] // every date column as ISO strings
}

/**
 * High-level metadata about the source file.
 */
export interface ReportMeta {
  fileName: string
  dateStart: string | null
  dateEnd: string | null
  totalTickets: number
  totalDevelopers: number
  totalHours: number
  sheetName: string
}

// ─── Widget registry types ──────────────────────────────────────────────────

/**
 * Every chart/widget registers itself with these props so the dashboard
 * can render, filter, and layout them dynamically.
 */
export interface WidgetProps {
  id: string
  title: string
  description: string
  icon: string
  category: WidgetCategory
  /**
   * Which data the widget needs. The dashboard will pass the relevant
   * slice to the component.
   */
  dataLevel: 'developer' | 'team' | 'overview' | 'trends'
  /** Detailed explanation of how the widget calculates its metrics, shown on (i) hover */
  formula?: string
}

export type WidgetCategory =
  | 'time'
  | 'tickets'
  | 'workload'
  | 'distribution'
  | 'trends'
  | 'overview'
