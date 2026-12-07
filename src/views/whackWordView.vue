<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import bigButton from '../components/bigButton.vue'
import gateTopBar from '../components/gateTopBar.vue'
import levelClearSheet from '../components/levelClearSheet.vue'
import { flyStarFrom, tweenCelebrate, tweenPopDown, tweenPopUp, tweenShake, waitAfterStar } from '../composables/useMotion'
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
import numberClay from '../components/numberClay.vue'
import wordPic from '../components/wordPic.vue'
import { shuffle } from '../data/playGallery'
import { gateWhackSub } from '../data/todayTasks'

type Mole = {
  hole: number
  word: string
}

const NEED_CORRECT = 4

const {
  level,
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
  takeOtherWords,
} = useChapterLevel('whackWord')

const words = takeRunWords(5)
const numberByWord = computed(() => {
  const map = new Map<string, number>()
  for (const item of level.value?.numbers ?? []) map.set(item.word.toLowerCase(), item.value)
  return map
})
function numeralFor(word: string | undefined): number | undefined {
  if (!word) return undefined
  return numberByWord.value.get(word.toLowerCase())
}
const extra = takeOtherWords(words, 1)
const whackSub = computed(() => gateWhackSub(themeHint.value))
const holes = [0, 1, 2, 3]
const moles = ref<Mole[]>([])
const wave = ref(0)
const correctCount = ref(0)
const caught = ref<string[]>([])
const locked = ref(true)
const celebrating = ref(false)
const shaking = ref('')
const prompt = ref('Listen!')
const titleEl = ref<HTMLElement | null>(null)

let alive = true

const progressText = computed(() => `${correctCount.value} / ${NEED_CORRECT}`)
const targetWord = computed(() => words[wave.value % words.length] ?? words[0])
const moleByHole = computed(() => {
  const map: Record<number, Mole | undefined> = {}
  for (const mole of moles.value) map[mole.hole] = mole
  return map
})

function moleEl(hole: number): HTMLElement | null {
  return document.querySelector(`[data-mole-hole="${hole}"]`)
}

function buildMoles(target: string): Mole[] {
  const others = shuffle([...words.filter((word) => word !== target), ...extra])
  const picks = [target, others[0], others[1]].filter(Boolean)
  const holeOrder = shuffle([...holes]).slice(0, picks.length)
  return holeOrder.map((hole, index) => {
    const word = picks[index]
    return {
      hole,
      word,
    }
  })
}

async function hideMoles() {
  const els = moles.value
    .map((mole) => moleEl(mole.hole))
    .filter((el): el is HTMLElement => Boolean(el))
  await Promise.all(els.map((el) => tweenPopDown(el)))
  moles.value = []
}

async function showWave() {
  if (!alive || celebrating.value) return
  locked.value = true
  shaking.value = ''
  moles.value = []
  prompt.value = targetWord.value
  await speak(targetWord.value)
  if (!alive || celebrating.value) return
  moles.value = buildMoles(targetWord.value)
  await nextTick()
  const els = moles.value
    .map((mole) => moleEl(mole.hole))
    .filter((el): el is HTMLElement => Boolean(el))
  playPop()
  await Promise.all(els.map((el) => tweenPopUp(el)))
  if (!alive) return
  locked.value = false
}

async function finish() {
  celebrating.value = true
  locked.value = true
  prompt.value = 'Nice catching!'
  playSuccess()
  await tweenCelebrate(titleEl.value)
  const result = finishLevel()
  await speak(pickPraise(result.firstClear ? 'finish' : 'soft'))
  if (!alive) return
  await waitAfterStar(result.starsAwarded)
  goAfterLevel(result)
}

async function onTap(mole: Mole, event: MouseEvent) {
  if (locked.value || celebrating.value) return
  const target = event.currentTarget instanceof Element ? event.currentTarget : null
  if (mole.word === targetWord.value) {
    locked.value = true
    playPop(correctCount.value)
    if (!numberByWord.value.size) {
      unlockWord(mole.word)
      noteWordHit(mole.word)
    }
    if (!caught.value.includes(mole.word)) {
      caught.value = [...caught.value, mole.word]
    }
    correctCount.value += 1
    prompt.value = pickPraise('step')
    void flyStarFrom(target)
    await speak(prompt.value)
    if (!alive) return
    await hideMoles()
    if (correctCount.value >= NEED_CORRECT) {
      await finish()
      return
    }
    wave.value += 1
    await showWave()
    return
  }
  if (!numberByWord.value.size) noteWordMiss(targetWord.value)
  shaking.value = `${mole.hole}-${mole.word}`
  playNudge()
  await tweenShake(target)
  if (shaking.value === `${mole.hole}-${mole.word}`) shaking.value = ''
  await speak(targetWord.value)
}

