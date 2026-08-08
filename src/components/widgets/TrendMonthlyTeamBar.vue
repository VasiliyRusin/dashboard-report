<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { trendMonthlyTeamHours } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { trendsReport: report, calendar, hasDailyData } = storeToRefs(store)
const data = computed(() =>
  report.value ? trendMonthlyTeamHours(report.value, calendar.value) : null,
)

const { chartRef } = useECharts(() => {
  if (!data.value) return {}
  const d = data.value
  const hasRequired = d.required.some((h: number) => h > 0)
  const series: Record<string, unknown>[] = [
    {
      name: 'Фактические часы',
      type: 'bar',
      data: d.hours,
      barWidth: '45%',
      itemStyle: {
        color: {
          type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: '#6366f1' },
            { offset: 1, color: '#a5b4fc' },
          ],
        },
        borderRadius: [8, 8, 0, 0],
      },
      label: { show: true, position: 'top', formatter: '{c} ч', fontSize: 11, color: '#64748b' },
    },
  ]

  if (hasRequired) {
    series.push({
      name: 'Требуется (произв. календарь)',
      type: 'line',
      data: d.required,
      symbol: 'diamond',
      symbolSize: 8,
      lineStyle: { type: 'dashed', color: '#ef4444', width: 2 },
      itemStyle: { color: '#ef4444' },
      label: {
        show: true,
        position: 'bottom',
        formatter: '{c}',
        fontSize: 10,
        color: '#ef4444',
      },
    })
  }

  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' },
      formatter: (params: any) => {
        let s = params[0].axisValue + '<br/>'
        for (const p of params) {
          s += `${p.marker} ${p.seriesName}: <b>${p.value}</b> ч<br/>`
        }
        if (hasRequired && params.length >= 2) {
          const fact = params[0].value
          const req = params[1].value
          const pct = req > 0 ? Math.round((fact / req) * 100) : 0
          s += `<br/>Утилизация: <b>${pct}%</b>`
        }
        return s
      },
    },
    legend: {
      data: hasRequired ? ['Фактические часы', 'Требуется (произв. календарь)'] : ['Фактические часы'],
      bottom: 0,
      textStyle: { fontSize: 11 },
    },
    grid: { left: '3%', right: '4%', bottom: '12%', top: '8%', containLabel: true },
    xAxis: { type: 'category', data: d.months, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', name: 'Часы' },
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
.chart-container { width: 100%; height: 360px; }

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
