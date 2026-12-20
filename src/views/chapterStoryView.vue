<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import bigButton from '../components/bigButton.vue'
import slowSpeechPill from '../components/slowSpeechPill.vue'
import starBar from '../components/starBar.vue'
import uiIcon from '../components/uiIcon.vue'
import { claimChapterStoryStar, isChapterStoryUnlocked } from '../composables/useProgress'
import { useSpeakPageLock } from '../composables/useSpeakPageLock'
import { playPop, speakStoryLine, stopSpeech, warmChapterStoryAudio } from '../composables/useSpeech'
import { CHAPTER_LOBBY_EMOJI, chapterKidTitle, getChapter, getChapterNumber } from '../data/chapters'
import { getChapterStory, storyAudioFile, storyImageFile } from '../data/chapterStories'

const CLAY = ['#ffe8c2', '#d7f3c8', '#cfe9ff', '#ffe0ea', '#fff3b0', '#e4d9ff', '#d4f4ef', '#ffd7c2']

const route = useRoute()
const router = useRouter()
const pageIndex = ref(0)
const starNote = ref('')
const speakingLang = ref<'en' | 'zh' | ''>('')
const imgLoaded = ref(false)
const { pageLocked, withPageLock, swipeNav } = useSpeakPageLock()
let alive = true

const chapterId = computed(() => {
  const raw = route.params.chapterId
  return typeof raw === 'string' ? raw : ''
})
const story = computed(() => getChapterStory(chapterId.value))
const unlocked = computed(() => isChapterStoryUnlocked(chapterId.value))
const chapterNo = computed(() => getChapterNumber(chapterId.value) || 1)
const titleZh = computed(() => story.value?.titleZh || chapterKidTitle(chapterId.value) || '这一章的故事')
const titleEn = computed(() => story.value?.titleEn || getChapter(chapterId.value)?.titleEn || 'Story')
const pages = computed(() => (unlocked.value ? story.value?.pages ?? [] : []))
const page = computed(() => pages.value[pageIndex.value])
const pageCount = computed(() => pages.value.length)
const isLast = computed(() => pageCount.value > 0 && pageIndex.value >= pageCount.value - 1)
const sceneSrc = computed(() => storyImageFile(chapterNo.value, pageIndex.value + 1))

function preloadNeighborImages() {
  if (typeof Image === 'undefined' || !unlocked.value) return
  for (const offset of [2, 3]) {
    const targetPage = pageIndex.value + offset
    if (targetPage <= pageCount.value) {
      const nextUrl = storyImageFile(chapterNo.value, targetPage)
      if (nextUrl) {
        const pre = new Image()
        pre.decoding = 'async'
        pre.src = nextUrl
      }
    }
  }
}

watch(sceneSrc, () => {
  imgLoaded.value = false
  preloadNeighborImages()
})

watch(chapterId, () => {
  pageIndex.value = 0
  starNote.value = ''
})

watch(
  () => [chapterId.value, unlocked.value, pageCount.value] as const,
  () => {
    if (!unlocked.value || pageCount.value < 1) return
    const files: string[] = []
    for (let p = 1; p <= pageCount.value; p += 1) {
      files.push(storyAudioFile(chapterNo.value, p, 'en'))
      files.push(storyAudioFile(chapterNo.value, p, 'zh'))
    }
    void warmChapterStoryAudio(files)
    preloadNeighborImages()
  },
  { immediate: true },
)

function clayColor(hint: string, index: number): string {
  let hash = index * 17
  for (const ch of hint) hash = (hash + ch.charCodeAt(0) * 13) % 997
  return CLAY[hash % CLAY.length] ?? CLAY[0]
}

function sceneEmoji(hint: string): string {
  const found = hint.match(/\p{Extended_Pictographic}/u)
  if (found?.[0]) return found[0]
  return CHAPTER_LOBBY_EMOJI[chapterId.value] ?? '📖'
}

