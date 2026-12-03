<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { tweenPulse, tweenShake } from '../composables/useMotion'
import { useProgress } from '../composables/useProgress'
import { playNudge, playTap } from '../composables/useSfx'
import { getChapterNumber, getLesson, getLevel } from '../data/chapters'
import { PLAY_KIND_EMOJI } from '../data/playGallery'
import {
  comingSoonCopy,
  lessonProgressCopy,
  levelLockHint,
  nextLevelCtaCopy,
  replayAgainCopy,
} from '../data/todayTasks'
import bigButton from './bigButton.vue'

const props = defineProps<{
  chapterId: string
  lessonId: string
}>()

const STATUS_LABEL: Record<'locked' | 'unlocked' | 'cleared', string> = {
  locked: '未开',
  unlocked: '去玩',
  cleared: replayAgainCopy(),
}

const LOCK_HINT = levelLockHint()

const router = useRouter()
const {
  getChapterProgress,
  getLessonProgress,
  getNextLevel,
  locationForLevel,
  locationForNextMainline,
} = useProgress()

const lesson = computed(() => getLessonProgress(props.lessonId))
const lessonMeta = computed(() => getLesson(props.lessonId))
const chapterNo = computed(() => getChapterNumber(props.chapterId))
const lessonNo = computed(() => lesson.value?.order ?? lessonMeta.value?.order ?? 1)
const chapterNext = computed(() => getNextLevel(props.chapterId))
const globalNext = computed(() => getNextLevel())

const levelRows = computed(() => {
  const progress = getChapterProgress(props.chapterId)
  const nextId =
    chapterNext.value?.lessonId === props.lessonId
      ? chapterNext.value.id
      : globalNext.value?.lessonId === props.lessonId
        ? globalNext.value.id
        : ''
  return progress.levels
    .filter((item) => getLevel(item.id)?.lessonId === props.lessonId)
    .map((item, index) => ({
      ...item,
      order: getLevel(item.id)?.order ?? index + 1,
      emoji: PLAY_KIND_EMOJI[item.play],
      isNext: item.id === nextId,
      playable: item.status === 'unlocked' || item.status === 'cleared',
    }))
})

const startLabel = computed(() => {
  if (lesson.value?.status === 'soon') return comingSoonCopy()
  if (chapterNext.value?.lessonId === props.lessonId) {
    return nextLevelCtaCopy(chapterNext.value.order, chapterNext.value.titleZh)
  }
  if (globalNext.value) {
    const meta = getLesson(globalNext.value.lessonId)
    return nextLevelCtaCopy(
      globalNext.value.order,
      globalNext.value.titleZh,
      getChapterNumber(globalNext.value.chapterId),
      meta?.order,
    )
  }
  if (lesson.value?.status === 'cleared') return '看章节奖励'
  return '即将开放'
})

const progressTitle = computed(() =>
  lessonProgressCopy(chapterNo.value, lessonNo.value, lesson.value?.clearedCount ?? 0, lesson.value?.levelTotal ?? 0, {
    soon: lesson.value?.status === 'soon',
    clearedLesson: lesson.value?.status === 'cleared',
  }),
)

const nextRowEl = ref<HTMLElement | null>(null)
const lockHint = ref('')
const hintTimer = ref<number | null>(null)

function clearHintTimer() {
  if (hintTimer.value != null) {
    window.clearTimeout(hintTimer.value)
    hintTimer.value = null
  }
}

function showLockHint() {
  lockHint.value = LOCK_HINT
  clearHintTimer()
  hintTimer.value = window.setTimeout(() => {
    lockHint.value = ''
    hintTimer.value = null
  }, 2200)
}

function bindNextRow(el: Element | null, isNext: boolean) {
  if (isNext && el instanceof HTMLElement) nextRowEl.value = el
}

function go() {
  playTap()
  if (lesson.value?.status === 'soon') return
  if (chapterNext.value?.lessonId === props.lessonId) {
    void router.push(locationForLevel(chapterNext.value))
    return
  }
  void router.push(locationForNextMainline())
}

function onLevelTap(row: (typeof levelRows.value)[number], event: MouseEvent) {
  const target = event.currentTarget instanceof HTMLElement ? event.currentTarget : null
  if (!row.playable) {
    playNudge()
    void tweenShake(target, 6)
    showLockHint()
    return
  }
  playTap()
  const def = getLevel(row.id)
  void router.push(def ? locationForLevel(def) : row.route)
}

onMounted(() => {
  if (nextRowEl.value) void tweenPulse(nextRowEl.value)
})

onBeforeUnmount(() => {
  clearHintTimer()
})
</script>

