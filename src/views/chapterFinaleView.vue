<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import bigButton from '../components/bigButton.vue'
import gateTopBar from '../components/gateTopBar.vue'
import levelClearSheet from '../components/levelClearSheet.vue'
import numberClay from '../components/numberClay.vue'
import wordPic from '../components/wordPic.vue'
import { useChapterLevel } from '../composables/useChapterLevel'
import { flyStarFrom, tweenCelebrate, tweenShake, waitAfterStar } from '../composables/useMotion'
import { noteWordHit, noteWordMiss, prioritizeWeakWords } from '../composables/useParentTools'
import {
  pickPraise,
  playNudge,
  playPop,
  playSuccess,
  speak,
  stopSpeech,
  warmLessonSpeech,
} from '../composables/useSpeech'
import { unlockWord } from '../composables/useWordAtlas'
import { getChapter, getLesson } from '../data/chapters'
import { levelWordList } from '../data/gateWords'
import { preloadWordCards } from '../data/phonicsFamily'
import { shuffle } from '../data/playGallery'
import { sentenceForWord } from '../data/shortSentences'
import { stickerLabel } from '../data/stickers'

type TrainBlock = {
  id: number
  text: string
  clean: string
  isSight: boolean
  used: boolean
}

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

const lessonDef = computed(() => getLesson(level.value?.lessonId))
const sightWords = computed(() => lessonDef.value?.sightWords ?? [])
const targetSentence = computed(() => {
  const fromLesson = lessonDef.value?.sentence?.trim()
  if (fromLesson) return fromLesson
  if (useNumbers.value) return numbers.value[0]?.sentence?.trim() || 'Count with me!'
  return sentenceForWord(words.value[0] || 'hop')
})

const chapter = computed(() => getChapter(level.value?.chapterId))
const isBadge = computed(() => Boolean(level.value?.chapterStickerId))
const isChapterBadge = computed(
  () => Boolean(level.value?.chapterStickerId) && level.value?.chapterStickerId === chapter.value?.stickerId,
)
const titleZh = computed(() =>
  isChapterBadge.value ? (chapter.value?.kidTitle ?? '章节回顾') : (level.value?.titleZh ?? '小小回顾'),
)
const badgeName = computed(() => stickerLabel(level.value?.chapterStickerId || chapter.value?.stickerId || ''))

const stage = ref<'spot' | 'sentence'>('spot')
const spotTargets = ref<string[]>([])
const spotIndex = ref(0)
const checkedWords = ref<string[]>([])
const shakingWord = ref('')

const expectedBlocks = ref<TrainBlock[]>([])
const poolBlocks = ref<TrainBlock[]>([])
const placedCount = ref(0)
const shakingBlockId = ref<number | null>(null)
const missStreak = ref(0)

const celebrating = ref(false)
const locked = ref(false)
const cardEl = ref<HTMLElement | null>(null)
let alive = true

const currentSpotTarget = computed(() => spotTargets.value[spotIndex.value] ?? '')

const stageSubtitle = computed(() => {
  if (!canPlay.value) return '先把前面的关卡通完哦'
  if (stage.value === 'spot') {
    return `第 1 步：听音找出卡片 (${Math.min(spotIndex.value + 1, Math.max(1, spotTargets.value.length))}/${Math.max(1, spotTargets.value.length)})`
  }
  return '第 2 步：按顺序点词块，拼出句子小火车'
})

const hintBlockId = computed<number | null>(() => {
  if (stage.value !== 'sentence' || missStreak.value < 2) return null
  const goal = expectedBlocks.value[placedCount.value]
  if (!goal) return null
  const match = poolBlocks.value.find((b) => !b.used && b.text.toLowerCase() === goal.text.toLowerCase())
  return match?.id ?? null
})

function stripPunct(raw: string): string {
  return raw.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '')
}

