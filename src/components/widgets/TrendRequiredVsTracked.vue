<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { requiredVsTracked } from '@/lib/selectors'

const store = useReportStore()
const { trendsReport: report, calendar } = storeToRefs(store)

const rows = computed(() =>
  report.value ? requiredVsTracked(report.value, 8, calendar.value) : [],
)

const sorted = computed(() =>
  [...rows.value].sort((a, b) => b.utilization - a.utilization),
)

function utilizationColor(u: number): string {
  if (u > 110) return '#ef4444'
  if (u < 70) return '#f59e0b'
  return '#10b981'
}
</script>

<template>
  <div class="rvt-table-wrap">
    <table class="rvt-table" v-if="sorted.length">
      <thead>
        <tr>
          <th>Разработчик</th>
          <th class="num">Требуется, ч</th>
          <th class="num">Затрекано всего, ч</th>
          <th class="num">В периоде, ч</th>
          <th class="num">Δ, ч</th>
          <th class="num">Утилизация</th>
          <th class="num">Активных дней</th>
          <th class="num">Ср./день, ч</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in sorted" :key="r.name">
          <td class="name">{{ r.name }}</td>
          <td class="num">{{ r.required }}</td>
          <td class="num">{{ r.tracked }}</td>
          <td class="num muted">{{ r.periodTracked }}</td>
          <td class="num" :class="{ over: r.delta > 0, under: r.delta < 0 }">
            {{ r.delta > 0 ? '+' : '' }}{{ r.delta }}
          </td>
          <td class="num">
            <span class="util-badge" :style="{ background: utilizationColor(r.utilization) }">
              {{ r.utilization }}%
            </span>
          </td>
          <td class="num">{{ r.activeDays }}</td>
          <td class="num">{{ r.avgDailyTracked }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.rvt-table-wrap { overflow-x: auto; }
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
.over { color: #ef4444; font-weight: 600; }
.under { color: #f59e0b; font-weight: 600; }
.muted { color: #94a3b8; }
.util-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 10px;
  color: #fff;
  font-size: 0.8rem;
  font-weight: 600;
  min-width: 42px;
  text-align: center;
}
</style>
