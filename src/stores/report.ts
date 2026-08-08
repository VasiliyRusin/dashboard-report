import { defineStore } from 'pinia'
import { ref, computed, shallowRef } from 'vue'
import type { Developer, ParsedReport, ReportMeta } from '@/types'
import { parseXlsxReport } from '@/lib/importer'
import {
  fetchCalendarRange,
  type CalendarRange,
} from '@/lib/workCalendar'

export const useReportStore = defineStore('report', () => {
  // ─── State ─────────────────────────────────────────────────────────────
  const report = shallowRef<ParsedReport | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const selectedDeveloperId = ref<string | null>(null)

  /** Trends tab filter: null = whole team, string = single developer id */
  const trendsDeveloperId = ref<string | null>(null)

  /** Excluded developer ids — not counted in team/trends widgets */
  const excludedDevs = ref<Set<string>>(new Set())

  /** Production calendar for the report's date range */
  const calendar = ref<CalendarRange | null>(null)

  // ─── Getters ───────────────────────────────────────────────────────────
  const hasReport = computed(() => report.value !== null)
  const meta = computed<ReportMeta | null>(() => report.value?.meta ?? null)
  const developers = computed<Developer[]>(() => report.value?.developers ?? [])
  const queues = computed<string[]>(() => report.value?.queues ?? [])
  const statuses = computed<string[]>(() => report.value?.statuses ?? [])
  /** True when the report includes per-day breakdown (timesheet format).
   *  Matrix format ("Сводный отчёт") has no daily data. */
  const hasDailyData = computed(() => (report.value?.dates.length ?? 0) > 0)

  /** Active developers = all minus excluded */
  const activeDevelopers = computed<Developer[]>(() => {
    if (!report.value) return []
    return report.value.developers.filter((d) => !excludedDevs.value.has(d.id))
  })

  const selectedDeveloper = computed<Developer | null>(() => {
    if (!report.value || !selectedDeveloperId.value) return null
    return (
      report.value.developers.find(
        (d) => d.id === selectedDeveloperId.value,
      ) ?? null
    )
  })

  /** Filtered report for trends tab: whole team or single developer.
   *  Also applies excluded devs filter. */
  const teamReport = computed<ParsedReport | null>(() => {
    if (!report.value) return null
    const devs = activeDevelopers.value
    if (devs.length === report.value.developers.length) return report.value
    return { ...report.value, developers: devs }
  })

  /** Filtered report for trends tab: whole team or single developer */
  const trendsReport = computed<ParsedReport | null>(() => {
    if (!teamReport.value) return null
    if (!trendsDeveloperId.value) return teamReport.value
    const dev = teamReport.value.developers.find((d) => d.id === trendsDeveloperId.value)
    if (!dev) return teamReport.value
    return {
      ...teamReport.value,
      developers: [dev],
    }
  })

  // ─── Actions ───────────────────────────────────────────────────────────
  async function loadFile(file: File) {
    loading.value = true
    error.value = null
    try {
      const buf = await file.arrayBuffer()
      const parsed = parseXlsxReport(buf, file.name)

      // Fetch production calendar for the report's date range
      const from = parsed.dateRange.start || parsed.meta.dateStart || ''
      const to = parsed.dateRange.end || parsed.meta.dateEnd || ''
      if (from && to) {
        try {
          calendar.value = await fetchCalendarRange(from, to)
        } catch {
          console.warn('[store] Failed to load production calendar')
        }
      }

      report.value = parsed
      // Auto-select first developer
      if (parsed.developers.length > 0) {
        selectedDeveloperId.value = parsed.developers[0]!.id
      }
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
      report.value = null
    } finally {
      loading.value = false
    }
  }

  function selectDeveloper(id: string) {
    selectedDeveloperId.value = id
  }

  function selectTrendsDeveloper(id: string | null) {
    trendsDeveloperId.value = id
  }

  function toggleDevExcluded(id: string) {
    const next = new Set(excludedDevs.value)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    excludedDevs.value = next
  }

  function setDevExcluded(id: string, excluded: boolean) {
    const next = new Set(excludedDevs.value)
    if (excluded) next.add(id)
    else next.delete(id)
    excludedDevs.value = next
  }

  function clear() {
    report.value = null
    selectedDeveloperId.value = null
    trendsDeveloperId.value = null
    excludedDevs.value = new Set()
    error.value = null
    calendar.value = null
  }

  return {
    // state
    report,
    loading,
    error,
    selectedDeveloperId,
    calendar,
    excludedDevs,
    // getters
    hasDailyData,
    hasReport,
    meta,
    developers,
    activeDevelopers,
    queues,
    statuses,
    selectedDeveloper,
    teamReport,
    trendsReport,
    trendsDeveloperId,
    // actions
    loadFile,
    selectDeveloper,
    selectTrendsDeveloper,
    toggleDevExcluded,
    setDevExcluded,
    clear,
  }
})
