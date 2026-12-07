<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import bigButton from '../components/bigButton.vue'
import gateTopBar from '../components/gateTopBar.vue'
import levelClearSheet from '../components/levelClearSheet.vue'
import {
  canUseRecognition,
  createRecognizer,
  looselyHeard,
  recognitionUnavailable,
} from '../composables/useRecognition'
import { useChapterLevel } from '../composables/useChapterLevel'
import { tweenCelebrate, tweenShake, waitAfterStar } from '../composables/useMotion'
import { noteWordHit } from '../composables/useParentTools'
import {
  pickPraise,
  playNudge,
  playPop,
  playSuccess,
  playTap,
  speak,
  stopSpeech,
  warmLessonSpeech,
} from '../composables/useSpeech'
import { useVoiceEnergy } from '../composables/useVoiceEnergy'
import { unlockWord } from '../composables/useWordAtlas'
import wordPic from '../components/wordPic.vue'
import { sentenceForWord } from '../data/shortSentences'
import { gateEchoTitle } from '../data/todayTasks'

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
} = useChapterLevel('echo')

const words = takeRunWords(3)
const echoTitle = computed(() => gateEchoTitle(level.value?.chapterId, useLevelWords.value))
const wordIndex = ref(0)
const listening = ref(false)
const celebrating = ref(false)
const locked = ref(false)
const status = ref('听句子，大声跟读')
const micOk = ref(canUseRecognition())
const cardEl = ref<HTMLElement | null>(null)

const {
  bars,
  charge,
  micActive,
  micSupported,
  lastClipUrl,
  playingClip,
  startMeter,
  stopMeter,
  playMyVoice,
  dispose: disposeVoice,
} = useVoiceEnergy({
  onCharged: () => {
    if (!locked.value) void passWord()
  },
})

const word = computed(() => words[wordIndex.value] ?? words[0])
const sentence = computed(() => sentenceForWord(word.value))
const progressText = computed(() => `${wordIndex.value + 1} / ${words.length}`)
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

async function finishGate() {
  celebrating.value = true
  status.value = 'Echo complete!'
  playSuccess()
  await tweenCelebrate(cardEl.value)
  const result = finishLevel()
  await speak(pickPraise(result.firstClear ? 'finish' : 'soft'))
  await waitAfterStar(result.starsAwarded)
  goAfterLevel(result)
}

async function passWord() {
  if (locked.value) return
  locked.value = true
  stopMic()
  celebrating.value = true
  status.value = pickPraise('step')
  playPop()
  unlockWord(word.value)
  noteWordHit(word.value)
  void tweenCelebrate(cardEl.value)
  await speak(status.value)
  await new Promise((resolve) => window.setTimeout(resolve, 450))
  if (wordIndex.value >= words.length - 1) {
    await finishGate()
    return
  }
  wordIndex.value += 1
  celebrating.value = false
  locked.value = false
  await playCurrent()
}

function onHeard(transcript: string) {
  if (locked.value) return
  if (looselyHeard(transcript, word.value) || looselyHeard(transcript, sentence.value)) {
    void passWord()
    return
  }
  if (micActive.value) return
  status.value = pickPraise('soft')
  listening.value = false
  playNudge()
  void tweenShake(cardEl.value)
  void speak(status.value)
}

async function startListen() {
  if (locked.value) return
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
    status.value = '对着麦克风大声读出来！'
  } else {
    status.value = '大声读出来，再点「我说好了」'
  }
}

async function playCurrent() {
  stopMic()
  status.value = '听句子，说一说'
  await speak(word.value)
  await speak(sentence.value)
  if (micOk.value || micSupported.value) {
    window.setTimeout(() => {
      void startListen()
    }, 220)
  } else {
    status.value = '说句子，再点「我说好了」'
  }
}

async function replayChildVoice() {
  if (!lastClipUrl.value || playingClip.value) return
  playTap()
  stopSpeech()
  await playMyVoice()
}

onMounted(() => {
  warmLessonSpeech([...words, ...words.map((w) => sentenceForWord(w))])
  recognizer = createRecognizer({
    onResult: onHeard,
    onEnd: () => {
      listening.value = false
    },
    onError: (error) => {
      if (!recognitionUnavailable(error)) return
      micOk.value = false
      listening.value = false
      if (!micActive.value) status.value = '点「我说好了」也可以'
    },
  })
  void playCurrent()
})

onUnmounted(() => {
  stopMic()
  disposeVoice()
  stopSpeech()
})
</script>

