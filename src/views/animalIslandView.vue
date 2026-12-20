<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import animalAvatar from '../components/animalAvatar.vue'
import bigButton from '../components/bigButton.vue'
import chapterLessonList from '../components/chapterLessonList.vue'
import chapterLevelList from '../components/chapterLevelList.vue'
import settingsButton from '../components/settingsButton.vue'
import starBar from '../components/starBar.vue'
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
} = useProgress()

const base = import.meta.env.BASE_URL
const storyBookIcon = `${base}ui/dock-sentences.webp`
const albumIcon = `${base}ui/dock-album.webp`

const selectedChapterId = computed(() => {
  const raw = route.query.chapter
  const value = Array.isArray(raw) ? raw[0] : raw
  if (typeof value !== 'string' || !isAnimalsChapterId(value)) return ''
  if (!isChapterUnlocked(value)) return ''
  return value
})

const selectedLessonId = computed(() => {
  if (!selectedChapterId.value) return ''
  const raw = route.query.lesson
  const value = Array.isArray(raw) ? raw[0] : raw
  if (typeof value !== 'string') return ''
  const meta = getLesson(value)
  if (!meta || meta.chapterId !== selectedChapterId.value) return ''
  const progress = getChapterProgress(selectedChapterId.value).lessons.find((item) => item.id === meta.id)
  if (!progress || progress.status === 'locked' || progress.status === 'soon') return ''
  return meta.id
})

