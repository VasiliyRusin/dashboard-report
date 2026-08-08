<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { estimateAccuracyPerDeveloper } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { trendsReport: report } = storeToRefs(store)
const data = computed(() =>
  report.value ? estimateAccuracyPerDeveloper(report.value) : [],
)

const { chartRef, option } = useECharts(() => {
  if (!data.value.length) return {}
  const names = data.value.map((d) => d.name)
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { data: ['Перерасход (>1.15x)', 'Точно (±15%)', 'Недооценка (<0.85x)'], bottom: 0, textStyle: { fontSize: 10 } },
    grid: { left: '3%', right: '4%', bottom: '16%', containLabel: true },
    xAxis: { type: 'category', data: names, axisLabel: { rotate: 35, fontSize: 10 } },
    yAxis: [
      { type: 'value', name: 'Кол-во тикетов' },
    ],
    series: [
      {
        name: 'Перерасход (>1.15x)',
        type: 'bar',
        stack: 'total',
        data: data.value.map((d) => d.overCount),
        itemStyle: { color: '#ef4444', borderRadius: [0, 0, 0, 0] },
      },
      {
        name: 'Точно (±15%)',
        type: 'bar',
        stack: 'total',
        data: data.value.map((d) => d.onTrackCount),
        itemStyle: { color: '#10b981' },
      },
      {
        name: 'Недооценка (<0.85x)',
        type: 'bar',
        stack: 'total',
        data: data.value.map((d) => d.underCount),
        itemStyle: { color: '#f59e0b', borderRadius: [4, 4, 0, 0] },
      },
    ],
  }
})
</script>

<template>
  <div ref="chartRef" class="chart-container" />
</template>

<style scoped>
.chart-container { width: 100%; height: 380px; }
</style>