function buildSentenceTrain() {
  const sightSet = new Set(sightWords.value.map((w) => w.trim().toLowerCase()))
  const rawParts = targetSentence.value.trim().split(/\s+/).filter(Boolean)
  const merged: string[] = []
  if (rawParts.length <= 5) {
    merged.push(...rawParts)
  } else {
    // Merge trailing chunks so 5-year-olds never juggle more than 5 train cars
    for (let i = 0; i < rawParts.length; i += 1) {
      if (merged.length < 4) {
        merged.push(rawParts[i])
      } else {
        merged.push(rawParts.slice(i).join(' '))
        break
      }
    }
  }

  const ordered: TrainBlock[] = merged.map((text, idx) => {
    const subWords = text.split(/\s+/).map((w) => stripPunct(w).toLowerCase())
    const isSight = subWords.some((w) => sightSet.has(w))
    return {
      id: idx + 1,
      text,
      clean: stripPunct(text) || text,
      isSight,
      used: false,
    }
  })

  expectedBlocks.value = ordered
  const mixed = shuffle(ordered.map((b) => ({ ...b })))
  if (mixed.length > 1 && mixed.every((b, idx) => b.text === ordered[idx]?.text)) {
    const last = mixed.length - 1
    ;[mixed[last - 1], mixed[last]] = [mixed[last], mixed[last - 1]]
  }
  poolBlocks.value = mixed
  placedCount.value = 0
  missStreak.value = 0
}

async function promptCurrentStage() {
  if (!alive || !canPlay.value) return
  if (stage.value === 'spot') {
    if (currentSpotTarget.value) await speak(currentSpotTarget.value)
    return
  }
  await speak(targetSentence.value)
}

async function enterSentenceStage() {
  buildSentenceTrain()
  stage.value = 'sentence'
  locked.value = true
  await speak(targetSentence.value)
  if (!alive) return
  locked.value = false
}

async function onTapSpotCard(wordKey: string, event: Event) {
  if (!canPlay.value || locked.value || stage.value !== 'spot') return
  const goal = currentSpotTarget.value
  const node = event.currentTarget instanceof Element ? event.currentTarget : null
  if (!goal) return

  if (wordKey.toLowerCase() === goal.toLowerCase()) {
    locked.value = true
    playPop(spotIndex.value + 1)
    if (!useNumbers.value) noteWordHit(wordKey)
    if (!checkedWords.value.includes(wordKey)) {
      checkedWords.value = [...checkedWords.value, wordKey]
    }
    void flyStarFrom(node)
    await speak(wordKey)
    if (!alive) return
    if (spotIndex.value >= spotTargets.value.length - 1) {
      await enterSentenceStage()
      return
    }
    spotIndex.value += 1
    locked.value = false
    await promptCurrentStage()
    return
  }

  if (!useNumbers.value) noteWordMiss(goal)
  shakingWord.value = wordKey
  playNudge()
  await tweenShake(node)
  if (shakingWord.value === wordKey) shakingWord.value = ''
  await promptCurrentStage()
}

async function onTapTrainBlock(block: TrainBlock, event: Event) {
  if (!canPlay.value || locked.value || stage.value !== 'sentence' || block.used) return
  const expected = expectedBlocks.value[placedCount.value]
  if (!expected) return
  const node = event.currentTarget instanceof Element ? event.currentTarget : null

  if (block.text.toLowerCase() === expected.text.toLowerCase()) {
    block.used = true
    placedCount.value += 1
    missStreak.value = 0
    playPop(placedCount.value)
    if (placedCount.value >= expectedBlocks.value.length) {
      locked.value = true
      void flyStarFrom(node)
      await speak(targetSentence.value)
      if (!alive) return
      locked.value = false
      await finish()
      return
    }
    void speak(block.clean)
    return
  }

  missStreak.value += 1
  shakingBlockId.value = block.id
  playNudge()
  await tweenShake(node)
  if (shakingBlockId.value === block.id) shakingBlockId.value = null
}

async function hearSightWord(sw: string) {
  if (locked.value) return
  playPop()
  await speak(sw)
}

async function finish() {
  if (locked.value) return
  locked.value = true
  celebrating.value = true
  playSuccess()
  await tweenCelebrate(cardEl.value)
  const result = finishLevel()
  await speak(pickPraise(result.firstClear ? 'finish' : 'soft'))
  if (!alive) return
  await waitAfterStar(result.starsAwarded)
  goAfterLevel(result)
}

