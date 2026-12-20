<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import animalAvatar from '../components/animalAvatar.vue'
import bigButton from '../components/bigButton.vue'
import chapterLevelList from '../components/chapterLevelList.vue'
import settingsButton from '../components/settingsButton.vue'
import starBar from '../components/starBar.vue'
import uiIcon from '../components/uiIcon.vue'
import { tweenPulse, tweenShake } from '../composables/useMotion'
import { isChapterStoryUnlocked, useProgress } from '../composables/useProgress'
import { playNudge, playTap } from '../composables/useSfx'
import { speakZh } from '../composables/useSpeech'
import {
  CHAPTER_LOBBY_EMOJI,
  chapterKidTitle,
  getChapter,
  getChapterNumber,
  getLesson,
  isAnimalsChapterId,
  listChapters,
} from '../data/chapters'
import {
  chapterLockHint,
  comingSoonCopy,
  nextLevelCtaCopy,
} from '../data/todayTasks'
import { animalByChapter } from '../meadow/meadowConfig'

const CHAPTER_LOCK_HINT = chapterLockHint()
const BIOMES = ['grass', 'jungle', 'sand', 'orchard', 'meadow', 'berry'] as const

const router = useRouter()
const route = useRoute()
const {
  nextLevel,
  lesson,
  nextRoute,
  isChapterUnlocked,
  getChapterProgress,
  getNextLevel,
} = useProgress()

const base = import.meta.env.BASE_URL
const storyBookIcon = `${base}ui/dock-sentences.webp`

const selectedChapterId = computed(() => {
  const raw = route.query.chapter
  const value = Array.isArray(raw) ? raw[0] : raw
  if (typeof value !== 'string' || !isAnimalsChapterId(value)) return ''
  if (!isChapterUnlocked(value)) return ''
  return value
})

const activeLessonId = computed(() => {
  if (!selectedChapterId.value) return ''
  const chapterProgress = getChapterProgress(selectedChapterId.value)
  const raw = route.query.lesson
  const value = Array.isArray(raw) ? raw[0] : raw
  if (typeof value === 'string') {
    const meta = getLesson(value)
    if (meta && meta.chapterId === selectedChapterId.value) {
      const progress = chapterProgress.lessons.find((item) => item.id === meta.id)
      if (progress && progress.status !== 'locked' && progress.status !== 'soon') return meta.id
    }
  }
  const chapterNext = getNextLevel(selectedChapterId.value)
  if (chapterNext?.lessonId) return chapterNext.lessonId
  const firstOpen = chapterProgress.lessons.find(
    (item) => item.status === 'unlocked' || item.status === 'cleared',
  )
  return firstOpen?.id ?? chapterProgress.lessons[0]?.id ?? ''
})

const selectedChapter = computed(() => (selectedChapterId.value ? getChapter(selectedChapterId.value) : undefined))
const selectedLesson = computed(() => (activeLessonId.value ? getLesson(activeLessonId.value) : undefined))
const selectedKidTitle = computed(() => {
  if (selectedChapterId.value) return chapterKidTitle(selectedChapterId.value)
  return ''
})

const selectedAnimalId = computed(() => {
  const chId = selectedChapterId.value || lesson.value?.chapterId || 'ch1'
  const animal = animalByChapter(chId)
  return animal?.id ?? 'bunny'
})

const chapterRows = computed(() => {
  const nextId = nextLevel.value?.chapterId
  return listChapters().map((item, index) => {
    const progress = getChapterProgress(item.id)
    const unlocked = isChapterUnlocked(item.id)
    const animal = animalByChapter(item.id)
    return {
      id: item.id,
      order: index + 1,
      side: index % 2 === 0 ? 'left' : 'right',
      biome: BIOMES[index % BIOMES.length],
      kidTitle: chapterKidTitle(item.id),
      titleEn: item.titleEn,
      emoji: CHAPTER_LOBBY_EMOJI[item.id] ?? '🏝️',
      animalId: animal?.id ?? 'bunny',
      unlocked,
      complete: progress.complete,
      storyOpen: isChapterStoryUnlocked(item.id),
      clearedLessons: progress.clearedLessons,
      lessonTotal: progress.lessonTotal,
      syllabusRange: item.syllabusRange,
      isNext: unlocked && (item.id === nextId || (!nextId && lesson.value?.chapterId === item.id && lesson.value.status === 'soon')),
    }
  })
})

