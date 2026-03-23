<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { SceneController } from '../modules/scene/SceneController'
import type { DemoMode, LoadedData, SelectedObjectInfo } from '../modules/data/types'

interface HotspotLabelState {
  objectId: string
  label: string
  status: string
  x: number
  y: number
  visible: boolean
}

const props = defineProps<{
  data: LoadedData | null
  loadingDone: boolean
  selected: SelectedObjectInfo | null
}>()

const emit = defineEmits<{
  loadingProgress: [percent: number, current: string]
  loaded: []
  objectSelected: [info: SelectedObjectInfo | null]
}>()

const containerRef = ref<HTMLDivElement | null>(null)
const labelRef = ref<HTMLDivElement | null>(null)
const hotspotLabels = ref<HotspotLabelState[]>([])
const initError = ref('')
let controller: SceneController | null = null
let labelTimer = 0

async function init() {
  if (!props.data || !containerRef.value) return
  controller?.dispose()
  initError.value = ''
  try {
    controller = new SceneController({
      container: containerRef.value,
      data: props.data,
      onSelect: (info) => emit('objectSelected', info),
    })
    await controller.init((progress) => emit('loadingProgress', progress.percent, progress.current))
    emit('loaded')
    updateLabelPosition()
  } catch (error) {
    controller = null
    initError.value = 'WebGL tidak tersedia di browser/perangkat ini. Coba tutup tab 3D lain, aktifkan hardware acceleration, atau gunakan browser/GPU yang lebih kompatibel.'
    emit('loaded')
    console.error(error)
  }
}

function updateLabelPosition() {
  if (!controller) {
    return
  }

  hotspotLabels.value = controller.getHotspotScreenStates() as HotspotLabelState[]

  if (props.selected && labelRef.value) {
    const position = controller.getObjectScreenPosition(props.selected.objectId)
    if (!position || !position.visible) {
      labelRef.value.style.opacity = '0'
    } else {
      labelRef.value.style.opacity = '1'
      labelRef.value.style.transform = `translate(${position.x}px, ${position.y - 42}px)`
    }
  }
}

function setMode(mode: DemoMode) {
  if (!controller) return
  if (mode === 'overview') controller.playOverview()
  if (mode === 'roaming') controller.playRoaming()
  if (mode === 'alarm') controller.applyAlarmPreset()
  if (mode === 'focus-zone') controller.focusNextZone()
}

function resetView() {
  controller?.resetView()
}

defineExpose({
  setMode,
  resetView,
  focusObject: (objectId: string) => controller?.focusObject(objectId),
  focusNextZone: () => controller?.focusNextZone(),
  focusZone: (zoneId: string) => controller?.focusZone(zoneId),
})

watch(
  () => props.data,
  async (value) => {
    if (!value) return
    await nextTick()
    await init()
  },
  { immediate: true },
)

onMounted(() => {
  labelTimer = window.setInterval(updateLabelPosition, 90)
})

onBeforeUnmount(() => {
  window.clearInterval(labelTimer)
  controller?.dispose()
})

const labelStatusClass = computed(() => props.selected?.status ?? 'info')
</script>

<template>
  <div ref="containerRef" class="scene-viewport" />
  <div v-if="initError" class="scene-error panel-shell panel-tight">
    <div class="error-kicker">Render Error</div>
    <strong>3D scene gagal diinisialisasi</strong>
    <p>{{ initError }}</p>
  </div>
  <div v-for="label in hotspotLabels" :key="label.objectId" class="hotspot-pill" :class="[label.status, { active: selected?.objectId === label.objectId, hidden: !label.visible }]" :style="{ transform: `translate(${label.x}px, ${label.y}px)` }">
    <span class="dot" />
    {{ label.label }}
  </div>
  <div v-if="selected" ref="labelRef" class="object-label" :class="labelStatusClass">
    {{ selected.label }}
  </div>
</template>

<style scoped lang="scss">
.scene-viewport {
  position: absolute;
  inset: 0;
}

.scene-error {
  position: absolute;
  inset: 24px;
  z-index: 20;
  display: grid;
  place-content: center;
  max-width: 520px;
  margin: auto;
  text-align: center;
}

.error-kicker {
  margin-bottom: 8px;
  color: #ff8fa0;
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.scene-error strong {
  margin-bottom: 10px;
  font-size: 22px;
}

.scene-error p {
  margin: 0;
  color: rgba(210, 234, 247, 0.68);
  line-height: 1.5;
}

.hotspot-pill {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 9;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 7px 10px;
  border: 1px solid rgba(75, 214, 255, 0.42);
  background: linear-gradient(90deg, rgba(12, 45, 78, 0.95), rgba(8, 23, 38, 0.84));
  color: #f2fbff;
  font-size: 11px;
  letter-spacing: 0.05em;
  white-space: nowrap;
  pointer-events: none;
  transform: translate(-9999px, -9999px);
  transition: opacity 0.22s ease, box-shadow 0.22s ease;
}

.hotspot-pill.hidden {
  opacity: 0;
}

.hotspot-pill.active {
  box-shadow: 0 0 24px rgba(77, 215, 255, 0.28);
}

.hotspot-pill.normal {
  color: #effbff;
}

.hotspot-pill.warning {
  border-color: rgba(255, 196, 90, 0.7);
  color: #ffd98c;
}

.hotspot-pill.alarm {
  border-color: rgba(255, 86, 111, 0.72);
  color: #ffb7c1;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: currentColor;
  box-shadow: 0 0 12px currentColor;
}

.object-label {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 10;
  padding: 8px 10px;
  border: 1px solid rgba(102, 214, 255, 0.32);
  background: rgba(3, 13, 22, 0.86);
  color: #eaf7ff;
  font-size: 12px;
  letter-spacing: 0.04em;
  pointer-events: none;
  transform: translate(-9999px, -9999px);
  transition: opacity 0.2s ease;
}

.object-label.warning {
  border-color: rgba(255, 194, 76, 0.6);
}

.object-label.alarm {
  border-color: rgba(255, 77, 103, 0.7);
}
</style>
