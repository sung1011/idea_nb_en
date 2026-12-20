import { GesturePlugin } from '@vueuse/gesture'
import { createApp } from 'vue'
import App from './App.vue'
import { startAppUpdateChecks } from './composables/useAppUpdate'
import { startPwaUpdates } from './composables/usePwaUpdate'
import { initStorageProtection } from './composables/useSafeStorage'
import { router } from './router'
import './style.css'

void initStorageProtection().then((recovered) => {
  if (recovered) {
    window.location.reload()
  }
})

createApp(App).use(router).use(GesturePlugin).mount('#app')
startPwaUpdates()
startAppUpdateChecks()
