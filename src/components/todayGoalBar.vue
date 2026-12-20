<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useProgress } from '../composables/useProgress'
import { playTap } from '../composables/useSfx'
import { chapterKidTitle, getChapterNumber, getLesson } from '../data/chapters'
import {
  comingSoonCopy,
  nextLevelCtaCopy,
} from '../data/todayTasks'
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
        <span class="chapter-text">🏝️ {{ badgeLine }}</span>
        <button type="button" class="map-btn" data-home-map-btn @click="goIsland">
          🗺️ 选岛地图
        </button>
      </div>

      <div class="goal-tray">
        <div v-if="previewWord" class="word-preview" :title="previewWord">
          <word-pic :word="previewWord" :size="52" />
        </div>
        <div class="pips-grid" :aria-label="`本课进度 ${clearedPips} / ${totalPips}`">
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
                  <stop offset="50%" stop-color="#FFC928" />
                  <stop offset="50%" stop-color="#CBB28C" />
                </linearGradient>
              </defs>
              <path
                d="M18 3c1.2 0 2.3.7 2.8 1.8l2.9 6.1 6.7 1c1.2.2 2.2 1 2.6 2.2.3 1.2 0 2.5-.9 3.3l-4.8 4.7 1.1 6.7c.2 1.2-.3 2.5-1.3 3.2-1 .7-2.3.8-3.4.2L18 29.1l-5.7 3.1c-1.1.6-2.4.5-3.4-.2-1-.7-1.5-2-1.3-3.2l1.1-6.7-4.8-4.7c-.9-.8-1.2-2.1-.9-3.3.4-1.2 1.4-2 2.6-2.2l6.7-1L15.2 4.8C15.7 3.7 16.8 3 18 3z"
                :fill="pip.state === 'active' ? `url(#goalHalf-${pip.index})` : undefined"
              />
            </svg>
          </span>
        </div>
      </div>
    </div>

    <button class="goal-cta" type="button" data-next-level-cta @click="goNext">
      <span class="cta-shine" aria-hidden="true" />
      <span class="cta-play" aria-hidden="true">▶</span>
      <span class="cta-text">{{ ctaLabel }}</span>
    </button>
  </div>
</template>

<style scoped>
.goal-wrap {
  width: 100%;
  display: grid;
  gap: 12px;
}

.goal-card {
  width: 100%;
  padding: 12px 14px 14px;
  border-radius: 30px;
  background: linear-gradient(180deg, #fffef9 0%, #faedd4 100%);
  border: 3px solid #ffffff;
  box-shadow:
    inset 0 3px 0 #ffffff,
    inset 0 -3px 0 rgba(206, 176, 128, 0.38),
    0 9px 0 rgba(154, 112, 58, 0.22),
    0 16px 26px rgba(32, 74, 92, 0.14);
  display: grid;
  gap: 10px;
}

.goal-wrap.done .goal-card {
  background: linear-gradient(180deg, #f3fff7 0%, #dcf7e6 100%);
}

.goal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.chapter-text {
  color: #5c3a19;
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.map-btn {
  flex-shrink: 0;
  min-height: 36px;
  padding: 5px 12px;
  border-radius: 999px;
  background: linear-gradient(180deg, #ffffff 0%, #f5e6c8 100%);
  border: 2px solid #ffffff;
  color: #6b4114;
  font-size: 13px;
  font-weight: 800;
  box-shadow: 0 3px 0 #cfa972;
  transition: transform 0.12s ease;
}

.map-btn:active {
  transform: translateY(2px);
}

.goal-tray {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 22px;
  background: #ead8b8;
  box-shadow:
    inset 0 4px 8px rgba(114, 76, 34, 0.2),
    0 2px 0 rgba(255, 255, 255, 0.85);
}

.word-preview {
  width: 64px;
  height: 64px;
  flex-shrink: 0;
  border-radius: 18px;
  background: linear-gradient(180deg, #ffffff 0%, #fff6e3 100%);
  border: 2px solid #ffffff;
  box-shadow: 0 4px 0 #cbb086;
  display: grid;
  place-items: center;
}

.pips-grid {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 7px;
}

.pip-slot {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(128, 86, 40, 0.16);
  box-shadow:
    inset 0 3px 5px rgba(92, 58, 22, 0.28),
    0 1px 0 rgba(255, 255, 255, 0.65);
  display: grid;
  place-items: center;
}

.pip-star {
  width: 25px;
  height: 25px;
  fill: #cbb28c;
  stroke: #b0956d;
  stroke-width: 1.6;
  stroke-linejoin: round;
}

.pip-slot.lit {
  background: radial-gradient(circle at 50% 35%, #fff8cf 0%, #ffe074 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3px 0 #d48c08,
    0 0 10px rgba(255, 206, 56, 0.5);
}

.pip-slot.lit .pip-star {
  fill: #ffc928;
  stroke: #b56d04;
}

.pip-slot.active {
  background: radial-gradient(circle at 50% 35%, #fffdf0 0%, #ffecb0 100%);
  box-shadow:
    0 0 0 4px rgba(255, 184, 36, 0.35),
    0 3px 0 #cfa034;
  animation: pulse 2.2s ease-in-out infinite;
}

.pip-slot.active .pip-star {
  stroke: #b56d04;
}

.goal-cta {
  position: relative;
  width: 100%;
  min-height: 70px;
  padding: 0 22px;
  border-radius: 999px;
  background: linear-gradient(180deg, #ffd978 0%, #ffa230 52%, #f27d12 100%);
  border: 3px solid rgba(255, 248, 225, 0.9);
  color: #ffffff;
  font-size: 24px;
  font-weight: 800;
  letter-spacing: 0.02em;
  text-shadow: 0 2px 0 rgba(156, 68, 4, 0.58);
  box-shadow:
    inset 0 -4px 0 rgba(176, 74, 4, 0.3),
    0 8px 0 #c25906,
    0 14px 24px rgba(194, 89, 6, 0.32);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  overflow: hidden;
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}

.goal-cta:active {
  transform: translateY(4px);
  box-shadow:
    0 4px 0 #c25906,
    0 8px 14px rgba(194, 89, 6, 0.24);
}

.cta-shine {
  position: absolute;
  left: 24px;
  right: 24px;
  top: 6px;
  height: 12px;
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.65) 0%, rgba(255, 255, 255, 0) 100%);
  pointer-events: none;
}

.cta-play {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: #ffffff;
  color: #ef7c12;
  font-size: 18px;
  padding-left: 3px;
  display: grid;
  place-items: center;
  text-shadow: none;
  box-shadow: 0 3px 0 rgba(164, 72, 6, 0.28);
  flex-shrink: 0;
}

.cta-text {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
