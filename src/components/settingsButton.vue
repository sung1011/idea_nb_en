<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from 'vue'
import { playTap } from '../composables/useSfx'
import { useAppUpdate } from '../composables/useAppUpdate'
import appUpdateBubble from './appUpdateBubble.vue'

const settingsDialog = defineAsyncComponent(() => import('./settingsDialog.vue'))

const open = ref(false)
const gearRef = ref<HTMLElement | null>(null)
const { updateReady } = useAppUpdate()
const gearLabel = computed(() => (updateReady.value ? '设置，有新版本' : '设置'))

function openSettings() {
  playTap()
  open.value = true
}
</script>

<template>
  <div class="gear-wrap">
    <button
      ref="gearRef"
      class="gear-btn"
      type="button"
      :aria-label="gearLabel"
      @click="openSettings"
    >
      <svg class="gear-svg" viewBox="0 0 36 36" aria-hidden="true">
        <path
          d="M15.6 4.2h4.8l.9 3.1c.9.3 1.7.8 2.4 1.4l3-1.1 2.4 4.1-2.2 2.3c.2.9.2 1.9 0 2.8l2.2 2.3-2.4 4.1-3-1.1c-.7.6-1.5 1.1-2.4 1.4l-.9 3.1h-4.8l-.9-3.1c-.9-.3-1.7-.8-2.4-1.4l-3 1.1-2.4-4.1 2.2-2.3c-.2-.9-.2-1.9 0-2.8L6.9 11.7l2.4-4.1 3 1.1c.7-.6 1.5-1.1 2.4-1.4l.9-3.1z"
          fill="#EBC999"
          stroke="#754D28"
          stroke-width="2"
          stroke-linejoin="round"
        />
        <circle cx="18" cy="17.4" r="4.2" fill="#FFFDF8" stroke="#754D28" stroke-width="1.9" />
      </svg>
      <span v-if="updateReady" class="dot" aria-hidden="true"></span>
    </button>
  </div>
  <app-update-bubble :anchor="gearRef" />
  <settings-dialog v-if="open" v-model="open" />
</template>

<style scoped>
.gear-wrap {
  position: relative;
}

.gear-btn {
  position: relative;
  display: grid;
  place-items: center;
  width: 44px;
  min-width: 44px;
  min-height: 44px;
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.94);
  border: 1.5px solid rgba(255, 255, 255, 0.96);
  box-shadow:
    0 3px 0 rgba(188, 165, 128, 0.42),
    0 8px 18px rgba(45, 76, 98, 0.1);
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}

.gear-btn:active {
  transform: translateY(2px);
  box-shadow: 0 1px 0 rgba(188, 165, 128, 0.42);
}

.gear-svg {
  width: 23px;
  height: 23px;
}

.dot {
  position: absolute;
  top: -1px;
  right: -1px;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: #ff5647;
  box-shadow: 0 0 0 2.5px #fffdf6;
}
</style>
