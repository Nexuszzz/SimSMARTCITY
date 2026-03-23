<script setup lang="ts">
defineProps<{
  visible: boolean
  progress: number
  current: string
}>()
</script>

<template>
  <transition name="fade">
    <div v-if="visible" class="loading-screen">
      <div class="loading-panel">
        <div class="eyebrow">Single Asset Smart City Showcase</div>
        <h1>Loading Compact District Twin</h1>
        <p>Mounting one curated city asset, then layering IoT and WSN intelligence on top.</p>
        <div class="progress-shell">
          <div class="progress-bar" :style="{ width: `${progress}%` }" />
        </div>
        <div class="progress-meta">
          <span>{{ progress }}%</span>
          <span>{{ current || 'Preparing scene' }}</span>
        </div>
      </div>
    </div>
  </transition>
</template>

<style scoped lang="scss">
.loading-screen {
  position: fixed;
  inset: 0;
  z-index: 30;
  display: grid;
  place-items: center;
  background:
    radial-gradient(circle at top, rgba(46, 205, 255, 0.18), transparent 35%),
    linear-gradient(135deg, rgba(5, 13, 22, 0.98), rgba(5, 12, 16, 0.96));
  backdrop-filter: blur(10px);
}

.loading-panel {
  width: min(560px, 88vw);
  padding: 32px;
  border: 1px solid rgba(101, 219, 255, 0.18);
  background: rgba(4, 14, 24, 0.84);
  box-shadow: 0 0 60px rgba(26, 170, 255, 0.18);
}

.eyebrow {
  margin-bottom: 12px;
  color: #66d6ff;
  font-size: 12px;
  letter-spacing: 0.24em;
  text-transform: uppercase;
}

h1 {
  margin: 0 0 8px;
  font-size: 30px;
}

p {
  margin: 0 0 22px;
  color: rgba(214, 241, 255, 0.7);
}

.progress-shell {
  overflow: hidden;
  height: 12px;
  border: 1px solid rgba(90, 171, 214, 0.28);
  background: rgba(8, 20, 31, 0.8);
}

.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #45d7ff, #6bf8bc);
  box-shadow: 0 0 26px rgba(72, 216, 255, 0.45);
  transition: width 0.25s ease;
}

.progress-meta {
  display: flex;
  justify-content: space-between;
  margin-top: 12px;
  color: rgba(214, 241, 255, 0.8);
  font-size: 13px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.4s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