<template>
  <section class="screen screen-cave cave">
    <gate-top-bar />

    <div class="center">
      <p class="gate-tag">{{ gateTag }}</p>
      <p v-if="isReplay" class="replay-hint">再玩一遍也可以，星星已经给你啦</p>
      <h1 class="title-lg">{{ echoTitle }}</h1>
      <p class="sub">{{ status }}</p>
    </div>

    <div ref="cardEl" class="echo card center" :class="{ popin: celebrating, listening: isListening }">
      <div class="art">
        <word-pic :word="word" :size="136" />
      </div>
      <p class="word">{{ word }}</p>
      <p class="sentence">{{ sentence }}</p>

      <div v-if="micSupported || micOk" class="voice-meter-wrap" aria-label="声音能量条">
        <div class="voice-bars" aria-hidden="true">
          <span
            v-for="(h, idx) in bars"
            :key="idx"
            class="v-bar"
            :class="{ live: isListening }"
            :style="{ height: `${Math.min(44, Math.max(10, Math.round(h * 0.56)))}px` }"
          />
        </div>
        <div class="charge-track" role="progressbar" :aria-valuenow="Math.round(charge)" aria-valuemin="0" aria-valuemax="100">
          <span class="charge-fill" :style="{ width: `${Math.round(charge)}%` }" />
        </div>
      </div>

      <button
        v-if="lastClipUrl"
        type="button"
        class="my-voice-pill"
        :disabled="playingClip"
        @click="replayChildVoice"
      >
        <span aria-hidden="true">{{ playingClip ? '🔊' : '🎧' }}</span>
        <span>{{ playingClip ? '正在播放你的声音…' : '听听我的声音' }}</span>
      </button>

      <div class="rings" aria-hidden="true">
        <span /><span /><span />
      </div>
    </div>

    <p class="center hint">
      {{ progressText }} · {{ micSupported || micOk ? '大声读蓄满能量星，或直接点按钮' : '大声跟读后点「我说好了」过关' }}
    </p>
    <big-button variant="listen" :disabled="locked" @click="playCurrent">再听一次</big-button>
    <big-button :disabled="locked" @click="passWord">我说好了</big-button>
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
.cave {
  gap: 10px;
}

.gate-tag {
  margin: 6px 0 0;
  font-weight: 700;
  color: #f5d0fe;
}

.replay-hint {
  margin: 4px 0 0;
  font-size: 15px;
  font-weight: 650;
  color: #f5d0fe;
}

.echo {
  position: relative;
  overflow: hidden;
  min-height: 264px;
  justify-content: center;
  gap: 5px;
}

.echo.listening {
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.35),
    0 0 0 4px rgba(196, 181, 253, 0.55),
    0 0 28px rgba(167, 139, 250, 0.4);
}

.art {
  width: 148px;
  height: 148px;
  padding: 8px;
  border-radius: 30px;
  background: radial-gradient(circle at 50% 42%, #fffdf8 0%, #f5e6cc 100%);
  border: 3px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 8px 18px rgba(12, 6, 30, 0.36);
  display: grid;
  place-items: center;
  font-size: 84px;
  line-height: 1;
}

.word {
  margin: 4px 0 0;
  font-size: 38px;
  font-weight: 800;
  text-shadow: 0 2px 6px rgba(12, 6, 30, 0.45);
}

.sentence {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  line-height: 1.35;
  color: #f3ecff;
}

.voice-meter-wrap {
  display: grid;
  justify-items: center;
  gap: 6px;
  width: min(210px, 82%);
  margin-top: 4px;
  z-index: 2;
}

.voice-bars {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 7px;
  height: 44px;
}

.v-bar {
  width: 11px;
  border-radius: 999px;
  background: rgba(233, 213, 255, 0.38);
  transition: height 0.08s ease, background 0.15s ease;
}

.v-bar.live {
  background: linear-gradient(180deg, #fde047 0%, #fb923c 100%);
  box-shadow: 0 0 10px rgba(253, 224, 71, 0.55);
}

.charge-track {
  width: 100%;
  height: 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.2);
  border: 1.5px solid rgba(255, 255, 255, 0.35);
  overflow: hidden;
}

.charge-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #a78bfa 0%, #fde047 100%);
  transition: width 0.1s ease;
}

.my-voice-pill {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  min-height: 38px;
  padding: 6px 14px;
  border-radius: 999px;
  background: linear-gradient(180deg, #fef08a 0%, #facc15 100%);
  border: 2px solid #ffffff;
  box-shadow: 0 4px 0 #ca8a04;
  color: #422006;
  font-size: 14px;
  font-weight: 800;
}

.my-voice-pill:active:not(:disabled) {
  transform: translateY(2px);
}

.rings {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.rings span {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 80px;
  height: 80px;
  margin: -40px 0 0 -40px;
  border: 3px solid rgba(255, 255, 255, 0.22);
  border-radius: 50%;
  opacity: 0;
}

.listening .rings span {
  animation: pulse 1.6s ease-out infinite;
}

.listening .rings span:nth-child(2) {
  animation-delay: 0.35s;
}

.listening .rings span:nth-child(3) {
  animation-delay: 0.7s;
}

.hint {
  color: #d9d0f5;
}
</style>
