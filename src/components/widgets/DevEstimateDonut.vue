<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import { useECharts } from '@/composables/useECharts'

const store = useReportStore()
const { selectedDeveloper } = storeToRefs(store)

const data = computed(() => {
  if (!selectedDeveloper.value) return null
  const dev = selectedDeveloper.value
  const withBoth = dev.tickets.filter((t) => t.storyPoints > 0 && t.totalSpent > 0)
  if (withBoth.length === 0) return null

  const totalSP = withBoth.reduce((s, t) => s + t.storyPoints, 0)
  const totalHours = withBoth.reduce((s, t) => s + t.totalSpent, 0)
  let over = 0, under = 0, onTrack = 0
  for (const t of withBoth) {
    const ratio = t.totalSpent / t.storyPoints
    if (ratio > 1.15) over++
    else if (ratio < 0.85) under++
    else onTrack++
  }
  return {
    totalSP: Math.round(totalSP),
    totalHours: Math.round(totalHours),
    ratio: Math.round((totalHours / totalSP) * 100) / 100,
    over, under, onTrack, total: withBoth.length,
  }
})

const { chartRef, option } = useECharts(() => {
  if (!data.value) return {}
  const d = data.value
  return {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0, textStyle: { fontSize: 11 } },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['50%', '42%'],
        itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        emphasis: { label: { show: true, fontSize: 13, fontWeight: 'bold' } },
        data: [
          { name: `Точно (±15%) — ${d.onTrack}`, value: d.onTrack, itemStyle: { color: '#10b981' } },
          { name: `Перерасход (>1.15x) — ${d.over}`, value: d.over, itemStyle: { color: '#ef4444' } },
          { name: `Недооценка (<0.85x) — ${d.under}`, value: d.under, itemStyle: { color: '#f59e0b' } },
        ],
      },
    ],
    graphic: [
      {
        type: 'text',
        left: 'center',
        top: '38%',
        style: {
          text: `${d.ratio}x`,
          fontSize: 28,
          fontWeight: 'bold',
          fill: d.ratio > 1.15 ? '#ef4444' : d.ratio < 0.85 ? '#f59e0b' : '#10b981',
          textAlign: 'center',
        },
      },
      {
        type: 'text',
        left: 'center',
        top: '50%',
        style: {
          text: `${d.totalHours}ч / ${d.totalSP}SP`,
          fontSize: 12,
          fill: '#94a3b8',
          textAlign: 'center',
        },
      },
    ],
  }
})
</script>

<template>
  <div ref="chartRef" class="chart-container" v-if="data" />
  <div class="no-data" v-else>Нет данных с SP и часами</div>
</template>

<style scoped>
.chart-container { width: 100%; height: 280px; }
.no-data { text-align: center; padding: 60px 0; color: #94a3b8; font-size: 0.9rem; }
</style>
