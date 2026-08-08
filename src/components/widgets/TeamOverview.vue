<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'

const store = useReportStore()
const { meta, activeDevelopers: developers } = storeToRefs(store)

function fmtHours(h: number): string {
  return Math.round(h).toLocaleString('ru-RU')
}
</script>

<template>
  <div class="overview-grid" v-if="meta">
    <div class="stat-card">
      <div class="stat-icon">👥</div>
      <div class="stat-value">{{ meta.totalDevelopers }}</div>
      <div class="stat-label">Разработчиков</div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">🎫</div>
      <div class="stat-value">{{ meta.totalTickets }}</div>
      <div class="stat-label">Тикетов</div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">⏰</div>
      <div class="stat-value">{{ fmtHours(meta.totalHours) }} ч</div>
      <div class="stat-label">Всего часов</div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">📊</div>
      <div class="stat-value">
        {{ meta.totalDevelopers ? fmtHours(meta.totalHours / meta.totalDevelopers) + ' ч' : '—' }}
      </div>
      <div class="stat-label">Среднее на человека</div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">📅</div>
      <div class="stat-value stat-date">{{ meta.dateStart ?? '—' }}</div>
      <div class="stat-label">Дата начала</div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">🏁</div>
      <div class="stat-value stat-date">{{ meta.dateEnd ?? '—' }}</div>
      <div class="stat-label">Дата окончания</div>
    </div>
  </div>
</template>

<style scoped>
.overview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}
.stat-card {
  background: var(--color-surface-soft, #f8fafc);
  border: 1px solid var(--color-border-light, #e2e8f0);
  border-radius: 10px;
  padding: 16px 12px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.stat-icon { font-size: 1.5rem; }
.stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--color-heading, #1e293b);
  line-height: 1.2;
}
.stat-date { font-size: 0.85rem; font-weight: 600; }
.stat-label {
  font-size: 0.78rem;
  color: var(--color-text-soft, #94a3b8);
}
</style>
