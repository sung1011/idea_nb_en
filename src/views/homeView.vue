<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import animalAvatar from '../components/animalAvatar.vue'
import settingsButton from '../components/settingsButton.vue'
import starBar from '../components/starBar.vue'
import todayGoalBar from '../components/todayGoalBar.vue'
import uiIcon from '../components/uiIcon.vue'
import { tweenCelebrate, tweenPulse } from '../composables/useMotion'
import { topWeakWords } from '../composables/useParentTools'
import { dateKey, persistState, useProgress } from '../composables/useProgress'
import { activeProfile, profilesState } from '../composables/useSafeStorage'
import { playTap } from '../composables/useSfx'
import { animalByChapter, meadowIsOpen } from '../meadow/meadowConfig'

const weakReviewDialog = defineAsyncComponent(() => import('../components/weakReviewDialog.vue'))

const router = useRouter()
const { lesson, nextRoute } = useProgress()
const heroEl = ref<HTMLElement | null>(null)
const reviewOpen = ref(false)
const meadowLocked = computed(() => !meadowIsOpen(persistState.meadow, dateKey()))

const base = import.meta.env.BASE_URL
const islandArt = `${base}ui/home-island.webp`
const dockMeadow = `${base}ui/dock-meadow.webp`
const dockCollection = `${base}ui/dock-album.webp`
const dockPlay = `${base}fish/fisher-cat.webp`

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
  const target = nextRoute.value
  if (typeof target === 'string') {
    const dest = target === '/animal-island' || target === '/day-complete' ? target : { path: target, query: { from: 'home' } }
    void router.push(dest)
    return
  }
  const dest =
    target.path === '/animal-island' || target.path === '/day-complete'
      ? target
      : { ...target, query: { ...(target.query ?? {}), from: 'home' } }
  void router.push(dest)
}

function openReviewBag() {
  playTap()
  reviewOpen.value = true
}

function goGallery() {
  playTap()
  void router.push('/play-gallery')
}

function goCollection() {
  playTap()
  void router.push('/word-atlas')
}

function goMeadow() {
  playTap()
  void router.push('/star-meadow')
}
</script>

<template>
  <section class="screen home">
    <div class="cove-backdrop" aria-hidden="true">
      <svg class="sky-art" viewBox="0 0 390 844" preserveAspectRatio="none">
        <defs>
          <linearGradient id="homeSkyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#76C9EE" />
            <stop offset="46%" stop-color="#C6EBFA" />
            <stop offset="56%" stop-color="#E4F7FD" />
            <stop offset="100%" stop-color="#2E9EB6" />
          </linearGradient>
          <radialGradient id="homeSun" cx="82%" cy="11%" r="34%">
            <stop offset="0%" stop-color="#FFFDE4" stop-opacity="0.95" />
            <stop offset="55%" stop-color="#FFF5C8" stop-opacity="0.32" />
            <stop offset="100%" stop-color="#FFF5C8" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="homeSea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#60CFE0" />
            <stop offset="45%" stop-color="#3FB3C9" />
            <stop offset="100%" stop-color="#2994AD" />
          </linearGradient>
        </defs>
        <rect width="390" height="844" fill="url(#homeSkyGrad)" />
        <rect width="390" height="400" fill="url(#homeSun)" />
        <!-- Soft storybook clouds -->
        <g fill="#FFFFFF" fill-opacity="0.72">
          <path d="M24 128c0-9 7-16 16-16 3-10 12-17 22-17 12 0 22 9 23 20 7 1 13 7 13 14 0 8-6 14-14 14H38c-8 0-14-7-14-15Z" />
          <path d="M276 106c0-7 6-13 13-13 3-8 10-13 18-13 10 0 18 7 19 16 6 1 11 5 11 11 0 7-5 12-12 12h-37c-7 0-12-6-12-13Z" />
        </g>
        <!-- Distant misty hills -->
        <path d="M-10 344Q78 308 164 340T338 334L402 346V370H-10Z" fill="#9CE2E1" fill-opacity="0.52" />
        <!-- Horizon ocean cleanly tucked right behind island base -->
        <path d="M-20 342Q195 316 410 342V844H-20Z" fill="url(#homeSea)" />
        <path d="M-10 344Q195 320 400 344" stroke="#DFFBFF" stroke-opacity="0.65" stroke-width="2.5" fill="none" />
        <!-- Gentle water sparkles -->
        <g stroke="#FFFFFF" stroke-linecap="round" stroke-opacity="0.34">
          <path d="M46 392h34" stroke-width="2.5" />
          <path d="M300 384h38" stroke-width="2.5" />
          <path d="M68 456h22" stroke-width="2" />
          <path d="M286 448h26" stroke-width="2" />
        </g>
      </svg>
    </div>

    <header class="top-row">
      <star-bar />
      <div class="brand-badge" aria-label="Star Words 星词岛">
        <b>Star Words</b>
        <span v-if="profilesState.list.length > 1" class="kid-badge">
          {{ activeProfile?.avatar }} {{ activeProfile?.name }}
        </span>
        <span v-else class="brand-sub">星词岛</span>
      </div>
      <div class="top-tools">
        <settings-button />
      </div>
    </header>

    <button
      ref="heroEl"
      type="button"
      class="island-stage"
      aria-label="继续玩下一关"
      @click="tapIsland"
    >
      <span class="island-shadow" aria-hidden="true" />
      <img class="island-diorama" :src="islandArt" alt="" />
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
          <span class="dock-sub">养小动物</span>
          <span v-if="meadowLocked" class="lock-badge" aria-label="还没开门">
            <ui-icon name="lock" :size="13" />
          </span>
        </button>

        <button class="dock-tile collection" type="button" @click="goCollection">
          <span class="dock-icon-wrap">
            <img :src="dockCollection" alt="" decoding="async" />
          </span>
          <span class="dock-label">收藏手账</span>
          <span class="dock-sub">词·句·贴纸</span>
        </button>

        <button class="dock-tile gallery" type="button" @click="goGallery">
          <span class="dock-icon-wrap">
            <img :src="dockPlay" alt="" decoding="async" />
          </span>
          <span class="dock-label">自由试玩</span>
          <span class="dock-sub">全玩法</span>
        </button>
      </div>
      <div v-if="topWeakWords.length > 0" class="weak-links">
        <button class="review-bag-pill" type="button" @click="openReviewBag">
          <ui-icon name="bag" :size="16" />
          <span>温故星星袋 ({{ topWeakWords.length }})</span>
        </button>
      </div>
    </nav>

    <weak-review-dialog v-if="reviewOpen" v-model="reviewOpen" />
  </section>
