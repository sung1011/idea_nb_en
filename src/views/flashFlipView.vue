<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import bigButton from '../components/bigButton.vue'
import gateTopBar from '../components/gateTopBar.vue'
import levelClearSheet from '../components/levelClearSheet.vue'
import { flyStarFrom, tweenCelebrate, tweenFlipReveal, tweenShake, waitAfterStar } from '../composables/useMotion'
import { useChapterLevel } from '../composables/useChapterLevel'
import { noteWordHit, noteWordMiss } from '../composables/useParentTools'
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
import wordPic from '../components/wordPic.vue'
import { wordZh } from '../data/phonicsFamily'
import { shuffle } from '../data/playGallery'
import {
  gateFlashStudyHint,
  gateFlashStudyNext,
  gateFlashStudyPrev,
  gateFlashSub,
} from '../data/todayTasks'

type CardFace = {
  word: string
}

const {
  isReplay,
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
  themeHint,
  takeRunWords,
} = useChapterLevel('flashFlip')

const words = takeRunWords(4)
const flashSub = computed(() => gateFlashSub(themeHint.value))
const phase = ref<'study' | 'quiz'>('study')
const quizStarted = ref(false)
const studyIndex = ref(0)
const trialIndex = ref(0)
const revealed = ref(false)
const locked = ref(true)
const celebrating = ref(false)
const shaking = ref('')
const prompt = ref('Look!')
const cardEl = ref<HTMLElement | null>(null)
const titleEl = ref<HTMLElement | null>(null)
const choices = ref<CardFace[]>([])

let alive = true
let studyToken = 0

const studyCount = computed(() => Math.max(1, words.length))
const studyWord = computed(() => words[studyIndex.value] ?? words[0])
const studyFace = computed<CardFace>(() => ({
  word: studyWord.value,
}))
const studyZh = computed(() => wordZh(studyWord.value))
const trialWord = computed(() => words[trialIndex.value] ?? words[0])
const isFirstStudy = computed(() => studyIndex.value <= 0)
const isLastStudy = computed(() => studyIndex.value >= studyCount.value - 1)
const progressText = computed(() => {
  if (phase.value === 'study') return `${studyIndex.value + 1}/${studyCount.value}`
  return `${trialIndex.value + 1}/${studyCount.value}`
})
const studyHint = computed(() =>
  gateFlashStudyHint(studyIndex.value + 1, studyCount.value, isLastStudy.value),
)
const nextStudyLabel = computed(() => gateFlashStudyNext(isLastStudy.value))
const prevStudyLabel = computed(() => gateFlashStudyPrev())

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

function bumpStudyToken() {
  studyToken += 1
  return studyToken
}

function makeChoices() {
  choices.value = shuffle(words.map((word) => ({ word })))
}

async function showStudyCard() {
  const token = bumpStudyToken()
  if (!alive || phase.value !== 'study') return
  locked.value = true
  celebrating.value = false
  revealed.value = false
  prompt.value = 'Look!'
  await tweenFlipReveal(cardEl.value, () => {
    if (phase.value === 'study' && token === studyToken) revealed.value = true
  })
  if (!alive || phase.value !== 'study' || token !== studyToken) return
  playPop()
  prompt.value = studyWord.value
  locked.value = false
  await speak(studyWord.value)
}

async function replayStudy() {
  if (phase.value !== 'study' || locked.value || !revealed.value) return
  playPop()
  await speak(studyWord.value)
}

function hearChinese(text: string | undefined, event: Event) {
  event.stopPropagation()
  const line = text?.trim()
  if (!line) return
  void speak(line, 'zh-CN', 0.9)
}

async function beginStudy() {
  locked.value = true
  phase.value = 'study'
  quizStarted.value = false
  studyIndex.value = 0
  prompt.value = 'Look!'
  await speak('Look!')
  if (!alive || phase.value !== 'study') return
  await showStudyCard()
}

async function goNextStudy() {
  if (phase.value !== 'study' || locked.value) return
  if (isLastStudy.value) {
    await startQuiz()
    return
  }
  stopSpeech()
  studyIndex.value += 1
  await showStudyCard()
}

async function goPrevStudy() {
  if (phase.value !== 'study' || locked.value || isFirstStudy.value) return
  stopSpeech()
  studyIndex.value -= 1
  await showStudyCard()
}

async function startQuiz() {
  if (!alive || quizStarted.value || phase.value !== 'study') return
  if (!isLastStudy.value) return
  bumpStudyToken()
  stopSpeech()
  quizStarted.value = true
  phase.value = 'quiz'
  trialIndex.value = 0
  celebrating.value = false
  shaking.value = ''
  await ask()
}

async function ask() {
  if (!alive) return
  locked.value = true
  celebrating.value = false
  shaking.value = ''
  makeChoices()
  prompt.value = `Find the ${trialWord.value}!`
  await speak(`Find the ${trialWord.value}!`)
  if (!alive) return
  locked.value = false
}

async function finish() {
  celebrating.value = true
  prompt.value = 'You flipped them!'
  playSuccess()
  await tweenCelebrate(titleEl.value)
  const result = finishLevel()
  await speak(pickPraise(result.firstClear ? 'finish' : 'soft'))
  if (!alive) return
  await waitAfterStar(result.starsAwarded)
  goAfterLevel(result)
}

