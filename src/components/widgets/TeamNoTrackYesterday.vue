<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'

const store = useReportStore()
const { teamReport: report, calendar: cal, hasDailyData } = storeToRefs(store)

interface NoTrackRow {
  name: string
  lastTrackedDate: string | null
  daysSinceLastTrack: number
  yesterdayHours: number
  yesterdayWasWorkday: boolean
}

const rows = computed<NoTrackRow[]>(() => {
  if (!report.value) return []

  // Find the last date in the report's date range
  const endDate = report.value.dateRange.end
  if (!endDate) return []

  const end = new Date(endDate)
  // Yesterday relative to report end date
  const yesterday = new Date(end)
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayISO = yesterday.toISOString().slice(0, 10)

  // Check if yesterday was a workday (from production calendar or fallback to weekday check)
  let yesterdayWasWorkday = true
  if (cal.value) {
    const dayInfo = cal.value.days.get(yesterdayISO)
    yesterdayWasWorkday = dayInfo ? dayInfo.hours > 0 : false
  } else {
    const dow = yesterday.getDay()
    yesterdayWasWorkday = dow >= 1 && dow <= 5
  }

  const result: NoTrackRow[] = []

  for (const dev of report.value.developers) {
    const dates = Object.keys(dev.stats.hoursByDate).sort()
    if (dates.length === 0) {
      result.push({
        name: dev.name,
        lastTrackedDate: null,
        daysSinceLastTrack: 999,
        yesterdayHours: 0,
        yesterdayWasWorkday,
      })
      continue
    }

    const lastDate = dates[dates.length - 1]!
    const last = new Date(lastDate)
    const diffMs = end.getTime() - last.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    const yHours = dev.stats.hoursByDate[yesterdayISO] ?? 0

    result.push({
      name: dev.name,
      lastTrackedDate: lastDate,
      daysSinceLastTrack: diffDays,
      yesterdayHours: Math.round(yHours * 10) / 10,
      yesterdayWasWorkday,
    })
  }

  // Sort: most days since last track first, then by name
  return result.sort((a, b) => b.daysSinceLastTrack - a.daysSinceLastTrack)
})

const hasWarnings = computed(() =>
  rows.value.some(
    (r) => r.yesterdayWasWorkday && r.yesterdayHours === 0 && r.daysSinceLastTrack >= 1,
  ),
)
</script>

<template>
  <div v-if="!hasDailyData" class="no-daily-data">
    <span class="no-data-icon">📅</span>
    <p>В этом формате отчёта нет дневной разбивки часов</p>
  </div>
  <div class="notrack-wrap" v-else-if="rows.length">
    <div class="notrack-summary" v-if="hasWarnings">
      <span class="warn-icon">⚠️</span>
      <span class="warn-text">
        Не затрекали за предыдущий рабочий день:
        <b>{{ rows.filter(r => r.yesterdayWasWorkday && r.yesterdayHours === 0 && r.daysSinceLastTrack >= 1).length }}</b>
        из {{ rows.length }}
      </span>
    </div>
    <div class="notrack-summary ok" v-else>
      <span class="ok-icon">✅</span>
      <span class="ok-text">Все разработчики трекали время за предыдущий рабочий день</span>
    </div>

    <table class="rvt-table">
      <thead>
        <tr>
          <th>Разработчик</th>
          <th class="num">Вчера, ч</th>
          <th>Последний трек</th>
          <th class="num">Дней без трека</th>
          <th>Статус</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="r in rows"
          :key="r.name"
          :class="{ 'row-warn': r.yesterdayWasWorkday && r.yesterdayHours === 0 && r.daysSinceLastTrack >= 1 }"
        >
          <td class="name">{{ r.name }}</td>
          <td class="num" :class="{ over: r.yesterdayWasWorkday && r.yesterdayHours === 0 }">
            {{ r.yesterdayHours || (r.yesterdayWasWorkday ? '0' : '—') }}
          </td>
          <td class="muted">{{ r.lastTrackedDate || '—' }}</td>
          <td class="num" :class="{ over: r.daysSinceLastTrack >= 3 && r.yesterdayWasWorkday }">
            {{ r.daysSinceLastTrack >= 999 ? '—' : r.daysSinceLastTrack }}
          </td>
          <td>
            <span v-if="r.yesterdayWasWorkday && r.yesterdayHours === 0 && r.daysSinceLastTrack >= 1" class="badge badge-warn">⚠ Нет трека</span>
            <span v-else-if="r.daysSinceLastTrack >= 3 && r.yesterdayWasWorkday" class="badge badge-alert">🔴 Давно</span>
            <span v-else class="badge badge-ok">✅ OK</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.notrack-wrap { overflow-x: auto; }
.notrack-summary {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  margin-bottom: 10px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 8px;
  font-size: 0.85rem;
  color: #991b1b;
}
.notrack-summary.ok {
  background: #f0fdf4;
  border-color: #bbf7d0;
  color: #166534;
}
.warn-icon, .ok-icon { font-size: 1.1rem; }

.rvt-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.85rem;
}
.rvt-table th {
  text-align: left;
  padding: 8px 10px;
  background: #f8fafc;
  border-bottom: 2px solid #e2e8f0;
  font-weight: 600;
  color: #475569;
  white-space: nowrap;
}
.rvt-table td {
  padding: 7px 10px;
  border-bottom: 1px solid #f1f5f9;
  color: #334155;
}
.rvt-table td.num { text-align: right; font-variant-numeric: tabular-nums; }
.rvt-table td.name { font-weight: 600; white-space: nowrap; }
.rvt-table td.muted { color: #94a3b8; white-space: nowrap; }
.rvt-table tbody tr.row-warn { background: #fffbeb; }
.rvt-table tbody tr:hover { background: #f8fafc; }
.over { color: #ef4444; font-weight: 600; }

.badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 0.78rem;
  font-weight: 600;
  white-space: nowrap;
}
.badge-warn { background: #fef3c7; color: #92400e; }
.badge-alert { background: #fee2e2; color: #991b1b; }
.badge-ok { background: #dcfce7; color: #166534; }
</style>

<style scoped>
.no-daily-data {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #94a3b8;
  text-align: center;
}
.no-data-icon { font-size: 2rem; margin-bottom: 8px; }
</style>