</template>

<style scoped>
.home {
  justify-content: space-between;
  gap: 10px;
  height: 100dvh;
  max-height: 100dvh;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 12px 16px max(14px, env(safe-area-inset-bottom));
  background: #2994ad;
}

.cove-backdrop {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 0;
}

.sky-art {
  width: 100%;
  height: 100%;
  display: block;
}

.top-tools {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand-badge {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  padding: 4px 14px;
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(8px);
  line-height: 1.08;
  pointer-events: none;
  box-shadow: 0 4px 12px rgba(34, 90, 114, 0.08);
}

.brand-badge b {
  font-size: 16px;
  font-weight: 800;
  color: #3b291d;
  letter-spacing: 0.01em;
}

.brand-sub {
  font-size: 11px;
  font-weight: 700;
  color: #7d6452;
}

.island-stage {
  position: relative;
  z-index: 2;
  align-self: center;
  width: min(100%, 332px);
  height: 214px;
  margin: -4px auto -12px;
  padding: 0;
  background: transparent;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  transition: transform 0.16s ease;
}

.island-stage:active {
  transform: scale(0.97);
}

.island-shadow {
  position: absolute;
  left: 14%;
  right: 14%;
  bottom: 6px;
  height: 30px;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(16, 86, 106, 0.34) 0%, rgba(16, 86, 106, 0) 72%);
  pointer-events: none;
}

.island-diorama {
  position: relative;
  z-index: 1;
  width: 288px;
  height: 204px;
  max-width: 96%;
  object-fit: contain;
  display: block;
  filter: drop-shadow(0 12px 18px rgba(18, 76, 94, 0.24));
  pointer-events: none;
}

.island-buddy {
  position: absolute;
  z-index: 2;
  right: 26%;
  bottom: 52px;
  width: 78px;
  height: 78px;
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
  display: grid;
  gap: 8px;
}

.dock-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.dock-tile {
  position: relative;
  padding: 10px 6px 9px;
  border-radius: 22px;
  border: 1.5px solid rgba(255, 255, 255, 0.96);
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 3px;
  box-shadow:
    inset 0 1px 0 #ffffff,
    0 4px 0 rgba(36, 94, 112, 0.22),
    0 12px 22px rgba(24, 72, 88, 0.14);
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}

.dock-tile:active {
  transform: translateY(2px);
  box-shadow:
    inset 0 1px 0 #ffffff,
    0 2px 0 rgba(36, 94, 112, 0.22);
}

.dock-tile.meadow {
  background: linear-gradient(180deg, #f3fde8 0%, #dcf5c6 100%);
  color: #244f1c;
}

.dock-tile.collection {
  background: linear-gradient(180deg, #fffbe8 0%, #fcebb8 100%);
  color: #5a3c0c;
}

.dock-tile.gallery {
  background: linear-gradient(180deg, #fff4ec 0%, #ffd9c7 100%);
  color: #6b2e19;
}

.dock-icon-wrap {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
}

.dock-icon-wrap img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 4px 6px rgba(42, 28, 14, 0.18));
}

.dock-label {
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
  white-space: nowrap;
}

.dock-sub {
  font-size: 11px;
  font-weight: 700;
  opacity: 0.72;
  line-height: 1;
}

.lock-badge {
  position: absolute;
  right: 7px;
  top: 7px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: rgba(255, 253, 248, 0.96);
  display: grid;
  place-items: center;
  box-shadow: 0 2px 6px rgba(45, 58, 74, 0.14);
}

.weak-links {
  display: flex;
  justify-content: center;
}

.review-bag-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 5px 14px;
  border-radius: 999px;
  background: linear-gradient(180deg, #fff7cc 0%, #ffe27a 100%);
  border: 1.5px solid #ffffff;
  box-shadow: 0 3px 0 #d49b16;
  color: #633a08;
  font-size: 13px;
  font-weight: 800;
}

.review-bag-pill:active {
  transform: translateY(2px);
}

.kid-badge {
  padding: 1px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.92);
  color: #5c3713;
  font-size: 11px;
  font-weight: 800;
}

@media (max-height: 700px) {
  .island-stage {
    height: 170px;
    margin-bottom: -10px;
  }

  .island-diorama {
    width: 236px;
    height: 162px;
  }

  .island-buddy {
    width: 64px;
    height: 64px;
    bottom: 42px;
  }

  .dock-icon-wrap {
    width: 44px;
    height: 44px;
  }
}

@media (min-width: 768px) {
  .island-stage {
    width: 390px;
    height: 246px;
  }

  .island-diorama {
    width: 344px;
    height: 238px;
  }

  .island-buddy {
    width: 92px;
    height: 92px;
    bottom: 62px;
  }

  .dock-icon-wrap {
    width: 64px;
    height: 64px;
  }

  .dock-label {
    font-size: 15px;
  }
}
</style>