async function onTap(word: string, event: Event) {
  if (phase.value !== 'quiz' || locked.value) return
  const target = event.currentTarget instanceof Element ? event.currentTarget : null
  if (word === trialWord.value) {
    locked.value = true
    celebrating.value = true
    playPop(trialIndex.value)
    unlockWord(word)
    noteWordHit(word)
    prompt.value = pickPraise('step')
    void flyStarFrom(target)
    await speak(prompt.value)
    if (!alive) return
    await wait(450)
    if (trialIndex.value >= words.length - 1) {
      await finish()
      return
    }
    trialIndex.value += 1
    await ask()
    return
  }
  noteWordMiss(trialWord.value)
  shaking.value = word
  playNudge()
  await tweenShake(target)
  if (shaking.value === word) shaking.value = ''
  await speak(`Find the ${trialWord.value}!`)
}

onMounted(() => {
  warmLessonSpeech([...words, ...words.map((w) => `Find the ${w}!`)])
  void beginStudy()
})

onUnmounted(() => {
  alive = false
  bumpStudyToken()
  stopSpeech()
})
</script>

<template>
  <section class="screen flip">
    <gate-top-bar />

    <div class="center">
      <p class="gate-tag">{{ gateTag }}</p>
      <p v-if="isReplay" class="replay-hint">再玩一遍也可以，星星已经给你啦</p>
      <h1 ref="titleEl" class="title-lg">{{ prompt }}</h1>
      <p class="sub">{{ flashSub }}</p>
    </div>

    <div v-if="phase === 'study'" class="study">
      <div
        ref="cardEl"
        class="flash-card"
        :class="{ open: revealed, idle: locked || !revealed }"
        role="button"
        tabindex="0"
        :aria-disabled="locked || !revealed"
        :aria-label="revealed ? studyFace.word : 'Look!'"
        @click="replayStudy"
        @keydown.enter.prevent="replayStudy"
        @keydown.space.prevent="replayStudy"
      >
        <div v-if="!revealed" class="face back" aria-hidden="true">
          <svg class="back-star-svg" viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id="flashBackStar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#FFF9C4" />
                <stop offset="50%" stop-color="#FFD43B" />
                <stop offset="100%" stop-color="#F59E0B" />
              </linearGradient>
            </defs>
            <path
              d="M32 6c2 0 3.8 1.2 4.7 3l5.1 10.6 11.7 1.7c2.1.3 3.8 1.8 4.5 3.9.6 2 0 4.3-1.5 5.8l-8.4 8.2 2 11.7c.4 2.1-.5 4.3-2.3 5.5-1.7 1.3-4.1 1.4-6 .4L32 51.4l-10.3 5.4c-1.9 1-4.3.9-6-.4-1.8-1.2-2.7-3.4-2.3-5.5l2-11.7-8.4-8.2c-1.5-1.5-2.1-3.8-1.5-5.8.7-2.1 2.4-3.6 4.5-3.9l11.7-1.7L27.3 9c.9-1.8 2.7-3 4.7-3Z"
              fill="url(#flashBackStar)"
              stroke="#D97706"
              stroke-width="2.6"
              stroke-linejoin="round"
            />
          </svg>
        </div>
        <div v-else class="face front">
          <word-pic :word="studyFace.word" :size="140" />
          <div class="name">
            <b>{{ studyFace.word }}</b>
            <div v-if="studyZh" class="zh-row">
              <span class="zh">{{ studyZh }}</span>
              <button type="button" class="zh-hear" aria-label="读中文" @click.stop="hearChinese(studyZh, $event)">
                <span aria-hidden="true">🔊</span>中
              </button>
            </div>
          </div>
        </div>
      </div>
      <p class="center hint">{{ studyHint }}</p>
      <div class="study-nav" :class="{ solo: isFirstStudy }">
        <big-button v-if="!isFirstStudy" variant="soft" :disabled="locked" @click="goPrevStudy">
          {{ prevStudyLabel }}
        </big-button>
        <big-button :variant="isLastStudy ? 'primary' : 'soft'" :disabled="locked" @click="goNextStudy">
          {{ nextStudyLabel }}
        </big-button>
      </div>
      <big-button variant="listen" :disabled="locked || !revealed" @click="replayStudy">再听一遍</big-button>
    </div>

    <template v-else>
      <div class="board">
        <div
          v-for="choice in choices"
          :key="choice.word"
          class="target"
          :class="{ cheer: celebrating && choice.word === trialWord, shake: shaking === choice.word, idle: locked }"
          role="button"
          tabindex="0"
          :aria-disabled="locked"
          @click="onTap(choice.word, $event)"
          @keydown.enter.prevent="onTap(choice.word, $event)"
          @keydown.space.prevent="onTap(choice.word, $event)"
        >
          <word-pic wide :word="choice.word" />
          <div class="name">
            <small>{{ choice.word }}</small>
            <div v-if="wordZh(choice.word)" class="zh-row">
              <span class="zh">{{ wordZh(choice.word) }}</span>
              <button
                type="button"
                class="zh-hear"
                aria-label="读中文"
                @click.stop="hearChinese(wordZh(choice.word) || '', $event)"
              >
                <span aria-hidden="true">🔊</span>中
              </button>
            </div>
          </div>
        </div>
      </div>
      <p class="center hint">{{ progressText }} · 点错会再问一遍</p>
      <big-button variant="listen" :disabled="locked" @click="ask">再听一次</big-button>
    </template>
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
.flip {
  gap: 12px;
}

