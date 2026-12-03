<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import bigButton from '../components/bigButton.vue'
import starBar from '../components/starBar.vue'
import chapterLevelLights from '../components/chapterLevelLights.vue'
import { hatchMeadowEgg, isChapterStoryUnlocked, persistState, useProgress } from '../composables/useProgress'
import hatchOverlay from '../meadow/hatchOverlay.vue'
import { animalByChapter } from '../meadow/meadowConfig'
import { tweenCelebrate, tweenPopUp } from '../composables/useMotion'
import { pickPraise, playSuccess, speak } from '../composables/useSpeech'
import { CHAPTER_1_ID, chapterKidTitle, getChapterNumber } from '../data/chapters'
import { practiceChapterIdFromQuery } from '../data/playGallery'
import { stickerById, stickerImage, stickerLabel } from '../data/stickers'
import { chapterDoneCopy } from '../data/todayTasks'

const router = useRouter()
const route = useRoute()
const { state, getChapterProgress, latestClearedChapterId, claimDayCompleteRewards } = useProgress()
const islandMascot = `${import.meta.env.BASE_URL}ui/home-island.webp`

const claim = claimDayCompleteRewards(
  practiceChapterIdFromQuery(route.query.chapter) ?? latestClearedChapterId() ?? CHAPTER_1_ID,
)
const chapterId = computed(() => claim.chapterId)
const chapter = computed(() => getChapterProgress(chapterId.value))
const chapterNo = computed(() => getChapterNumber(chapterId.value))
const kidTitle = computed(() => chapterKidTitle(chapterId.value))
const sticker = computed(() => (claim.stickerId ? stickerById(claim.stickerId) : null))
const badgeName = computed(() => (claim.stickerId ? stickerLabel(claim.stickerId) : '章节徽章'))

const burstEl = ref<HTMLElement | null>(null)
const stickerEl = ref<HTMLElement | null>(null)
const showHatch = ref(false)
const hatchAnimal =
  persistState.meadow.ceremonyChapterId === claim.chapterId
    ? animalByChapter(claim.chapterId)
    : null
let hatchTimer = 0

const titleZh = computed(() => {
  if (!claim.ready) return `${kidTitle.value || '这一章'}还没结束`
  return claim.freshClaim ? `第${chapterNo.value}章通关啦` : `「${kidTitle.value}」徽章还在`
})

const leadLine = computed(() => {
  if (!claim.ready) return `先把「${kidTitle.value}」玩完，小猫再发徽章。`
  if (claim.freshClaim && claim.stickerGranted) {
    return `小猫把第${chapterNo.value}章徽章「${badgeName.value}」送给你啦！`
  }
  if (claim.freshClaim) return `这枚「${badgeName.value}」你已经贴过啦。`
  return chapterDoneCopy(chapterNo.value)
})

const stickerLine = computed(() => {
  const name = badgeName.value
  if (!claim.ready) return `通关后就能拿到「${name}」`
  if (claim.freshClaim && claim.stickerGranted) return `贴纸贴上啦！第${chapterNo.value}章徽章「${name}」`
  if (claim.freshClaim) return `「${name}」早就在你的贴纸里啦`
  return `第${chapterNo.value}章徽章是「${name}」，想再玩就点已过的关`
})

const chapterStars = computed(() =>
  chapter.value.levels.filter((level) => level.firstClearStarGranted).length,
)

const chapterLine = computed(() => {
  if (chapter.value.complete) return `第${chapterNo.value}章「${kidTitle.value}」通关啦`
  return `第${chapterNo.value}章 ${chapter.value.clearedCount}/${chapter.value.levelTotal} 关`
})

onMounted(() => {
  if (!claim.ready) return
  playSuccess()
  void tweenCelebrate(burstEl.value)
  if (stickerEl.value) void tweenPopUp(stickerEl.value)
  void speak(pickPraise('finish'))
  if (hatchAnimal) hatchTimer = window.setTimeout(() => {
    showHatch.value = true
  }, 700)
})

onUnmounted(() => {
  window.clearTimeout(hatchTimer)
})

const storyOpen = computed(() => claim.ready && isChapterStoryUnlocked(chapterId.value))

function hearStory() {
  void router.push(`/chapter-story/${chapterId.value}`)
}

function enterMeadow() {
  if (!hatchAnimal) return
  hatchMeadowEgg(hatchAnimal.chapterId)
  void router.push({ path: '/star-meadow', query: { welcome: '1' } })
}
</script>

