<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { teamDebugPercentage } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { teamReport: report } = storeToRefs(store)
const data = computed(() =>
  report.value ? teamDebugPercentage(report.value) : [],
)

const { chartRef } = useECharts(() => {
  if (!data.value.length) return {}
  const d = data.value
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: any) => {
        const row = d[params[0].dataIndex]
        if (!row) return ''
        return `<b>${row.name}</b><br/>` +
          `Дебаг: <b>${row.debugHours}</b> ч (${row.debugPct}%)<br/>` +
          `Фичи: <b>${row.featureHours}</b> ч (${row.featurePct}%)<br/>` +
          `Всего: <b>${row.totalHours}</b> ч<br/>` +
          `Тикетов на дебаг: ${row.debugTicketCount} из ${row.ticketCount}`
      },
    },
    legend: { data: ['Дебаг, %', 'Фичи, %'], bottom: 0, textStyle: { fontSize: 11 } },
    grid: { left: '3%', right: '4%', bottom: '12%', top: '5%', containLabel: true },
    xAxis: { type: 'category', data: d.map(r => r.name), axisLabel: { rotate: 35, fontSize: 10 } },
    yAxis: { type: 'value', name: '%', max: 100, axisLabel: { formatter: '{value}%' } },
    series: [
      {
        name: 'Дебаг, %',
        type: 'bar',
        data: d.map(r => r.debugPct),
        itemStyle: {
          color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [{ offset: 0, color: '#ef4444' }, { offset: 1, color: '#f87171' }],
          },
          borderRadius: [6, 6, 0, 0],
        },
        label: { show: true, position: 'top', formatter: '{c}%', fontSize: 10, color: '#64748b' },
      },
      {
        name: 'Фичи, %',
        type: 'bar',
        data: d.map(r => r.featurePct),
        itemStyle: {
          color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [{ offset: 0, color: '#6366f1' }, { offset: 1, color: '#a5b4fc' }],
          },
          borderRadius: [6, 6, 0, 0],
        },
        label: { show: true, position: 'top', formatter: '{c}%', fontSize: 10, color: '#64748b' },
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