async function hearEn() {
  if (!page.value || !alive) return
  const text = page.value.en
  const file = storyAudioFile(chapterNo.value, pageIndex.value + 1, 'en')
  speakingLang.value = 'en'
  try {
    await withPageLock(text, 'en-US', () => speakStoryLine(file, text, 'en-US'))
  } finally {
    if (speakingLang.value === 'en') speakingLang.value = ''
  }
}

async function hearZh() {
  if (!page.value || !alive) return
  const text = page.value.zh
  const file = storyAudioFile(chapterNo.value, pageIndex.value + 1, 'zh')
  speakingLang.value = 'zh'
  try {
    await withPageLock(text, 'zh-CN', () => speakStoryLine(file, text, 'zh-CN'))
  } finally {
    if (speakingLang.value === 'zh') speakingLang.value = ''
  }
}

function goPrev() {
  if (pageLocked.value || pageIndex.value <= 0) return
  stopSpeech()
  speakingLang.value = ''
  playPop()
  pageIndex.value -= 1
  starNote.value = ''
  void hearEn()
}

function goNext(fromSwipe = false) {
  if (pageLocked.value) return
  if (!isLast.value) {
    stopSpeech()
    speakingLang.value = ''
    playPop()
    pageIndex.value += 1
    starNote.value = ''
    void hearEn()
    return
  }
  if (fromSwipe) return
  playPop(3)
  const fresh = claimChapterStoryStar(chapterId.value)
  starNote.value = fresh ? '听完啦，一颗星星送给你！' : '这个故事你已经听完啦。'
}

function onLeave() {
  stopSpeech()
  void router.push('/animal-island')
}

function goHome() {
  stopSpeech()
  void router.push('/')
}

const swipe = swipeNav(goPrev, () => goNext(true))

onMounted(() => {
  if (unlocked.value && page.value) {
    preloadNeighborImages()
    void hearEn()
  }
})

onUnmounted(() => {
  alive = false
  stopSpeech()
})
</script>

<template>
  <section class="screen story">
    <header class="top-row">
      <div class="top-nav-group">
        <button class="ghost-btn" type="button" @click="onLeave">← 地图</button>
        <button class="home-pill-btn" type="button" aria-label="回首页" @click="goHome">
          <ui-icon name="home" :size="20" />
        </button>
      </div>
      <div class="top-tools-row">
        <slow-speech-pill />
        <star-bar />
      </div>
    </header>

    <div v-if="!unlocked || !page" class="card gate center">
      <p class="gate-emoji" aria-hidden="true">📖</p>
      <h1 class="title-lg">第{{ chapterNo }}章故事</h1>
      <p class="sub">先把这一章的四课玩完，故事就打开啦。</p>
      <big-button @click="onLeave">去动物岛</big-button>
    </div>

    <template v-else>
      <div class="story-head">
        <p class="kicker">第{{ chapterNo }}章故事 · 第 {{ pageIndex + 1 }}/{{ pageCount }} 页</p>
        <h1 class="title-lg">{{ titleZh }}</h1>
        <p class="title-en">{{ titleEn }}</p>
      </div>

      <div
        class="flip-stage"
        @pointerdown="swipe.onPointerDown"
        @click.capture="swipe.onClickCapture"
      >
        <div
          class="scene"
          :class="{ art: Boolean(sceneSrc) }"
          :style="sceneSrc ? undefined : { background: clayColor(page.sceneHint, pageIndex) }"
          aria-hidden="true"
        >
          <img
            v-if="sceneSrc"
            class="scene-art"
            :class="{ loaded: imgLoaded }"
            :src="sceneSrc"
            alt=""
            decoding="async"
            @load="imgLoaded = true"
          />
          <span v-else class="scene-emoji">{{ sceneEmoji(page.sceneHint) }}</span>
        </div>

        <div class="story-lines">
          <button
            class="line en"
            :class="{ speaking: speakingLang === 'en' }"
            type="button"
            @click="hearEn"
          >
            <span class="line-speaker" aria-hidden="true">🔊</span>
            <span>{{ page.en }}</span>
          </button>
          <button
            class="line zh"
            :class="{ speaking: speakingLang === 'zh' }"
            type="button"
            @click="hearZh"
          >
            <span class="line-speaker" aria-hidden="true">💬</span>
            <span>{{ page.zh }}</span>
          </button>
          <p v-if="starNote" class="star-note">{{ starNote }}</p>
        </div>
      </div>

      <div class="nav">
        <big-button variant="soft" :disabled="pageLocked || pageIndex <= 0" @click="goPrev">上一页</big-button>
        <big-button :disabled="pageLocked" @click="goNext()">{{ isLast ? '听完啦' : '下一页' }}</big-button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.story {
  gap: 8px;
  padding-bottom: max(16px, calc(12px + env(safe-area-inset-bottom)));
}

