<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { trendCumulativeTeamHours } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { trendsReport: report, calendar, hasDailyData } = storeToRefs(store)
const data = computed(() =>
  report.value ? trendCumulativeTeamHours(report.value, calendar.value) : null,
)

const { chartRef } = useECharts(() => {
  if (!data.value) return {}
  const d = data.value
  const hasRequired = d.required.length > 0

  const series: Record<string, unknown>[] = [
    {
      name: 'Фактические часы (burn-up)',
      type: 'line',
      data: d.hours,
      smooth: true,
      symbol: 'none',
      lineStyle: { width: 2, color: '#6366f1' },
      itemStyle: { color: '#6366f1' },
      areaStyle: {
        color: {
          type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(99,102,241,0.20)' },
            { offset: 1, color: 'rgba(99,102,241,0.01)' },
          ],
        },
      },
    },
  ]

  if (hasRequired) {
    series.push({
      name: 'План (произв. календарь)',
      type: 'line',
      data: d.required,
      symbol: 'none',
      lineStyle: { type: 'dashed', width: 2, color: '#ef4444' },
      itemStyle: { color: '#ef4444' },
    })
  }

  return {
    tooltip: {
      trigger: 'axis',
      formatter: (params: any) => {
        let s = params[0].axisValue + '<br/>'
        for (const p of params) {
          s += `${p.marker} ${p.seriesName}: <b>${Math.round(p.value)}</b> ч<br/>`
        }
        if (hasRequired && params.length >= 2) {
          const fact = params[0].value
          const req = params[1].value
          const delta = Math.round(fact - req)
          const pct = req > 0 ? Math.round((fact / req) * 100) : 0
          s += `<br/>Δ к плану: <b style="color:${delta >= 0 ? '#10b981' : '#ef4444'}">${delta > 0 ? '+' : ''}${delta} ч</b> (${pct}%)`
        }
        return s
      },
    },
    legend: {
      data: hasRequired ? ['Фактические часы (burn-up)', 'План (произв. календарь)'] : ['Фактические часы (burn-up)'],
      bottom: 0,
      textStyle: { fontSize: 11 },
    },
    grid: { left: '3%', right: '4%', bottom: '12%', top: '5%', containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: d.dates,
      axisLabel: { fontSize: 10, formatter: (v: string) => v.slice(5) },
    },
    yAxis: { type: 'value', name: 'Накопит. часы' },
    dataZoom: [{ type: 'inside' }, { type: 'slider', height: 18, bottom: '6%' }],
    series,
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
.chart-container { width: 100%; height: 340px; }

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
