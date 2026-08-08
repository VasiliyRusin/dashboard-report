/**
 * Производственный календарь РФ — динамическая загрузка через isdayoff.ru API.
 *
 * Оптимизированный подход: один запрос на весь диапазон дат через
 *   GET /api/getdata?date1=YYYYMMDD&date2=YYYYMMDD&cc=ru&pre=1
 *
 * Если диапазон более 366 дней — разбивается на чанки по 366 дней.
 *
 * Коды дней:
 *   0 = рабочий день (8ч)
 *   1 = выходной / праздник
 *   2 = сокращённый рабочий день (7ч)
 */

const HOURS_NORMAL = 8
const HOURS_SHORT = 7
const MAX_CHUNK_DAYS = 366

const MONTH_NAMES_RU = [
  'Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн',
  'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек',
]

const MONTH_NAMES_RU_FULL = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
]

export interface DayInfo {
  /** ISO date string YYYY-MM-DD */
  date: string
  /** 0=work, 1=off, 2=short */
  code: number
  /** Working hours for this day (0, 7, or 8) */
  hours: number
}

export interface CalendarRange {
  /** ISO date from */
  from: string
  /** ISO date to */
  to: string
  /** Per-day info, keyed by ISO date */
  days: Map<string, DayInfo>
}

function toDateStr(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function toCompactDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}${m}${day}`
}

function parseCompactDate(compact: string): Date {
  const y = Number(compact.slice(0, 4))
  const m = Number(compact.slice(4, 6)) - 1
  const d = Number(compact.slice(6, 8))
  return new Date(y, m, d)
}

function codeToHours(code: number): number {
  if (code === 0) return HOURS_NORMAL
  if (code === 2) return HOURS_SHORT
  return 0
}

/**
 * Fetch production calendar for a date range from isdayoff.ru.
 * Uses date1/date2 params for a single round-trip (or chunked if >366 days).
 *
 * @param dateFrom ISO date (YYYY-MM-DD)
 * @param dateTo   ISO date (YYYY-MM-DD)
 */
export async function fetchCalendarRange(
  dateFrom: string,
  dateTo: string,
): Promise<CalendarRange> {
  const start = new Date(dateFrom)
  const end = new Date(dateTo)
  const days = new Map<string, DayInfo>()

  // Split into chunks of MAX_CHUNK_DAYS
  const chunkStart = new Date(start)
  while (chunkStart <= end) {
    let chunkEnd = new Date(chunkStart)
    chunkEnd.setDate(chunkEnd.getDate() + MAX_CHUNK_DAYS - 1)
    if (chunkEnd > end) chunkEnd = new Date(end)

    await fetchChunk(chunkStart, chunkEnd, days)

    // Move to next day after chunkEnd
    chunkStart.setTime(chunkEnd.getTime())
    chunkStart.setDate(chunkStart.getDate() + 1)
  }

  return { from: dateFrom, to: dateTo, days }
}

async function fetchChunk(
  from: Date,
  to: Date,
  out: Map<string, DayInfo>,
): Promise<void> {
  const d1 = toCompactDate(from)
  const d2 = toCompactDate(to)
  const url = `https://isdayoff.ru/api/getdata?date1=${d1}&date2=${d2}&cc=ru&pre=1`

  let text: string
  try {
    const resp = await fetch(url)
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    text = (await resp.text()).trim()
  } catch {
    console.warn(`[workCalendar] Failed to fetch ${d1}-${d2}, using fallback`)
    // Fallback: simple Mon-Fri weekday calculation
    const cursor = new Date(from)
    while (cursor <= to) {
      const dow = cursor.getDay()
      const isWeekend = dow === 0 || dow === 6
      const iso = toDateStr(cursor)
      out.set(iso, {
        date: iso,
        code: isWeekend ? 1 : 0,
        hours: isWeekend ? 0 : HOURS_NORMAL,
      })
      cursor.setDate(cursor.getDate() + 1)
    }
    return
  }

  // Parse response — each character is a day code, starting from `from`
  const cursor = new Date(from)
  for (let i = 0; i < text.length; i++) {
    const code = Number(text[i])
    const iso = toDateStr(cursor)
    out.set(iso, {
      date: iso,
      code,
      hours: codeToHours(code),
    })
    cursor.setDate(cursor.getDate() + 1)
  }
}

// ─── Aggregation helpers ────────────────────────────────────────────────────

/**
 * Total required working hours in the range (single person).
 */
export function totalRequiredHours(cal: CalendarRange): number {
  let sum = 0
  for (const d of cal.days.values()) sum += d.hours
  return sum
}

/**
 * Required hours grouped by month (YYYY-MM).
 * Returns array of { label, hours } in chronological order.
 */
export function monthlyRequiredHours(
  cal: CalendarRange,
  devCount = 1,
): { label: string; hours: number }[] {
  const byMonth: Record<string, number> = {}

  // Sort dates
  const sortedDates = Array.from(cal.days.keys()).sort()
  for (const iso of sortedDates) {
    const month = iso.slice(0, 7) // YYYY-MM
    byMonth[month] =
      (byMonth[month] ?? 0) + (cal.days.get(iso)?.hours ?? 0) * devCount
  }

  return Object.entries(byMonth).map(([ym, hours]) => {
    const parts = ym.split('-')
    const y = parts[0] ?? '??'
    const m = Number(parts[1] ?? '1')
    return {
      label: `${MONTH_NAMES_RU[m - 1] ?? '???'} '${y.slice(2)}`,
      hours: Math.round(hours * 10) / 10,
    }
  })
}

/**
 * Required hours grouped by ISO week (Mon–Sun).
 * Returns array of { label, hours } in chronological order.
 */
export function weeklyRequiredHours(cal: CalendarRange): { label: string; hours: number }[] {
  const byWeek: Record<string, number> = {}
  const sortedDates = Array.from(cal.days.keys()).sort()

  for (const iso of sortedDates) {
    const d = new Date(iso)
    const dow = d.getDay() || 7 // Mon=1..Sun=7
    d.setDate(d.getDate() - dow + 1) // Monday of this week
    const weekKey = toDateStr(d)
    byWeek[weekKey] = (byWeek[weekKey] ?? 0) + (cal.days.get(iso)?.hours ?? 0)
  }

  return Object.entries(byWeek).map(([weekStart, hours]) => ({
    label: weekStart.slice(5), // MM-DD
    hours,
  }))
}

export { MONTH_NAMES_RU, MONTH_NAMES_RU_FULL }
export type { DayInfo as _DayInfo }
