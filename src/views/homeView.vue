<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import animalAvatar from '../components/animalAvatar.vue'
import settingsButton from '../components/settingsButton.vue'
import starBar from '../components/starBar.vue'
import todayGoalBar from '../components/todayGoalBar.vue'
import { tweenCelebrate, tweenPulse } from '../composables/useMotion'
import { topWeakWords } from '../composables/useParentTools'
import { dateKey, persistState, useProgress } from '../composables/useProgress'
import { activeProfile, profilesState } from '../composables/useSafeStorage'
import { playTap } from '../composables/useSfx'
import { animalByChapter, meadowIsOpen } from '../meadow/meadowConfig'

const weakReviewDialog = defineAsyncComponent(() => import('../components/weakReviewDialog.vue'))

const router = useRouter()
const { lesson } = useProgress()
const heroEl = ref<HTMLElement | null>(null)
const reviewOpen = ref(false)
const meadowLocked = computed(() => !meadowIsOpen(persistState.meadow, dateKey()))

const base = import.meta.env.BASE_URL
const islandArt = `${base}ui/home-island.webp`
const dockMeadow = `${base}ui/dock-meadow.webp`
const dockAlbum = `${base}ui/dock-album.webp`
const dockAtlas = `${base}ui/dock-atlas.webp`
const dockSentences = `${base}ui/dock-sentences.webp`

const companionId = computed(() => {
  const owned = persistState.meadow.owned
  const latestOwned = owned[owned.length - 1]?.id
  if (latestOwned) return latestOwned
  const chapterAnimal = animalByChapter(lesson.value?.chapterId || 'ch1')
  return chapterAnimal?.id ?? 'bunny'
})

onMounted(() => {
  void tweenCelebrate(heroEl.value)
})

function tapIsland() {
  playTap()
  void tweenPulse(heroEl.value)
  void router.push('/animal-island')
}

function openReviewBag() {
  playTap()
  reviewOpen.value = true
}

function goGallery() {
  playTap()
  void router.push('/play-gallery')
}

function goAtlas() {
  playTap()
  void router.push('/word-atlas')
}

function goSentences() {
  playTap()
  void router.push('/sentence-atlas')
}

function goAlbum() {
  playTap()
  void router.push('/sticker-album')
}

function goMeadow() {
  playTap()
  void router.push('/star-meadow')
}
</script>

<template>
  <section class="screen home">
    <div class="cove-backdrop" aria-hidden="true">
      <span class="cloud c1" />
      <span class="cloud c2" />
      <div class="ocean-horizon" />
    </div>

    <header class="top-row">
      <star-bar />
      <div class="brand-pill" aria-label="Star Words 星词岛">
        <b>Star Words</b>
        <span v-if="profilesState.list.length > 1" class="kid-badge">
          {{ activeProfile?.avatar }} {{ activeProfile?.name }}
        </span>
        <span v-else>星词岛</span>
      </div>
      <div class="top-tools">
        <settings-button />
      </div>
    </header>

    <button
      ref="heroEl"
      type="button"
      class="island-stage"
      aria-label="进入动物岛地图"
      @click="tapIsland"
    >
      <span class="water-ripple" aria-hidden="true" />
      <img class="island-diorama" :src="islandArt" alt="" decoding="async" />
      <animal-avatar class="island-buddy floaty" :animal-id="companionId" />
    </button>

    <today-goal-bar class="home-goal" />

    <nav class="toy-dock" aria-label="乐园百宝箱">
      <div class="dock-grid">
        <button class="dock-tile meadow" type="button" @click="goMeadow">
          <span class="dock-icon-wrap">
            <img :src="dockMeadow" alt="" decoding="async" />
          </span>
          <span class="dock-label">星星草地</span>
          <span v-if="meadowLocked" class="lock-badge" aria-label="还没开门">🔒</span>
        </button>

        <button class="dock-tile album" type="button" @click="goAlbum">
          <span class="dock-icon-wrap">
            <img :src="dockAlbum" alt="" decoding="async" />
          </span>
          <span class="dock-label">贴纸相册</span>
        </button>

        <button class="dock-tile atlas" type="button" @click="goAtlas">
          <span class="dock-icon-wrap">
            <img :src="dockAtlas" alt="" decoding="async" />
          </span>
          <span class="dock-label">单词图鉴</span>
        </button>

        <button class="dock-tile sentences" type="button" @click="goSentences">
          <span class="dock-icon-wrap">
            <img :src="dockSentences" alt="" decoding="async" />
          </span>
          <span class="dock-label">句子图鉴</span>
        </button>
      </div>
      <div class="weak-links">
        <button
          v-if="topWeakWords.length > 0"
          class="review-bag-pill"
          type="button"
          @click="openReviewBag"
        >
          🎒 温故星星袋 ({{ topWeakWords.length }})
        </button>
        <button class="weak-link" type="button" @click="goGallery">玩法一览 · 自由试玩</button>
      </div>
    </nav>

    <weak-review-dialog v-if="reviewOpen" v-model="reviewOpen" />
  </section>
