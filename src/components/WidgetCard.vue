<script setup lang="ts">
/**
 * WidgetCard — a consistent visual wrapper for all dashboard widgets.
 * Supports drag-and-drop reordering, corner-drag resizing, and info tooltip.
 */
import { ref, computed, onBeforeUnmount } from 'vue'
import { getSpan, setSpan, type WidgetSpan } from '@/lib/widgetLayout'

const props = defineProps<{
  title: string
  description?: string
  icon?: string
  widgetId: string
  tab: string
  isDragging?: boolean
  isDragOver?: boolean
  formula?: string
}>()

const emit = defineEmits<{
  (e: 'resize'): void
  (e: 'dragstart'): void
  (e: 'dragend'): void
  (e: 'dragover'): void
  (e: 'dragleave'): void
  (e: 'drop'): void
}>()

// ── Current committed span (reactive) ───────────────────────────────────
const currentSpan = computed(() => getSpan(props.tab, props.widgetId))

// ── Info tooltip ────────────────────────────────────────────────────────
const showInfo = ref(false)
let infoTimer: ReturnType<typeof setTimeout> | null = null

function onInfoEnter() {
  if (infoTimer) clearTimeout(infoTimer)
  infoTimer = setTimeout(() => { showInfo.value = true }, 200)
}
function onInfoLeave() {
  if (infoTimer) clearTimeout(infoTimer)
  infoTimer = setTimeout(() => { showInfo.value = false }, 150)
}

// ── Resize handle (drag bottom-right corner) ────────────────────────────
const resizing = ref(false)
const liveScale = ref(1) // live scale factor during drag
const dragSpanPreview = ref<WidgetSpan>(1) // template-safe reactive span
let startX = 0
let startWidth = 0
let dragSpan: WidgetSpan = 1

function onResizePointerDown(e: PointerEvent) {
  e.preventDefault()
  e.stopPropagation()
  resizing.value = true
  startX = e.clientX
  startWidth = (e.currentTarget as HTMLElement).closest('.widget-card')?.getBoundingClientRect().width ?? 300
  dragSpan = currentSpan.value
  dragSpanPreview.value = currentSpan.value
  liveScale.value = 1

  window.addEventListener('pointermove', onResizePointerMove)
  window.addEventListener('pointerup', onResizePointerUp)
}

function onResizePointerMove(e: PointerEvent) {
  if (!resizing.value) return
  const dx = e.clientX - startX

  // Live scale: how much the card stretches relative to start
  const scaleFactor = Math.max(0.5, Math.min(3.5, 1 + dx / startWidth))
  liveScale.value = scaleFactor

  // Determine target span from scale thresholds
  // span 1 = scale < 1.4, span 2 = 1.4–2.3, span 3 = > 2.3
  let targetSpan: WidgetSpan
  if (scaleFactor < 1.4) targetSpan = 1
  else if (scaleFactor < 2.3) targetSpan = 2
  else targetSpan = 3

  if (targetSpan !== dragSpan) {
    dragSpan = targetSpan
    dragSpanPreview.value = targetSpan
    // Commit span immediately so grid reflows, but keep live scale overlay
    setSpan(props.tab, props.widgetId, dragSpan)
    emit('resize')
  }
}

function onResizePointerUp() {
  resizing.value = false
  liveScale.value = 1
  window.removeEventListener('pointermove', onResizePointerMove)
  window.removeEventListener('pointerup', onResizePointerUp)
}

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onResizePointerMove)
  window.removeEventListener('pointerup', onResizePointerUp)
  if (infoTimer) clearTimeout(infoTimer)
})
</script>

<template>
  <div
    class="widget-card"
    :class="{
      'is-dragging': isDragging,
      'is-drag-over': isDragOver,
      'is-resizing': resizing,
      'span-preview-1': resizing && dragSpanPreview === 1,
      'span-preview-2': resizing && dragSpanPreview === 2,
      'span-preview-3': resizing && dragSpanPreview === 3,
    }"
    draggable="true"
    @dragstart="emit('dragstart')"
    @dragend="emit('dragend')"
    @dragover.prevent="emit('dragover')"
    @dragleave="emit('dragleave')"
    @drop.prevent="emit('drop')"
  >
    <div class="widget-header">
      <span v-if="icon" class="widget-icon">{{ icon }}</span>
      <div class="widget-titles">
        <h3 class="widget-title">{{ title }}</h3>
        <p v-if="description" class="widget-desc">{{ description }}</p>
      </div>
      <!-- Span indicator during resize -->
      <div v-if="resizing" class="span-badge">{{ dragSpanPreview }}×</div>
      <!-- Info button -->
      <div
        v-if="formula"
        class="info-btn-wrapper"
        @mouseenter="onInfoEnter"
        @mouseleave="onInfoLeave"
      >
        <button class="info-btn" :class="{ active: showInfo }" @click.stop>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="7" stroke="currentColor" stroke-width="1.5" />
            <path d="M8 7v5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
            <circle cx="8" cy="4.5" r="0.8" fill="currentColor" />
          </svg>
        </button>
        <Transition name="info-pop">
          <div v-if="showInfo" class="info-popover" @mouseenter="onInfoEnter" @mouseleave="onInfoLeave">
            <div class="info-popover-header">Как считается</div>
            <div class="info-popover-body">{{ formula }}</div>
          </div>
        </Transition>
      </div>
    </div>
    <div class="widget-body">
      <slot />
    </div>
    <!-- Resize handle -->
    <div
      class="resize-handle"
      @pointerdown="onResizePointerDown"
    >
      <svg width="10" height="10" viewBox="0 0 10 10">
        <path d="M9 1L1 9M9 5L5 9" stroke="currentColor" stroke-width="1.2" fill="none" />
      </svg>
    </div>
    <!-- Live scale overlay during drag -->
    <div v-if="resizing" class="resize-overlay" />
  </div>
