<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { teamStoryPoints } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { teamReport: report } = storeToRefs(store)
const data = computed(() => (report.value ? teamStoryPoints(report.value) : null))

const { chartRef, option } = useECharts(() => {
  if (!data.value) return {}
  return {
    tooltip: { trigger: 'axis', formatter: '{b}: {c} SP' },
    grid: { left: '3%', right: '4%', bottom: '15%', containLabel: true },
    xAxis: {
      type: 'category',
      data: data.value.names,
      axisLabel: { rotate: 35, fontSize: 11 },
    },
    yAxis: { type: 'value', name: 'Story Points' },
    series: [
      {
        type: 'bar',
        data: data.value.points,
        itemStyle: {
          color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: '#10b981' },
              { offset: 1, color: '#34d399' },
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
  <div ref="chartRef" class="chart-container" />
</template>

<style scoped>
.chart-container { width: 100%; height: 320px; }
</style>