const lobbySub = computed(() => {
  if (selectedLesson.value && selectedChapter.value) {
    return `第${getChapterNumber(selectedChapter.value.id)}章 · 第${selectedLesson.value.order}课 · ${selectedLesson.value.syllabusRange}`
  }
  if (selectedChapter.value) {
    return `第${getChapterNumber(selectedChapter.value.id)}章 · ${selectedChapter.value.syllabusRange}`
  }
  return '点一座亮着的小岛，马上挑关出发'
})

const startLabel = computed(() => {
  if (lesson.value?.status === 'soon') return comingSoonCopy()
  if (!nextLevel.value) return '看章节奖励'
  const meta = getLesson(nextLevel.value.lessonId)
  return nextLevelCtaCopy(
    nextLevel.value.order,
    nextLevel.value.titleZh,
    getChapterNumber(nextLevel.value.chapterId),
    meta?.order,
  )
})

const nextRowEl = ref<HTMLElement | null>(null)
const lockHint = ref('')
const storyHint = ref('')
const hintTimer = ref<number | null>(null)

function clearHintTimer() {
  if (hintTimer.value != null) {
    window.clearTimeout(hintTimer.value)
    hintTimer.value = null
  }
}

function showChapterLockHint() {
  lockHint.value = CHAPTER_LOCK_HINT
  void speakZh(CHAPTER_LOCK_HINT)
  clearHintTimer()
  hintTimer.value = window.setTimeout(() => {
    lockHint.value = ''
    hintTimer.value = null
  }, 2200)
}

function bindNextRow(el: Element | null, isNext: boolean) {
  if (isNext && el instanceof HTMLElement) nextRowEl.value = el
}

function goChapters() {
  playTap()
  void router.replace({ path: '/animal-island' })
}

function goHome() {
  playTap()
  void router.push('/')
}

function openStory(row: (typeof chapterRows.value)[number]) {
  if (!row.storyOpen) {
    playNudge()
    const line = '四课都玩完，就能听这一章的故事。'
    storyHint.value = line
    void speakZh(line)
    clearHintTimer()
    hintTimer.value = window.setTimeout(() => {
      storyHint.value = ''
      hintTimer.value = null
    }, 2200)
    return
  }
  playTap()
  void router.push(`/chapter-story/${row.id}`)
}

function openChapter(row: (typeof chapterRows.value)[number], event: MouseEvent) {
  const target = event.currentTarget instanceof HTMLElement ? event.currentTarget : null
  if (!row.unlocked) {
    playNudge()
    void tweenShake(target, 6)
    showChapterLockHint()
    return
  }
  playTap()
  void router.push({ path: '/animal-island', query: { chapter: row.id } })
}

function goNext() {
  playTap()
  void router.push(nextRoute.value)
}

onMounted(async () => {
  await nextTick()
  if (nextRowEl.value) {
    nextRowEl.value.scrollIntoView({ block: 'center', behavior: 'smooth' })
    void tweenPulse(nextRowEl.value)
  }
})

onBeforeUnmount(() => {
  clearHintTimer()
})
</script>