</template>

<style scoped>
.widget-card {
  background: var(--color-surface, #fff);
  border: 1px solid var(--color-border, #e2e8f0);
  border-radius: 12px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  height: 100%;
  position: relative;
  transition: opacity 0.15s, box-shadow 0.15s, border-color 0.15s;
  cursor: grab;
}

.widget-card:active {
  cursor: grabbing;
}

.widget-card.is-dragging {
  opacity: 0.4;
}

.widget-card.is-drag-over {
  border-color: #6366f1;
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.2);
}

.widget-card.is-resizing {
  user-select: none;
  cursor: nwse-resize;
}

/* Preview states during resize — show target width via dashed outline */
.widget-card.span-preview-1 { box-shadow: 0 0 0 2px rgba(148, 163, 184, 0.4); }
.widget-card.span-preview-2 { box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.4); }
.widget-card.span-preview-3 { box-shadow: 0 0 0 2px rgba(34, 197, 94, 0.4); }

.widget-header {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px 8px;
  border-bottom: 1px solid var(--color-border-light, #f1f5f9);
}

.widget-icon {
  font-size: 1.5rem;
  line-height: 1;
  flex-shrink: 0;
}

.widget-titles {
  flex: 1;
  min-width: 0;
}

.widget-title {
  font-size: 0.95rem;
  font-weight: 600;
  margin: 0;
  color: var(--color-heading, #1e293b);
}

.widget-desc {
  font-size: 0.8rem;
  margin: 2px 0 0;
  color: var(--color-text-soft, #94a3b8);
}

.widget-body {
  flex: 1;
  padding: 12px 16px 16px;
  min-height: 0;
}

/* Span badge during resize */
.span-badge {
  flex-shrink: 0;
  background: #6366f1;
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 6px;
  line-height: 1.4;
}

/* Resize overlay — subtle gradient to indicate active dragging */
.resize-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(135deg, transparent 70%, rgba(99, 102, 241, 0.05));
  z-index: 1;
}

.resize-handle {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 18px;
  height: 18px;
  cursor: nwse-resize;
  display: flex;
  align-items: flex-end;
  justify-content: flex-end;
  padding: 2px;
  color: #cbd5e1;
  opacity: 0;
  transition: opacity 0.15s;
  z-index: 3;
}

.widget-card:hover .resize-handle,
.widget-card.is-resizing .resize-handle {
  opacity: 1;
  color: #94a3b8;
}

/* Info button (i) */
.info-btn-wrapper {
  position: relative;
  flex-shrink: 0;
  z-index: 4;
}

.info-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: #cbd5e1;
  cursor: help;
  padding: 0;
  opacity: 0;
  transform: scale(0.8);
  transition: opacity 0.2s ease, transform 0.2s ease, color 0.2s ease, background 0.2s ease;
}

.widget-card:hover .info-btn {
  opacity: 1;
  transform: scale(1);
}

.info-btn:hover,
.info-btn.active {
  background: #eef2ff;
  color: #6366f1;
}

/* Popover */
.info-popover {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  width: 320px;
  max-width: 90vw;
  background: #1e293b;
  color: #f1f5f9;
  border-radius: 10px;
  padding: 14px 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18), 0 2px 8px rgba(0, 0, 0, 0.1);
  z-index: 50;
  pointer-events: auto;
  cursor: default;
}

.info-popover::before {
  content: '';
  position: absolute;
  top: -5px;
  right: 6px;
  width: 10px;
  height: 10px;
  background: #1e293b;
  transform: rotate(45deg);
  border-radius: 2px;
}

.info-popover-header {
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #818cf8;
  margin-bottom: 8px;
}

.info-popover-body {
  font-size: 0.8rem;
  line-height: 1.55;
  color: #cbd5e1;
  white-space: pre-line;
  word-break: break-word;
}

/* Popover animation */
.info-pop-enter-active {
  transition: opacity 0.2s ease, transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.info-pop-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.info-pop-enter-from {
  opacity: 0;
  transform: translateY(-6px) scale(0.92);
}
.info-pop-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.96);
}
</style>