<template>
  <section class="screen complete">
    <header class="top-row">
      <span />
      <star-bar />
    </header>

    <div class="center party">
      <div class="burst-wrap">
        <div ref="burstEl" class="burst popin" aria-hidden="true">
          <img :src="islandMascot" alt="" class="burst-island" />
        </div>
      </div>
      <h1 class="title-xl">Chapter Clear!</h1>
      <p class="zh">{{ titleZh }}</p>
      <p class="sub">{{ leadLine }}</p>
      <div class="chapter-stars" :aria-label="`这一章的星星 ${chapterStars} / ${chapter.levelTotal}`">
        <p class="chapter-stars-label">这一章的星星</p>
        <b>{{ chapterStars }} / {{ chapter.levelTotal }}</b>
      </div>
      <chapter-level-lights class="chapter-loot" :chapter-id="chapterId" :celebrate-on-gain="false" />

      <div
        v-if="sticker"
        ref="stickerEl"
        class="sticker-card"
        :class="{ fresh: claim.freshClaim && claim.ready, muted: !claim.ready }"
      >
        <img
          v-if="stickerImage(sticker.id)"
          :src="stickerImage(sticker.id) ?? ''"
          alt=""
          class="sticker-medallion"
        />
        <span v-else class="sticker-emoji" aria-hidden="true">{{ sticker.emoji }}</span>
        <p class="sticker-kicker">{{ claim.freshClaim && claim.stickerGranted ? '新贴纸徽章' : '章节徽章' }}</p>
        <p class="sticker-name">{{ sticker.label }}</p>
        <p class="sticker-line">{{ stickerLine }}</p>
      </div>

      <div class="loot">
        <div class="loot-item">
          <span>⭐</span>
          <b>{{ state.stars }}</b>
          <small>总星星</small>
        </div>
        <div class="loot-item" :class="{ bump: chapter.complete }">
          <span>🏝️</span>
          <b>{{ chapter.clearedCount }}/{{ chapter.levelTotal }}</b>
          <small>{{ chapterLine }}</small>
        </div>
      </div>
    </div>

    <div class="complete-actions">
      <big-button v-if="storyOpen" @click="hearStory">📖 听本章故事</big-button>
      <big-button :variant="storyOpen ? 'soft' : 'primary'" @click="router.push('/')">回首页</big-button>
      <button class="album-link" type="button" @click="router.push('/sticker-album')">看贴纸手账本</button>
    </div>
    <hatch-overlay v-if="showHatch && hatchAnimal" :animal="hatchAnimal" @done="enterMeadow" />
  </section>
</template>

<style scoped>
.complete :deep(.title-xl) {
  font-size: 30px;
}

.complete {
  gap: 8px;
  height: 100dvh;
  max-height: 100dvh;
  overflow: hidden;
  padding-bottom: max(12px, env(safe-area-inset-bottom));
}

.party {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  justify-content: flex-start;
}

.complete-actions {
  flex-shrink: 0;
  display: grid;
  gap: 6px;
}

.burst-wrap {
  position: relative;
  width: 170px;
  height: 118px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.burst {
  width: 100%;
  height: 100%;
}

.burst-island {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 8px 14px rgba(46, 32, 16, 0.2));
}

.zh {
  margin: 4px 0 0;
  font-size: 22px;
  font-weight: 800;
}

.chapter-stars {
  width: 100%;
  margin-top: 10px;
  padding: 10px 14px;
  border-radius: 24px;
  background: linear-gradient(180deg, #fff9d9 0%, #ffe699 100%);
  border: 2px solid #ffffff;
  box-shadow: 0 6px 0 #d99b26;
  display: grid;
  justify-items: center;
  gap: 2px;
}

.chapter-stars-label {
  margin: 0;
  font-size: 15px;
  font-weight: 800;
  color: #6b461e;
}

.chapter-stars b {
  font-size: 28px;
  line-height: 1.1;
}

.chapter-loot {
  width: 100%;
  margin-top: 12px;
}

.sticker-card {
  width: 100%;
  margin-top: 14px;
  padding: 18px 16px 16px;
  border-radius: 30px;
  background: linear-gradient(180deg, #fffef9 0%, #faecd0 100%);
  border: 3px solid #ffffff;
  box-shadow: 0 9px 0 #d5bc92;
  display: grid;
  justify-items: center;
}

.sticker-card.fresh {
  background: linear-gradient(180deg, #fffdf0 0%, #ffecb3 100%);
  box-shadow: 0 9px 0 #d69820;
}

.sticker-card.muted {
  opacity: 0.72;
}

.sticker-medallion {
  width: 104px;
  height: 104px;
  object-fit: contain;
  filter: drop-shadow(0 6px 10px rgba(62, 42, 30, 0.22));
}

.sticker-emoji {
  display: block;
  font-size: 56px;
  line-height: 1;
}

.sticker-kicker {
  margin: 8px 0 0;
  font-size: 15px;
  font-weight: 800;
  color: var(--muted);
}

.sticker-name {
  margin: 2px 0 0;
  font-size: 26px;
  font-weight: 700;
}

.sticker-line {
  margin: 6px 0 0;
  font-size: 16px;
  font-weight: 650;
  color: var(--ink);
}

.loot {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin: 16px 0 8px;
}

.loot-item {
  background: rgba(255, 255, 255, 0.82);
  border-radius: 22px;
  padding: 14px 8px;
  display: grid;
  justify-items: center;
  box-shadow: 0 8px 0 rgba(45, 58, 74, 0.08);
}

.loot-item.bump {
  background: #e4f8ec;
}

.loot-item span {
  font-size: 30px;
}

.loot-item b {
  font-size: 28px;
}

.loot-item small {
  margin-top: 2px;
  color: var(--muted);
  font-size: 15px;
  font-weight: 650;
  text-align: center;
}

.album-link {
  margin-top: 8px;
  min-height: 48px;
  background: transparent;
  color: var(--muted);
  font-size: 16px;
  font-weight: 650;
  text-decoration: underline;
  text-underline-offset: 4px;
}

@keyframes sparkle {
  0%,
  100% {
    transform: translateY(0) scale(1);
    opacity: 0.85;
  }
  50% {
    transform: translateY(-8px) scale(1.12);
    opacity: 1;
  }
}
</style>
