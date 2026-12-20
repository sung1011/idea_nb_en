<script setup lang="ts">
import { playTap, slowSpeech, toggleSlowSpeech } from '../composables/useSpeech'
import uiIcon from './uiIcon.vue'

function onToggleSlow() {
  playTap()
  toggleSlowSpeech()
}
</script>

<template>
  <button
    type="button"
    class="slow-pill"
    :class="{ on: slowSpeech }"
    :aria-pressed="slowSpeech"
    aria-label="慢速英语朗读"
    title="慢速英语朗读"
    @click="onToggleSlow"
  >
    <ui-icon name="turtle" :size="18" />
    <span class="slow-txt">{{ slowSpeech ? '慢速' : '常速' }}</span>
  </button>
</template>

<style scoped>
.slow-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 44px;
  padding: 5px 12px;
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.94);
  border: 1.5px solid rgba(255, 255, 255, 0.96);
  box-shadow:
    0 3px 0 rgba(188, 165, 128, 0.42),
    0 8px 18px rgba(45, 76, 98, 0.1);
  color: var(--ink);
  font-size: 13px;
  font-weight: 800;
  transition: transform 0.12s ease, background 0.16s ease;
}

.slow-pill.on {
  background: linear-gradient(180deg, #e5fbe9 0%, #a5efc0 100%);
  border-color: #ffffff;
  box-shadow: 0 3px 0 #34a853;
  color: #16592d;
}

.slow-pill:active {
  transform: translateY(2px);
}

.slow-txt {
  line-height: 1;
}
</style>
