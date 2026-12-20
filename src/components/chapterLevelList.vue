<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { tweenPulse, tweenShake } from '../composables/useMotion'
import { isChapterStoryUnlocked, useProgress } from '../composables/useProgress'
import { playNudge, playTap } from '../composables/useSfx'
import { speakZh } from '../composables/useSpeech'
import { getChapterNumber, getLesson, getLevel } from '../data/chapters'
import { PLAY_KIND_EMOJI } from '../data/playGallery'
import {
  comingSoonCopy,
  lessonLockHint,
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

const LEVEL_LOCK_HINT = levelLockHint()
const LESSON_LOCK_HINT = lessonLockHint()
const SOON_HINT = comingSoonCopy()

const router = useRouter()
const {
  getChapterProgress,
  getLessonProgress,
  getNextLevel,
  locationForLevel,
  locationForNextMainline,
} = useProgress()

const chapter = computed(() => getChapterProgress(props.chapterId))
const lesson = computed(() => getLessonProgress(props.lessonId))
const lessonMeta = computed(() => getLesson(props.lessonId))
const chapterNo = computed(() => getChapterNumber(props.chapterId))
const lessonNo = computed(() => lesson.value?.order ?? lessonMeta.value?.order ?? 1)
const chapterNext = computed(() => getNextLevel(props.chapterId))
const globalNext = computed(() => getNextLevel())
const storyOpen = computed(() => isChapterStoryUnlocked(props.chapterId))

const lessonTabs = computed(() =>
  chapter.value.lessons.map((item) => ({
    ...item,
    active: item.id === props.lessonId,
    isCurrentNext: chapterNext.value?.lessonId === item.id || globalNext.value?.lessonId === item.id,
  })),
)

const levelRows = computed(() => {
  const nextId =
    chapterNext.value?.lessonId === props.lessonId
      ? chapterNext.value.id
      : globalNext.value?.lessonId === props.lessonId
        ? globalNext.value.id
        : ''
  return chapter.value.levels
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

function showHint(text: string, speakOut = false) {
  lockHint.value = text
  if (speakOut) void speakZh(text)
  clearHintTimer()
  hintTimer.value = window.setTimeout(() => {
    lockHint.value = ''
    hintTimer.value = null
  }, 2200)
}

function bindNextRow(el: Element | null, isNext: boolean) {
  if (isNext && el instanceof HTMLElement) nextRowEl.value = el
}

function selectLesson(item: (typeof lessonTabs.value)[number], event: MouseEvent) {
  const target = event.currentTarget instanceof HTMLElement ? event.currentTarget : null
  if (item.status === 'locked') {
    playNudge()
    void tweenShake(target, 6)
    showHint(LESSON_LOCK_HINT, true)
    return
  }
  if (item.status === 'soon' || !item.playable) {
    playNudge()
    void tweenShake(target, 6)
    showHint(SOON_HINT)
    return
  }
  if (item.id === props.lessonId) return
  playTap()
  void router.replace({ path: '/animal-island', query: { chapter: props.chapterId, lesson: item.id } })
}

function openStory() {
  playTap()
  void router.push(`/chapter-story/${props.chapterId}`)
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
    showHint(LEVEL_LOCK_HINT)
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
    <div class="lesson-tabs" role="tablist" aria-label="选择课程">
      <button
        v-for="item in lessonTabs"
        :key="item.id"
        class="lesson-tab"
        :class="{
          active: item.active,
          done: item.status === 'cleared',
          locked: item.status === 'locked' || item.status === 'soon',
          next: item.isCurrentNext && !item.active,
        }"
        type="button"
        role="tab"
        :aria-selected="item.active"
        :data-lesson-entry="item.id"
        :data-lesson-status="item.status"
        :aria-label="`第${item.order}课 ${item.titleZh}`"
        @click="selectLesson(item, $event)"
      >
        <span class="lt-top">
          <span v-if="item.status === 'locked' || item.status === 'soon'" aria-hidden="true">🔒</span>
          <span v-else-if="item.status === 'cleared'" class="lt-check" aria-hidden="true">★</span>
          <b>第{{ item.order }}课</b>
        </span>
        <small class="lt-title">{{ item.titleZh }}</small>
      </button>
    </div>

    <div class="card progress-card">
      <div class="head-row">
        <div class="head-copy">
          <p class="progress-title">{{ progressTitle }}</p>
          <p v-if="lessonMeta" class="range-line">{{ lessonMeta.syllabusRange }} · {{ lessonMeta.titleEn }}</p>
        </div>
        <button v-if="storyOpen" class="story-pill" type="button" @click="openStory">
          📖 听故事
        </button>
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
  gap: 8px;
}

.lesson-tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  flex-shrink: 0;
}

.lesson-tab {
  min-height: 52px;
  padding: 6px 4px;
  border-radius: 18px;
  background: rgba(255, 252, 244, 0.86);
  border: 2px solid rgba(255, 255, 255, 0.92);
  box-shadow: 0 4px 0 rgba(168, 134, 84, 0.24);
  color: var(--ink);
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 2px;
  transition: transform 0.12s ease, background 0.14s ease, box-shadow 0.14s ease;
}

.lesson-tab:active {
  transform: translateY(2px);
}

.lesson-tab.done {
  background: linear-gradient(180deg, #effdf3 0%, #d4f5df 100%);
  box-shadow: 0 4px 0 #8fd3a6;
}

.lesson-tab.locked {
  background: rgba(234, 219, 195, 0.82);
  color: #8b745d;
  box-shadow: inset 0 2px 4px rgba(108, 74, 34, 0.12);
}

.lesson-tab.next {
  background: linear-gradient(180deg, #fffbe2 0%, #ffeba8 100%);
  box-shadow: 0 4px 0 #d99b26;
}

.lesson-tab.active {
  background: linear-gradient(180deg, #ffb23f 0%, #f5841f 100%);
  border-color: #ffffff;
  color: #ffffff;
  text-shadow: 0 1px 0 rgba(132, 54, 6, 0.35);
  box-shadow:
    0 0 0 2px rgba(255, 168, 36, 0.35),
    0 5px 0 #be5b0b;
}

.lt-top {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 14px;
  font-weight: 800;
  line-height: 1.1;
}

.lt-check {
  color: #f59e0b;
}

.lesson-tab.active .lt-check {
  color: #fff3b0;
}

.lt-title {
  max-width: 100%;
  font-size: 11px;
  font-weight: 700;
  opacity: 0.86;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.progress-card {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

.head-copy {
  min-width: 0;
}

.progress-title {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
}

.range-line {
  margin: 2px 0 0;
  font-size: 13px;
  font-weight: 700;
  color: var(--muted);
}

.story-pill {
  flex-shrink: 0;
  min-height: 36px;
  padding: 5px 12px;
  border-radius: 999px;
  background: linear-gradient(180deg, #c6b0ff 0%, #9b7bf2 100%);
  border: 2px solid #ffffff;
  box-shadow: 0 3px 0 #6c4ac7;
  color: #ffffff;
  font-size: 13px;
  font-weight: 800;
}

.story-pill:active {
  transform: translateY(2px);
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
