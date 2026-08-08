<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { devTopTickets } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { selectedDeveloper } = storeToRefs(store)
const data = computed(() =>
  selectedDeveloper.value ? devTopTickets(selectedDeveloper.value, 10) : [],
)

// Reverse once for display (bottom-to-top in bar chart)
const reversed = computed(() => [...data.value].reverse())

const { chartRef } = useECharts(() => {
  if (!reversed.value.length) return {}
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: any) => {
        const d = reversed.value[params[0].dataIndex]
        if (!d) return ''
        return `<b>${d.key}</b><br/>${d.summary}<br/>${Math.round(d.hours * 10) / 10} ч (${d.status})`
      },
    },
    grid: { left: '3%', right: '8%', bottom: '3%', top: '3%', containLabel: true },
    xAxis: { type: 'value', name: 'Часы' },
    yAxis: {
      type: 'category',
      data: reversed.value.map((d) => d.key),
      axisLabel: { fontSize: 10 },
    },
    series: [
      {
        type: 'bar',
        data: reversed.value.map((d) => Math.round(d.hours * 10) / 10),
        label: {
          show: true,
          position: 'right',
          formatter: '{c} ч',
          fontSize: 10,
          color: '#64748b',
        },
        itemStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 1, y2: 0,
            colorStops: [
              { offset: 0, color: '#ef4444' },
              { offset: 1, color: '#f87171' },
            ],
          },
          borderRadius: [0, 4, 4, 0],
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
