<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { trendRollingAvgTeamHours } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { trendsReport: report, hasDailyData } = storeToRefs(store)
const data = computed(() =>
  report.value ? trendRollingAvgTeamHours(report.value, 7) : null,
)

const { chartRef, option } = useECharts(() => {
  if (!data.value) return {}
  return {
    tooltip: { trigger: 'axis', confine: true },
    legend: { data: ['По дням', 'Скользящее среднее (7д)'], bottom: 0 },
    grid: { left: '3%', right: '4%', bottom: '12%', containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: data.value.dates,
      axisLabel: { fontSize: 10, formatter: (v: string) => v.slice(5) },
    },
    yAxis: { type: 'value', name: 'Часы' },
    dataZoom: [{ type: 'inside' }, { type: 'slider', height: 16, bottom: '8%' }],
    series: [
      {
        name: 'По дням',
        type: 'line',
        data: data.value.daily,
        symbol: 'none',
        lineStyle: { width: 1, color: '#cbd5e1' },
        itemStyle: { color: '#cbd5e1' },
      },
      {
        name: 'Скользящее среднее (7д)',
        type: 'line',
        data: data.value.rolling,
        smooth: true,
        symbol: 'none',
        lineStyle: { width: 3, color: '#f59e0b' },
        itemStyle: { color: '#f59e0b' },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(245,158,11,0.15)' },
              { offset: 1, color: 'rgba(245,158,11,0.01)' },
            ],
          },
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
.chart-container { width: 100%; height: 340px; }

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
