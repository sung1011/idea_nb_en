<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useProgress } from '../composables/useProgress'
import { playTap } from '../composables/useSfx'
import { chapterKidTitle, getChapterNumber, getLesson } from '../data/chapters'
import { comingSoonCopy, nextLevelCtaCopy } from '../data/todayTasks'
import uiIcon from './uiIcon.vue'
import wordPic from './wordPic.vue'

const router = useRouter()
const { today, lesson, nextLevel, nextRoute, ensureTodayTask } = useProgress()
ensureTodayTask()

const lessonNo = computed(() => lesson.value?.order ?? 1)
const soon = computed(() => lesson.value?.status === 'soon')
const done = computed(() => !nextLevel.value && lesson.value?.status === 'cleared')

const badgeLine = computed(() => {
  const id = lesson.value?.chapterId ?? ''
  const no = getChapterNumber(id)
  if (!no) return '动物岛'
  return `第${no}章 · ${chapterKidTitle(id)} · 第${lessonNo.value}课`
})

const totalPips = computed(() => Math.max(1, Math.min(8, lesson.value?.levelTotal || 7)))
const clearedPips = computed(() => Math.min(totalPips.value, lesson.value?.clearedCount ?? 0))

const starPips = computed(() =>
  Array.from({ length: totalPips.value }, (_, index) => ({
    index,
    state:
      index < clearedPips.value
        ? 'lit'
        : index === clearedPips.value && !done.value && !soon.value
          ? 'active'
          : 'empty',
  })),
)

const previewWord = computed(() => {
  if (done.value) return ''
  return (nextLevel.value?.focusWord || today.focusWord || nextLevel.value?.words?.[0] || '').trim()
})

const ctaLabel = computed(() => {
  if (soon.value) return comingSoonCopy()
  if (!nextLevel.value) return '看章节奖励'
  const meta = getLesson(nextLevel.value.lessonId)
  return nextLevelCtaCopy(
    nextLevel.value.order,
    nextLevel.value.titleZh,
    getChapterNumber(nextLevel.value.chapterId),
    meta?.order,
  )
})

function withFromHome(target: typeof nextRoute.value) {
  if (typeof target === 'string') {
    return target === '/animal-island' || target === '/day-complete' ? target : { path: target, query: { from: 'home' } }
  }
  if (target.path === '/animal-island' || target.path === '/day-complete') return target
  return { ...target, query: { ...(target.query ?? {}), from: 'home' } }
}

function goNext() {
  playTap()
  void router.push(withFromHome(nextRoute.value))
}

function goIsland() {
  playTap()
  void router.push('/animal-island')
}
</script>

<template>
  <div class="goal-wrap" :class="{ done }" data-chapter-goal-bar aria-live="polite">
    <div class="goal-card">
      <div class="goal-head">
        <span class="chapter-text">{{ badgeLine }}</span>
        <button type="button" class="map-btn" data-home-map-btn @click="goIsland">
          <ui-icon name="map" :size="16" />
          <span>选岛地图</span>
        </button>
      </div>

      <div class="goal-tray">
        <div v-if="previewWord" class="word-preview" :title="previewWord">
          <word-pic :word="previewWord" :size="48" />
        </div>
        <div class="pips-row" :aria-label="`本课进度 ${clearedPips} / ${totalPips}`">
          <span
            v-for="pip in starPips"
            :key="pip.index"
            class="pip-slot"
            :class="pip.state"
            aria-hidden="true"
          >
            <svg class="pip-star" viewBox="0 0 36 36">
              <defs>
                <linearGradient :id="`goalHalf-${pip.index}`" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="50%" stop-color="#FFCA2C" />
                  <stop offset="50%" stop-color="#D7C5A8" />
                </linearGradient>
              </defs>
              <path
                d="M18 3.5c1.1 0 2.2.7 2.7 1.7l2.8 5.9 6.5 1c1.2.2 2.1 1 2.5 2.1.4 1.1 0 2.4-.8 3.2l-4.7 4.6 1.1 6.5c.2 1.2-.3 2.4-1.3 3.1-1 .7-2.2.8-3.3.2L18 28.8l-5.5 3c-1.1.6-2.3.5-3.3-.2-1-.7-1.5-1.9-1.3-3.1l1.1-6.5-4.7-4.6c-.8-.8-1.2-2.1-.8-3.2.4-1.1 1.3-1.9 2.5-2.1l6.5-1 2.8-5.9c.5-1 1.6-1.7 2.7-1.7z"
                :fill="pip.state === 'active' ? `url(#goalHalf-${pip.index})` : undefined"
              />
            </svg>
          </span>
        </div>
      </div>
    </div>

    <button class="goal-cta" type="button" data-next-level-cta @click="goNext">
      <span class="cta-play" aria-hidden="true">
        <ui-icon name="play" :size="18" />
      </span>
      <span class="cta-text">{{ ctaLabel }}</span>
    </button>
  </div>
