<script setup lang="ts">
import { ref } from 'vue'
import { playTap } from '../composables/useSfx'

defineProps<{
  chapters: { chapterId: string; chapterNo: number }[]
}>()

const activeId = ref('')

function jump(chapterId: string) {
  playTap()
  activeId.value = chapterId
  const el = document.querySelector(`[data-chapter="${chapterId}"]`)
  if (!(el instanceof HTMLElement)) return
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <nav class="chapter-jump" aria-label="跳到某一章">
    <button
      v-for="chapter in chapters"
      :key="chapter.chapterId"
      type="button"
      :class="{ active: activeId === chapter.chapterId }"
      @click="jump(chapter.chapterId)"
    >
      {{ chapter.chapterNo }}
    </button>
  </nav>
</template>

<style scoped>
.chapter-jump {
  position: sticky;
  top: 0;
  z-index: 5;
  flex-shrink: 0;
  display: flex;
  gap: 7px;
  overflow-x: auto;
  padding: 6px 8px;
  border-radius: 18px;
  background: rgba(255, 253, 248, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  box-shadow: 0 6px 16px rgba(45, 76, 98, 0.08);
}

.chapter-jump button {
  flex: 0 0 38px;
  height: 38px;
  border-radius: 12px;
  background: #ffffff;
  border: 1.5px solid #eee3ce;
  color: var(--ink);
  font-size: 15px;
  font-weight: 800;
  box-shadow: 0 2px 0 rgba(196, 174, 140, 0.45);
  transition: transform 0.1s ease, background 0.14s ease, color 0.14s ease;
}

.chapter-jump button.active {
  background: linear-gradient(180deg, #ffae42 0%, #f5821f 100%);
  border-color: transparent;
  color: #ffffff;
  box-shadow: 0 2px 0 #c9620d;
}

.chapter-jump button:active {
  transform: translateY(2px);
}
</style>
