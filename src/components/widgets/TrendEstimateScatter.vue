<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { estimateScatterTeam } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { trendsReport: report } = storeToRefs(store)
const data = computed(() => (report.value ? estimateScatterTeam(report.value) : null))

const COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6',
  '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#3b82f6', '#14b8a6',
  '#a855f7', '#eab308', '#f43f5e', '#22c55e']

const { chartRef, option } = useECharts(() => {
  if (!data.value || data.value.series.length === 0) return {}
  const maxSP = data.value.maxSP
  return {
    tooltip: {
      formatter: (p: any) => {
        if (p.seriesType === 'line') return ''
        const key = p.data[2]
        const summary = p.data[3]
        return `<b>${key}</b><br/>${summary}<br/>👤 ${p.seriesName}<br/>SP: ${p.data[0]}<br/>Часы: ${p.data[1]}<br/>Перерасход: ${Math.round((p.data[1] / p.data[0]) * 100) / 100}x`
      },
    },
    legend: { type: 'scroll', bottom: 0, textStyle: { fontSize: 10 } },
    grid: { left: '3%', right: '5%', bottom: '14%', containLabel: true },
    xAxis: { type: 'value', name: 'Story Points (план)', nameLocation: 'middle', nameGap: 30, min: 0, max: maxSP * 1.05 },
    yAxis: { type: 'value', name: 'Часы (факт)', min: 0 },
    series: [
      // Ideal line (SP = hours)
      {
        name: 'Идеальная оценка',
        type: 'line',
        data: [[0, 0], [maxSP, maxSP]],
        lineStyle: { type: 'dashed', color: '#cbd5e1', width: 2 },
        itemStyle: { color: '#cbd5e1' },
        symbol: 'none',
        tooltip: { show: false },
      },
      // Scatter per developer
      ...data.value.series.map((s, i) => ({
        name: s.name,
        type: 'scatter',
        data: s.items,
        symbolSize: 8,
        itemStyle: { color: COLORS[i % COLORS.length], opacity: 0.75 },
        emphasis: { itemStyle: { opacity: 1, shadowBlur: 6, shadowColor: COLORS[i % COLORS.length] } },
      })),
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
