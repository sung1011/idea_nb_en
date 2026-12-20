<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import starBar from '../components/starBar.vue'
import uiIcon from '../components/uiIcon.vue'
import { playTap } from '../composables/useSfx'
import { chapterKidTitle } from '../data/chapters'
import {
  chapterPracticeItems,
  isChapterPracticeGallery,
  locationForClearedPractice,
  playItems,
  practiceChapterIdFromQuery,
} from '../data/playGallery'
import { replayAgainCopy, replayClearedHintCopy } from '../data/todayTasks'

const route = useRoute()
const router = useRouter()
const base = import.meta.env.BASE_URL

const PLAY_ART_BY_PATH: Record<string, string> = {
  '/flash-flip': `${base}ui/dock-atlas.webp`,
  '/monster-feeding': `${base}monster/monster-open.webp`,
  '/bubble-shot': `${base}bubble/bubble-gun.webp`,
  '/whack-word': `${base}meadow/fox.webp`,
  '/sound-fish': `${base}fish/fisher-cat.webp`,
  '/echo-cave': `${base}meadow/bunny.webp`,
  '/story-book': `${base}ui/dock-sentences.webp`,
  '/sound-spell': `${base}stickers/rise1.webp`,
  '/chapter-finale': `${base}ui/dock-album.webp`,
}

type GalleryRow = {
  id: string
  emoji: string
  art?: string
  name: string
  zh: string
  path: string
  levelId?: string
}

const practiceChapterId = computed(() => practiceChapterIdFromQuery(route.query.chapter))
const isPractice = computed(() => isChapterPracticeGallery(route.query.chapter))
const items = computed<GalleryRow[]>(() => {
  if (isPractice.value) {
    return chapterPracticeItems(practiceChapterId.value ?? undefined).map((item) => ({
      id: item.id,
      emoji: item.emoji,
      art: PLAY_ART_BY_PATH[item.path],
      name: item.name,
      zh: `第${item.order}关 · ${item.zh}`,
      path: item.path,
      levelId: item.levelId,
    }))
  }
  return playItems.map((item) => ({
    id: item.id,
    emoji: item.emoji,
    art: PLAY_ART_BY_PATH[item.path],
    name: item.name,
    zh: item.zh,
    path: item.path,
  }))
})
const backTo = computed(() =>
  isPractice.value && practiceChapterId.value
    ? { path: '/animal-island', query: { chapter: practiceChapterId.value } }
    : isPractice.value
      ? '/animal-island'
      : '/',
)
const backLabel = computed(() => (isPractice.value ? '← 选关' : '← 首页'))

function openPlay(path: string, levelId?: string) {
  playTap()
  if (isPractice.value && levelId) {
    void router.push(locationForClearedPractice({ path, levelId }))
    return
  }
  void router.push({ path, query: { demo: '1' } })
}
</script>

<template>
  <section
    class="screen gallery"
    :data-chapter-practice="isPractice ? '1' : '0'"
    :data-practice-chapter="practiceChapterId ?? undefined"
  >
    <header class="top-row">
      <div class="top-nav-group">
        <button class="ghost-btn" type="button" @click="router.push(backTo)">{{ backLabel }}</button>
        <button
          v-if="isPractice"
          class="home-pill-btn"
          type="button"
          aria-label="回首页"
          @click="router.push('/')"
        >
          <ui-icon name="home" :size="20" />
        </button>
      </div>
      <star-bar />
    </header>

    <div class="hero center">
      <p class="eyebrow">Play gallery</p>
      <h1 class="title-lg">
        {{
          isPractice
            ? chapterKidTitle(practiceChapterId ?? '') || '再玩一次'
            : '玩法一览'
        }}
      </h1>
      <p class="sub">
        {{
          isPractice
            ? replayClearedHintCopy()
            : '点进去试玩，不算过关，不加星星'
        }}
      </p>
    </div>

    <div class="list">
      <button
        v-for="item in items"
        :key="item.id"
        class="play-card"
        type="button"
        :data-practice-level="item.levelId"
        @click="openPlay(item.path, item.levelId)"
      >
        <span class="play-emoji">
          <img v-if="item.art" :src="item.art" alt="" loading="lazy" decoding="async" />
          <template v-else>{{ item.emoji }}</template>
        </span>
        <span class="play-copy">
          <b>{{ item.zh }}</b>
          <small>{{ item.name }}</small>
        </span>
        <span class="go">{{ isPractice ? replayAgainCopy() : '试玩' }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.gallery {
  gap: 12px;
}

.eyebrow {
  margin: 8px 0 0;
  font-size: 15px;
  color: var(--muted);
}

.list {
  display: grid;
  gap: 10px;
  margin-top: 8px;
  padding-bottom: 8px;
}

.play-card {
  display: grid;
  grid-template-columns: 54px 1fr auto;
  align-items: center;
  gap: 12px;
  min-height: 76px;
  padding: 10px 16px 10px 12px;
  border-radius: 24px;
  background: linear-gradient(180deg, #fffdf9 0%, #faecd0 100%);
  border: 2px solid #ffffff;
  box-shadow: 0 6px 0 #d5bc92;
  text-align: left;
  transition: transform 0.12s ease;
}

.play-card:active {
  transform: translateY(3px);
}

.play-emoji {
  width: 50px;
  height: 50px;
  padding: 4px;
  border-radius: 16px;
  background: radial-gradient(circle at 50% 40%, #fffdf8 0%, #efe0c2 100%);
  border: 1.5px solid #ffffff;
  box-shadow: inset 0 -2px 0 rgba(180, 146, 94, 0.25);
  display: grid;
  place-items: center;
  font-size: 26px;
}

.play-emoji img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.play-copy {
  display: grid;
  gap: 2px;
}

.play-copy b {
  font-size: 18px;
  font-weight: 800;
}

.play-copy small {
  color: var(--muted);
  font-size: 14px;
  font-weight: 700;
}

.go {
  padding: 6px 14px;
  border-radius: 999px;
  background: linear-gradient(180deg, #ffd875 0%, #ff9829 100%);
  color: #ffffff;
  font-size: 15px;
  font-weight: 800;
  text-shadow: 0 1px 0 rgba(154, 68, 4, 0.45);
  box-shadow: 0 3px 0 #c65d07;
}
</style>
