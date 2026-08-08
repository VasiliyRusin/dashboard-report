<script setup lang="ts">
import { computed } from 'vue'
import { useReportStore } from '@/stores/report'
import { storeToRefs } from 'pinia'
import { teamHoursPerDeveloper } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { teamReport: report } = storeToRefs(store)

const data = computed(() => (report.value ? teamHoursPerDeveloper(report.value) : null))

const { chartRef, option } = useECharts(() => {
  if (!data.value) return {}
  return {
    tooltip: { trigger: 'axis', formatter: '{b}: {c} ч' },
    grid: { left: '3%', right: '4%', bottom: '15%', containLabel: true },
    xAxis: {
      type: 'category',
      data: data.value.names,
      axisLabel: { rotate: 35, fontSize: 11 },
    },
    yAxis: { type: 'value', name: 'Часы' },
    series: [
      {
        type: 'bar',
        data: data.value.hours,
        itemStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: '#6366f1' },
              { offset: 1, color: '#818cf8' },
            ],
          },
          borderRadius: [6, 6, 0, 0],
        },
        emphasis: { itemStyle: { color: '#4f46e5' } },
      },
    ],
  }
})
</script>

<template>
  <div ref="chartRef" class="chart-container" />
</template>

<style scoped>
.chart-container { width: 100%; height: 320px; }
</style>
