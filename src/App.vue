<script setup lang="ts">
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import restCurtain from './components/restCurtain.vue'
import { noteRouteForScreenTime, startScreenTimeTracker } from './composables/useParentTools'
import { useProgress } from './composables/useProgress'

useProgress()
startScreenTimeTracker()
const route = useRoute()

watch(
  () => route.path,
  (path) => {
    noteRouteForScreenTime(path)
  },
  { immediate: true },
)
</script>

<template>
  <div class="app-shell">
    <router-view v-slot="{ Component }">
      <transition name="page-fade" mode="out-in">
        <component :is="Component" :key="route.fullPath" />
      </transition>
    </router-view>
    <rest-curtain />
  </div>
</template>
