<script setup lang="ts">
import { useRouter } from 'vue-router'
import { usePlayMode } from '../composables/usePlayMode'
import { playTap } from '../composables/useSfx'
import { stopSpeech } from '../composables/useSpeech'
import slowSpeechPill from './slowSpeechPill.vue'
import starBar from './starBar.vue'
import todayStarBar from './todayStarBar.vue'
import uiIcon from './uiIcon.vue'

const router = useRouter()
const { isPractice, fromHome, backPath, backLabel, levelSelectPath } = usePlayMode()

function goBack() {
  stopSpeech()
  playTap()
  void router.push(backPath.value)
}

function goHome() {
  stopSpeech()
  playTap()
  void router.push('/')
}

function goLevels() {
  stopSpeech()
  playTap()
  void router.push(levelSelectPath.value)
}
</script>

<template>
  <header class="top-row">
    <div class="top-nav-group">
      <button class="ghost-btn" type="button" @click="goBack">{{ backLabel }}</button>
      <button
        v-if="fromHome && !isPractice"
        class="home-pill-btn"
        type="button"
        aria-label="选关"
        title="本岛选关"
        @click="goLevels"
      >
        <ui-icon name="map" :size="20" />
      </button>
      <button
        v-else
        class="home-pill-btn"
        type="button"
        aria-label="回首页"
        title="回首页"
        @click="goHome"
      >
        <ui-icon name="home" :size="20" />
      </button>
    </div>
    <div class="top-right-group">
      <slow-speech-pill />
      <today-star-bar v-if="!isPractice" size="compact" :show-label="false" />
      <star-bar v-else />
    </div>
  </header>
</template>

<style scoped>
.top-right-group {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
