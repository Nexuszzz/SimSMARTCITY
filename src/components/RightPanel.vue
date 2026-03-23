<script setup lang="ts">
import type { EChartsCoreOption } from 'echarts/core'
import ChartCard from './ChartCard.vue'
import type { AlarmRecord } from '../modules/data/types'

defineProps<{
  alarms: AlarmRecord[]
  chartOptions: {
    deviceStatus: EChartsCoreOption
    airQualityTrend: EChartsCoreOption
    gatewayConnectivity: EChartsCoreOption
  }
}>()
</script>

<template>
  <aside class="panel-column right-panel">
    <ChartCard title="Grid Status" subtitle="Operational split across the compact district" :option="chartOptions.deviceStatus" :height="180" />
    <ChartCard title="Air Quality Drift" subtitle="Simulated AQI change across the showcase timeline" :option="chartOptions.airQualityTrend" :height="180" />

    <section class="panel-shell panel-tight monitor-shell">
      <div class="section-title">Vision Monitor</div>
      <div class="monitor-screen">
        <div class="monitor-icon">⌁</div>
        <strong>Camera feed in demo standby</strong>
        <p>Smart city visual analytics would stream here in a live deployment.</p>
      </div>
    </section>

    <section class="panel-shell panel-tight alarm-shell">
      <div class="section-title">Alarm Queue</div>
      <header>
        <h3>Alarm Queue</h3>
        <p>Local command-center playback only</p>
      </header>
      <article v-for="alarm in alarms" :key="alarm.id" class="alarm-card" :class="alarm.severity">
        <div>
          <strong>{{ alarm.title }}</strong>
          <p>{{ alarm.description }}</p>
        </div>
        <span>{{ alarm.timestamp }}</span>
      </article>
    </section>
    <ChartCard title="WSN Backhaul" subtitle="Gateway stability and mesh confidence" :option="chartOptions.gatewayConnectivity" :height="180" />
  </aside>
</template>

<style scoped lang="scss">
.section-title {
  margin: -14px -14px 12px;
  padding: 11px 14px;
  border-bottom: 1px solid rgba(72, 214, 255, 0.18);
  background: linear-gradient(90deg, rgba(20, 116, 199, 0.28), rgba(8, 20, 33, 0.4) 70%);
  color: #eef9ff;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.monitor-shell {
  overflow: hidden;
}

.monitor-screen {
  display: grid;
  place-items: center;
  min-height: 190px;
  border: 1px solid rgba(77, 170, 255, 0.14);
  background:
    radial-gradient(circle at center, rgba(19, 72, 105, 0.22), transparent 50%),
    linear-gradient(180deg, rgba(4, 12, 20, 0.96), rgba(8, 18, 28, 0.82));
  text-align: center;
}

.monitor-icon {
  margin-bottom: 8px;
  color: #63dcff;
  font-size: 38px;
  line-height: 1;
}

.monitor-screen strong {
  display: block;
  margin-bottom: 6px;
}

.monitor-screen p {
  max-width: 220px;
  margin: 0;
  color: rgba(210, 234, 247, 0.58);
  font-size: 12px;
}

.alarm-shell h3 {
  margin: 0 0 4px;
}

.alarm-shell p {
  margin: 0 0 14px;
  color: rgba(210, 234, 247, 0.58);
}

.alarm-card {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
  padding: 12px;
  border-left: 3px solid rgba(255, 255, 255, 0.18);
  background: linear-gradient(90deg, rgba(9, 18, 29, 0.92), rgba(8, 16, 24, 0.56));
}

.alarm-card.warning {
  border-color: #ffc24d;
}

.alarm-card.alarm {
  border-color: #ff4d67;
}

.alarm-card strong {
  display: block;
  margin-bottom: 4px;
}

.alarm-card p {
  margin: 0;
  font-size: 12px;
  color: rgba(210, 234, 247, 0.62);
}

.alarm-card span {
  color: rgba(210, 234, 247, 0.56);
  font-size: 12px;
}
</style>