.gate-tag {
  margin: 6px 0 4px;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.95);
  font-size: 13px;
  font-weight: 800;
  color: #6b52c9;
  box-shadow: 0 4px 12px rgba(45, 76, 98, 0.08);
}

.replay-hint {
  margin: 4px 0 0;
  font-size: 14px;
  font-weight: 650;
  color: #6b52c9;
}

.study {
  display: grid;
  gap: 12px;
  margin-top: 6px;
}

.flash-card {
  position: relative;
  width: 100%;
  min-height: 252px;
  padding: 20px;
  cursor: pointer;
  border-radius: 30px;
  background:
    radial-gradient(circle at 30% 20%, #fff6c9 0%, #ffe07d 56%, #f8c646 100%);
  border: 2px solid #ffffff;
  color: inherit;
  box-shadow:
    inset 0 0 0 8px rgba(255, 255, 255, 0.28),
    0 6px 0 rgba(204, 148, 22, 0.65),
    0 18px 34px rgba(176, 122, 18, 0.22);
  display: grid;
  place-items: center;
  perspective: 900px;
  transform-style: preserve-3d;
}

.flash-card::before {
  content: '';
  position: absolute;
  inset: 14px;
  border-radius: 20px;
  border: 2px dashed rgba(255, 255, 255, 0.68);
  pointer-events: none;
}

.flash-card.open {
  background: rgba(255, 253, 248, 0.98);
  box-shadow:
    inset 0 1px 0 #ffffff,
    0 6px 0 rgba(188, 165, 128, 0.42),
    0 18px 34px rgba(42, 74, 96, 0.12);
}

.flash-card.open::before {
  border-color: rgba(226, 210, 180, 0.55);
}

.face {
  display: grid;
  justify-items: center;
  gap: 8px;
}

.face :deep(.word-pic) {
  width: 168px;
  height: 168px;
}

.back-star-svg {
  width: 84px;
  height: 84px;
  filter: drop-shadow(0 8px 14px rgba(180, 114, 12, 0.28));
}

.name {
  display: grid;
  justify-items: center;
  text-align: center;
}

.face b {
  font-size: 40px;
  line-height: 1.05;
  letter-spacing: 0.02em;
}

.zh-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.face .zh {
  font-size: 22px;
  line-height: 1.15;
  font-weight: 700;
  color: #7b6250;
}

.zh-hear {
  width: 40px;
  height: 40px;
  min-width: 40px;
  min-height: 40px;
  padding: 0;
  border-radius: 999px;
  background: linear-gradient(180deg, #e7f8e2 0%, #cbecc3 100%);
  border: 2px solid #ffffff;
  color: #1f6b45;
  box-shadow: 0 3px 0 #7ac293;
  font-size: 14px;
  font-weight: 800;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 1px;
  flex: none;
}

.study-nav {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.study-nav.solo {
  grid-template-columns: 1fr;
}

.board {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin: 6px 0;
}

.target {
  min-height: 148px;
  border-radius: 28px;
  background: linear-gradient(180deg, #fffdf9 0%, #faecd0 100%);
  border: 3px solid #ffffff;
  box-shadow:
    inset 0 3px 0 #ffffff,
    0 7px 0 #d5bc92,
    0 12px 20px rgba(62, 42, 30, 0.1);
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 4px;
  font-weight: 750;
  padding: 10px 8px;
  cursor: pointer;
  transition: transform 0.12s ease;
}

.target:active {
  transform: translateY(3px);
}

.target small {
  font-size: 20px;
  font-weight: 800;
  line-height: 1.1;
}

.target .zh {
  font-size: 14px;
  line-height: 1.1;
  font-weight: 700;
  color: #7b6250;
}

.target .zh-hear {
  width: 36px;
  height: 36px;
  min-width: 36px;
  min-height: 36px;
}

.target :deep(.word-pic) {
  width: 100%;
  height: auto;
  aspect-ratio: 4 / 3;
}

@media (min-width: 768px) {
  .face :deep(.word-pic) {
    width: 220px;
    height: 220px;
  }
}

.target.cheer {
  background: linear-gradient(180deg, #e8fcef 0%, #bff2d0 100%);
  box-shadow: 0 7px 0 #6cc48c;
}

.hint {
  margin: 0;
}

@media (max-height: 700px) {
  .flip {
    gap: 8px;
  }

  .study {
    gap: 8px;
    margin-top: 0;
  }

  .study :deep(.big-btn) {
    min-height: 52px;
    padding: 8px 14px;
    font-size: 18px;
  }

  .board {
    gap: 8px;
    margin: 4px 0;
  }
}
</style>
