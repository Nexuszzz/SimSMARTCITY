<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AppHeader from './components/AppHeader.vue'
import DetailPopup from './components/DetailPopup.vue'
import FooterControls from './components/FooterControls.vue'
import LeftPanel from './components/LeftPanel.vue'
import LoadingScreen from './components/LoadingScreen.vue'
import NodeSimulationOverlay from './components/NodeSimulationOverlay.vue'
import RightPanel from './components/RightPanel.vue'
import SceneViewport from './components/SceneViewport.vue'
import { loadDataBundle } from './modules/data/dataService'
import type { DemoMode, LoadedData, SelectedObjectInfo } from './modules/data/types'
import { createChartOptions } from './modules/ui/chartOptions'

interface SceneViewportApi {
  setMode: (mode: DemoMode) => void
  resetView: () => void
  focusObject: (objectId: string) => void
  focusNextZone: () => void
  focusZone: (zoneId: string) => void
}

const data = ref<LoadedData | null>(null)
const loadingVisible = ref(true)
const loadingProgress = ref(0)
const loadingCurrent = ref('Preparing data')
const activeMode = ref<DemoMode>('overview')
const selectedObject = ref<SelectedObjectInfo | null>(null)
const activeZoneId = ref<string | null>('command-core')
const sceneRef = ref<SceneViewportApi | null>(null)
const sceneClock = ref('21:14:00')
const weatherLabel = ref('13°C / Clear')

let clockTimer = 0

onMounted(async () => {
  data.value = await loadDataBundle()
  clockTimer = window.setInterval(() => {
    const [h, m, s] = sceneClock.value.split(':').map(Number)
    const next = new Date(2000, 0, 1, h, m, s + 4)
    sceneClock.value = next.toTimeString().slice(0, 8)
  }, 2400)
})

onBeforeUnmount(() => {
  window.clearInterval(clockTimer)
})

const chartOptions = computed(() => (data.value ? createChartOptions(data.value.stats) : null))
const dateLabel = computed(() => {
  const now = new Date()
  return `${now.getFullYear()}-${`${now.getMonth() + 1}`.padStart(2, '0')}-${`${now.getDate()}`.padStart(2, '0')}`
})
const modeLabel = computed(() => {
  return (
    {
      overview: 'Overview',
      roaming: 'Roaming',
      alarm: 'Alarm Simulation',
      'focus-zone': 'Focus Zone',
      'object-detail': 'Object Detail',
    }[activeMode.value] ?? 'Overview'
  )
})

function setMode(mode: DemoMode) {
  activeMode.value = mode
  sceneRef.value?.setMode(mode)
}

function resetView() {
  activeMode.value = 'overview'
  selectedObject.value = null
  sceneRef.value?.resetView()
}

function onFocusZone(zoneId?: string) {
  activeMode.value = 'focus-zone'
  if (zoneId) {
    activeZoneId.value = zoneId
    sceneRef.value?.focusZone(zoneId)
  } else {
    const zones = data.value?.zones ?? []
    if (zones.length) {
      const currentIndex = zones.findIndex((zone) => zone.id === activeZoneId.value)
      const nextZone = zones[(currentIndex + 1 + zones.length) % zones.length]
      activeZoneId.value = nextZone.id
    }
    sceneRef.value?.focusNextZone()
  }
}

function onObjectSelected(info: SelectedObjectInfo | null) {
  selectedObject.value = info
  if (info) {
    activeMode.value = 'object-detail'
    activeZoneId.value = info.zone
  }
}

function onSceneLoaded() {
  window.setTimeout(() => {
    loadingVisible.value = false
  }, 550)
}

function onLoadingProgress(percent: number, current: string) {
  loadingProgress.value = percent
  loadingCurrent.value = current
}
</script>