async function replay() {
  if (locked.value || celebrating.value) return
  await speak(targetWord.value)
}

onMounted(() => {
  warmLessonSpeech(words)
  void showWave()
})

onUnmounted(() => {
  alive = false
  stopSpeech()
})
</script>

<template>
  <section class="screen whack">
    <gate-top-bar />

    <div class="center">
      <p class="gate-tag">{{ gateTag }}</p>
      <p v-if="isReplay" class="replay-hint">再玩一遍也可以，星星已经给你啦</p>
      <h1 ref="titleEl" class="title-lg">{{ prompt }}</h1>
      <p class="sub">{{ whackSub }}</p>
    </div>

    <div class="lawn">
      <div v-for="hole in holes" :key="hole" class="hole">
        <div class="rim" aria-hidden="true" />
        <button
          v-if="moleByHole[hole]"
          :data-mole-hole="hole"
          class="mole"
          :class="{ shake: shaking === `${hole}-${moleByHole[hole]?.word}` }"
          type="button"
          :disabled="locked"
          :aria-label="moleByHole[hole]?.word"
          @click="onTap(moleByHole[hole] as Mole, $event)"
        >
          <number-clay
            v-if="numeralFor(moleByHole[hole]?.word) != null"
            :value="numeralFor(moleByHole[hole]?.word) ?? 0"
            size="sm"
          />
          <template v-else>
            <word-pic :word="moleByHole[hole]?.word ?? ''" :size="78" />
            <small>{{ moleByHole[hole]?.word }}</small>
          </template>
        </button>
      </div>
    </div>

    <p class="center hint">{{ progressText }} · 点对 {{ NEED_CORRECT }} 次就过关</p>
    <big-button variant="listen" :disabled="locked" @click="replay">🔊 再听一次</big-button>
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
.whack {
  gap: 10px;
}

.gate-tag {
  margin: 4px 0 0;
  font-weight: 800;
  color: #1f6b3b;
}

.replay-hint {
  margin: 2px 0 0;
  font-size: 14px;
  font-weight: 700;
  color: #1f6b3b;
}

.lawn {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px 12px;
  min-height: 332px;
  margin: 6px 0 4px;
  padding: 16px 12px 20px;
  border-radius: 34px;
  border: 4px solid rgba(255, 255, 255, 0.9);
  background:
    radial-gradient(circle at 22% 18%, rgba(255, 255, 255, 0.28), transparent 36%),
    linear-gradient(180deg, #96e47c 0%, #58ba54 68%, #449942 100%);
  box-shadow:
    inset 0 4px 0 rgba(255, 255, 255, 0.4),
    0 10px 0 #377d36,
    0 18px 28px rgba(34, 72, 34, 0.18);
}

.hole {
  position: relative;
  min-height: 146px;
  display: grid;
  place-items: end center;
  overflow: hidden;
  padding-bottom: 12px;
}

.rim {
  position: absolute;
  left: 12%;
  right: 12%;
  bottom: 6px;
  height: 32px;
  border-radius: 50%;
  background: radial-gradient(ellipse at 50% 60%, #3d2410 0%, #5c381b 70%, #7d4f29 100%);
  border: 3px solid #9c6a3e;
  box-shadow:
    inset 0 8px 8px rgba(0, 0, 0, 0.38),
    0 4px 0 rgba(36, 78, 32, 0.35);
}

.mole {
  position: relative;
  z-index: 1;
  min-width: 118px;
  min-height: 116px;
  padding: 8px 10px 10px;
  border-radius: 32px 32px 22px 22px;
  background: linear-gradient(180deg, #fffdf8 0%, #f5dfba 100%);
  border: 3px solid #ffffff;
  box-shadow:
    inset 0 3px 0 #ffffff,
    0 8px 0 #b88d58,
    0 10px 16px rgba(46, 28, 12, 0.24);
  display: grid;
  justify-items: center;
  gap: 2px;
  font-weight: 800;
}

.mole :deep(.word-pic) {
  width: 78px;
  height: 78px;
}

.mole small {
  font-size: 19px;
  color: var(--ink);
}

.hint {
  margin: 0 0 8px;
}
</style>
