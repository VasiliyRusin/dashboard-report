<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'

const store = useReportStore()
const { selectedDeveloper } = storeToRefs(store)

const rows = computed(() => {
  if (!selectedDeveloper.value) return []
  return selectedDeveloper.value.tickets
    .filter((t) => t.storyPoints > 0 && t.totalSpent > 0)
    .map((t) => ({
      key: t.key,
      summary: t.summary.length > 45 ? t.summary.slice(0, 45) + '…' : t.summary,
      sp: t.storyPoints,
      hours: Math.round(t.totalSpent * 10) / 10,
      delta: Math.round((t.totalSpent - t.storyPoints) * 10) / 10,
      ratio: Math.round((t.totalSpent / t.storyPoints) * 100) / 100,
      status: t.status,
    }))
    .sort((a, b) => b.delta - a.delta)
})
</script>

<template>
  <div class="rvt-table-wrap">
    <table class="rvt-table" v-if="rows.length">
      <thead>
        <tr>
          <th>Тикет</th>
          <th>Задача</th>
          <th class="num">SP (план)</th>
          <th class="num">Часы (факт)</th>
          <th class="num">Δ, ч</th>
          <th class="num">x</th>
          <th>Статус</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in rows" :key="r.key">
          <td class="name">{{ r.key }}</td>
          <td class="summary">{{ r.summary }}</td>
          <td class="num">{{ r.sp }}</td>
          <td class="num">{{ r.hours }}</td>
          <td class="num" :class="{ over: r.delta > 0, under: r.delta < 0 }">
            {{ r.delta > 0 ? '+' : '' }}{{ r.delta }}
          </td>
          <td class="num" :class="{ over: r.delta > 0, under: r.delta < 0 }">{{ r.ratio }}x</td>
          <td class="status">{{ r.status }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.rvt-table-wrap { overflow-x: auto; max-height: 500px; overflow-y: auto; }
.rvt-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.85rem;
}
.rvt-table thead {
  position: sticky;
  top: 0;
  z-index: 1;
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
.rvt-table td.name { font-weight: 600; white-space: nowrap; color: #6366f1; }
.rvt-table td.summary { color: #64748b; max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rvt-table td.status { white-space: nowrap; color: #94a3b8; font-size: 0.8rem; }
.over { color: #ef4444; font-weight: 600; }
.under { color: #10b981; font-weight: 600; }
.rvt-table tbody tr:hover { background: #f8fafc; }
</style>