</template>

<style scoped>
.home {
  justify-content: space-between;
  gap: 8px;
  height: 100dvh;
  max-height: 100dvh;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 12px 16px 10px;
}

.cove-backdrop {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 0;
}

.cloud {
  position: absolute;
  border-radius: 999px;
  background: linear-gradient(180deg, #ffffff 0%, #eef8fd 100%);
  box-shadow:
    inset 0 -4px 0 rgba(176, 214, 234, 0.55),
    0 6px 14px rgba(38, 106, 138, 0.1);
}

.cloud::before,
.cloud::after {
  content: '';
  position: absolute;
  border-radius: 50%;
  background: inherit;
}

.cloud.c1 {
  width: 96px;
  height: 32px;
  left: -14px;
  top: 118px;
}

.cloud.c1::before {
  width: 44px;
  height: 44px;
  left: 18px;
  top: -18px;
}

.cloud.c1::after {
  width: 34px;
  height: 34px;
  right: 16px;
  top: -12px;
}

.cloud.c2 {
  width: 88px;
  height: 28px;
  right: -10px;
  top: 86px;
}

.cloud.c2::before {
  width: 40px;
  height: 40px;
  left: 18px;
  top: -16px;
}

.ocean-horizon {
  position: absolute;
  left: -8%;
  right: -8%;
  top: 29%;
  bottom: 0;
  border-radius: 50% 50% 0 0 / 28px 28px 0 0;
  background:
    radial-gradient(ellipse 70% 22% at 50% 10%, rgba(168, 245, 250, 0.55) 0%, transparent 70%),
    linear-gradient(180deg, #3ac3d6 0%, #24a9be 56%, #1f95ab 100%);
  box-shadow: inset 0 5px 0 rgba(255, 255, 255, 0.42);
}

.top-tools {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand-pill {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.05;
  pointer-events: none;
}

.brand-pill b {
  font-size: 20px;
  font-weight: 800;
  color: #3e2a1e;
  text-shadow: 0 2px 0 rgba(255, 255, 255, 0.8);
}

.brand-pill span {
  font-size: 13px;
  font-weight: 800;
  color: #65472c;
}

.island-stage {
  position: relative;
  z-index: 2;
  align-self: center;
  width: min(100%, 340px);
  height: 196px;
  margin: 0 auto -18px;
  padding: 0;
  background: transparent;
  display: grid;
  place-items: center;
  transition: transform 0.16s ease;
}

.island-stage:active {
  transform: scale(0.97);
}

.water-ripple {
  position: absolute;
  left: 8%;
  right: 8%;
  bottom: 12px;
  height: 44px;
  border-radius: 50%;
  border: 3px solid rgba(255, 255, 255, 0.52);
  background: radial-gradient(ellipse at 50% 50%, rgba(190, 252, 255, 0.45) 0%, transparent 72%);
  pointer-events: none;
}

.island-diorama {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 10px 14px rgba(14, 68, 84, 0.26));
  pointer-events: none;
}

.island-buddy {
  position: absolute;
  z-index: 2;
  right: 25%;
  bottom: 38px;
  width: 84px;
  height: 84px;
  object-fit: contain;
  filter: drop-shadow(0 6px 8px rgba(46, 34, 18, 0.24));
  pointer-events: none;
}

.home-goal {
  position: relative;
  z-index: 3;
}

.toy-dock {
  position: relative;
  z-index: 3;
  margin: 2px -6px 0;
  padding: 12px 12px 4px;
  border-radius: 30px 30px 22px 22px;
  background: linear-gradient(180deg, #fffdf7 0%, #f8ebd0 100%);
  border: 3px solid #ffffff;
  box-shadow:
    inset 0 3px 0 #ffffff,
    0 8px 0 rgba(164, 122, 68, 0.24),
    0 -6px 20px rgba(18, 72, 88, 0.14);
}

.dock-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.dock-tile {
  position: relative;
  padding: 8px 4px 8px;
  border-radius: 22px;
  border: 2px solid rgba(255, 255, 255, 0.72);
  display: grid;
  justify-items: center;
  gap: 4px;
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}

.dock-tile:active {
  transform: translateY(3px);
}

.dock-tile.meadow {
  background: linear-gradient(180deg, #9be175 0%, #6fc24c 100%);
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.55), 0 5px 0 #4a932d;
  color: #1f4710;
}

.dock-tile.album {
  background: linear-gradient(180deg, #ffe57a 0%, #f8c63a 100%);
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.65), 0 5px 0 #c99412;
  color: #543804;
}

.dock-tile.atlas {
  background: linear-gradient(180deg, #ff9d7e 0%, #f27352 100%);
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.52), 0 5px 0 #be492b;
  color: #ffffff;
  text-shadow: 0 1px 0 rgba(132, 36, 12, 0.45);
}

.dock-tile.sentences {
  background: linear-gradient(180deg, #b89dfa 0%, #9370ec 100%);
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.52), 0 5px 0 #6442be;
  color: #ffffff;
  text-shadow: 0 1px 0 rgba(68, 36, 140, 0.45);
}

.dock-icon-wrap {
  width: 56px;
  height: 56px;
  display: grid;
  place-items: center;
}

.dock-icon-wrap img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 4px 5px rgba(42, 28, 14, 0.22));
}

.dock-label {
  font-size: 13px;
  font-weight: 800;
  line-height: 1.1;
  white-space: nowrap;
}

.lock-badge {
  position: absolute;
  right: 4px;
  top: 4px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #fffdf7;
  font-size: 12px;
  display: grid;
  place-items: center;
  box-shadow: 0 2px 0 rgba(45, 58, 74, 0.18);
}

.weak-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 6px;
}

