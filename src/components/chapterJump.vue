<script setup lang="ts">
defineProps<{
  chapters: { chapterId: string; chapterNo: number }[]
}>()

function jump(chapterId: string) {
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
  margin: 0 -2px;
  padding: 8px 6px 10px;
  border-radius: 22px;
  background: rgba(255, 250, 238, 0.88);
  backdrop-filter: blur(6px);
  box-shadow: 0 4px 12px rgba(62, 42, 30, 0.08);
}

.chapter-jump button {
  flex: 0 0 42px;
  min-height: 42px;
  border-radius: 14px;
  background: linear-gradient(180deg, #fffdf8 0%, #f5e3c2 100%);
  border: 2px solid #ffffff;
  color: var(--ink);
  font-size: 16px;
  font-weight: 800;
  box-shadow: 0 4px 0 #d4ba90;
  transition: transform 0.1s ease;
}

.chapter-jump button:active {
  transform: translateY(2px);
}
</style>
