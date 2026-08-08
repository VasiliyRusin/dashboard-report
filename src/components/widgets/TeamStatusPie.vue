<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { teamTicketsByStatus } from '@/lib/selectors'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { teamReport: report } = storeToRefs(store)
const data = computed(() => (report.value ? teamTicketsByStatus(report.value) : []))

const { chartRef, option } = useECharts(() => {
  if (!data.value.length) return {}
  return {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { type: 'scroll', orient: 'vertical', right: 10, top: 'middle', textStyle: { fontSize: 11 } },
    series: [
      {
        type: 'pie',
        radius: ['42%', '72%'],
        center: ['38%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
        data: data.value,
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