<template>
  <section class="screen island-lobby" :class="{ 'map-mode': !selectedChapterId }">
    <div class="sea-decor" aria-hidden="true">
      <span class="sea-glow g1" />
      <span class="sea-glow g2" />
    </div>

    <header class="top-row">
      <div v-if="selectedChapterId" class="top-nav-group">
        <button
          class="ghost-btn"
          type="button"
          data-back-chapters
          @click="goChapters"
        >
          ← 地图
        </button>
        <button class="home-pill-btn" type="button" aria-label="回首页" @click="goHome">
          <ui-icon name="home" :size="20" />
        </button>
      </div>
      <button v-else class="ghost-btn" type="button" @click="goHome">← 首页</button>
      <div class="top-tools">
        <star-bar />
        <settings-button />
      </div>
    </header>

    <div class="lobby-bar">
      <div class="mini-island-badge" aria-hidden="true">
        <animal-avatar class="mini-buddy" :animal-id="selectedAnimalId" />
      </div>
      <div class="lobby-copy">
        <h1>{{ selectedKidTitle || '选岛地图' }}</h1>
        <p>{{ lobbySub }}</p>
      </div>
    </div>

    <p v-if="lockHint || storyHint" class="toast-hint popin" aria-live="polite">
      {{ storyHint || lockHint }}
    </p>

    <div class="lobby-body" :class="{ 'lesson-open': Boolean(selectedChapterId) }">
      <template v-if="selectedChapterId && activeLessonId">
        <chapter-level-list class="level-fill" :chapter-id="selectedChapterId" :lesson-id="activeLessonId" />
      </template>

      <template v-else>
        <div class="saga-ocean" role="list" aria-label="十二章海岛地图">
          <div
            v-for="(row, idx) in chapterRows"
            :key="row.id"
            :ref="(el) => bindNextRow(el as Element | null, row.isNext)"
            class="saga-stop"
            :class="[
              row.side,
              row.biome,
              {
                done: row.complete,
                locked: !row.unlocked,
                next: row.isNext,
              },
            ]"
            role="listitem"
            :data-chapter-entry="row.id"
            :data-chapter-unlocked="row.unlocked ? '1' : '0'"
            :data-next-chapter="row.isNext ? '1' : '0'"
          >
            <div v-if="idx < chapterRows.length - 1" class="stepping-stones" aria-hidden="true">
              <span class="stone s1" />
              <span class="stone s2" />
              <span class="stone s3" />
            </div>

            <div class="islet-cluster">
              <button
                class="islet-btn"
                type="button"
                :aria-label="`${row.kidTitle}，${row.unlocked ? `${row.syllabusRange} ${row.clearedLessons}/${row.lessonTotal} 课` : CHAPTER_LOCK_HINT}`"
                @click="openChapter(row, $event)"
              >
                <span class="islet-aura" aria-hidden="true" />

                <span class="animal-wrap" aria-hidden="true">
                  <animal-avatar class="islet-animal" :animal-id="row.animalId" />
                </span>

                <span class="islet-land" aria-hidden="true" />

                <span v-if="row.isNext" class="play-badge">
                  <ui-icon name="play" :size="12" />
                  <span>现在玩</span>
                </span>
                <span v-else-if="!row.unlocked" class="lock-medallion" aria-hidden="true">
                  <ui-icon name="lock" :size="18" />
                </span>

                <span class="islet-stars" aria-hidden="true">
                  <span
                    v-for="s in row.lessonTotal"
                    :key="s"
                    class="mini-star"
                    :class="{ on: s <= row.clearedLessons }"
                  >★</span>
                </span>

                <span class="island-plaque">
                  <span class="plaque-num">{{ row.order }}</span>
                  <span class="plaque-copy">
                    <b>{{ row.kidTitle }}</b>
                    <small>{{ row.syllabusRange }}</small>
                  </span>
                </span>
              </button>

              <button
                class="story-chip"
                :class="{ locked: !row.storyOpen }"
                type="button"
                :data-story-chip="row.id"
                :aria-label="row.storyOpen ? `听第${row.order}章故事` : `第${row.order}章故事还锁着`"
                @click="openStory(row)"
              >
                <img :src="storyBookIcon" alt="" class="story-icon" />
                <span v-if="row.storyOpen" class="story-tag">故事</span>
                <span v-else class="story-lock" aria-hidden="true">
                  <ui-icon name="lock" :size="13" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </template>
    </div>

    <div v-if="!selectedChapterId" class="sticky-footer">
      <big-button class="start-btn" data-next-level-cta @click="goNext">
        <ui-icon name="play" :size="18" />
        <span>{{ startLabel }}</span>
      </big-button>
    </div>
  </section>
</template>

<style scoped>
.island-lobby {
  gap: 10px;
  height: 100dvh;
  max-height: 100dvh;
  overflow: hidden;
  padding-bottom: max(14px, env(safe-area-inset-bottom));
}

.island-lobby.map-mode {
  background:
    radial-gradient(ellipse 90% 24% at 50% 0%, #98e1f4 0%, transparent 72%),
    linear-gradient(180deg, #5ec9de 0%, #3fb5cc 52%, #2c9fb8 100%);
}

.sea-decor {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 0;
}

.sea-glow {
  position: absolute;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0) 70%);
}

.sea-glow.g1 {
  width: 300px;
  height: 300px;
  left: -120px;
  top: 18%;
}

.sea-glow.g2 {
  width: 280px;
  height: 280px;
  right: -110px;
  top: 54%;
}

.top-row,
.lobby-bar,
.sticky-footer {
  position: relative;
  z-index: 4;
  flex-shrink: 0;
}

.top-tools {
  display: flex;
  align-items: center;
  gap: 8px;
}

.lobby-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 14px;
  border-radius: 22px;
  background: rgba(255, 253, 248, 0.9);
  border: 1.5px solid rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(10px);
  box-shadow: 0 10px 24px rgba(28, 76, 96, 0.1);
}

