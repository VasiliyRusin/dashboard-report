<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { devDailyHours } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { selectedDeveloper, hasDailyData } = storeToRefs(store)
const data = computed(() =>
  selectedDeveloper.value ? devDailyHours(selectedDeveloper.value) : null,
)

const { chartRef, option } = useECharts(() => {
  if (!data.value) return {}
  return {
    tooltip: { trigger: 'axis', formatter: (p: any) => `${p[0].axisValue}<br/>${Math.round(p[0].value * 10) / 10} ч` },
    grid: { left: '3%', right: '4%', bottom: '10%', containLabel: true },
    xAxis: {
      type: 'category',
      data: data.value.dates,
      axisLabel: { fontSize: 10, formatter: (v: string) => v.slice(5) },
    },
    yAxis: { type: 'value', name: 'Часы' },
    dataZoom: [{ type: 'inside' }, { type: 'slider', height: 18 }],
    series: [
      {
        type: 'line',
        data: data.value.hours,
        smooth: true,
        symbol: 'circle',
        symbolSize: 4,
        lineStyle: { width: 2, color: '#f59e0b' },
        itemStyle: { color: '#f59e0b' },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(245,158,11,0.25)' },
              { offset: 1, color: 'rgba(245,158,11,0.02)' },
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