.review-bag-pill {
  min-height: 32px;
  padding: 4px 12px;
  border-radius: 999px;
  background: linear-gradient(180deg, #fef08a 0%, #facc15 100%);
  border: 2px solid #ffffff;
  box-shadow: 0 3px 0 #ca8a04;
  color: #713f12;
  font-size: 13px;
  font-weight: 800;
}

.review-bag-pill:active {
  transform: translateY(2px);
}

.kid-badge {
  padding: 1px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.85);
  color: #5c3713;
  font-size: 12px;
  font-weight: 800;
}

.weak-link {
  min-height: 30px;
  padding: 2px 10px;
  background: transparent;
  color: var(--muted);
  font-size: 13px;
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
}

@media (max-height: 700px) {
  .island-stage {
    height: 154px;
    margin-bottom: -14px;
  }

  .island-buddy {
    width: 68px;
    height: 68px;
    bottom: 30px;
  }

  .dock-icon-wrap {
    width: 46px;
    height: 46px;
  }
}

@media (min-width: 768px) {
  .island-stage {
    width: 400px;
    height: 236px;
  }

  .island-buddy {
    width: 100px;
    height: 100px;
    bottom: 44px;
  }

  .dock-icon-wrap {
    width: 68px;
    height: 68px;
  }

  .dock-label {
    font-size: 15px;
  }
}
</style>