<template>
  <div class="app-shell">
    <LoadingScreen :visible="loadingVisible" :progress="loadingProgress" :current="loadingCurrent" />

    <AppHeader
      v-if="data"
      :city-name="data.stats.cityName"
      :mode-label="modeLabel"
      :time-label="sceneClock"
      :date-label="dateLabel"
      :weather-label="weatherLabel"
    />

    <main class="main-grid" v-if="data && chartOptions">
      <LeftPanel
        :stats="data.stats"
        :zones="data.zones"
        :active-zone-id="activeZoneId"
        :chart-options="{ districtSummary: chartOptions.districtSummary, sensorHealthTrend: chartOptions.sensorHealthTrend }"
        @focus-zone="onFocusZone"
      />

      <section class="viewport-shell panel-shell panel-tight">
        <SceneViewport
          ref="sceneRef"
          :data="data"
          :loading-done="!loadingVisible"
          :selected="selectedObject"
          @loading-progress="onLoadingProgress"
          @loaded="onSceneLoaded"
          @object-selected="onObjectSelected"
        />
        <NodeSimulationOverlay
          :devices="data.devices"
          :asset-map="data.assetMap"
          :selected="selectedObject"
          :network-health="data.stats.overview.network_health"
        />
        <DetailPopup :item="selectedObject" />
        <div class="scene-hud bottom-left">
          <span>Command Latency</span>
          <strong>{{ data.stats.overview.command_latency_ms }} ms</strong>
        </div>
        <div class="scene-hud bottom-right">
          <span>Coverage</span>
          <strong>{{ data.stats.overview.wsn_coverage }}%</strong>
        </div>
        <div class="viewport-overlay">
          <div class="scanlines" />
          <div class="radar-pulse" />
          <div class="edge-glow" />
        </div>
      </section>

      <RightPanel :alarms="data.alarms" :chart-options="chartOptions" />
    </main>

    <FooterControls
      v-if="data"
      :active-mode="activeMode"
      @overview="setMode('overview')"
      @roaming="setMode('roaming')"
      @alarm="setMode('alarm')"
      @focus-zone="onFocusZone()"
      @reset="resetView"
    />
  </div>
</template>

<style scoped lang="scss">
.app-shell {
  min-height: 100vh;
  padding: 14px 14px 18px;
}

.main-grid {
  display: grid;
  grid-template-columns: 340px minmax(0, 1fr) 360px;
  gap: 14px;
  height: calc(100vh - 172px);
  margin-top: 10px;
}

.viewport-shell {
  position: relative;
  overflow: hidden;
  min-height: 700px;
  border-radius: 10px;
  box-shadow: inset 0 0 0 1px rgba(98, 214, 255, 0.08), 0 0 60px rgba(6, 36, 54, 0.3);
}

.viewport-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.scanlines {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    to bottom,
    rgba(255, 255, 255, 0.01),
    rgba(255, 255, 255, 0.01) 2px,
    rgba(0, 0, 0, 0) 4px,
    rgba(0, 0, 0, 0) 8px
  );
  opacity: 0.18;
}

.radar-pulse {
  position: absolute;
  right: -100px;
  top: -100px;
  width: 280px;
  height: 280px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(71, 219, 255, 0.12), transparent 70%);
  animation: pulse 5s linear infinite;
}

.edge-glow {
  position: absolute;
  inset: 0;
  border: 1px solid rgba(68, 198, 255, 0.18);
  box-shadow: inset 0 0 40px rgba(23, 83, 116, 0.22);
}

.scene-hud {
  position: absolute;
  z-index: 12;
  padding: 10px 14px;
  border: 1px solid rgba(95, 200, 255, 0.16);
  background: linear-gradient(180deg, rgba(8, 19, 30, 0.86), rgba(5, 12, 20, 0.66));
  backdrop-filter: blur(8px);
}

.scene-hud span {
  display: block;
  color: rgba(205, 234, 247, 0.58);
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.scene-hud strong {
  display: block;
  margin-top: 4px;
  font-size: 16px;
}

.scene-hud.bottom-left {
  left: 16px;
  bottom: 16px;
}

.scene-hud.bottom-right {
  right: 16px;
  bottom: 16px;
}

@keyframes pulse {
  0% { transform: scale(0.9); opacity: 0.45; }
  50% { transform: scale(1); opacity: 0.8; }
  100% { transform: scale(1.08); opacity: 0.45; }
}

@media (max-width: 1400px) {
  .main-grid {
    grid-template-columns: 300px minmax(0, 1fr) 320px;
  }
}

@media (max-width: 1200px) {
  .main-grid {
    grid-template-columns: 1fr;
    height: auto;
  }

  .viewport-shell {
    min-height: 560px;
  }
}
</style>
