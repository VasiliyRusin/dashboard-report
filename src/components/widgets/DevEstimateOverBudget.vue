<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { estimateDevOverBudget } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { selectedDeveloper } = storeToRefs(store)
const data = computed(() =>
  selectedDeveloper.value ? estimateDevOverBudget(selectedDeveloper.value, 10) : [],
)

// Reverse once for display (bottom-to-top in bar chart)
const reversed = computed(() => [...data.value].reverse())

const { chartRef } = useECharts(() => {
  if (!reversed.value.length) return {}
  const items = reversed.value
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: any) => {
        const d = items[params[0].dataIndex]
        if (!d) return ''
        return `<b>${d.key}</b><br/>${d.summary}<br/>SP: ${d.sp} | Часы: ${d.hours}<br/>Перерасход: ${d.overflow > 0 ? '+' : ''}${d.overflow} ч (${d.ratio}x)`
      },
    },
    grid: { left: '3%', right: '8%', bottom: '3%', top: '3%', containLabel: true },
    xAxis: {
      type: 'value',
      name: 'Δ часов (перерасход)',
      axisLabel: { formatter: (v: number) => (v > 0 ? '+' : '') + v },
    },
    yAxis: {
      type: 'category',
      data: items.map((d) => d.key),
      axisLabel: { fontSize: 10 },
    },
    series: [
      {
        type: 'bar',
        data: items.map((d) => Math.round(d.overflow * 10) / 10),
        label: {
          show: true,
          position: 'right',
          formatter: (p: any) => {
            const d = items[p.dataIndex]
            if (!d) return ''
            return `${d.overflow > 0 ? '+' : ''}${Math.round(d.overflow * 10) / 10} ч`
          },
          fontSize: 10,
          color: '#64748b',
        },
        itemStyle: {
          color: (p: any) =>
            p.value > 0
              ? { type: 'linear', x: 0, y: 0, x2: 1, y2: 0, colorStops: [{ offset: 0, color: '#ef4444' }, { offset: 1, color: '#f87171' }] }
              : { type: 'linear', x: 0, y: 0, x2: 1, y2: 0, colorStops: [{ offset: 0, color: '#10b981' }, { offset: 1, color: '#34d399' }] },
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
