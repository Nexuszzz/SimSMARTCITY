<script setup lang="ts">
import { computed } from 'vue'
import type { DeviceRecord, SceneAssetMapItem, SelectedObjectInfo } from '../modules/data/types'

const props = defineProps<{
  devices: DeviceRecord[]
  assetMap: SceneAssetMapItem[]
  selected: SelectedObjectInfo | null
  networkHealth: number
}>()

interface OverlayNode {
  id: string
  label: string
  shortLabel: string
  status: string
  x: number
  y: number
  isGateway: boolean
}

interface PositionedNode extends OverlayNode {
  anchorX: number
  anchorY: number
}

const deviceMap = computed(() => new Map(props.devices.map((device) => [device.object_id, device])))

const nodes = computed<OverlayNode[]>(() => {
  return props.assetMap
    .filter((item) => item.placement_role === 'hotspot')
    .map((item) => {
      const device = deviceMap.value.get(item.object_id)
      const normalized = item.normalized_position ?? [0.5, 0.5, 0.5]
      return {
        id: item.object_id,
        label: item.label,
        shortLabel: item.label.length > 18 ? `${item.label.slice(0, 18)}...` : item.label,
        status: device?.status ?? 'normal',
        x: 6 + normalized[0] * 88,
        y: 12 + normalized[1] * 56,
        isGateway: item.object_id === 'gateway_core',
      }
    })
    .sort((a, b) => Number(b.isGateway) - Number(a.isGateway) || a.x - b.x)
})

const gatewayNode = computed(() => nodes.value.find((node) => node.isGateway) ?? null)

function buildColumn(nodes: OverlayNode[], side: 'left' | 'right'): PositionedNode[] {
  const count = nodes.length
  const startY = count <= 2 ? 28 : 20
  const gap = count <= 2 ? 18 : 14
  const anchorX = side === 'left' ? 23 : 77

  return nodes
    .sort((a, b) => a.y - b.y)
    .map((node, index) => ({
      ...node,
      anchorX,
      anchorY: startY + index * gap,
    }))
}

const distributedNodes = computed(() => {
  const edgeNodes = nodes.value.filter((node) => !node.isGateway).sort((a, b) => a.x - b.x)
  const splitIndex = Math.ceil(edgeNodes.length / 2)
  const left = buildColumn(edgeNodes.slice(0, splitIndex), 'left')
  const right = buildColumn(edgeNodes.slice(splitIndex), 'right')
  return { left, right }
})

const links = computed(() => {
  if (!gatewayNode.value) return []
  return [...distributedNodes.value.left, ...distributedNodes.value.right].map((node) => ({
    id: `${node.id}-link`,
    x1: node.anchorX,
    y1: node.anchorY,
    x2: 50,
    y2: 35,
    emphasized: props.selected?.objectId === node.id || props.selected?.objectId === gatewayNode.value?.id,
    status: node.status,
  }))
})

const stats = computed(() => {
  const warningCount = props.devices.filter((device) => device.status === 'warning').length
  const alarmCount = props.devices.filter((device) => device.status === 'alarm').length
  return {
    online: props.devices.filter((device) => device.status === 'normal').length,
    warning: warningCount,
    alarm: alarmCount,
    links: links.value.length,
  }
})
</script>

<template>
  <section class="node-overlay panel-shell">
    <header class="overlay-header">
      <div>
        <div class="eyebrow">Live WSN Node Simulation</div>
        <h3>Compact District Mesh</h3>
      </div>
      <div class="overlay-stats">
        <div>
          <span>Links</span>
          <strong>{{ stats.links }}</strong>
        </div>
        <div>
          <span>Stable</span>
          <strong>{{ networkHealth }}%</strong>
        </div>
        <div>
          <span>Alarm</span>
          <strong>{{ stats.alarm }}</strong>
        </div>
      </div>
    </header>

    <div class="topology-board">
      <svg class="link-layer" viewBox="0 0 100 70" preserveAspectRatio="none">
        <line
          v-for="link in links"
          :key="link.id"
          :x1="link.x1"
          :y1="link.y1"
          :x2="link.x2"
          :y2="link.y2"
          :class="['graph-link', link.status, { emphasized: link.emphasized }]"
        />
        <circle v-for="link in links" :key="`${link.id}-dot`" :cx="link.x1" :cy="link.y1" r="1.15" :class="['graph-node', link.status]" />
        <circle cx="50" cy="35" r="1.6" class="graph-node gateway" />
      </svg>

      <div class="node-column left">
        <div
          v-for="node in distributedNodes.left"
          :key="node.id"
          class="node-card"
          :class="[node.status, { active: selected?.objectId === node.id }]"
        >
          <span class="node-dot" />
          <span class="node-label">{{ node.shortLabel }}</span>
        </div>
      </div>

      <div class="gateway-stack">
        <div class="gateway-orbit orbit-a" />
        <div class="gateway-orbit orbit-b" />
        <div class="gateway-core" :class="{ active: selected?.objectId === gatewayNode?.id }">
          <span class="node-dot gateway" />
          <span>{{ gatewayNode?.label }}</span>
        </div>
      </div>

      <div class="node-column right">
        <div
          v-for="node in distributedNodes.right"
          :key="node.id"
          class="node-card"
          :class="[node.status, { active: selected?.objectId === node.id }]"
        >
          <span class="node-dot" />
          <span class="node-label">{{ node.shortLabel }}</span>
        </div>
      </div>
    </div>

    <footer class="overlay-footer">
      <span><i class="normal" /> Stable {{ stats.online }}</span>
      <span><i class="warning" /> Warning {{ stats.warning }}</span>
      <span><i class="alarm" /> Alarm {{ stats.alarm }}</span>
    </footer>
  </section>
