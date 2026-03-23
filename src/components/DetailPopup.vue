<script setup lang="ts">
import { computed } from 'vue'
import type { SelectedObjectInfo } from '../modules/data/types'

const props = defineProps<{
  item: SelectedObjectInfo | null
}>()

const metrics = computed(() => Object.entries(props.item?.metrics ?? {}))
</script>

<template>
  <transition name="fade-up">
    <aside v-if="item" class="detail-popup panel-shell panel-tight">
      <div class="eyebrow">Object detail</div>
      <h3>{{ item.label }}</h3>
      <ul>
        <li><span>Type</span><strong>{{ item.type }}</strong></li>
        <li><span>Status</span><strong>{{ item.status }}</strong></li>
        <li><span>Zone</span><strong>{{ item.zone }}</strong></li>
      </ul>
      <div class="metrics">
        <div v-for="entry in metrics" :key="entry[0]">
          <span>{{ entry[0] }}</span>
          <strong>{{ entry[1] }}</strong>
        </div>
      </div>
      <p>{{ item.notes }}</p>
    </aside>
  </transition>
</template>

<style scoped lang="scss">
.detail-popup {
  position: absolute;
  right: 24px;
  bottom: 116px;
  z-index: 15;
  width: min(360px, calc(100vw - 40px));
  border-image: linear-gradient(135deg, rgba(77, 217, 255, 0.45), rgba(30, 72, 125, 0.2)) 1;
}

.eyebrow {
  color: #66d6ff;
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

h3 {
  margin: 10px 0 14px;
  font-size: 24px;
}

ul {
  padding: 0;
  margin: 0 0 14px;
  list-style: none;
}

li {
  display: flex;
  justify-content: space-between;
  padding: 6px 0;
  border-bottom: 1px solid rgba(97, 171, 214, 0.08);
}

li span,
.metrics span,
p {
  color: rgba(210, 234, 247, 0.64);
}

.metrics {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-bottom: 14px;
}

.metrics div {
  padding: 10px;
  border: 1px solid rgba(86, 170, 214, 0.12);
  background: linear-gradient(180deg, rgba(10, 21, 31, 0.78), rgba(6, 14, 23, 0.66));
}

.metrics strong {
  display: block;
  margin-top: 4px;
}

p {
  margin: 0;
  line-height: 1.45;
}

.fade-up-enter-active,
.fade-up-leave-active {
  transition: all 0.26s ease;
}

.fade-up-enter-from,
.fade-up-leave-to {
  opacity: 0;
  transform: translateY(12px);
}
</style>
