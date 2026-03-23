<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { init, use, type ECharts, type EChartsCoreOption } from 'echarts/core'
import { PieChart, LineChart, BarChart } from 'echarts/charts'
import { TooltipComponent, GridComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

use([PieChart, LineChart, BarChart, TooltipComponent, GridComponent, LegendComponent, CanvasRenderer])

const props = defineProps<{
  title: string
  subtitle: string
  option: EChartsCoreOption
  height?: number
}>()

const chartEl = ref<HTMLDivElement | null>(null)
let chart: ECharts | null = null

function render() {
  if (!chartEl.value) return
  chart ??= init(chartEl.value, undefined, { renderer: 'canvas' })
  chart.setOption(props.option)
}

function resizeChart() {
  if (!chart) return
  chart.resize()
}

onMounted(() => {
  render()
  window.addEventListener('resize', resizeChart)
})

watch(() => props.option, render, { deep: true })

onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeChart)
  chart?.dispose()
})
</script>

<template>
  <section class="chart-card panel-shell panel-tight">
    <header class="card-header">
      <div class="card-kicker">telemetry panel</div>
      <h3>{{ title }}</h3>
      <p>{{ subtitle }}</p>
    </header>
    <div ref="chartEl" class="chart-canvas" :style="{ height: `${height ?? 180}px` }" />
  </section>
</template>

<style scoped lang="scss">
.card-header {
  position: relative;
  margin-bottom: 10px;
  padding-bottom: 12px;
}

.card-header::after {
  content: '';
  position: absolute;
  left: 0;
  right: 28%;
  bottom: 0;
  height: 1px;
  background: linear-gradient(90deg, rgba(74, 214, 255, 0.65), transparent);
}

.card-kicker {
  margin-bottom: 4px;
  color: rgba(111, 221, 255, 0.8);
  font-size: 10px;
  letter-spacing: 0.22em;
  text-transform: uppercase;
}

h3 {
  margin: 0 0 4px;
  font-size: 16px;
}

p {
  margin: 0 0 12px;
  color: rgba(211, 231, 244, 0.62);
  font-size: 12px;
}

.chart-canvas {
  width: 100%;
}
</style>
