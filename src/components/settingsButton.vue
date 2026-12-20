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
          fill="#FFE4BA"
          stroke="#6A3D17"
          stroke-width="2"
          stroke-linejoin="round"
        />
        <circle cx="18" cy="17.4" r="4.4" fill="#9A5D2A" stroke="#6A3D17" stroke-width="1.8" />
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
  width: 50px;
  min-width: 50px;
  min-height: 50px;
  border-radius: 18px;
  background: linear-gradient(180deg, #cf9158 0%, #9f6230 100%);
  border: 2px solid #e7b888;
  box-shadow:
    inset 0 2px 0 rgba(255, 240, 220, 0.55),
    0 5px 0 #6e3f19,
    0 8px 14px rgba(62, 42, 30, 0.16);
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}

.gear-btn:active {
  transform: translateY(3px);
  box-shadow: 0 2px 0 #6e3f19;
}

.gear-svg {
  width: 28px;
  height: 28px;
  filter: drop-shadow(0 2px 0 rgba(74, 40, 14, 0.35));
}

.dot {
  position: absolute;
  top: -3px;
  right: -3px;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: #ff4d4f;
  box-shadow: 0 0 0 2.5px #fffdf6;
}
</style>
