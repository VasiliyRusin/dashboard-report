<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { devHoursByDayOfWeek } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { selectedDeveloper, hasDailyData } = storeToRefs(store)
const data = computed(() =>
  selectedDeveloper.value ? devHoursByDayOfWeek(selectedDeveloper.value) : [],
)

const { chartRef, option } = useECharts(() => {
  if (!data.value.length) return {}
  return {
    tooltip: { trigger: 'axis', formatter: '{b}: {c} ч' },
    grid: { left: '3%', right: '4%', bottom: '8%', containLabel: true },
    xAxis: { type: 'category', data: data.value.map(d => d.day) },
    yAxis: { type: 'value', name: 'Часы' },
    series: [
      {
        type: 'bar',
        data: data.value.map(d => d.hours),
        itemStyle: {
          color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: '#f59e0b' },
              { offset: 1, color: '#fbbf24' },
            ],
          },
          borderRadius: [6, 6, 0, 0],
        },
      },
    ],
  }
})
</script>

<template>
  <div v-if="hasDailyData" ref="chartRef" class="chart-container" />
  <div v-else class="no-daily-data">
    <span class="no-data-icon">📅</span>
    <p>В этом формате отчёта нет дневной разбивки часов</p>
  </div>
</template>

<style scoped>
.chart-container { width: 100%; height: 280px; }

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
