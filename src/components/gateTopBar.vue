<script setup lang="ts">
import { useRouter } from 'vue-router'
import { usePlayMode } from '../composables/usePlayMode'
import { playTap, slowSpeech, toggleSlowSpeech } from '../composables/useSpeech'
import starBar from './starBar.vue'
import todayStarBar from './todayStarBar.vue'

const router = useRouter()
const { isPractice, backPath, backLabel } = usePlayMode()

function onToggleSlow() {
  playTap()
  toggleSlowSpeech()
}
</script>

<template>
  <header class="top-row">
    <button class="ghost-btn" type="button" @click="router.push(backPath)">{{ backLabel }}</button>
    <div class="top-right-group">
      <button
        type="button"
        class="slow-pill"
        :class="{ on: slowSpeech }"
        :aria-pressed="slowSpeech"
        aria-label="慢速英语朗读"
        title="慢速英语朗读"
        @click="onToggleSlow"
      >
        <span aria-hidden="true">🐢</span>
        <span class="slow-txt">{{ slowSpeech ? '慢速' : '常速' }}</span>
      </button>
      <today-star-bar v-if="!isPractice" size="compact" :show-label="false" />
      <star-bar v-else />
    </div>
  </header>
</template>

<style scoped>
.top-right-group {
  display: flex;
  align-items: center;
  gap: 6px;
}

.slow-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  min-height: 36px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 253, 245, 0.85);
  border: 2px solid #ffffff;
  box-shadow: 0 3px 0 rgba(164, 132, 84, 0.28);
  color: #5a432e;
  font-size: 13px;
  font-weight: 800;
  transition: transform 0.12s ease, background 0.16s ease;
}

.slow-pill.on {
  background: linear-gradient(180deg, #dcfce7 0%, #86efac 100%);
  border-color: #ffffff;
  box-shadow: 0 3px 0 #16a34a;
  color: #14532d;
}

.slow-pill:active {
  transform: translateY(2px);
}

.slow-txt {
  line-height: 1;
}
</style>
