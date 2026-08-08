<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { teamHoursByQueue } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { teamReport: report } = storeToRefs(store)
const data = computed(() => (report.value ? teamHoursByQueue(report.value) : null))

const { chartRef, option } = useECharts(() => {
  if (!data.value) return {}
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { data: data.value.series.map(s => s.name), bottom: 0 },
    grid: { left: '3%', right: '4%', bottom: '15%', containLabel: true },
    xAxis: {
      type: 'category',
      data: data.value.categories,
      axisLabel: { rotate: 35, fontSize: 11 },
    },
    yAxis: { type: 'value', name: 'Часы' },
    series: data.value.series.map((s, i) => ({
      name: s.name,
      type: 'bar',
      stack: 'total',
      data: s.data,
      itemStyle: { borderRadius: i === data.value!.series.length - 1 ? [6, 6, 0, 0] : 0 },
    })),
  }
})
</script>

<template>
  <div ref="chartRef" class="chart-container" />
</template>

<style scoped>
.chart-container { width: 100%; height: 320px; }
</style>
