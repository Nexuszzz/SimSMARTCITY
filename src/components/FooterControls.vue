<script setup lang="ts">
import type { DemoMode } from '../modules/data/types'

defineProps<{
  activeMode: DemoMode
}>()

const emit = defineEmits<{
  overview: []
  roaming: []
  alarm: []
  focusZone: []
  reset: []
}>()
</script>

<template>
  <footer class="footer-wrap">
    <div class="footer-controls panel-shell panel-tight">
      <button :class="{ active: activeMode === 'overview' }" @click="emit('overview')">Overview</button>
      <button :class="{ active: activeMode === 'roaming' }" @click="emit('roaming')">Roaming</button>
      <button :class="{ active: activeMode === 'alarm' }" @click="emit('alarm')">Alarm Mode</button>
      <button :class="{ active: activeMode === 'focus-zone' }" @click="emit('focusZone')">Focus Zone</button>
      <button @click="emit('reset')">Reset View</button>
    </div>
  </footer>
</template>

<style scoped lang="scss">
.footer-wrap {
  display: flex;
  justify-content: center;
  margin-top: 14px;
}

.footer-controls {
  display: flex;
  gap: 12px;
  justify-content: center;
  width: min(760px, 90vw);
  padding: 12px 20px;
  clip-path: polygon(4% 0, 96% 0, 100% 50%, 96% 100%, 4% 100%, 0 50%);
}

button {
  padding: 12px 18px;
  border: 1px solid rgba(101, 219, 255, 0.16);
  background: linear-gradient(180deg, rgba(13, 24, 37, 0.96), rgba(7, 17, 26, 0.72));
  color: #e9f8ff;
  cursor: pointer;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

button.active {
  border-color: rgba(89, 228, 255, 0.45);
  box-shadow: inset 0 0 0 1px rgba(89, 228, 255, 0.18), 0 0 24px rgba(44, 181, 255, 0.15);
  background: linear-gradient(180deg, rgba(17, 58, 87, 0.98), rgba(9, 30, 49, 0.84));
}
</style>
