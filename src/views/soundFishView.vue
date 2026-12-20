<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import bigButton from '../components/bigButton.vue'
import gateTopBar from '../components/gateTopBar.vue'
import levelClearSheet from '../components/levelClearSheet.vue'
import soundFishStage from '../components/soundFishStage.vue'
import { waitAfterStar } from '../composables/useMotion'
import { useChapterLevel } from '../composables/useChapterLevel'
import { noteWordHit } from '../composables/useParentTools'
import {
  canUseRecognition,
  createRecognizer,
  matchSpokenWord,
  recognitionUnavailable,
} from '../composables/useRecognition'
import {
  pickPraise,
  playNudge,
  playPop,
  playSuccess,
  speak,
  stopSpeech,
  warmLessonSpeech,
} from '../composables/useSpeech'
import { useVoiceEnergy } from '../composables/useVoiceEnergy'
import { unlockWord } from '../composables/useWordAtlas'
import { getCurrentFamily } from '../data/phonicsFamily'
import { gateFishLead } from '../data/todayTasks'

const family = getCurrentFamily()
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
  level,
  useLevelWords,
  takeRunWords,
} = useChapterLevel('wordFish')

const words = takeRunWords(3)
const fishLead = computed(() => gateFishLead(level.value?.chapterId, useLevelWords.value))
const caught = ref<string[]>([])
const focusedFish = ref('')
const locked = ref(false)
const listening = ref(false)
const celebrating = ref(false)
const prompt = ref('Read a word!')
const micOk = ref(canUseRecognition())
const stageRef = ref<{
  liftFish: (word: string) => Promise<void>
  nudgeRemaining: () => void
} | null>(null)

const remaining = computed(() => words.filter((word) => !caught.value.includes(word)))
const progressText = computed(() => `${caught.value.length} / ${words.length}`)

const {
  bars,
  charge,
  micActive,
  micSupported,
  startMeter,
  stopMeter,
  dispose: disposeVoice,
} = useVoiceEnergy({
  onCharged: () => {
    if (locked.value || !remaining.value.length) return
    const pick =
      focusedFish.value && remaining.value.includes(focusedFish.value)
        ? focusedFish.value
        : remaining.value[0]
    if (pick) void catchWord(pick)
  },
})

const isListening = computed(() => listening.value || micActive.value)

let recognizer: ReturnType<typeof createRecognizer> = null

function stopMic() {
  listening.value = false
  stopMeter(false)
  try {
    recognizer?.stop()
  } catch {
    /* already stopped */
  }
}

async function startListen() {
  if (locked.value || !remaining.value.length) return
  let startedAny = false
  if (micSupported.value) {
    const ok = await startMeter()
    if (ok) startedAny = true
  }
  if (recognizer && micOk.value && !locked.value) {
    try {
      recognizer.start()
      listening.value = true
      startedAny = true
    } catch {
      listening.value = false
    }
  }
  if (startedAny) {
    prompt.value = 'I am listening...'
  } else {
    prompt.value = '点小鱼也能钓上来'
  }
}

async function replayPrompt() {
  if (locked.value) return
  stopMic()
  prompt.value = remaining.value.length ? 'Read a word!' : 'Nice fishing!'
  await speak('Read a word!')
  if ((micOk.value || micSupported.value) && remaining.value.length && !locked.value) {
    window.setTimeout(() => {
      void startListen()
    }, 240)
  }
}

async function finishGate() {
  celebrating.value = true
  prompt.value = 'Nice fishing!'
  playSuccess()
  const result = finishLevel({ sticker: family.rewards.soundFishSticker.id })
  await speak(pickPraise(result.firstClear ? 'finish' : 'soft'))
  await waitAfterStar(result.starsAwarded)
  goAfterLevel(result)
}

async function catchWord(word: string) {
  if (locked.value || caught.value.includes(word)) return
  locked.value = true
  stopMic()
  const cheer = pickPraise('step')
  prompt.value = `${cheer} ${word}`
  playPop(caught.value.length + 1)
  unlockWord(word)
  noteWordHit(word)
  if (focusedFish.value === word) focusedFish.value = ''
  await stageRef.value?.liftFish(word)
  caught.value = [...caught.value, word]
  await speak(cheer)
  await speak(word)
  if (!remaining.value.length) {
    await finishGate()
    return
  }
  locked.value = false
  prompt.value = 'Read a word!'
  if (micOk.value || micSupported.value) {
    window.setTimeout(() => {
      void startListen()
    }, 260)
  } else {
    prompt.value = '再说一个，或点下一条小鱼'
  }
}

