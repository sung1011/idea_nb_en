<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import { tweenShake } from '../composables/useMotion'
import { useProgress } from '../composables/useProgress'
import { playNudge, playTap } from '../composables/useSfx'
import { getChapterNumber } from '../data/chapters'
import { stickerImage } from '../data/stickers'
import { comingSoonCopy, lessonLockHint } from '../data/todayTasks'

const props = defineProps<{
  chapterId: string
}>()

const LOCK_HINT = lessonLockHint()
const SOON_HINT = comingSoonCopy()

const router = useRouter()
const { getChapterProgress, getNextLevel } = useProgress()

const chapter = computed(() => getChapterProgress(props.chapterId))
const chapterNo = computed(() => getChapterNumber(props.chapterId))
const chapterBadge = computed(() => stickerImage(`rise${chapterNo.value}`))
const globalNext = computed(() => getNextLevel())

const rows = computed(() => {
  const soonId = chapter.value.lessons.find((item) => item.status === 'soon')?.id
  return chapter.value.lessons.map((lesson) => ({
    ...lesson,
    isNext: globalNext.value?.lessonId === lesson.id || (!globalNext.value && lesson.id === soonId),
  }))
})

const lockHint = ref('')
const hintTimer = ref<number | null>(null)

function clearHintTimer() {
  if (hintTimer.value != null) {
    window.clearTimeout(hintTimer.value)
    hintTimer.value = null
  }
}

function showHint(text: string) {
  lockHint.value = text
  clearHintTimer()
  hintTimer.value = window.setTimeout(() => {
    lockHint.value = ''
    hintTimer.value = null
  }, 2200)
}

function mark(lesson: (typeof rows.value)[number]): string {
  if (lesson.status === 'cleared') return '★ 通关啦'
  if (lesson.status === 'soon') return SOON_HINT
  if (lesson.isNext) return '▶ 现在玩'
  if (lesson.status === 'unlocked') return '去玩'
  return '未开'
}

function openLesson(lesson: (typeof rows.value)[number], event: MouseEvent) {
  const target = event.currentTarget instanceof HTMLElement ? event.currentTarget : null
  if (lesson.status === 'locked') {
    playNudge()
    void tweenShake(target, 6)
    showHint(LOCK_HINT)
    return
  }
  if (lesson.status === 'soon' || !lesson.playable) {
    playNudge()
    void tweenShake(target, 6)
    showHint(SOON_HINT)
    return
  }
  playTap()
  void router.push({ path: '/animal-island', query: { chapter: props.chapterId, lesson: lesson.id } })
}

onBeforeUnmount(() => {
  clearHintTimer()
})
</script>

<template>
  <div class="card lesson-card">
    <div class="card-head">
      <img v-if="chapterBadge" :src="chapterBadge" alt="" class="chapter-medallion" />
      <div>
        <p class="progress-title">第{{ chapterNo }}章 · 选一课出发</p>
        <p class="range-line">{{ chapter.syllabusRange }}</p>
      </div>
    </div>

    <div class="lessons" role="list">
      <button
        v-for="lesson in rows"
        :key="lesson.id"
        class="lesson"
        :class="{
          done: lesson.status === 'cleared',
          locked: lesson.status === 'locked',
          soon: lesson.status === 'soon',
          next: lesson.isNext && lesson.playable,
        }"
        type="button"
        role="listitem"
        :data-lesson-entry="lesson.id"
        :data-lesson-status="lesson.status"
        :aria-label="`第${lesson.order}课 ${lesson.titleZh} ${lesson.syllabusRange}，${mark(lesson)}`"
        @click="openLesson(lesson, $event)"
      >
        <span class="lesson-num" aria-hidden="true">
          {{ lesson.status === 'locked' || lesson.status === 'soon' ? '🔒' : lesson.order }}
        </span>
        <span class="lesson-copy">
          <b class="lesson-name">第{{ lesson.order }}课 · {{ lesson.titleZh }}</b>
          <small>{{ lesson.syllabusRange }} · {{ lesson.titleEn }}</small>
        </span>
        <span class="lesson-mark">{{ mark(lesson) }}</span>
      </button>
    </div>

    <p class="lock-hint" :class="{ show: Boolean(lockHint) }" aria-live="polite">
      {{ lockHint || '　' }}
    </p>
  </div>
</template>

<style scoped>
.lesson-card {
  display: grid;
  gap: 12px;
}

.card-head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.chapter-medallion {
  width: 58px;
  height: 58px;
  object-fit: contain;
  filter: drop-shadow(0 4px 6px rgba(62, 42, 30, 0.18));
}

.progress-title {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
}

.range-line {
  margin: 2px 0 0;
  font-size: 14px;
  font-weight: 700;
  color: var(--muted);
}

.lessons {
  display: grid;
  gap: 10px;
}

.lesson {
  display: grid;
  grid-template-columns: 46px 1fr auto;
  align-items: center;
  gap: 10px;
  min-height: 68px;
  padding: 10px 14px;
  border-radius: 22px;
  background: linear-gradient(180deg, #ffffff 0%, #f9eed8 100%);
  border: 2px solid #ffffff;
  box-shadow: 0 5px 0 #d8c19a;
  font-weight: 700;
  color: inherit;
  text-align: left;
  transition: transform 0.12s ease;
}

.lesson:active {
  transform: translateY(3px);
}

.lesson.done {
  background: linear-gradient(180deg, #effdf3 0%, #d4f5df 100%);
  box-shadow: 0 5px 0 #8fd3a6;
}

.lesson.locked,
.lesson.soon {
  background: #eadbc3;
  color: #846f58;
  box-shadow: inset 0 3px 6px rgba(108, 74, 34, 0.15);
}

.lesson.next {
  background: linear-gradient(180deg, #fff9db 0%, #ffe699 100%);
  border-color: #ffffff;
  box-shadow:
    0 0 0 3px rgba(255, 168, 36, 0.35),
    0 6px 0 #d99b26;
}

.lesson-num {
  width: 42px;
  height: 42px;
  border-radius: 14px;
  background: #f3e2c3;
  color: #6b431b;
  font-size: 20px;
  font-weight: 800;
  display: grid;
  place-items: center;
  box-shadow: inset 0 2px 4px rgba(112, 74, 32, 0.16);
}

.lesson.done .lesson-num {
  background: #48b874;
  color: #ffffff;
  box-shadow: 0 3px 0 #2e8a52;
}

.lesson.next .lesson-num {
  background: #ff9829;
  color: #ffffff;
  box-shadow: 0 3px 0 #c65d07;
}

.lesson-copy {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.lesson-name {
  font-size: 17px;
  font-weight: 800;
}

.lesson-copy small {
  font-size: 13px;
  font-weight: 650;
  color: var(--muted);
}

.lesson-mark {
  padding: 5px 11px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.78);
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
}

.lesson.next .lesson-mark {
  background: #ff8c1a;
  color: #ffffff;
}

.lock-hint {
  margin: 0;
  min-height: 20px;
  text-align: center;
  font-size: 14px;
  font-weight: 800;
  color: transparent;
}

.lock-hint.show {
  color: #b45309;
}
</style>
