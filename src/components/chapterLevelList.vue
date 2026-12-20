<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { tweenPulse, tweenShake } from '../composables/useMotion'
import { isChapterStoryUnlocked, useProgress } from '../composables/useProgress'
import { playNudge, playTap } from '../composables/useSfx'
import { speakZh } from '../composables/useSpeech'
import { getChapterNumber, getLesson, getLevel, type PlayKind } from '../data/chapters'
import {
  comingSoonCopy,
  lessonLockHint,
  lessonProgressCopy,
  levelLockHint,
  nextLevelCtaCopy,
  replayAgainCopy,
} from '../data/todayTasks'
import bigButton from './bigButton.vue'
import uiIcon, { type UiIconName } from './uiIcon.vue'

const props = defineProps<{
  chapterId: string
  lessonId: string
}>()

const PLAY_ICON_MAP: Record<PlayKind, UiIconName> = {
  flashFlip: 'flash',
  monsterFeeding: 'monster',
  bubbleShot: 'bubble',
  whackWord: 'whack',
  wordFish: 'fish',
  echo: 'echo',
  storyBook: 'story',
  soundSpell: 'spell',
  chapterFinale: 'finale',
  numberFlash: 'number',
  numberTap: 'number',
  numberCount: 'number',
}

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
      icon: PLAY_ICON_MAP[item.play] ?? 'star',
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
          <ui-icon v-if="item.status === 'locked' || item.status === 'soon'" name="lock" :size="13" />
          <ui-icon v-else-if="item.status === 'cleared'" name="star" :size="13" class="lt-check" />
          <b>第{{ item.order }}课</b>
        </span>
        <small class="lt-title">{{ item.titleZh }}</small>
      </button>
    </div>

    <div class="levels-scroll">
      <div class="head-row">
        <div class="head-copy">
          <p class="progress-title">{{ progressTitle }}</p>
          <p v-if="lessonMeta" class="range-line">{{ lessonMeta.syllabusRange }} · {{ lessonMeta.titleEn }}</p>
        </div>
        <button v-if="storyOpen" class="story-pill" type="button" @click="openStory">
          <ui-icon name="book" :size="15" />
          <span>听故事</span>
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
          <span class="gate-badge" aria-hidden="true">
            <ui-icon :name="row.status === 'locked' ? 'lock' : row.icon" :size="22" />
          </span>
          <span class="gate-copy">
            <b class="gate-name">第{{ row.order }}关 · {{ row.titleZh }}</b>
            <small>{{ row.titleEn }}</small>
          </span>
          <span class="gate-mark">
            <ui-icon v-if="row.status === 'cleared'" name="star" :size="13" class="gate-star on" />
            <ui-icon v-else-if="row.isNext" name="play" :size="12" />
            <span>{{ row.isNext ? '现在玩' : STATUS_LABEL[row.status] }}</span>
          </span>
        </button>
      </div>

      <p v-if="lockHint" class="lock-hint show" aria-live="polite">
        {{ lockHint }}
      </p>
    </div>

    <big-button class="start-btn" data-next-level-cta @click="go">
      <ui-icon name="play" :size="18" />
      <span>{{ startLabel }}</span>
    </big-button>
  </div>
</template>

<style scoped>
.chapter-levels {
  display: flex;
  flex-direction: column;
  min-height: 0;
  gap: 10px;
}

.lesson-tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 7px;
  flex-shrink: 0;
}

.lesson-tab {
  min-height: 50px;
  padding: 6px 4px;
  border-radius: 16px;
  background: rgba(255, 253, 248, 0.88);
  border: 1.5px solid rgba(255, 255, 255, 0.94);
  box-shadow: 0 3px 10px rgba(45, 76, 98, 0.08);
  color: var(--ink);
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 2px;
  transition: transform 0.12s ease, background 0.14s ease;
}

.lesson-tab:active {
  transform: translateY(2px);
}