onMounted(() => {
  if (!useNumbers.value) {
    preloadWordCards(words.value)
    for (const word of words.value) unlockWord(word)
  }
  const ranked = useNumbers.value ? [...words.value] : prioritizeWeakWords(words.value)
  spotTargets.value = ranked.slice(0, Math.min(2, ranked.length))
  warmLessonSpeech([...words.value, ...sightWords.value, targetSentence.value])
  if (canPlay.value) {
    void promptCurrentStage()
  }
})

onUnmounted(() => {
  alive = false
  stopSpeech()
})
</script>

<template>
  <section class="screen finale">
    <gate-top-bar />

    <div class="hero center">
      <p class="eyebrow">{{ gateTag }}</p>
      <h1 class="title-xl">{{ titleZh }}</h1>
      <p class="sub">{{ stageSubtitle }}</p>
    </div>

    <div v-if="sightWords.length" class="sight-strip" aria-label="本课高频词">
      <span class="sight-tag">🌟 高频词</span>
      <button
        v-for="sw in sightWords"
        :key="sw"
        type="button"
        class="sight-chip"
        :disabled="locked"
        @click="hearSightWord(sw)"
      >
        {{ sw }} 🔊
      </button>
    </div>

    <div v-if="stage === 'spot'" ref="cardEl" class="card words" :class="{ pop: celebrating }">
      <template v-if="useNumbers">
        <button
          v-for="item in numbers"
          :key="item.value"
          type="button"
          class="word"
          :class="{
            checked: checkedWords.includes(item.word),
            shake: shakingWord === item.word,
          }"
          :disabled="!canPlay || locked"
          @click="onTapSpotCard(item.word, $event)"
        >
          <span v-if="checkedWords.includes(item.word)" class="check-star" aria-hidden="true">⭐</span>
          <number-clay :value="item.value" size="md" />
          <b>{{ item.word }}</b>
          <span v-if="item.zh" class="zh">{{ item.zh }}</span>
        </button>
      </template>
      <template v-else>
        <button
          v-for="word in words"
          :key="word"
          type="button"
          class="word"
          :class="{
            checked: checkedWords.includes(word),
            shake: shakingWord === word,
          }"
          :disabled="!canPlay || locked"
          @click="onTapSpotCard(word, $event)"
        >
          <span v-if="checkedWords.includes(word)" class="check-star" aria-hidden="true">⭐</span>
          <word-pic wide :word="word" />
          <b>{{ word }}</b>
        </button>
      </template>
    </div>

    <div v-else ref="cardEl" class="card train-card" :class="{ pop: celebrating }">
      <div class="train-track" aria-label="句子轨道">
        <span class="loco" aria-hidden="true">🚂</span>
        <div
          v-for="(slot, idx) in expectedBlocks"
          :key="`slot-${slot.id}`"
          class="track-slot"
          :class="{
            filled: idx < placedCount,
            current: idx === placedCount,
            sight: idx < placedCount && slot.isSight,
          }"
        >
          {{ idx < placedCount ? slot.text : '?' }}
        </div>
      </div>

      <div class="block-pool" aria-label="词块池">
        <button
          v-for="block in poolBlocks"
          :key="`pool-${block.id}`"
          type="button"
          class="word-block"
          :class="{
            used: block.used,
            sight: block.isSight,
            hinted: hintBlockId === block.id,
            shake: shakingBlockId === block.id,
          }"
          :disabled="locked || block.used"
          @click="onTapTrainBlock(block, $event)"
        >
          {{ block.text }}
        </button>
      </div>
    </div>

    <p class="hint center">
      {{
        !canPlay
          ? '先把前面的关卡通完哦。'
          : !isBadge
            ? '完成两步小挑战，就去下一课！'
            : isReplay
              ? `再玩一遍也可以，「${badgeName}」已经给你啦。`
              : isChapterBadge
                ? `过关就能拿到章节徽章「${badgeName}」！`
                : `过关就能拿到「${badgeName}」！`
      }}
    </p>

    <big-button variant="listen" :disabled="!canPlay || locked" @click="promptCurrentStage">
      {{ stage === 'spot' ? '🔊 再听一次目标词' : '🔊 再听一次整句' }}
    </big-button>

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
  gap: 10px;
}

