<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'

const store = useReportStore()
const { selectedDeveloper } = storeToRefs(store)

function fmt(h: number): string {
  return Math.round(h).toLocaleString('ru-RU')
}
</script>

<template>
  <div class="dev-stats" v-if="selectedDeveloper">
    <div class="dev-stat-card">
      <div class="dev-stat-value">{{ selectedDeveloper.stats.totalTickets }}</div>
      <div class="dev-stat-label">Тикетов</div>
    </div>
    <div class="dev-stat-card">
      <div class="dev-stat-value">{{ fmt(selectedDeveloper.stats.totalHours) }} ч</div>
      <div class="dev-stat-label">Всего часов</div>
    </div>
    <div class="dev-stat-card">
      <div class="dev-stat-value">{{ selectedDeveloper.stats.totalStoryPoints }}</div>
      <div class="dev-stat-label">Story Points</div>
    </div>
    <div class="dev-stat-card">
      <div class="dev-stat-value">{{ selectedDeveloper.stats.activeDays }}</div>
      <div class="dev-stat-label">Активных дней</div>
    </div>
    <div class="dev-stat-card">
      <div class="dev-stat-value">{{ fmt(selectedDeveloper.stats.avgHoursPerTicket) }} ч</div>
      <div class="dev-stat-label">Ср. на тикет</div>
    </div>
    <div class="dev-stat-card">
      <div class="dev-stat-value">{{ fmt(selectedDeveloper.stats.avgHoursPerDay) }} ч</div>
      <div class="dev-stat-label">Ср. в день</div>
    </div>
  </div>
</template>

<style scoped>
.dev-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 10px;
}
.dev-stat-card {
  background: var(--color-surface-soft, #f8fafc);
  border: 1px solid var(--color-border-light, #e2e8f0);
  border-radius: 10px;
  padding: 14px 10px;
  text-align: center;
}
.dev-stat-value {
  font-size: 1.35rem;
  font-weight: 700;
  color: var(--color-heading, #1e293b);
}
.dev-stat-label {
  font-size: 0.75rem;
  color: var(--color-text-soft, #94a3b8);
  margin-top: 2px;
}
</style>