const selectedChapter = computed(() => (selectedChapterId.value ? getChapter(selectedChapterId.value) : undefined))
const selectedLesson = computed(() => (selectedLessonId.value ? getLesson(selectedLessonId.value) : undefined))
const selectedKidTitle = computed(() => {
  if (selectedLesson.value) return selectedLesson.value.titleZh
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
  if (selectedLesson.value) {
    return `第${getChapterNumber(selectedLesson.value.chapterId)}章 · 第${selectedLesson.value.order}课 · ${selectedLesson.value.syllabusRange}`
  }
  if (selectedChapter.value) {
    return `第${getChapterNumber(selectedChapter.value.id)}章 · ${selectedChapter.value.syllabusRange}`
  }
  return '点亮一座小岛，解锁新伙伴与故事'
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
  if (selectedLessonId.value && selectedChapterId.value) {
    void router.replace({ path: '/animal-island', query: { chapter: selectedChapterId.value } })
    return
  }
  void router.replace({ path: '/animal-island' })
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
      <span class="foam f1" />
      <span class="foam f2" />
      <span class="foam f3" />
    </div>

    <header class="top-row">
      <button
        v-if="selectedChapterId"
        class="ghost-btn"
        type="button"
        data-back-chapters
        @click="goChapters"
      >
        ← {{ selectedLessonId ? '选课' : '海岛地图' }}
      </button>
      <button v-else class="ghost-btn" type="button" @click="router.push('/')">← 首页</button>
      <div class="top-tools">
        <button class="mini-album-pill" type="button" aria-label="贴纸相册" @click="router.push('/sticker-album')">
          <img :src="albumIcon" alt="" />
        </button>
        <star-bar />
        <settings-button />
      </div>
    </header>

    <div class="lobby-bar">
      <div class="mini-island-badge" aria-hidden="true">
        <animal-avatar class="mini-buddy" :animal-id="selectedAnimalId" />
      </div>
      <div class="lobby-copy">
        <h1>{{ selectedKidTitle || '动物群岛' }}</h1>
        <p>{{ lobbySub }}</p>
      </div>
    </div>

    <p v-if="lockHint || storyHint" class="toast-hint popin" aria-live="polite">
      {{ storyHint || lockHint }}
    </p>

    <div class="lobby-body" :class="{ 'lesson-open': Boolean(selectedLessonId) }">
      <template v-if="selectedLessonId">
        <chapter-level-list class="level-fill" :chapter-id="selectedChapterId" :lesson-id="selectedLessonId" />
      </template>

      <template v-else-if="selectedChapterId">
        <chapter-lesson-list :chapter-id="selectedChapterId" />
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
                <span class="signpost" aria-hidden="true">{{ row.order }}</span>

                <span class="animal-wrap" aria-hidden="true">
                  <animal-avatar class="islet-animal" :animal-id="row.animalId" />
                  <span v-if="!row.unlocked" class="cloud-veil">
                    <span class="cloud-puff p1" />
                    <span class="cloud-puff p2" />
                  </span>
                </span>

                <span class="islet-land" aria-hidden="true" />

                <span v-if="row.isNext" class="play-badge">▶ 现在玩</span>
                <span v-else-if="!row.unlocked" class="clay-padlock" aria-hidden="true">
                  <svg viewBox="0 0 32 36">
                    <path d="M9 15v-4a7 7 0 0 1 14 0v4" fill="none" stroke="#B7A99A" stroke-width="4" stroke-linecap="round" />
                    <rect x="4" y="14" width="24" height="19" rx="6" fill="#FFD34E" stroke="#C8880A" stroke-width="2" />
                    <circle cx="16" cy="22" r="2.6" fill="#5A370C" />
                    <path d="M16 24v4" stroke="#5A370C" stroke-width="2.6" stroke-linecap="round" />
                  </svg>
                </span>

                <span class="islet-stars" aria-hidden="true">
                  <span
                    v-for="s in row.lessonTotal"
                    :key="s"
                    class="mini-star"
                    :class="{ on: s <= row.clearedLessons }"
                  >★</span>
                </span>

                <span class="wood-plaque">
                  <b>{{ row.kidTitle }}</b>
                  <small>{{ row.syllabusRange }}</small>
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
                <span>{{ row.storyOpen ? '故事' : '🔒' }}</span>
              </button>
            </div>
          </div>
        </div>
      </template>
    </div>

    <div v-if="!selectedChapterId" class="sticky-footer">
      <big-button class="start-btn" data-next-level-cta @click="goNext">▶ {{ startLabel }}</big-button>
    </div>
  </section>
</template>

<style scoped>
.island-lobby {
  gap: 8px;
  height: 100dvh;
  max-height: 100dvh;
  overflow: hidden;
  padding-bottom: max(12px, env(safe-area-inset-bottom));
}

.island-lobby.map-mode {
  background:
    radial-gradient(ellipse 90% 24% at 50% 0%, #9ee6f6 0%, transparent 72%),
    linear-gradient(180deg, #54c6dc 0%, #2eb5cb 48%, #229fb6 100%);
}

.sea-decor {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 0;
}

.foam {
  position: absolute;
  width: 180px;
  height: 360px;
  border-radius: 50%;
  border: 5px solid rgba(255, 255, 255, 0.34);
  filter: blur(0.4px);
}

.foam.f1 {
  left: -120px;
  top: 16%;
}

.foam.f2 {
  right: -126px;
  top: 42%;
}

.foam.f3 {
  left: -116px;
  bottom: 8%;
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

.mini-album-pill {
  width: 50px;
  height: 50px;
  padding: 6px;
  border-radius: 18px;
  background: linear-gradient(180deg, #ffe885 0%, #f6c338 100%);
  border: 2px solid #ffffff;
  box-shadow: 0 5px 0 #c79110;
  display: grid;
  place-items: center;
}

.mini-album-pill:active {
  transform: translateY(3px);
}

.mini-album-pill img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.lobby-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 14px;
  border-radius: 24px;
  background: rgba(255, 252, 244, 0.88);
  border: 2px solid rgba(255, 255, 255, 0.94);
  box-shadow: 0 6px 0 rgba(36, 98, 114, 0.16);
}

.mini-island-badge {
  width: 52px;
  height: 52px;
  flex-shrink: 0;
  border-radius: 18px;
  background: radial-gradient(circle at 50% 40%, #c4f3b6 0%, #7ad170 100%);
  border: 2px solid #ffffff;
  box-shadow: 0 3px 0 #4ea046;
  display: grid;
  place-items: center;
  padding: 3px;
}

.mini-island-badge img,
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
  font-size: 21px;
  font-weight: 800;
  line-height: 1.15;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.lobby-copy p {
  margin: 2px 0 0;
  font-size: 14px;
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
  padding: 6px 16px;
  border-radius: 999px;
  background: #fff6d4;
  border: 2px solid #ffffff;
  color: #8c4c0a;
  font-size: 14px;
  font-weight: 800;
  box-shadow: 0 4px 0 rgba(164, 108, 22, 0.24);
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
  padding: 6px 4px 16px;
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
  gap: 26px;
  padding: 14px 8px 28px;
}

.saga-stop {
  position: relative;
  display: flex;
  width: 100%;
}

.saga-stop.left {
  justify-content: flex-start;
  padding-left: 6%;
}

.saga-stop.right {
  justify-content: flex-end;
  padding-right: 6%;
}

.stepping-stones {
  position: absolute;
  bottom: -28px;
  left: 50%;
  width: 90px;
  height: 36px;
  transform: translateX(-50%);
  pointer-events: none;
  z-index: 0;
}

.stone {
  position: absolute;
  width: 18px;
  height: 12px;
  border-radius: 50%;
  background: linear-gradient(180deg, #dfd2bc 0%, #b5a084 100%);
  box-shadow: 0 3px 0 rgba(20, 82, 96, 0.35);
}

.saga-stop.left .stone.s1 { left: 10px; top: 2px; }
.saga-stop.left .stone.s2 { left: 38px; top: 13px; }
.saga-stop.left .stone.s3 { left: 66px; top: 24px; }

.saga-stop.right .stone.s1 { right: 10px; top: 2px; }
.saga-stop.right .stone.s2 { right: 38px; top: 13px; }
.saga-stop.right .stone.s3 { right: 66px; top: 24px; }

.islet-cluster {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 10px;
}

.saga-stop.right .islet-cluster {
  flex-direction: row-reverse;
}

.islet-btn {
  position: relative;
  width: 214px;
  min-height: 164px;
  padding: 8px 10px 10px;
  background: transparent;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  transition: transform 0.16s ease;
}

.islet-btn:active {
  transform: translateY(4px) scale(0.98);
}

.islet-aura {
  position: absolute;
  left: 6px;
  right: 6px;
  bottom: 20px;
  height: 76px;
  border-radius: 50%;
  border: 3px solid rgba(255, 255, 255, 0.45);
  background: radial-gradient(ellipse at 50% 50%, rgba(190, 255, 255, 0.4) 0%, transparent 72%);
  pointer-events: none;
}

.saga-stop.done .islet-aura {
  border-color: #ffe270;
  box-shadow: 0 0 20px rgba(255, 218, 76, 0.65);
}

.saga-stop.next .islet-aura {
  border: 4px solid #ffb347;
  box-shadow: 0 0 24px rgba(255, 148, 46, 0.78);
  animation: pulse 2s ease-in-out infinite;
}

.islet-land {
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: 26px;
  height: 66px;
  border-radius: 50%;
  background: radial-gradient(ellipse at 50% 35%, #95e26b 0%, #5cb844 70%, #489434 100%);
  border-bottom: 10px solid #7c522b;
  box-shadow:
    inset 0 4px 0 rgba(255, 255, 255, 0.42),
    0 8px 14px rgba(14, 72, 86, 0.34);
  z-index: 1;
}

.saga-stop.sand .islet-land {
  background: radial-gradient(ellipse at 50% 35%, #ffeaa0 0%, #f1c86a 72%, #d9a748 100%);
}

.saga-stop.jungle .islet-land {
  background: radial-gradient(ellipse at 50% 35%, #7ed976 0%, #3ca258 72%, #2c7e44 100%);
}

.saga-stop.orchard .islet-land {
  background: radial-gradient(ellipse at 50% 35%, #b5ea74 0%, #76bf44 72%, #59982e 100%);
}

.saga-stop.berry .islet-land {
  background: radial-gradient(ellipse at 50% 35%, #9ee493 0%, #5bb66d 72%, #428f52 100%);
}

.signpost {
  position: absolute;
  left: 22px;
  bottom: 66px;
  z-index: 3;
  min-width: 34px;
  height: 30px;
  padding: 0 8px;
  border-radius: 10px;
  background: linear-gradient(180deg, #b97a42 0%, #8e5424 100%);
  border: 2px solid #e0ad78;
  color: #fffdf7;
  font-size: 16px;
  font-weight: 800;
  display: grid;
  place-items: center;
  box-shadow: 0 4px 0 #5d3312;
}

.signpost::after {
  content: '';
  position: absolute;
  bottom: -10px;
  width: 7px;
  height: 10px;
  background: #6f3f18;
  border-radius: 2px;
}

.animal-wrap {
  position: relative;
  z-index: 2;
  width: 92px;
  height: 92px;
  margin-bottom: 18px;
  display: grid;
  place-items: center;
}

.islet-animal {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 6px 8px rgba(34, 24, 12, 0.28));
}

.saga-stop.locked .islet-animal {
  filter: saturate(0.35) brightness(0.92) opacity(0.7);
}

.cloud-veil {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.cloud-puff {
  position: absolute;
  border-radius: 999px;
  background: linear-gradient(180deg, #ffffff 0%, #e7f3f9 100%);
  box-shadow:
    inset 0 -3px 0 #c9dfec,
    0 5px 10px rgba(24, 70, 92, 0.18);
}

.cloud-puff.p1 {
  width: 66px;
  height: 34px;
  left: -8px;
  bottom: 8px;
}

.cloud-puff.p2 {
  width: 62px;
  height: 32px;
  right: -8px;
  bottom: 14px;
}

.play-badge {
  position: absolute;
  top: 6px;
  right: 12px;
  z-index: 4;
  padding: 5px 12px;
  border-radius: 999px;
  background: linear-gradient(180deg, #ffd46b 0%, #ff8224 100%);
  border: 2px solid #ffffff;
  color: #ffffff;
  font-size: 14px;
  font-weight: 800;
  text-shadow: 0 1px 0 rgba(146, 52, 4, 0.55);
  box-shadow: 0 4px 0 #bd4a06;
  animation: floaty 2s ease-in-out infinite;
}

.clay-padlock {
  position: absolute;
  right: 16px;
  bottom: 42px;
  z-index: 4;
  width: 34px;
  height: 38px;
  filter: drop-shadow(0 4px 5px rgba(42, 28, 12, 0.3));
}

.islet-stars {
  position: relative;
  z-index: 3;
  display: inline-flex;
  gap: 4px;
  padding: 2px 10px;
  border-radius: 999px;
  background: rgba(68, 42, 18, 0.45);
  margin-bottom: 4px;
}

.mini-star {
  font-size: 15px;
  line-height: 1;
  color: rgba(255, 255, 255, 0.35);
}

.mini-star.on {
  color: #ffd84a;
  text-shadow: 0 1px 4px rgba(255, 196, 18, 0.7);
}

.wood-plaque {
  position: relative;
  z-index: 3;
  min-width: 148px;
  padding: 4px 12px 5px;
  border-radius: 14px;
  background: linear-gradient(180deg, #a96d38 0%, #7f4c20 100%);
  border: 2px solid #d7a16d;
  box-shadow: 0 4px 0 #532e10;
  color: #fffdf7;
  display: grid;
  justify-items: center;
  line-height: 1.15;
}

.wood-plaque b {
  font-size: 15px;
  font-weight: 800;
}

.wood-plaque small {
  font-size: 11px;
  font-weight: 700;
  color: #ffe5c2;
}

.story-chip {
  width: 62px;
  height: 62px;
  padding: 6px 4px 4px;
  border-radius: 22px;
  background: linear-gradient(180deg, #fffdf8 0%, #f6e6c7 100%);
  border: 2px solid #ffffff;
  color: var(--ink);
  font-size: 12px;
  font-weight: 800;
  box-shadow:
    0 5px 0 #cdb286,
    0 8px 16px rgba(18, 68, 84, 0.2);
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 1px;
}

.story-chip:active {
  transform: translateY(3px);
}

.story-icon {
  width: 34px;
  height: 34px;
  object-fit: contain;
}

.story-chip.locked {
  background: rgba(235, 244, 248, 0.75);
  box-shadow: 0 4px 0 rgba(36, 90, 106, 0.22);
}

.story-chip.locked .story-icon {
  filter: grayscale(0.85) opacity(0.5);
}

.sticky-footer {
  padding-top: 4px;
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
    min-height: 180px;
  }

  .animal-wrap {
    width: 106px;
    height: 106px;
  }
}
</style>