.mini-island-badge {
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  border-radius: 16px;
  background: linear-gradient(180deg, #dff8d2 0%, #b3e89c 100%);
  border: 1.5px solid #ffffff;
  box-shadow: 0 3px 8px rgba(72, 134, 62, 0.18);
  display: grid;
  place-items: center;
  padding: 3px;
}

.mini-island-badge .mini-buddy {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.lobby-copy {
  min-width: 0;
  flex: 1;
}

.lobby-copy h1 {
  margin: 0;
  font-size: 19px;
  font-weight: 800;
  line-height: 1.15;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.lobby-copy p {
  margin: 2px 0 0;
  font-size: 13px;
  font-weight: 650;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.toast-hint {
  position: relative;
  z-index: 5;
  margin: 0 auto;
  padding: 6px 15px;
  border-radius: 999px;
  background: #fff8dc;
  border: 1.5px solid #ffffff;
  color: #8a4e0c;
  font-size: 13.5px;
  font-weight: 800;
  box-shadow: 0 6px 16px rgba(134, 88, 22, 0.16);
}

.lobby-body {
  position: relative;
  z-index: 2;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 4px 2px 14px;
}

.lobby-body.lesson-open {
  overflow: hidden;
}

.level-fill {
  flex: 1;
  min-height: 0;
}

.saga-ocean {
  display: flex;
  flex-direction: column;
  gap: 28px;
  padding: 12px 6px 28px;
}

.saga-stop {
  position: relative;
  display: flex;
  width: 100%;
}

.saga-stop.left {
  justify-content: flex-start;
  padding-left: 5%;
}

.saga-stop.right {
  justify-content: flex-end;
  padding-right: 5%;
}

.stepping-stones {
  position: absolute;
  bottom: -26px;
  left: 50%;
  width: 90px;
  height: 34px;
  transform: translateX(-50%);
  pointer-events: none;
  z-index: 0;
}

.stone {
  position: absolute;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.62);
  box-shadow: 0 2px 6px rgba(20, 82, 96, 0.18);
}

.saga-stop.left .stone.s1 { left: 16px; top: 3px; }
.saga-stop.left .stone.s2 { left: 42px; top: 14px; }
.saga-stop.left .stone.s3 { left: 68px; top: 24px; }

.saga-stop.right .stone.s1 { right: 16px; top: 3px; }
.saga-stop.right .stone.s2 { right: 42px; top: 14px; }
.saga-stop.right .stone.s3 { right: 68px; top: 24px; }

.islet-cluster {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 12px;
}

.saga-stop.right .islet-cluster {
  flex-direction: row-reverse;
}

.islet-btn {
  position: relative;
  width: 214px;
  min-height: 164px;
  padding: 8px 10px 8px;
  background: transparent;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  transition: transform 0.16s ease;
}

.islet-btn:active {
  transform: translateY(3px) scale(0.98);
}

.islet-aura {
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 24px;
  height: 70px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.42);
  background: radial-gradient(ellipse at 50% 50%, rgba(210, 255, 255, 0.36) 0%, transparent 72%);
  pointer-events: none;
}

.saga-stop.done .islet-aura {
  border-color: rgba(255, 232, 128, 0.85);
  box-shadow: 0 0 18px rgba(255, 218, 76, 0.48);
}

.saga-stop.next .islet-aura {
  border: 3px solid rgba(255, 214, 114, 0.95);
  box-shadow: 0 0 24px rgba(255, 184, 68, 0.56);
  animation: pulse 2.2s ease-in-out infinite;
}

.islet-land {
  position: absolute;
  left: 18px;
  right: 18px;
  bottom: 30px;
  height: 58px;
  border-radius: 50%;
  background: radial-gradient(ellipse at 50% 32%, #a5ea7f 0%, #6ac252 72%, #509e3c 100%);
  border-bottom: 8px solid #d6b687;
  box-shadow:
    inset 0 3px 0 rgba(255, 255, 255, 0.48),
    0 10px 18px rgba(14, 72, 86, 0.26);
  z-index: 1;
}

.saga-stop.sand .islet-land {
  background: radial-gradient(ellipse at 50% 32%, #ffefb5 0%, #f2cd72 72%, #d8ad4d 100%);
}

.saga-stop.jungle .islet-land {
  background: radial-gradient(ellipse at 50% 32%, #8be082 0%, #48ab62 72%, #33864b 100%);
}

.saga-stop.orchard .islet-land {
  background: radial-gradient(ellipse at 50% 32%, #beee82 0%, #7fc54e 72%, #609e35 100%);
}

.saga-stop.berry .islet-land {
  background: radial-gradient(ellipse at 50% 32%, #a9e99f 0%, #63bd75 72%, #489558 100%);
}

.saga-stop.locked .islet-land {
  filter: saturate(0.55) brightness(0.95);
  opacity: 0.85;
}

.animal-wrap {
  position: relative;
  z-index: 2;
  width: 90px;
  height: 90px;
  margin-bottom: 14px;
  display: grid;
  place-items: center;
}

.islet-animal {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 8px 10px rgba(24, 62, 74, 0.24));
}

.saga-stop.locked .islet-animal {
  filter: saturate(0.28) brightness(0.96) opacity(0.68);
}

.play-badge {
  position: absolute;
  top: 4px;
  right: 10px;
  z-index: 4;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 11px;
  border-radius: 999px;
  background: linear-gradient(180deg, #ffae42 0%, #f5821f 100%);
  border: 1.5px solid #ffffff;
  color: #ffffff;
  font-size: 13px;
  font-weight: 800;
  box-shadow: 0 4px 12px rgba(176, 82, 10, 0.32);
  animation: floaty 2.2s ease-in-out infinite;
}

.lock-medallion {
  position: absolute;
  right: 18px;
  bottom: 52px;
  z-index: 4;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: rgba(255, 253, 248, 0.94);
  border: 1.5px solid #ffffff;
  display: grid;
  place-items: center;
  box-shadow: 0 4px 10px rgba(24, 66, 84, 0.2);
}

.islet-stars {
  position: relative;
  z-index: 3;
  display: inline-flex;
  gap: 3px;
  padding: 2px 9px;
  border-radius: 999px;
  background: rgba(24, 68, 84, 0.34);
  backdrop-filter: blur(4px);
  margin-bottom: 5px;
}

.mini-star {
  font-size: 13px;
  line-height: 1;
  color: rgba(255, 255, 255, 0.42);
}

.mini-star.on {
  color: #ffd84a;
}

.island-plaque {
  position: relative;
  z-index: 3;
  min-width: 156px;
  padding: 5px 12px 5px 7px;
  border-radius: 18px;
  background: rgba(255, 253, 248, 0.95);
  border: 1.5px solid #ffffff;
  box-shadow:
    0 4px 0 rgba(28, 96, 114, 0.22),
    0 10px 20px rgba(18, 68, 84, 0.16);
  color: var(--ink);
  display: flex;
  align-items: center;
  gap: 8px;
}

.plaque-num {
  width: 28px;
  height: 28px;
  border-radius: 10px;
  background: linear-gradient(180deg, #ffae42 0%, #f5821f 100%);
  color: #ffffff;
  font-size: 14px;
  font-weight: 800;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.saga-stop.locked .plaque-num {
  background: #dfd6c7;
  color: #7d6d5c;
}

.plaque-copy {
  display: grid;
  text-align: left;
  line-height: 1.15;
}

.plaque-copy b {
  font-size: 14px;
  font-weight: 800;
}

.plaque-copy small {
  font-size: 11px;
  font-weight: 700;
  color: var(--muted);
}

.story-chip {
  position: relative;
  width: 58px;
  height: 58px;
  padding: 5px;
  border-radius: 20px;
  background: rgba(255, 253, 248, 0.94);
  border: 1.5px solid #ffffff;
  color: var(--ink);
  font-size: 11px;
  font-weight: 800;
  box-shadow:
    0 4px 0 rgba(28, 96, 114, 0.2),
    0 10px 18px rgba(18, 68, 84, 0.14);
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 1px;
}

.story-chip:active {
  transform: translateY(2px);
}

.story-icon {
  width: 30px;
  height: 30px;
  object-fit: contain;
}

.story-tag {
  line-height: 1;
}

.story-lock {
  position: absolute;
  right: -3px;
  bottom: -3px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #fffdf8;
  border: 1.5px solid #ffffff;
  display: grid;
  place-items: center;
  box-shadow: 0 2px 6px rgba(24, 66, 84, 0.16);
}

.story-chip.locked {
  background: rgba(255, 253, 248, 0.62);
}

.story-chip.locked .story-icon {
  filter: grayscale(0.65) opacity(0.55);
}

.sticky-footer {
  padding-top: 2px;
}

@media (min-width: 640px) {
  .saga-stop.left {
    padding-left: 12%;
  }

  .saga-stop.right {
    padding-right: 12%;
  }

  .islet-btn {
    width: 248px;
    min-height: 176px;
  }

  .animal-wrap {
    width: 102px;
    height: 102px;
  }
}
</style>
