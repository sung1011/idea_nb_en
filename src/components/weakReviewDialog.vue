<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { flyStarFrom, tweenShake } from '../composables/useMotion'
import {
  claimDailyWeakReviewBonus,
  noteWordHit,
  noteWordMiss,
  topWeakWords,
} from '../composables/useParentTools'
import { addStar, dateKey } from '../composables/useProgress'
import {
  pickPraise,
  playNudge,
  playPop,
  playSuccess,
  speak,
  stopSpeech,
  warmLessonSpeech,
} from '../composables/useSpeech'
import { CHAPTERS } from '../data/chapters'
import { preloadWordCards } from '../data/phonicsFamily'
import { shuffle } from '../data/playGallery'
import bigButton from './bigButton.vue'
import wordPic from './wordPic.vue'

const open = defineModel<boolean>({ default: false })

const FALLBACK_POOL = ['cat', 'dog', 'pig', 'hen', 'fox', 'yak', 'hop', 'sun']

const targets = ref<string[]>([])
const stepIdx = ref(0)
const choices = ref<string[]>([])
const shaking = ref('')
const locked = ref(false)
const done = ref(false)
const bonusStarGranted = ref(false)

const currentTarget = computed(() => targets.value[stepIdx.value] ?? '')

function buildPool(): string[] {
  const all = new Set<string>(FALLBACK_POOL)
  for (const ch of CHAPTERS.slice(0, 4)) {
    for (const w of ch.words) {
      if (/^[a-z]+$/i.test(w)) all.add(w.toLowerCase())
    }
  }
  return Array.from(all)
}

function buildRoundChoices(goal: string) {
  const distractors = shuffle(buildPool().filter((w) => w !== goal)).slice(0, 3)
  choices.value = shuffle([goal, ...distractors])
}

async function promptTarget() {
  if (!currentTarget.value || done.value) return
  await speak(`Find the ${currentTarget.value}!`)
}

function startSession() {
  const picks = topWeakWords.value.slice(0, 3).map((item) => item.word.toLowerCase())
  if (!picks.length) {
    open.value = false
    return
  }
  targets.value = picks
  stepIdx.value = 0
  done.value = false
  bonusStarGranted.value = false
  shaking.value = ''
  locked.value = false
  preloadWordCards([...picks, ...FALLBACK_POOL])
  warmLessonSpeech([...picks, ...picks.map((w) => `Find the ${w}!`)])
  buildRoundChoices(picks[0])
  void promptTarget()
}

watch(
  open,
  (val) => {
    if (val) {
      startSession()
    } else {
      stopSpeech()
    }
  },
  { immediate: true },
)

async function onTapChoice(word: string, event: Event) {
  if (locked.value || done.value) return
  const goal = currentTarget.value
  const node = event.currentTarget instanceof Element ? event.currentTarget : null
  if (word === goal) {
    locked.value = true
    playPop(stepIdx.value + 2)
    noteWordHit(word)
    void flyStarFrom(node)
    await speak(word)
    if (stepIdx.value >= targets.value.length - 1) {
      done.value = true
      const earned = claimDailyWeakReviewBonus(dateKey())
      if (earned) {
        addStar(1)
        bonusStarGranted.value = true
      }
      playSuccess()
      await speak(pickPraise('finish'))
      locked.value = false
      return
    }
    stepIdx.value += 1
    buildRoundChoices(targets.value[stepIdx.value])
    locked.value = false
    await promptTarget()
    return
  }

  noteWordMiss(goal)
  shaking.value = word
  playNudge()
  await tweenShake(node)
  if (shaking.value === word) shaking.value = ''
  await promptTarget()
}

function close() {
  stopSpeech()
  open.value = false
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="review-mask" @click.self="close">
      <section class="review-sheet popin" role="dialog" aria-modal="true" aria-label="温故星星袋">
        <header class="rev-head">
          <span class="rev-tag">🎒 温故星星袋</span>
          <span v-if="!done" class="rev-step">{{ stepIdx + 1 }} / {{ targets.length }}</span>
          <button type="button" class="rev-close" aria-label="关闭" @click="close">✕</button>
        </header>

        <template v-if="!done">
          <h2 class="rev-title">听一听，找出小卡片！</h2>
          <div class="rev-grid">
            <button
              v-for="word in choices"
              :key="word"
              type="button"
              class="rev-card"
              :class="{ shake: shaking === word }"
              :disabled="locked"
              @click="onTapChoice(word, $event)"
            >
              <word-pic wide :word="word" />
              <b>{{ word }}</b>
            </button>
          </div>
          <big-button variant="listen" :disabled="locked" @click="promptTarget">
            🔊 再听一次
          </big-button>
        </template>

        <div v-else class="rev-done center">
          <p class="done-icon" aria-hidden="true">🌟</p>
          <h2>温故挑战完成！</h2>
          <p class="done-sub">
            {{ bonusStarGranted ? '今天第一次温故，奖励你 +1 颗星星！' : '棒极啦，这几个词记得更熟啦！' }}
          </p>
          <big-button @click="close">太棒啦</big-button>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.review-mask {
  position: fixed;
  inset: 0;
  z-index: 95;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(24, 34, 52, 0.52);
  backdrop-filter: blur(4px);
}

.review-sheet {
  width: min(100%, 420px);
  padding: 18px 16px 20px;
  border-radius: 32px;
  background: linear-gradient(180deg, #fffdf7 0%, #faebd0 100%);
  border: 3px solid #ffffff;
  box-shadow:
    inset 0 3px 0 #ffffff,
    0 12px 0 #d5bc92,
    0 22px 40px rgba(20, 16, 10, 0.28);
  display: grid;
  gap: 12px;
}

.rev-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.rev-tag {
  padding: 4px 12px;
  border-radius: 999px;
  background: linear-gradient(180deg, #fef08a 0%, #facc15 100%);
  border: 2px solid #ffffff;
  box-shadow: 0 3px 0 #ca8a04;
  color: #713f12;
  font-size: 14px;
  font-weight: 800;
}

.rev-step {
  font-size: 15px;
  font-weight: 800;
  color: var(--muted);
}

.rev-close {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #fff;
  color: var(--ink);
  font-size: 16px;
  font-weight: 800;
  box-shadow: 0 3px 0 rgba(62, 42, 30, 0.14);
}

.rev-title {
  margin: 0;
  text-align: center;
  font-size: 22px;
  font-weight: 800;
  color: var(--ink);
}

.rev-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.rev-card {
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 10px 8px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.88);
  border: 2.5px solid #ffffff;
  box-shadow: 0 5px 0 #dec69d;
  color: var(--ink);
}

.rev-card :deep(.word-pic) {
  width: 100%;
  aspect-ratio: 4 / 3;
}

.rev-card b {
  font-size: 20px;
  font-weight: 800;
}

.rev-card:active:not(:disabled) {
  transform: translateY(2px);
}

.rev-done {
  display: grid;
  gap: 10px;
  padding: 8px 4px;
}

.done-icon {
  margin: 0;
  font-size: 56px;
  line-height: 1;
}

.rev-done h2 {
  margin: 0;
  font-size: 24px;
}

.done-sub {
  margin: 0;
  font-size: 16px;
  font-weight: 750;
  color: var(--muted);
}
</style>
