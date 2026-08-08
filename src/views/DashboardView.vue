<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useReportStore } from '@/stores/report'
import FileUpload from '@/components/FileUpload.vue'
import WidgetCard from '@/components/WidgetCard.vue'
import { getWidgetsByLevel, type WidgetDefinition } from '@/lib/widgetRegistry'
import { getSpan, getOrder, resetLayout, layouts as _layouts } from '@/lib/widgetLayout'

const store = useReportStore()
const { report, hasReport, loading, selectedDeveloper, developers, activeDevelopers, meta, trendsDeveloperId, excludedDevs } = storeToRefs(store)

const teamWidgets = getWidgetsByLevel('team')
const overviewWidgets = getWidgetsByLevel('overview')
const devWidgets = getWidgetsByLevel('developer')
const trendWidgets = getWidgetsByLevel('trends')

// Tab state
const activeTab = ref<'team' | 'developer' | 'trends' | 'settings'>('team')

function switchTab(tab: 'team' | 'developer' | 'trends' | 'settings') {
  activeTab.value = tab
  nextTick(() => {
    window.dispatchEvent(new Event('resize'))
  })
}

function getWidgetComponent(w: WidgetDefinition) {
  return w.component
}

// ── Layout helpers ──────────────────────────────────────────────────────

function orderedWidgets(tab: string, widgets: WidgetDefinition[]): WidgetDefinition[] {
  // Touch reactive layouts for Vue dependency tracking
  void _layouts.value[tab]?.order
  const ids = widgets.map((w) => w.id)
  const ordered = getOrder(tab, ids)
  const byId = new Map(widgets.map((w) => [w.id, w]))
  const result: WidgetDefinition[] = []
  for (const id of ordered) {
    const w = byId.get(id)
    if (w) result.push(w)
  }
  return result
}

function spanClass(tab: string, widgetId: string): string {
  // Touch reactive layouts so Vue re-runs this on change
  void _layouts.value[tab]?.spans?.[widgetId]
  const span = getSpan(tab, widgetId)
  return `span-${span}`
}

function onResize() {
  nextTick(() => window.dispatchEvent(new Event('resize')))
}

function doReset(tab: string) {
  resetLayout(tab)
  onResize()
}

// Reactive computed for ordered widget lists
const orderedTeam = computed(() => orderedWidgets('team', [...overviewWidgets, ...teamWidgets]))
const orderedTrends = computed(() => orderedWidgets('trends', trendWidgets))
const orderedDev = computed(() => orderedWidgets('developer', devWidgets))

// ── Drag & Drop ─────────────────────────────────────────────────────────
const dragSourceId = ref<string | null>(null)
const dragOverId = ref<string | null>(null)

function onDragStart(id: string) {
  dragSourceId.value = id
}

function onDragEnd() {
  dragSourceId.value = null
  dragOverId.value = null
}

function onDragOver(id: string) {
  if (dragSourceId.value && dragSourceId.value !== id) {
    dragOverId.value = id
  }
}

function onDragLeave(id: string) {
  if (dragOverId.value === id) {
    dragOverId.value = null
  }
}

function onDrop(tab: string, targetId: string) {
  if (!dragSourceId.value || dragSourceId.value === targetId) {
    dragSourceId.value = null
    dragOverId.value = null
    return
  }

  const widgets = tab === 'team' ? orderedTeam.value : tab === 'trends' ? orderedTrends.value : orderedDev.value
  const ids = widgets.map((w) => w.id)
  const fromIdx = ids.indexOf(dragSourceId.value)
  const toIdx = ids.indexOf(targetId)
  if (fromIdx < 0 || toIdx < 0) return

  // Reorder: remove from old position, insert at new
  ids.splice(fromIdx, 1)
  ids.splice(toIdx, 0, dragSourceId.value)

  // Save new order
  if (!(window as any).__widgetLayouts) (window as any).__widgetLayouts = {}
  // Use moveWidget twice to ensure order is saved
  // Actually just save order directly via the layout module
  saveOrder(tab, ids)

  dragSourceId.value = null
  dragOverId.value = null
  onResize()
}

function saveOrder(tab: string, ids: string[]) {
  if (!_layouts.value[tab]) {
    _layouts.value[tab] = { spans: {}, order: [] }
  }
  _layouts.value[tab].order = ids
  _layouts.value = { ..._layouts.value }
}
</script>

