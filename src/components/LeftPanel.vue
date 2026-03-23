<script setup lang="ts">
import type { EChartsCoreOption } from 'echarts/core'
import ChartCard from './ChartCard.vue'
import type { StatsResponse, ZoneRecord } from '../modules/data/types'

defineProps<{
  stats: StatsResponse
  zones: ZoneRecord[]
  activeZoneId: string | null
  chartOptions: {
    districtSummary: EChartsCoreOption
    sensorHealthTrend: EChartsCoreOption
  }
}>()

const emit = defineEmits<{
  focusZone: [zoneId: string]
}>()
</script>

<template>
  <aside class="panel-column left-panel">
    <section class="panel-shell section-panel summary-section">
      <div class="section-title">Device Planning</div>
      <div class="summary-grid">
        <div>
          <span>Device Grid</span>
          <strong>{{ stats.overview.active_devices }}</strong>
        </div>
        <div>
          <span>WSN Coverage</span>
          <strong>{{ stats.overview.wsn_coverage }}%</strong>
        </div>
        <div>
          <span>Online</span>
          <strong>{{ stats.overview.online_devices }}</strong>
        </div>
        <div>
          <span>Latency</span>
          <strong>{{ stats.overview.command_latency_ms }} ms</strong>
        </div>
        <div>
          <span>Efficiency</span>
          <strong>{{ stats.overview.energy_efficiency }}%</strong>
        </div>
        <div>
          <span>Warnings</span>
          <strong>{{ stats.overview.warning_devices }}</strong>
        </div>
      </div>
    </section>

    <ChartCard
      title="District Health Index"
      subtitle="Operational readiness across the compact smart-city layers"
      :option="chartOptions.districtSummary"
      :height="210"
    />

    <ChartCard
      title="Sensor Integrity Curve"
      subtitle="Simulated WSN stability over the recent command window"
      :option="chartOptions.sensorHealthTrend"
      :height="190"
    />

    <section class="panel-shell panel-list section-panel">
      <div class="section-title">Zone Routing</div>
      <header>
        <h3>District Zones</h3>
        <p>Tap a zone to reframe the single-city diorama around a smart-system story.</p>
      </header>
      <button
        v-for="zone in zones"
        :key="zone.id"
        class="zone-card"
        :class="{ active: activeZoneId === zone.id }"
        @click="emit('focusZone', zone.id)"
      >
        <span class="zone-dot" :style="{ backgroundColor: zone.accent }" />
        <div>
          <strong>{{ zone.label }}</strong>
          <p>{{ zone.description }}</p>
        </div>
      </button>
    </section>
  </aside>
</template>

<style scoped lang="scss">
.section-panel {
  position: relative;
  overflow: hidden;
  padding: 12px;
}

.section-title {
  margin: -12px -12px 14px;
  padding: 11px 14px;
  border-bottom: 1px solid rgba(72, 214, 255, 0.18);
  background: linear-gradient(90deg, rgba(20, 116, 199, 0.28), rgba(8, 20, 33, 0.4) 70%);
  color: #eef9ff;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.summary-grid div {
  padding: 12px 10px;
  border: 1px solid rgba(87, 171, 214, 0.16);
  background: linear-gradient(180deg, rgba(11, 21, 32, 0.86), rgba(8, 15, 25, 0.72));
  box-shadow: inset 0 0 0 1px rgba(85, 175, 214, 0.05);
}

.summary-grid span {
  display: block;
  margin-bottom: 8px;
  color: rgba(210, 234, 247, 0.58);
  font-size: 12px;
}

.summary-grid strong {
  font-size: 21px;
}

.panel-list header h3 {
  margin: 0 0 6px;
}

.panel-list header p {
  margin: 0 0 14px;
  color: rgba(210, 234, 247, 0.62);
}

.zone-card {
  display: flex;
  gap: 12px;
  width: 100%;
  margin-bottom: 10px;
  padding: 12px 12px 12px 10px;
  border: 1px solid rgba(87, 171, 214, 0.12);
  background: linear-gradient(90deg, rgba(9, 19, 29, 0.92), rgba(8, 16, 24, 0.56));
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.zone-card.active {
  border-color: rgba(98, 214, 255, 0.38);
  box-shadow: inset 0 0 0 1px rgba(98, 214, 255, 0.15), 0 0 22px rgba(34, 120, 255, 0.12);
}

.zone-card strong {
  display: block;
  margin-bottom: 4px;
}

.zone-card p {
  margin: 0;
  color: rgba(210, 234, 247, 0.58);
  font-size: 12px;
  line-height: 1.45;
}

.zone-dot {
  width: 10px;
  height: 10px;
  margin-top: 6px;
  border-radius: 999px;
  box-shadow: 0 0 16px currentColor;
}
</style>