.top-tools-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.story-head {
  display: grid;
  gap: 2px;
}

.kicker {
  margin: 4px 0 0;
  font-size: 14px;
  font-weight: 750;
  color: #9a5b12;
}

.title-en {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--muted);
}

.flip-stage {
  display: grid;
  gap: 10px;
  touch-action: pan-y;
  user-select: none;
}

.story-lines {
  display: grid;
  gap: 10px;
  align-content: center;
}

.scene {
  min-height: 176px;
  border-radius: 30px;
  border: 6px solid #fffdf8;
  display: grid;
  place-items: center;
  overflow: hidden;
  box-shadow:
    0 9px 0 #d4ba90,
    0 16px 26px rgba(62, 42, 30, 0.14);
}

.scene.art {
  aspect-ratio: 16 / 9;
  background: linear-gradient(135deg, #f8eedb 0%, #eddcb8 100%);
}

.scene-art {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity 0.22s ease;
}

.scene-art.loaded {
  opacity: 1;
}

.scene-emoji {
  font-size: 72px;
  line-height: 1;
}

.line {
  width: 100%;
  padding: 13px 16px;
  border-radius: 24px;
  border: 2.5px solid #ffffff;
  text-align: left;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  transition: transform 0.12s ease, box-shadow 0.16s ease, border-color 0.16s ease;
}

.line-speaker {
  flex-shrink: 0;
  font-size: 18px;
  margin-top: 2px;
}

.line:active {
  transform: translateY(2px);
}

.line.en {
  background: linear-gradient(180deg, #ffffff 0%, #fcf4e3 100%);
  color: var(--ink);
  font-size: 23px;
  font-weight: 800;
  line-height: 1.3;
  box-shadow: 0 6px 0 #d8c19a;
}

.line.en.speaking {
  border-color: #f59e0b;
  background: linear-gradient(180deg, #fffef5 0%, #fef08a 100%);
  box-shadow:
    0 6px 0 #d97706,
    0 0 0 4px rgba(245, 158, 11, 0.24);
}

.line.zh {
  background: linear-gradient(180deg, #fff9ea 0%, #f5e5c4 100%);
  color: #5c432b;
  font-size: 17px;
  font-weight: 750;
  line-height: 1.4;
  box-shadow: 0 5px 0 #cfb386;
}

.line.zh.speaking {
  border-color: #fb923c;
  background: linear-gradient(180deg, #fffbeb 0%, #fed7aa 100%);
}

.star-note {
  margin: 0;
  text-align: center;
  font-size: 16px;
  font-weight: 800;
  color: #15803d;
}

.nav {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: auto;
}

.nav :deep(.big-btn:disabled) {
  opacity: 0.42;
  filter: saturate(0.55);
}

.gate {
  gap: 12px;
  margin-top: 24px;
}

.gate-emoji {
  margin: 0;
  font-size: 64px;
  line-height: 1;
}

@media (orientation: landscape) and (min-width: 700px) and (max-height: 860px) {
  .flip-stage {
    grid-template-columns: 1.15fr 1fr;
    align-items: center;
    gap: 16px;
    padding: 8px 10px;
    border-radius: 30px;
    background: rgba(255, 252, 244, 0.55);
  }
}
</style>