<template>
  <div class="dashboard">
    <!-- Loading / Empty / Content -->
    <div v-if="loading" class="loading-state">
      <div class="spinner" />
      <p>Загрузка и парсинг файла…</p>
    </div>

    <template v-else-if="hasReport && report">
      <!-- File info bar -->
      <div class="file-bar">
        <div class="file-info">
          <span class="file-icon">📄</span>
          <span class="file-name">{{ meta?.fileName }}</span>
          <span v-if="meta?.dateStart && meta?.dateEnd" class="file-range">
            {{ meta.dateStart }} → {{ meta.dateEnd }}
          </span>
        </div>
        <div class="file-actions">
          <button class="btn-reset subtle" @click="doReset(activeTab)" title="Сбросить расположение">
            ⟲ Сброс
          </button>
          <button class="btn-reset" @click="store.clear()">↻ Новый файл</button>
        </div>
      </div>

      <!-- Tabs -->
      <div class="tabs">
        <button
          :class="['tab', { active: activeTab === 'team' }]"
          @click="switchTab('team')"
        >
          📊 Команда
        </button>
        <button
          :class="['tab', { active: activeTab === 'trends' }]"
          @click="switchTab('trends')"
        >
          📈 Тренды
        </button>
        <button
          :class="['tab', { active: activeTab === 'developer' }]"
          @click="switchTab('developer')"
        >
          👤 Разработчик
        </button>
        <button
          :class="['tab', 'tab-settings', { active: activeTab === 'settings' }]"
          @click="switchTab('settings')"
        >
          ⚙️ Настройки
        </button>
      </div>

      <!-- Team tab -->
      <div v-show="activeTab === 'team'" class="widget-grid">
        <div
          v-for="(w, i) in orderedTeam"
          :key="w.id"
          :class="['widget-cell', spanClass('team', w.id)]"
        >
          <WidgetCard
            :title="w.title"
            :description="w.description"
            :icon="w.icon"
            :formula="w.formula"
            :tab="'team'"
            :widget-id="w.id"
            :is-dragging="dragSourceId === w.id"
            :is-drag-over="dragOverId === w.id"
            @resize="onResize"
            @dragstart="onDragStart(w.id)"
            @dragend="onDragEnd"
            @dragover="onDragOver(w.id)"
            @dragleave="onDragLeave(w.id)"
            @drop="onDrop('team', w.id)"
          >
            <component :is="getWidgetComponent(w)" />
          </WidgetCard>
        </div>
      </div>

      <!-- Trends tab -->
      <div v-show="activeTab === 'trends'" class="trends-panel">
        <!-- Trends filter: team or specific developer -->
        <div class="dev-selector">
          <label class="dev-label">Фильтр:</label>
          <select
            class="dev-select"
            :value="trendsDeveloperId ?? ''"
            @change="(e) => store.selectTrendsDeveloper((e.target as HTMLSelectElement).value || null)"
          >
            <option value="">👥 Вся команда</option>
            <option
              v-for="d in activeDevelopers"
              :key="d.id"
              :value="d.id"
            >
              👤 {{ d.name }} ({{ Math.round(d.stats.totalHours) }} ч)
            </option>
          </select>
        </div>

        <div class="widget-grid">
        <div
          v-for="(w, i) in orderedTrends"
          :key="w.id"
          :class="['widget-cell', spanClass('trends', w.id)]"
        >
          <WidgetCard
            :title="w.title"
            :description="w.description"
            :icon="w.icon"
            :formula="w.formula"
            :tab="'trends'"
            :widget-id="w.id"
            :is-dragging="dragSourceId === w.id"
            :is-drag-over="dragOverId === w.id"
            @resize="onResize"
            @dragstart="onDragStart(w.id)"
            @dragend="onDragEnd"
            @dragover="onDragOver(w.id)"
            @dragleave="onDragLeave(w.id)"
            @drop="onDrop('trends', w.id)"
          >
            <component :is="getWidgetComponent(w)" />
          </WidgetCard>
        </div>
        </div>
      </div>

      <!-- Developer tab -->
      <div v-show="activeTab === 'developer'" class="dev-panel">
        <!-- Developer selector -->
        <div class="dev-selector">
          <label class="dev-label">Выбрать разработчика:</label>
          <select
            class="dev-select"
            :value="selectedDeveloper?.id ?? ''"
            @change="(e) => store.selectDeveloper((e.target as HTMLSelectElement).value)"
          >
            <option
              v-for="d in activeDevelopers"
              :key="d.id"
              :value="d.id"
            >
              {{ d.name }} ({{ Math.round(d.stats.totalHours) }} ч)
            </option>
          </select>
        </div>

        <div v-if="selectedDeveloper" class="widget-grid">
          <div
            v-for="(w, i) in orderedDev"
            :key="w.id"
            :class="['widget-cell', spanClass('developer', w.id)]"
          >
            <WidgetCard
              :title="w.title"
              :description="w.description"
              :icon="w.icon"
            :formula="w.formula"
              :tab="'developer'"
              :widget-id="w.id"
              :is-dragging="dragSourceId === w.id"
              :is-drag-over="dragOverId === w.id"
              @resize="onResize"
              @dragstart="onDragStart(w.id)"
              @dragend="onDragEnd"
              @dragover="onDragOver(w.id)"
              @dragleave="onDragLeave(w.id)"
              @drop="onDrop('developer', w.id)"
            >
              <component :is="getWidgetComponent(w)" />
            </WidgetCard>
          </div>
        </div>
      </div>

      <!-- Settings tab -->
      <div v-show="activeTab === 'settings'" class="settings-panel">
        <div class="settings-layout">
          <!-- Vertical sub-tabs -->
          <div class="settings-sidebar">
            <button class="settings-subtab active">Команда</button>
          </div>

          <!-- Settings content -->
          <div class="settings-content">
            <div class="settings-section">
              <h2 class="settings-title">Настройки команды</h2>
              <p class="settings-desc">
                Отметьте разработчиков, которые учитываются в виджетах «Команда» и «Тренды».
                Сняты с учёта не появятся в графиках и их часы не будут влиять на итоги.
              </p>

              <div v-if="developers.length === 0" class="settings-empty">
                Сначала загрузите файл отчёта.
              </div>

              <div v-else class="dev-checklist">
                <div class="checklist-header">
                  <span class="checklist-col-name">Разработчик</span>
                  <span class="checklist-col-hours">Часы</span>
                  <span class="checklist-col-status">Учитывается</span>
                </div>
                <label
                  v-for="d in developers"
                  :key="d.id"
                  class="checklist-row"
                  :class="{ excluded: excludedDevs.has(d.id) }"
                >
                  <span class="checklist-name">{{ d.name }}</span>
                  <span class="checklist-hours">{{ Math.round(d.stats.totalHours) }} ч</span>
                  <input
                    type="checkbox"
                    class="checklist-toggle"
                    :checked="!excludedDevs.has(d.id)"
                    @change="store.toggleDevExcluded(d.id)"
                  />
                </label>
              </div>

              <div class="settings-summary">
                Всего: {{ developers.length }} ·
                Учитывается: {{ developers.length - excludedDevs.size }} ·
                Исключено: {{ excludedDevs.size }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- Upload screen -->
    <div v-else class="upload-screen">
      <div class="upload-header">
        <h1>Frontend Report Dashboard</h1>
        <p class="subtitle">
          Загрузите .xlsx файл с отчётом по часам — получите интерактивные графики
        </p>
      </div>
      <FileUpload />
      <div class="upload-hints">
        <div class="hint">
          <span class="hint-icon">📊</span>
          <span>24 виджета: графики, тренды, оценки</span>
        </div>
        <div class="hint">
          <span class="hint-icon">🔀</span>
          <span>Drag & Drop и resize виджетов</span>
        </div>
        <div class="hint">
          <span class="hint-icon">🎯</span>
          <span>Apache ECharts под капотом</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dashboard {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px 24px 48px;
}

/* Upload screen */
.upload-screen {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32px;
  padding-top: 5vh;
}
.upload-header { text-align: center; }
.upload-header h1 {
  font-size: 2rem;
  font-weight: 800;
  color: #1e293b;
  margin: 0;
}
.subtitle {
  color: #64748b;
  margin: 8px 0 0;
  font-size: 1.05rem;
}
.upload-hints {
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
  justify-content: center;
}
.hint {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #64748b;
  font-size: 0.9rem;
}
.hint-icon { font-size: 1.2rem; }

/* File bar */
.file-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px 16px;
  margin-bottom: 16px;
}
.file-info {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
  color: #475569;
}
.file-name { font-weight: 600; }
.file-range { color: #94a3b8; }
.file-actions { display: flex; gap: 8px; }
.btn-reset {
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  border-radius: 8px;
  padding: 6px 14px;
  cursor: pointer;
  font-size: 0.85rem;
  color: #475569;
  transition: all 0.15s;
}
.btn-reset:hover { background: #eef2ff; border-color: #c7d2fe; }
.btn-reset.subtle { font-size: 0.8rem; padding: 6px 10px; color: #94a3b8; }

/* Tabs */
.tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 20px;
  border-bottom: 2px solid #e2e8f0;
}
.tab {
  padding: 10px 20px;
  border: none;
  background: none;
  cursor: pointer;
  font-size: 0.95rem;
  color: #64748b;
  border-bottom: 2px solid transparent;
  margin-bottom: -2px;
  transition: all 0.15s;
}
.tab.active {
  color: #6366f1;
  border-bottom-color: #6366f1;
  font-weight: 600;
}

/* Widget grid — 3-column max */
.widget-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
.widget-cell {
  min-width: 0;
  grid-column: span 1;
}
.widget-cell.span-2 { grid-column: span 2; }
.widget-cell.span-3 { grid-column: span 3; }

/* Responsive */
@media (max-width: 1200px) {
  .widget-grid { grid-template-columns: repeat(2, 1fr); }
  .widget-cell.span-3 { grid-column: span 2; }
}
@media (max-width: 760px) {
  .widget-grid { grid-template-columns: 1fr; }
  .widget-cell.span-2,
  .widget-cell.span-3 { grid-column: span 1; }
}

/* Developer selector */
.dev-selector {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}
.dev-label {
  font-size: 0.9rem;
  color: #475569;
  font-weight: 600;
}
.dev-select {
  flex: 1;
  max-width: 400px;
  padding: 8px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 0.9rem;
  cursor: pointer;
  background: #fff;
}

/* Loading */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px;
  gap: 16px;
  color: #64748b;
}
.spinner {
  width: 36px;
  height: 36px;
  border: 3px solid #e2e8f0;
  border-top-color: #6366f1;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 640px) {
  .upload-hints {
    flex-direction: column;
    align-items: center;
  }
}

/* Settings tab */
.tab-settings {
  margin-left: auto;
}

.settings-panel {
  padding: 4px 0;
}

.settings-layout {
  display: flex;
  gap: 24px;
  min-height: 400px;
}

.settings-sidebar {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 180px;
  flex-shrink: 0;
  border-right: 1px solid #e2e8f0;
  padding-right: 16px;
}

.settings-subtab {
  display: block;
  text-align: left;
  border: none;
  background: transparent;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 500;
  color: #64748b;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.settings-subtab:hover {
  background: #f1f5f9;
}

.settings-subtab.active {
  background: #eef2ff;
  color: #4f46e5;
  font-weight: 600;
}

.settings-content {
  flex: 1;
  min-width: 0;
}

.settings-title {
  font-size: 1.15rem;
  font-weight: 700;
  margin: 0 0 8px;
  color: #1e293b;
}

.settings-desc {
  font-size: 0.85rem;
  color: #64748b;
  line-height: 1.5;
  margin: 0 0 24px;
}

.settings-empty {
  color: #94a3b8;
  font-size: 0.9rem;
  padding: 40px 0;
  text-align: center;
}

/* Developer checklist */
.dev-checklist {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  overflow: hidden;
}

.checklist-header {
  display: grid;
  grid-template-columns: 1fr 100px 90px;
  gap: 12px;
  padding: 10px 16px;
  background: #f8fafc;
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #64748b;
}

.checklist-row {
  display: grid;
  grid-template-columns: 1fr 100px 90px;
  gap: 12px;
  align-items: center;
  padding: 10px 16px;
  border-top: 1px solid #f1f5f9;
  cursor: pointer;
  transition: background 0.1s;
}

.checklist-row:hover {
  background: #f8fafc;
}

.checklist-row.excluded {
  opacity: 0.5;
}

.checklist-row.excluded .checklist-name {
  text-decoration: line-through;
}

.checklist-name {
  font-size: 0.88rem;
  font-weight: 500;
  color: #334155;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.checklist-hours {
  font-size: 0.82rem;
  color: #64748b;
  font-variant-numeric: tabular-nums;
}

.checklist-toggle {
  width: 18px;
  height: 18px;
  accent-color: #6366f1;
  cursor: pointer;
}

.settings-summary {
  margin-top: 16px;
  font-size: 0.83rem;
  color: #64748b;
}
</style>
