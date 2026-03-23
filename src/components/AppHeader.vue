<script setup lang="ts">
defineProps<{
  cityName: string
  modeLabel: string
  timeLabel: string
  dateLabel: string
  weatherLabel: string
}>()
</script>

<template>
  <header class="app-header">
    <div class="top-note">
      <span class="dot" />
      Smart city digital twin / IoT WSN / browser-only showcase
    </div>

    <div class="title-shell panel-shell">
      <div class="title-accent left" />
      <div class="title-main">
        <div class="eyebrow">NeoSphere command platform</div>
        <h1>{{ cityName }}</h1>
        <p>Smart city digital twin service layer</p>
      </div>
      <div class="title-accent right" />
    </div>

    <div class="status-strip">
      <div class="status-card compact">
        <span>Mode</span>
        <strong>{{ modeLabel }}</strong>
      </div>
      <div class="status-card compact">
        <span>Time</span>
        <strong>{{ timeLabel }}</strong>
      </div>
      <div class="status-card compact">
        <span>Date</span>
        <strong>{{ dateLabel }}</strong>
      </div>
      <div class="status-card compact">
        <span>Weather</span>
        <strong>{{ weatherLabel }}</strong>
      </div>
    </div>
  </header>
</template>

<style scoped lang="scss">
.app-header {
  display: grid;
  grid-template-columns: 1fr minmax(420px, 820px) 1fr;
  align-items: center;
  gap: 18px;
}

.top-note {
  display: flex;
  align-items: center;
  gap: 10px;
  color: rgba(206, 233, 250, 0.78);
  font-size: 12px;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #4dd7ff;
  box-shadow: 0 0 14px #4dd7ff;
}

.title-shell {
  position: relative;
  overflow: hidden;
  padding: 10px 22px 12px;
  text-align: center;
  clip-path: polygon(3% 0, 97% 0, 100% 50%, 97% 100%, 3% 100%, 0 50%);
}

.title-main {
  position: relative;
  z-index: 1;
}

.title-accent {
  position: absolute;
  top: 8px;
  width: 90px;
  height: 16px;
  background: linear-gradient(90deg, transparent, rgba(72, 215, 255, 0.42), transparent);
}

.title-accent.left {
  left: 18px;
}

.title-accent.right {
  right: 18px;
}

.eyebrow {
  color: #66d6ff;
  font-size: 11px;
  letter-spacing: 0.24em;
  text-transform: uppercase;
}

h1 {
  margin: 2px 0 4px;
  font-size: 38px;
  letter-spacing: 0.04em;
}

p {
  margin: 0;
  color: rgba(215, 237, 255, 0.66);
  font-size: 13px;
}

.status-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(88px, 1fr));
  gap: 8px;
}

.status-card {
  padding: 10px 12px;
  border: 1px solid rgba(102, 214, 255, 0.14);
  background: rgba(8, 16, 24, 0.6);
  text-align: center;
}

.status-card span {
  display: block;
  margin-bottom: 6px;
  color: rgba(210, 234, 247, 0.55);
  font-size: 12px;
}

.status-card strong {
  color: #eef8ff;
  font-size: 15px;
}

@media (max-width: 1280px) {
  .app-header {
    grid-template-columns: 1fr;
  }

  .status-strip {
    width: 100%;
    grid-template-columns: repeat(4, 1fr);
  }
}

@media (max-width: 860px) {
  .status-strip {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