.eyebrow {
  margin: 6px 0 0;
  font-size: 15px;
  color: var(--muted);
}

.sight-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.sight-tag {
  font-size: 13px;
  font-weight: 800;
  color: #9a3412;
}

.sight-chip {
  min-height: 34px;
  padding: 4px 12px;
  border-radius: 999px;
  background: linear-gradient(180deg, #fef08a 0%, #fde047 100%);
  border: 2px solid #ffffff;
  box-shadow: 0 3px 0 #ca8a04;
  color: #422006;
  font-size: 15px;
  font-weight: 800;
}

.sight-chip:active:not(:disabled) {
  transform: translateY(2px);
}

.words {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 4px;
}

.word :deep(.word-pic) {
  width: 100%;
  aspect-ratio: 4 / 3;
}

.word {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 12px 8px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.84);
  border: 2px solid #ffffff;
  box-shadow: 0 4px 0 #dec69d;
  color: var(--ink);
  transition: transform 0.12s ease, background 0.16s ease;
}

.word:active:not(:disabled) {
  transform: translateY(2px);
}

.word.checked {
  background: linear-gradient(180deg, #fefce8 0%, #fef08a 100%);
  border-color: #fde047;
  box-shadow: 0 4px 0 #ca8a04;
}

.check-star {
  position: absolute;
  top: 6px;
  right: 8px;
  font-size: 18px;
  z-index: 2;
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

.train-card {
  display: grid;
  gap: 16px;
  padding: 18px 14px;
  min-height: 220px;
  align-content: center;
}

.train-track {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 10px;
  border-radius: 22px;
  background: rgba(255, 250, 235, 0.92);
  border: 2px dashed #e2c999;
}

.loco {
  font-size: 28px;
  line-height: 1;
}

.track-slot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 54px;
  min-height: 46px;
  padding: 6px 12px;
  border-radius: 16px;
  background: #f5ecd8;
  border: 2px dashed #cbb282;
  color: #a1885c;
  font-size: 20px;
  font-weight: 800;
}

.track-slot.current {
  border-style: solid;
  border-color: #f59e0b;
  background: #fffbeb;
  color: #d97706;
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.22);
}

.track-slot.filled {
  border-style: solid;
  border-color: #ffffff;
  background: linear-gradient(180deg, #ffffff 0%, #fde68a 100%);
  box-shadow: 0 4px 0 #d97706;
  color: #3e2a1e;
}

.track-slot.filled.sight {
  background: linear-gradient(180deg, #fef08a 0%, #facc15 100%);
  color: #7c2d12;
}

.block-pool {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}

.word-block {
  min-width: 68px;
  min-height: 54px;
  padding: 8px 16px;
  border-radius: 18px;
  background: linear-gradient(180deg, #ffffff 0%, #f5e6c8 100%);
  border: 2.5px solid #ffffff;
  box-shadow: 0 5px 0 #c9ae7e;
  color: #3e2a1e;
  font-size: 22px;
  font-weight: 800;
  transition: transform 0.12s ease, opacity 0.16s ease;
}

.word-block.sight {
  background: linear-gradient(180deg, #fef9c3 0%, #fde047 100%);
  box-shadow: 0 5px 0 #ca8a04;
  color: #7c2d12;
}

.word-block.hinted {
  box-shadow:
    0 5px 0 #16a34a,
    0 0 0 4px rgba(74, 222, 128, 0.55);
}

.word-block.used {
  opacity: 0.24;
  transform: translateY(3px) scale(0.95);
  box-shadow: none;
}

.word-block:active:not(:disabled) {
  transform: translateY(3px);
}

.hint {
  margin: 2px 0 0;
  font-size: 15px;
  color: var(--muted);
}

.pop {
  box-shadow: 0 10px 0 rgba(244, 180, 0, 0.24);
}
</style>
