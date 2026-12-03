<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import bigButton from '../components/bigButton.vue'
import gateTopBar from '../components/gateTopBar.vue'
import levelClearSheet from '../components/levelClearSheet.vue'
import numberClay from '../components/numberClay.vue'
import wordPic from '../components/wordPic.vue'
import { useChapterLevel } from '../composables/useChapterLevel'
import { tweenCelebrate, waitAfterStar } from '../composables/useMotion'
import { pickPraise, playSuccess, speak } from '../composables/useSpeech'
import { unlockWord } from '../composables/useWordAtlas'
import { getChapter } from '../data/chapters'
import { levelWordList } from '../data/gateWords'
import { stickerLabel } from '../data/stickers'
import { preloadWordCards } from '../data/phonicsFamily'

const {
  level,
  isReplay,
  canPlay,
  gateTag,
  finishLevel,
  goAfterLevel,
  showClearSheet,
  lastResult,
  isChapterPractice,
  chapterComplete,
  chapterNo,
  replayCleared,
  continueAfterClear,
  goLobby,
} = useChapterLevel('chapterFinale')
const numbers = computed(() => level.value?.numbers ?? [])
const useNumbers = computed(() => numbers.value.length > 0)
const words = computed(() => {
  if (useNumbers.value) return numbers.value.map((item) => item.word)
  const list = levelWordList(level.value)
  return list.length ? list : ['hop', 'pot', 'top']
})
const chapter = computed(() => getChapter(level.value?.chapterId))
const isBadge = computed(() => Boolean(level.value?.chapterStickerId))
const isChapterBadge = computed(
  () => Boolean(level.value?.chapterStickerId) && level.value?.chapterStickerId === chapter.value?.stickerId,
)
const titleZh = computed(() => (isChapterBadge.value ? (chapter.value?.kidTitle ?? '章节回顾') : (level.value?.titleZh ?? '小小回顾')))
const badgeName = computed(() => stickerLabel(level.value?.chapterStickerId || chapter.value?.stickerId || ''))
const recapLine = computed(() =>
  useNumbers.value
    ? `短回顾：再看一看 ${numbers.value.map((item) => item.value).join(' / ')}`
    : `短回顾：再看一看 ${words.value.join(' / ')}`,
)
const celebrating = ref(false)
const locked = ref(false)
const cardEl = ref<HTMLElement | null>(null)

onMounted(() => {
  if (useNumbers.value) return
  preloadWordCards(words.value)
  for (const word of words.value) unlockWord(word)
})

async function finish() {
  if (locked.value) return
  locked.value = true
  celebrating.value = true
  playSuccess()
  await tweenCelebrate(cardEl.value)
  const result = finishLevel()
  await speak(pickPraise(result.firstClear ? 'finish' : 'soft'))
  await waitAfterStar(result.starsAwarded)
  goAfterLevel(result)
}
</script>

<template>
  <section class="screen finale">
    <gate-top-bar />

    <div class="hero center">
      <p class="eyebrow">{{ gateTag }}</p>
      <h1 class="title-xl">{{ titleZh }}</h1>
      <p class="sub">{{ recapLine }}</p>
    </div>

    <div ref="cardEl" class="card words" :class="{ pop: celebrating }">
      <template v-if="useNumbers">
        <div v-for="item in numbers" :key="item.value" class="word">
          <number-clay :value="item.value" size="md" />
          <b>{{ item.word }}</b>
          <span v-if="item.zh" class="zh">{{ item.zh }}</span>
        </div>
      </template>
      <template v-else>
        <div v-for="word in words" :key="word" class="word">
          <word-pic wide :word="word" />
          <b>{{ word }}</b>
        </div>
      </template>
    </div>

    <p class="hint center">
      {{
        !canPlay
          ? '先把前面的关卡通完哦。'
            : !isBadge
            ? '再看一看这课的词，过关就去下一课。'
            : isReplay
              ? `再玩一遍也可以，「${badgeName}」已经给你啦。`
              : isChapterBadge
                ? `第一次过完这一章会拿到「${badgeName}」。`
                : `第一次过完这一课会拿到「${badgeName}」。`
      }}
    </p>
    <big-button :disabled="!canPlay || locked" @click="finish">我复习好了</big-button>
    <level-clear-sheet
      :open="showClearSheet"
      :chapter-complete="chapterComplete"
      :chapter-no="chapterNo"
      :from-practice="isChapterPractice"
      :has-next="Boolean(lastResult?.nextLevelId)"
      @replay="replayCleared"
      @next="continueAfterClear"
      @lobby="goLobby"
    />
  </section>
</template>

<style scoped>
.finale {
  gap: 12px;
}

.eyebrow {
  margin: 8px 0 0;
  font-size: 15px;
  color: var(--muted);
}

.words {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 6px;
}

.word :deep(.word-pic) {
  width: 100%;
  aspect-ratio: 4 / 3;
}

.word {
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 12px 8px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.76);
  border: 2px solid #ffffff;
  box-shadow: 0 4px 0 #dec69d;
}

.word b {
  font-size: 21px;
  font-weight: 800;
}

.zh {
  font-size: 15px;
  font-weight: 700;
  color: var(--muted);
}

.hint {
  margin: 4px 0 0;
  font-size: 15px;
  color: var(--muted);
}

.pop {
  box-shadow: 0 10px 0 rgba(244, 180, 0, 0.24);
}
</style>
