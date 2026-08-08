<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { trendFeatureBugCapacity } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { trendsReport: report } = storeToRefs(store)
const data = computed(() =>
  report.value ? trendFeatureBugCapacity(report.value) : null,
)

const { chartRef } = useECharts(() => {
  if (!data.value) return {}
  const d = data.value
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' },
      formatter: (params: any) => {
        let s = params[0].axisValue + '<br/>'
        for (const p of params) {
          if (p.seriesName === 'Дебаг, %') {
            s += `${p.marker} ${p.seriesName}: <b>${p.value}%</b><br/>`
          } else if (p.seriesName === 'Фичи' || p.seriesName === 'Баги' || p.seriesName === 'Тест') {
            s += `${p.marker} ${p.seriesName}: <b>${p.value}</b> шт<br/>`
          } else {
            s += `${p.marker} ${p.seriesName}: <b>${p.value}</b> ч<br/>`
          }
        }
        return s
      },
    },
    legend: {
      data: ['Фичи', 'Баги', 'Тест', 'Часы на дебаг', 'Часы на фичи', 'Дебаг, %'],
      bottom: 0,
      textStyle: { fontSize: 10 },
    },
    grid: { left: '3%', right: '6%', bottom: '16%', top: '8%', containLabel: true },
    xAxis: { type: 'category', data: d.months, axisLabel: { fontSize: 11 } },
    yAxis: [
      { type: 'value', name: 'Кол-во / Часы', position: 'left' },
      { type: 'value', name: '%', position: 'right', max: 100, axisLabel: { formatter: '{value}%' } },
    ],
    series: [
      { name: 'Фичи', type: 'bar', data: d.features, itemStyle: { color: '#6366f1', borderRadius: [4, 4, 0, 0] } },
      { name: 'Баги', type: 'bar', data: d.bugs, itemStyle: { color: '#ef4444', borderRadius: [4, 4, 0, 0] } },
      { name: 'Тест', type: 'bar', data: d.test, itemStyle: { color: '#f59e0b', borderRadius: [4, 4, 0, 0] } },
      { name: 'Часы на дебаг', type: 'line', data: d.debugHours, symbol: 'circle', symbolSize: 6, lineStyle: { color: '#dc2626', width: 2 }, itemStyle: { color: '#dc2626' } },
      { name: 'Часы на фичи', type: 'line', data: d.featureHours, symbol: 'diamond', symbolSize: 6, lineStyle: { color: '#10b981', width: 2 }, itemStyle: { color: '#10b981' } },
      { name: 'Дебаг, %', type: 'line', yAxisIndex: 1, data: d.debugPct, symbol: 'triangle', symbolSize: 7, lineStyle: { type: 'dashed', color: '#8b5cf6', width: 2 }, itemStyle: { color: '#8b5cf6' } },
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