</template>

<style scoped>
.goal-wrap {
  width: 100%;
  display: grid;
  gap: 10px;
}

.goal-card {
  width: 100%;
  padding: 12px 14px;
  border-radius: 26px;
  background: rgba(255, 253, 248, 0.95);
  border: 1.5px solid rgba(255, 255, 255, 0.96);
  box-shadow:
    inset 0 1px 0 #ffffff,
    0 5px 0 rgba(34, 96, 114, 0.16),
    0 14px 28px rgba(20, 68, 86, 0.16);
  display: grid;
  gap: 10px;
}

.goal-wrap.done .goal-card {
  background: linear-gradient(180deg, #f4fff7 0%, #e1f8e8 100%);
}

.goal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.chapter-text {
  color: var(--ink);
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.map-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
  min-height: 34px;
  padding: 4px 11px;
  border-radius: 999px;
  background: #f5efe2;
  border: 1px solid #e6d8be;
  color: #5c3a19;
  font-size: 12.5px;
  font-weight: 800;
  transition: transform 0.12s ease, background 0.14s ease;
}

.map-btn:active {
  transform: translateY(1px);
  background: #ece2cf;
}

.goal-tray {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 20px;
  background: #f6efe1;
  box-shadow: inset 0 2px 5px rgba(132, 98, 54, 0.1);
}

.word-preview {
  width: 54px;
  height: 54px;
  flex-shrink: 0;
  border-radius: 16px;
  background: #ffffff;
  border: 1.5px solid rgba(255, 255, 255, 0.96);
  box-shadow: 0 3px 10px rgba(132, 98, 54, 0.12);
  display: grid;
  place-items: center;
}

.pips-row {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
  align-items: center;
}

.pip-slot {
  aspect-ratio: 1;
  width: 100%;
  max-width: 34px;
  justify-self: center;
  border-radius: 50%;
  background: rgba(154, 122, 80, 0.13);
  display: grid;
  place-items: center;
}

.pip-star {
  width: 72%;
  height: 72%;
  fill: #d7c5a8;
}

.pip-slot.lit {
  background: linear-gradient(180deg, #fff6c2 0%, #ffe070 100%);
  box-shadow: 0 2px 6px rgba(226, 152, 16, 0.25);
}

.pip-slot.lit .pip-star {
  fill: #f59e0b;
}

.pip-slot.active {
  background: #fff9dc;
  box-shadow: 0 0 0 2px #ffb830;
}

.goal-cta {
  position: relative;
  width: 100%;
  min-height: 60px;
  padding: 12px 18px;
  border-radius: 22px;
  background: linear-gradient(180deg, #ffae42 0%, #f5821f 100%);
  border: 1.5px solid rgba(255, 240, 210, 0.72);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  box-shadow:
    inset 0 1.5px 0 rgba(255, 255, 255, 0.42),
    0 5px 0 #c9620d,
    0 14px 26px rgba(176, 82, 10, 0.28);
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}

.goal-cta:active {
  transform: translateY(3px);
  box-shadow:
    inset 0 1.5px 0 rgba(255, 255, 255, 0.35),
    0 2px 0 #c9620d;
}

.cta-play {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.94);
  color: #ea7514;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  box-shadow: 0 2px 6px rgba(154, 68, 4, 0.2);
}

.cta-text {
  font-size: 19px;
  font-weight: 800;
  letter-spacing: 0.01em;
  text-shadow: 0 1px 2px rgba(154, 68, 4, 0.32);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