<template>
  <div class="chapter-levels">
    <div class="card progress-card">
      <div class="head-row">
        <div>
          <p class="progress-title">{{ progressTitle }}</p>
          <p v-if="lessonMeta" class="range-line">{{ lessonMeta.syllabusRange }} · {{ lessonMeta.titleEn }}</p>
        </div>
      </div>

      <div class="gates" role="list">
        <button
          v-for="row in levelRows"
          :key="row.id"
          :ref="(el) => bindNextRow(el as Element | null, row.isNext)"
          class="gate"
          :class="{
            done: row.status === 'cleared',
            locked: row.status === 'locked',
            next: row.isNext,
          }"
          type="button"
          role="listitem"
          :data-chapter-level="row.id"
          :data-level-status="row.status"
          :data-next-level="row.isNext ? '1' : '0'"
          :data-level-replay="row.status === 'cleared' ? '1' : '0'"
          :aria-label="`第${row.order}关 ${row.titleZh}，${row.isNext ? '现在玩' : STATUS_LABEL[row.status]}`"
          @click="onLevelTap(row, $event)"
        >
          <span class="gate-badge" aria-hidden="true">{{ row.status === 'locked' ? '🔒' : row.emoji }}</span>
          <span class="gate-copy">
            <b class="gate-name">第{{ row.order }}关 · {{ row.titleZh }}</b>
            <small>{{ row.titleEn }}</small>
          </span>
          <span class="gate-mark">
            <span class="gate-star" :class="{ on: row.status === 'cleared' }" aria-hidden="true">★</span>
            {{ row.isNext ? '现在玩' : STATUS_LABEL[row.status] }}
          </span>
        </button>
      </div>

      <p class="lock-hint" :class="{ show: Boolean(lockHint) }" aria-live="polite">
        {{ lockHint || '　' }}
      </p>
    </div>

    <big-button class="start-btn" data-next-level-cta @click="go">▶ {{ startLabel }}</big-button>
  </div>
</template>

<style scoped>
.chapter-levels {
  display: flex;
  flex-direction: column;
  min-height: 0;
  gap: 10px;
}

.progress-card {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.progress-title {
  margin: 0;
  font-size: 19px;
  font-weight: 800;
}

.range-line {
  margin: 2px 0 12px;
  font-size: 14px;
  font-weight: 700;
  color: var(--muted);
}

.gates {
  display: grid;
  gap: 8px;
}

.gate {
  display: grid;
  grid-template-columns: 44px 1fr auto;
  align-items: center;
  gap: 10px;
  min-height: 58px;
  padding: 8px 12px;
  border-radius: 20px;
  background: linear-gradient(180deg, #ffffff 0%, #f9eed8 100%);
  border: 2px solid #ffffff;
  box-shadow: 0 4px 0 #d8c19a;
  font-weight: 700;
  color: inherit;
  text-align: left;
  transition: transform 0.12s ease;
}

.gate:active {
  transform: translateY(2px);
}

.gate.done {
  background: linear-gradient(180deg, #f0fdf4 0%, #d6f5e0 100%);
  box-shadow: 0 4px 0 #92d3a8;
}

.gate.locked {
  background: #eadbc3;
  color: #846f58;
  box-shadow: inset 0 2px 5px rgba(108, 74, 34, 0.14);
}

.gate.next {
  background: linear-gradient(180deg, #fff9db 0%, #ffe596 100%);
  box-shadow:
    0 0 0 3px rgba(255, 168, 36, 0.34),
    0 5px 0 #d99b26;
}

.gate-badge {
  width: 40px;
  height: 40px;
  border-radius: 14px;
  background: #f3e2c3;
  display: grid;
  place-items: center;
  font-size: 22px;
}

.gate.done .gate-badge {
  background: #c8f1d5;
}

.gate.next .gate-badge {
  background: #ffe9a6;
}

.gate-copy {
  display: grid;
  gap: 1px;
  min-width: 0;
}

.gate-name {
  font-size: 16px;
  font-weight: 800;
}

.gate-copy small {
  font-size: 13px;
  font-weight: 650;
  color: var(--muted);
}

.gate-mark {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.78);
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
}

.gate.next .gate-mark {
  background: #ff8c1a;
  color: #ffffff;
}

.gate-star {
  font-size: 16px;
  color: #cbb28c;
}

.gate-star.on {
  color: #f59e0b;
}

.gate.next .gate-star {
  color: #fff3b0;
}

.lock-hint {
  margin: 8px 0 0;
  min-height: 18px;
  text-align: center;
  font-size: 14px;
  font-weight: 800;
  color: transparent;
}

.lock-hint.show {
  color: #b45309;
}
</style>
