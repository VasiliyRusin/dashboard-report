/**
 * useECharts — lightweight Vue composable for ECharts.
 *
 * Usage:
 *   const { chartRef, option } = useECharts(() => ({ ...echartsOption }))
 *
 * The composable handles registration of required echarts modules,
 * reactive option updates, resize on container change, and dispose on unmount.
 */

import { onBeforeUnmount, onMounted, ref, watch, type Ref, shallowRef, onActivated } from 'vue'
import * as echarts from 'echarts/core'
import { BarChart, LineChart, PieChart, HeatmapChart, ScatterChart } from 'echarts/charts'
import {
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  DataZoomComponent,
  VisualMapComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { EChartsOption } from 'echarts'

echarts.use([
  BarChart,
  LineChart,
  PieChart,
  HeatmapChart,
  ScatterChart,
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  DataZoomComponent,
  VisualMapComponent,
  CanvasRenderer,
])

export function useECharts(
  optionGetter: () => Record<string, unknown>,
): {
  chartRef: Ref<HTMLElement | null>
  option: Ref<Record<string, unknown>>
} {
  const chartRef = ref<HTMLElement | null>(null)
  const option = ref<Record<string, unknown>>({})
  let chartInstance: echarts.ECharts | null = null
  let resizeObserver: ResizeObserver | null = null

  /** Inject confine:true into tooltip so it never overflows the chart */
  function withConfinedTooltip(opt: Record<string, unknown>): EChartsOption {
    if (opt.tooltip && typeof opt.tooltip === 'object') {
      ;(opt.tooltip as Record<string, unknown>).confine = true
    } else {
      opt.tooltip = { confine: true }
    }
    return opt as EChartsOption
  }

  function update() {
    option.value = optionGetter() || {}
    if (chartInstance) {
      chartInstance.setOption(withConfinedTooltip(option.value), { notMerge: false })
    }
  }

  function resize() {
    if (chartInstance && chartRef.value) {
      // Ensure the container has dimensions
      const w = chartRef.value.offsetWidth
      const h = chartRef.value.offsetHeight
      if (w > 0 && h > 0) {
        chartInstance.resize()
      }
    }
  }

  onMounted(() => {
    if (chartRef.value) {
      chartInstance = echarts.init(chartRef.value)
      chartInstance.setOption(withConfinedTooltip(optionGetter()))
      resizeObserver = new ResizeObserver(() => {
        chartInstance?.resize()
      })
      resizeObserver.observe(chartRef.value)
    }
  })

  // Listen for window resize (also triggered by tab switches via DashboardView)
  const onWinResize = () => resize()
  window.addEventListener('resize', onWinResize)

  // Watch reactive deps by calling getter after each tick
  watch(
    () => optionGetter(),
    () => update(),
    { deep: true },
  )

  onBeforeUnmount(() => {
    resizeObserver?.disconnect()
    window.removeEventListener('resize', onWinResize)
    chartInstance?.dispose()
    chartInstance = null
  })

  return { chartRef, option }
}