.lesson-tab.done {
  background: linear-gradient(180deg, #effdf3 0%, #d8f6e2 100%);
}

.lesson-tab.locked {
  background: rgba(255, 253, 248, 0.56);
  border-color: rgba(255, 255, 255, 0.65);
  color: #8c7b6b;
  box-shadow: none;
}

.lesson-tab.next {
  background: linear-gradient(180deg, #fffbe6 0%, #ffefc2 100%);
}

.lesson-tab.active {
  background: linear-gradient(180deg, #ffae42 0%, #f5821f 100%);
  border-color: rgba(255, 242, 214, 0.85);
  color: #ffffff;
  box-shadow:
    0 3px 0 #c9620d,
    0 8px 16px rgba(214, 108, 18, 0.24);
}

.lt-top {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 13.5px;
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
  font-size: 10.5px;
  font-weight: 700;
  opacity: 0.82;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.levels-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 2px 2px 6px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 2px 4px 0;
}

.head-copy {
  min-width: 0;
}

.progress-title {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  color: var(--ink);
}

.range-line {
  margin: 2px 0 0;
  font-size: 12.5px;
  font-weight: 650;
  color: var(--muted);
}

.story-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
  min-height: 36px;
  padding: 5px 12px;
  border-radius: 999px;
  background: linear-gradient(180deg, #9b84f7 0%, #7658e6 100%);
  border: 1.5px solid rgba(255, 255, 255, 0.85);
  box-shadow: 0 3px 0 #553ab5;
  color: #ffffff;
  font-size: 13px;
  font-weight: 800;
}

.story-pill:active {
  transform: translateY(2px);
}

.gates {
  display: grid;
  gap: 9px;
}

.gate {
  display: grid;
  grid-template-columns: 44px 1fr auto;
  align-items: center;
  gap: 11px;
  min-height: 62px;
  padding: 9px 12px;
  border-radius: 20px;
  background: rgba(255, 253, 248, 0.94);
  border: 1.5px solid rgba(255, 255, 255, 0.96);
  box-shadow:
    0 3px 0 rgba(188, 165, 128, 0.34),
    0 8px 18px rgba(42, 74, 96, 0.07);
  font-weight: 700;
  color: var(--ink);
  text-align: left;
  transition: transform 0.12s ease;
}

.gate:active {
  transform: translateY(2px);
}

.gate.done {
  background: linear-gradient(180deg, #f3fef6 0%, #dff8e7 100%);
  box-shadow:
    0 3px 0 rgba(124, 198, 152, 0.45),
    0 8px 16px rgba(42, 110, 68, 0.08);
}

.gate.locked {
  background: rgba(255, 253, 248, 0.62);
  border-color: rgba(255, 255, 255, 0.72);
  color: #8c7b6b;
  box-shadow: none;
}

.gate.next {
  background: linear-gradient(180deg, #fffdf2 0%, #fff1c2 100%);
  border-color: #ffd36a;
  box-shadow:
    0 4px 0 rgba(217, 155, 38, 0.55),
    0 12px 22px rgba(217, 155, 38, 0.16);
}

.gate-badge {
  width: 42px;
  height: 42px;
  border-radius: 14px;
  background: #f6efe1;
  display: grid;
  place-items: center;
}

.gate.done .gate-badge {
  background: #c8f1d5;
}

.gate.next .gate-badge {
  background: #ffe69c;
}

.gate.locked .gate-badge {
  background: rgba(226, 214, 196, 0.55);
}

.gate-copy {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.gate-name {
  font-size: 15.5px;
  font-weight: 800;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.gate-copy small {
  font-size: 12px;
  font-weight: 650;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.gate.locked .gate-copy small {
  color: #a39383;
}

.gate-mark {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 11px;
  border-radius: 999px;
  background: #f4ecdc;
  color: #7d6452;
  font-size: 13px;
  font-weight: 800;
  white-space: nowrap;
}

.gate.done .gate-mark {
  background: rgba(255, 255, 255, 0.88);
  color: #267a44;
}

.gate.next .gate-mark {
  background: linear-gradient(180deg, #ffae42 0%, #f5821f 100%);
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(214, 108, 18, 0.28);
}

.gate.locked .gate-mark {
  background: rgba(232, 222, 204, 0.6);
  color: #9e8e7e;
}

.gate-star.on {
  color: #f59e0b;
}

.lock-hint {
  margin: 2px 0 0;
  text-align: center;
  font-size: 13.5px;
  font-weight: 800;
  color: #b45309;
}
</style>
