<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { trendDevWeekdayHeatmap } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { trendsReport: report, hasDailyData } = storeToRefs(store)
const data = computed(() =>
  report.value ? trendDevWeekdayHeatmap(report.value) : null,
)

const { chartRef, option } = useECharts(() => {
  if (!data.value) return {}
  const cellData: [number, number, number][] = []
  data.value.cells.forEach((cell) => {
    const devIdx = data.value!.devs.indexOf(cell.dev)
    const dayIdx = data.value!.weekdays.indexOf(cell.day)
    if (devIdx >= 0 && dayIdx >= 0) {
      cellData.push([dayIdx, devIdx, cell.hours])
    }
  })
  return {
    tooltip: {
      position: 'top',
      formatter: (p: any) => `${data.value!.devs[p.value[1]]}<br/>${data.value!.weekdays[p.value[0]]}: ${p.value[2]} ч`,
    },
    grid: { left: '15%', right: '5%', bottom: '5%', top: '5%' },
    xAxis: {
      type: 'category',
      data: data.value.weekdays,
      splitArea: { show: true },
      axisLabel: { fontSize: 11 },
    },
    yAxis: {
      type: 'category',
      data: data.value.devs,
      splitArea: { show: true },
      axisLabel: { fontSize: 10 },
    },
    visualMap: {
      min: 0,
      max: data.value.max || 100,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: '0%',
      inRange: { color: ['#f8fafc', '#c7d2fe', '#818cf8', '#6366f1', '#4338ca'] },
    },
    series: [
      {
        type: 'heatmap',
        data: cellData,
        label: { show: false },
        emphasis: {
          itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.3)' },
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
.chart-container { width: 100%; height: 420px; }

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