</template>

<style scoped lang="scss">
.node-overlay {
  position: absolute;
  top: 14px;
  left: 50%;
  z-index: 12;
  width: min(700px, calc(100% - 80px));
  padding: 12px 16px 12px;
  transform: translateX(-50%);
  pointer-events: none;
  overflow: hidden;
  background: linear-gradient(180deg, rgba(7, 21, 34, 0.92), rgba(6, 14, 23, 0.74));
}

.overlay-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 10px;
}

.eyebrow {
  margin-bottom: 4px;
  color: rgba(104, 220, 255, 0.78);
  font-size: 10px;
  letter-spacing: 0.22em;
  text-transform: uppercase;
}

h3 {
  margin: 0;
  font-size: 18px;
}

.overlay-stats {
  display: flex;
  gap: 16px;
}

.overlay-stats div {
  min-width: 64px;
  text-align: center;
}

.overlay-stats span,
.overlay-footer {
  color: rgba(208, 232, 245, 0.58);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.overlay-stats strong {
  display: block;
  margin-top: 3px;
  color: #f1fbff;
  font-size: 15px;
}

.topology-board {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 180px minmax(0, 1fr);
  gap: 16px;
  align-items: center;
  min-height: 128px;
  padding: 12px 0;
  border-top: 1px solid rgba(80, 175, 214, 0.14);
  border-bottom: 1px solid rgba(80, 175, 214, 0.12);
  background:
    radial-gradient(circle at center, rgba(39, 144, 191, 0.12), transparent 55%),
    linear-gradient(180deg, rgba(10, 20, 30, 0.22), rgba(6, 14, 23, 0));
}

.link-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.graph-link {
  stroke: rgba(94, 209, 255, 0.24);
  stroke-width: 0.25;
  stroke-dasharray: 1.1 1.6;
}

.graph-link.warning {
  stroke: rgba(255, 196, 90, 0.35);
}

.graph-link.alarm {
  stroke: rgba(255, 86, 111, 0.38);
}

.graph-link.emphasized {
  stroke-width: 0.38;
  opacity: 1;
}

.graph-node {
  fill: #dff8ff;
  filter: drop-shadow(0 0 4px rgba(79, 222, 255, 0.6));
}

.graph-node.warning {
  fill: #ffd079;
}

.graph-node.alarm {
  fill: #ff90a0;
}

.graph-node.gateway {
  fill: #7cf7ca;
  filter: drop-shadow(0 0 6px rgba(124, 247, 202, 0.85));
}

.node-column {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.node-column.right {
  align-items: flex-end;
}

.gateway-stack {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  min-height: 110px;
}

.gateway-orbit {
  position: absolute;
  left: 50%;
  top: 50%;
  border-radius: 999px;
  border: 1px solid rgba(75, 214, 255, 0.18);
  transform: translate(-50%, -50%);
}

.orbit-a {
  width: 110px;
  height: 44px;
}

.orbit-b {
  width: 74px;
  height: 28px;
}

.gateway-core,
.node-card {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 32px;
  padding: 6px 10px;
  border: 1px solid rgba(89, 207, 255, 0.34);
  background: linear-gradient(90deg, rgba(10, 30, 46, 0.96), rgba(8, 16, 24, 0.88));
  box-shadow: 0 0 18px rgba(23, 115, 173, 0.1);
}

.gateway-core {
  position: relative;
  z-index: 2;
  border-color: rgba(121, 248, 194, 0.45);
  box-shadow: 0 0 22px rgba(80, 255, 199, 0.12);
}

.node-card {
  max-width: 100%;
}

.node-card.active,
.gateway-core.active {
  box-shadow: 0 0 24px rgba(82, 226, 255, 0.22);
}

.node-card.warning {
  border-color: rgba(255, 196, 90, 0.58);
}

.node-card.alarm {
  border-color: rgba(255, 86, 111, 0.62);
}

.node-dot {
  width: 8px;
  height: 8px;
  flex: 0 0 8px;
  border-radius: 999px;
  background: #eafaff;
  box-shadow: 0 0 10px currentColor;
}

.node-dot.gateway {
  background: #7cf7ca;
}

.node-card.warning .node-dot {
  background: #ffd079;
}

.node-card.alarm .node-dot {
  background: #ff8fa0;
}

.node-label,
.gateway-core span:last-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #eefaff;
  font-size: 11px;
}

.overlay-footer {
  display: flex;
  gap: 18px;
  margin-top: 10px;
}

.overlay-footer span {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.overlay-footer i {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  display: inline-block;
}

.overlay-footer i.normal {
  background: #4dd7ff;
}

.overlay-footer i.warning {
  background: #ffc45a;
}

.overlay-footer i.alarm {
  background: #ff566f;
}

@media (max-width: 1320px) {
  .node-overlay {
    width: min(620px, calc(100% - 60px));
  }

  .topology-board {
    grid-template-columns: minmax(0, 1fr) 160px minmax(0, 1fr);
  }
}

@media (max-width: 1100px) {
  .node-overlay {
    width: calc(100% - 32px);
  }

  .overlay-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .topology-board {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .gateway-stack {
    order: -1;
  }

  .node-column.right {
    align-items: flex-start;
  }
}
</style>
