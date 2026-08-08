<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { devDebugBreakdown } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { selectedDeveloper } = storeToRefs(store)
const data = computed(() =>
  selectedDeveloper.value ? devDebugBreakdown(selectedDeveloper.value) : null,
)

const { chartRef } = useECharts(() => {
  if (!data.value) return {}
  const d = data.value
  return {
    tooltip: {
      trigger: 'item',
      formatter: (p: any) => `${p.name}: <b>${p.value}</b> ч (${p.percent}%)`,
    },
    legend: { bottom: 0, textStyle: { fontSize: 11 } },
    series: [
      {
        type: 'pie',
        radius: ['42%', '70%'],
        center: ['50%', '42%'],
        itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        emphasis: { label: { show: true, fontSize: 13, fontWeight: 'bold' } },
        data: [
          { name: `Фичи — ${d.featureHours}ч`, value: d.featureHours, itemStyle: { color: '#6366f1' } },
          { name: `Дебаг/Баги — ${d.debugHours}ч`, value: d.debugHours, itemStyle: { color: '#ef4444' } },
          { name: `Тест — ${d.testHours}ч`, value: d.testHours, itemStyle: { color: '#f59e0b' } },
          { name: `Прочее — ${d.otherHours}ч`, value: d.otherHours, itemStyle: { color: '#94a3b8' } },
        ],
      },
    ],
    graphic: [
      {
        type: 'text', left: 'center', top: '36%',
        style: {
          text: `${d.debugPct}%`,
          fontSize: 28, fontWeight: 'bold',
          fill: d.debugPct > 30 ? '#ef4444' : d.debugPct > 15 ? '#f59e0b' : '#10b981',
          textAlign: 'center',
        },
      },
      {
        type: 'text', left: 'center', top: '50%',
        style: {
          text: 'на дебаг',
          fontSize: 12, fill: '#94a3b8', textAlign: 'center',
        },
      },
    ],
  }
})
</script>

<template>
  <div ref="chartRef" class="chart-container" v-if="data" />
  <div class="no-data" v-else>Нет данных</div>
</template>

<style scoped>
.chart-container { width: 100%; height: 280px; }
.no-data { text-align: center; padding: 60px 0; color: #94a3b8; font-size: 0.9rem; }
</style>
