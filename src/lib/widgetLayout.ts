/**
 * Widget layout management — sizes (1-3 cols) and ordering.
 * Layout is persisted in localStorage per tab.
 */

import { ref, watch } from 'vue'

export type WidgetSpan = 1 | 2 | 3

export interface WidgetLayout {
  /** widget id → column span */
  spans: Record<string, WidgetSpan>
  /** ordered widget ids */
  order: string[]
}

const STORAGE_KEY = 'dashboard-widget-layout'

function loadLayouts(): Record<string, WidgetLayout> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore
  }
  return {}
}

function saveLayouts(layouts: Record<string, WidgetLayout>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(layouts))
  } catch {
    // ignore
  }
}

const layouts = ref<Record<string, WidgetLayout>>(loadLayouts())

export { layouts }

watch(
  layouts,
  (v) => saveLayouts(v),
  { deep: true },
)

/** Default span for a widget based on its id */
function defaultSpan(id: string): WidgetSpan {
  const wideIds = [
    'trend-weekly-hours', 'trend-monthly-dev', 'trend-weekday-heatmap',
    'trend-estimate-scatter', 'trend-estimate-accuracy', 'trend-required-vs-tracked',
    'dev-all-tickets',
  ]
  return wideIds.includes(id) ? 2 : 1
}

/** Get span for a widget in a tab */
export function getSpan(tab: string, widgetId: string): WidgetSpan {
  const layout = layouts.value[tab]
  if (layout?.spans?.[widgetId]) return layout.spans[widgetId]
  return defaultSpan(widgetId)
}

/** Set span for a widget in a tab */
export function setSpan(tab: string, widgetId: string, span: WidgetSpan) {
  if (!layouts.value[tab]) {
    layouts.value[tab] = { spans: {}, order: [] }
  }
  layouts.value[tab].spans[widgetId] = span
  // Trigger reactivity
  layouts.value = { ...layouts.value }
}

/** Get ordered widget ids for a tab (falls back to original order) */
export function getOrder(tab: string, originalIds: string[]): string[] {
  const layout = layouts.value[tab]
  if (layout?.order && layout.order.length === originalIds.length) {
    // Ensure all ids are present (in case widgets were added)
    const has = new Set(layout.order)
    const missing = originalIds.filter((id) => !has.has(id))
    if (missing.length === 0) return layout.order
  }
  return originalIds
}

/** Move a widget up or down in order */
export function moveWidget(tab: string, widgetId: string, direction: 'up' | 'down', originalIds: string[]) {
  const order = getOrder(tab, originalIds)
  const idx = order.indexOf(widgetId)
  if (idx < 0) return
  const swapWith = direction === 'up' ? idx - 1 : idx + 1
  if (swapWith < 0 || swapWith >= order.length) return
  ;[order[idx]!, order[swapWith]!] = [order[swapWith]!, order[idx]!]
  if (!layouts.value[tab]) {
    layouts.value[tab] = { spans: {}, order: [] }
  }
  layouts.value[tab].order = order
  layouts.value = { ...layouts.value }
}

/** Reset layout for a tab */
export function resetLayout(tab: string) {
  delete layouts.value[tab]
  layouts.value = { ...layouts.value }
}