function missSpeak() {
  if (locked.value || micActive.value) return
  listening.value = false
  prompt.value = '再读一个词，或点小鱼'
  playNudge()
  stageRef.value?.nudgeRemaining()
  void (async () => {
    await speak(pickPraise('soft'))
    if ((micOk.value || micSupported.value) && remaining.value.length && !locked.value) {
      window.setTimeout(() => {
        void startListen()
      }, 240)
    }
  })()
}

function onHeard(transcript: string) {
  if (locked.value) return
  const hit = matchSpokenWord(transcript, remaining.value)
  if (hit) {
    void catchWord(hit)
    return
  }
  missSpeak()
}

function onTapFish(word: string) {
  void catchWord(word)
}

async function onHearFish(word: string) {
  if (locked.value || caught.value.includes(word)) return
  stopMic()
  focusedFish.value = word
  prompt.value = word
  await speak(word)
  if ((micOk.value || micSupported.value) && remaining.value.length && !locked.value) {
    window.setTimeout(() => {
      void startListen()
    }, 240)
  }
}

onMounted(() => {
  warmLessonSpeech(['Read a word!', ...words])
  recognizer = createRecognizer({
    onResult: onHeard,
    onEnd: () => {
      listening.value = false
    },
    onError: (error) => {
      if (!recognitionUnavailable(error)) return
      micOk.value = false
      if (!micActive.value) prompt.value = '点小鱼钓上来，或点 ♪ 先听'
    },
  })
  void replayPrompt()
})

onUnmounted(() => {
  stopMic()
  disposeVoice()
  stopSpeech()
})
</script>

<template>
  <section class="screen fish">
    <gate-top-bar />

    <div class="center head">
      <p class="gate-tag">{{ gateTag }}</p>
      <p v-if="isReplay" class="replay-hint">再玩一遍也可以，星星已经给你啦</p>
      <h1 class="title-lg">读词钓鱼</h1>
      <p class="sub">{{ fishLead }} · {{ prompt }}</p>

      <div v-if="micSupported || micOk" class="fish-voice-strip" aria-label="声波能量">
        <div class="fish-bars" aria-hidden="true">
          <span
            v-for="(h, idx) in bars"
            :key="idx"
            class="f-bar"
            :class="{ live: isListening }"
            :style="{ height: `${Math.min(22, Math.max(6, Math.round(h * 0.28)))}px` }"
          />
        </div>
        <div class="fish-charge">
          <span class="fish-charge-fill" :style="{ width: `${Math.round(charge)}%` }" />
        </div>
      </div>
    </div>

    <sound-fish-stage
      ref="stageRef"
      :words="words"
      :caught="caught"
      :locked="locked"
      :listening="isListening"
      @tap="onTapFish"
      @hear="onHearFish"
    />

    <p class="center hint">
      {{ progressText }} ·
      {{
        micSupported || micOk
          ? '读出鱼身上的单词，或点小鱼钓上来'
          : '点小鱼钓上来，点 ♪ 可以先听'
      }}
    </p>
    <big-button variant="listen" :disabled="locked || celebrating" @click="replayPrompt">
      再听提示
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
.fish {
  gap: 10px;
}

.gate-tag {
  margin: 6px 0 0;
  font-weight: 700;
  color: #0e7490;
}

.replay-hint {
  margin: 4px 0 0;
  font-size: 15px;
  font-weight: 650;
  color: #0e7490;
}

.head {
  margin-bottom: 2px;
}

.fish-voice-strip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 4px auto 0;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.76);
  border: 2px solid #ffffff;
  box-shadow: 0 3px 0 rgba(14, 116, 144, 0.18);
}

.fish-bars {
  display: flex;
  align-items: center;
  gap: 3px;
  height: 22px;
}

.f-bar {
  width: 5px;
  border-radius: 999px;
  background: #94a3b8;
  transition: height 0.08s ease;
}

.f-bar.live {
  background: linear-gradient(180deg, #06b6d4 0%, #0284c7 100%);
}

.fish-charge {
  width: 68px;
  height: 8px;
  border-radius: 999px;
  background: rgba(14, 116, 144, 0.14);
  overflow: hidden;
}

.fish-charge-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #38bdf8 0%, #facc15 100%);
  transition: width 0.1s ease;
}

.hint {
  margin: 0 0 6px;
}
</style>
