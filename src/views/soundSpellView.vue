<script setup lang="ts">
import { dragDirective } from '@vueuse/gesture'
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import bigButton from '../components/bigButton.vue'
import gateTopBar from '../components/gateTopBar.vue'
import levelClearSheet from '../components/levelClearSheet.vue'
import wordPic from '../components/wordPic.vue'
import { magnetPoint, nearestBasket, SNAP_RANGE } from '../composables/useDragSnap'
import { useChapterLevel } from '../composables/useChapterLevel'
import { flyStarFrom, tweenCelebrate, tweenPulse, tweenShake, tweenSnapTo, waitAfterStar } from '../composables/useMotion'
import { noteWordHit, noteWordMiss } from '../composables/useParentTools'
import { pickPraise, playNudge, playPop, playSuccess, speak, speakPhoneme, stopSpeech, warmLessonSpeech } from '../composables/useSpeech'
import { unlockWord } from '../composables/useWordAtlas'
import { getLesson } from '../data/chapters'
import { buildSpellTiles, nextEmptySlot, wordLetters, type SpellTile } from '../data/spellTiles'
import { gateSpellHint, gateSpellPrompt } from '../data/todayTasks'

type BoardTile = SpellTile & { used: boolean }

type DragState = {
  first: boolean
  last: boolean
  dragging: boolean
  xy: [number, number]
}

const {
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
  level,
  useLevelWords,
  takeRunWords,
} = useChapterLevel('soundSpell')

const vDrag = dragDirective()
const words = takeRunWords(3)
const wordIndex = ref(0)
const slots = ref<Array<string | null>>([])
const tiles = ref<BoardTile[]>([])
const prompt = ref(gateSpellPrompt())
const locked = ref(true)
const busy = ref(false)
const celebrating = ref(false)
const revealed = ref(false)
const done = ref(false)
const shakingTile = ref('')
const shakingSlot = ref(-1)
const dragging = ref<string | null>(null)
const hoverSlot = ref<number | null>(null)
const origin = ref({ x: 0, y: 0 })
const pulledFar = ref(false)
const titleEl = ref<HTMLElement | null>(null)
const boardEl = ref<HTMLElement | null>(null)
const ghostEl = ref<HTMLElement | null>(null)

let alive = true

const target = computed(() => (words[wordIndex.value] || words[0] || 'cap').toLowerCase())
const letters = computed(() => wordLetters(target.value))
const progressText = computed(() => `${wordIndex.value + 1} / ${words.length}`)
const nextSlot = computed(() => nextEmptySlot(slots.value))
const dragTile = computed(() => tiles.value.find((tile) => tile.id === dragging.value) ?? null)
const dragOptions = {
  preventWindowScrollY: true,
  useTouch: true,
  filterTaps: true,
}

function slotEl(index: number): HTMLElement | null {
  return document.querySelector(`[data-spell-slot="${index}"]`)
}

function tileEl(id: string): HTMLElement | null {
  return document.querySelector(`[data-spell-tile="${id}"]`)
}

function resetBoard() {
  slots.value = letters.value.map(() => null)
  const lessonPool = getLesson(level.value?.lessonId)?.words ?? []
  const pool = useLevelWords.value && lessonPool.length ? lessonPool : words
  tiles.value = buildSpellTiles(target.value, pool, 2, { strict: useLevelWords.value }).map((tile) => ({
    ...tile,
    used: false,
  }))
  celebrating.value = false
  revealed.value = false
  shakingTile.value = ''
  shakingSlot.value = -1
}

function moveGhost(x: number, y: number) {
  if (ghostEl.value) {
    ghostEl.value.style.left = `${x}px`
    ghostEl.value.style.top = `${y}px`
  }
}

async function ask() {
  if (!alive) return
  locked.value = true
  busy.value = false
  resetBoard()
  prompt.value = gateSpellPrompt()
  await speak(target.value)
  if (!alive) return
  locked.value = !canPlay.value
}

async function hearWord() {
  if (done.value) return
  playPop()
  await speak(target.value)
}

function placeLetter(ch: string, slotIndex: number, tileId: string): boolean {
  if (slots.value[slotIndex] || letters.value[slotIndex] !== ch) return false
  slots.value = slots.value.map((slot, index) => (index === slotIndex ? ch : slot))
  tiles.value = tiles.value.map((tile) => (tile.id === tileId ? { ...tile, used: true } : tile))
  return true
}

async function softMiss(targetEl: unknown, slotIndex = -1) {
  playNudge()
  noteWordMiss(target.value)
  prompt.value = pickPraise('soft')
  shakingSlot.value = slotIndex
  await tweenShake(targetEl)
  if (!alive) return
  shakingTile.value = ''
  shakingSlot.value = -1
  void speak(target.value)
}

async function afterPlace(source: Element | null, slotIndex: number) {
  playPop(slotIndex)
  const filled = slotEl(slotIndex)
  if (filled) void tweenPulse(filled)
  const placed = slots.value[slotIndex]
  const allFilled = slots.value.every(Boolean)
  if (placed) {
    await speakPhoneme(placed)
    if (!alive) return
  }
  if (allFilled) {
    await new Promise<void>((resolve) => window.setTimeout(resolve, 180))
    if (!alive) return
    await succeedWord(source)
    return
  }
}

async function succeedWord(source: Element | null) {
  if (!alive) return
  locked.value = true
  celebrating.value = true
  revealed.value = true
  noteWordHit(target.value)
  prompt.value = pickPraise('step')
  unlockWord(target.value)
  void flyStarFrom(source)
  await speak(target.value)
  if (!alive) return
  await Promise.all([tweenCelebrate(boardEl.value), speak(prompt.value)])
  if (!alive) return
  await new Promise<void>((resolve) => window.setTimeout(resolve, 360))
  if (wordIndex.value >= words.length - 1) {
    await finishGate()
    return
  }
  wordIndex.value += 1
  await ask()
}

async function finishGate() {
  if (!alive) return
  done.value = true
  celebrating.value = true
  prompt.value = pickPraise('finish')
  playSuccess()
  await tweenCelebrate(titleEl.value)
  const result = finishLevel()
  await speak(prompt.value)
  if (!alive) return
  await waitAfterStar(result.starsAwarded)
  goAfterLevel(result)
}

async function pickTile(tile: BoardTile, event?: Event) {
  if (locked.value || busy.value || done.value || tile.used || !canPlay.value) return
  if (dragging.value && pulledFar.value) return
  dragging.value = null
  hoverSlot.value = null
  pulledFar.value = false
  const index = nextSlot.value
  const el = event?.currentTarget instanceof Element ? event.currentTarget : tileEl(tile.id)
  if (index < 0) return
  busy.value = true
  if (letters.value[index] !== tile.ch) {
    shakingTile.value = tile.id
    await softMiss(el)
    busy.value = false
    return
  }
  placeLetter(tile.ch, index, tile.id)
  await afterPlace(el, index)
  busy.value = false
}

function onTileDrag(tileId: string) {
  return (state: DragState) => {
    if (locked.value || busy.value || done.value || !canPlay.value) return
    const tile = tiles.value.find((item) => item.id === tileId && !item.used)
    if (!tile) return
    if (dragging.value && dragging.value !== tileId) return

    const [x, y] = state.xy
    const hit = nearestBasket(x, y, '[data-spell-slot]')

    if (state.first) {
      pulledFar.value = false
      origin.value = { x, y }
      return
    }

    if (state.dragging) {
      if (Math.hypot(x - origin.value.x, y - origin.value.y) > 12) {
        if (!dragging.value) {
          dragging.value = tileId
          playPop()
        }
        pulledFar.value = true
      }
      const pulled = magnetPoint(x, y, hit)
      void nextTick(() => moveGhost(pulled.x, pulled.y))
      hoverSlot.value = hit && hit.dist <= SNAP_RANGE ? Number(hit.word) : null
    }

    if (state.last) {
      void dropAt(x, y)
    }
  }
}

async function dropAt(x: number, y: number) {
  const tile = dragTile.value
  const wasDrag = pulledFar.value
  if (!tile || locked.value || celebrating.value || done.value) {
    dragging.value = null
    hoverSlot.value = null
    pulledFar.value = false
    return
  }
  if (!wasDrag) {
    dragging.value = null
    hoverSlot.value = null
    pulledFar.value = false
    return
  }

  busy.value = true
  const hit = nearestBasket(x, y, '[data-spell-slot]')
  const slotIndex = hit ? Number(hit.word) : -1
  const snapped = Boolean(hit && hit.dist <= SNAP_RANGE && slotIndex >= 0)

  if (!snapped || !hit) {
    await tweenSnapTo(ghostEl.value, origin.value)
    dragging.value = null
    hoverSlot.value = null
    pulledFar.value = false
    busy.value = false
    return
  }

  const ok = !slots.value[slotIndex] && letters.value[slotIndex] === tile.ch
  if (!ok) {
    shakingTile.value = tile.id
    shakingSlot.value = slotIndex
    hoverSlot.value = slotIndex
    await Promise.all([softMiss(hit.el, slotIndex), tweenSnapTo(ghostEl.value, origin.value)])
    dragging.value = null
    hoverSlot.value = null
    pulledFar.value = false
    busy.value = false
    return
  }

  hoverSlot.value = slotIndex
  await tweenSnapTo(ghostEl.value, { x: hit.cx, y: hit.cy })
  placeLetter(tile.ch, slotIndex, tile.id)
  dragging.value = null
  hoverSlot.value = null
  pulledFar.value = false
  await afterPlace(hit.el, slotIndex)
  busy.value = false
}

onMounted(() => {
  warmLessonSpeech(words)
  resetBoard()
  void ask()
})

onUnmounted(() => {
  alive = false
  stopSpeech()
})
</script>

<template>
  <section class="screen spell">
    <gate-top-bar />

    <div class="center head">
      <p class="gate-tag">{{ gateTag }} · {{ progressText }}</p>
      <h1 ref="titleEl" class="title-lg">{{ prompt }}</h1>
    </div>

    <div ref="boardEl" class="spell-stage" :class="{ pop: celebrating }">
      <div class="pic-frame">
        <button class="pic-btn" type="button" :disabled="done" @click="hearWord">
          <word-pic :word="target" :size="152" />
          <b v-if="revealed" class="word-reveal">{{ target }}</b>
        </button>
        <button class="speaker-pill" type="button" :disabled="done" aria-label="再听一次" @click="hearWord">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M5 12h5l7-6v20l-7-6H5z" fill="#FFF7E8" stroke="#4D2E9C" stroke-width="1.8" stroke-linejoin="round" />
            <path d="M21 11c2 1.8 2 8.2 0 10M24.8 7.8c3.6 3.6 3.6 12.8 0 16.4" fill="none" stroke="#FFF7E8" stroke-width="2.6" stroke-linecap="round" />
          </svg>
        </button>
      </div>

      <div class="slots-tray" aria-label="字母格子">
        <span
          v-for="(_, index) in letters"
          :key="`slot-${index}`"
          :data-spell-slot="index"
          :data-basket="String(index)"
          class="slot"
          :class="{
            on: Boolean(slots[index]),
            next: nextSlot === index && !celebrating,
            shake: shakingSlot === index,
            hover: hoverSlot === index,
          }"
        >
          <span v-if="slots[index]" class="slot-tile" :class="{ digraph: (slots[index]?.length ?? 0) > 1 }">
            {{ slots[index] }}
          </span>
        </span>
      </div>

      <div class="tiles-tray">
        <button
          v-for="tile in tiles"
          v-show="!tile.used"
          :key="tile.id"
          v-drag="onTileDrag(tile.id)"
          :data-spell-tile="tile.id"
          class="tile"
          type="button"
          :class="{ shake: shakingTile === tile.id, dragging: dragging === tile.id, digraph: tile.ch.length > 1 }"
          :disabled="!canPlay || locked || done"
          :aria-label="tile.ch"
          :drag-options="dragOptions"
          @click="pickTile(tile, $event)"
        >
          {{ tile.ch }}
        </button>
      </div>
    </div>

    <p class="hint center">
      {{ !canPlay ? '先把前面的关卡通完哦。' : gateSpellHint() }}
    </p>
    <big-button compact variant="listen" :disabled="done" @click="hearWord">🔊 再听一次</big-button>

    <div ref="ghostEl" class="ghost" :class="{ show: Boolean(dragging) }">
      {{ dragTile?.ch }}
    </div>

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
.spell {
  justify-content: space-between;
  gap: 10px;
}

.head {
  gap: 2px;
}

.gate-tag {
  margin: 2px 0 0;
  font-size: 14px;
  font-weight: 800;
  color: #6b4620;
}

.spell-stage {
  display: grid;
  justify-items: center;
  gap: 12px;
}

.pic-frame {
  position: relative;
  width: min(100%, 272px);
  min-height: 196px;
  padding: 14px;
  border-radius: 34px;
  background: linear-gradient(180deg, #fffdf8 0%, #faecd0 100%);
  border: 6px solid #fffdf9;
  box-shadow:
    inset 0 4px 10px rgba(140, 98, 46, 0.14),
    0 10px 0 #d5bc93,
    0 16px 26px rgba(62, 42, 30, 0.14);
  display: grid;
  place-items: center;
}

.pic-btn {
  display: grid;
  justify-items: center;
  gap: 4px;
  padding: 0;
  background: transparent;
}

.word-reveal {
  font-size: 30px;
  font-weight: 800;
  color: var(--ink);
  letter-spacing: 0.05em;
}

.speaker-pill {
  position: absolute;
  right: -12px;
  bottom: -12px;
  width: 68px;
  height: 54px;
  border-radius: 999px;
  background: linear-gradient(180deg, #b89eff 0%, #8668f0 100%);
  border: 3px solid #f2ecff;
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.55),
    0 6px 0 #5336ad,
    0 10px 18px rgba(83, 54, 173, 0.28);
  display: grid;
  place-items: center;
  transition: transform 0.12s ease;
}

.speaker-pill svg {
  width: 30px;
  height: 30px;
}

.speaker-pill:active:not(:disabled) {
  transform: translateY(3px);
}

.slots-tray {
  width: 100%;
  padding: 14px 12px;
  border-radius: 28px;
  background: linear-gradient(180deg, #eccfa2 0%, #dfb882 100%);
  border: 3px solid #f7e4c3;
  box-shadow:
    inset 0 3px 0 rgba(255, 255, 255, 0.55),
    0 8px 0 #b88c52,
    0 14px 22px rgba(62, 42, 30, 0.12);
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}

.slot {
  display: grid;
  place-items: center;
  width: 76px;
  height: 80px;
  border-radius: 22px;
  background: #c79e69;
  box-shadow:
    inset 0 5px 9px rgba(84, 50, 16, 0.34),
    0 2px 0 rgba(255, 244, 224, 0.72);
  transition: box-shadow 0.2s ease, background 0.2s ease;
}

.slot.next {
  background: radial-gradient(circle at 50% 50%, #fff7dc 0%, #e7c68e 100%);
  box-shadow:
    inset 0 3px 6px rgba(128, 80, 20, 0.2),
    0 0 0 5px rgba(255, 214, 92, 0.65),
    0 0 18px rgba(255, 204, 56, 0.55);
}

.slot.hover {
  box-shadow:
    inset 0 0 0 4px #ff9829,
    0 0 18px rgba(255, 152, 41, 0.55);
}

.slot.on {
  background: #b98f58;
}

.slot-tile {
  width: 68px;
  height: 70px;
  border-radius: 18px;
  background: linear-gradient(180deg, #ff9d88 0%, #f47258 100%);
  border: 2px solid rgba(255, 236, 230, 0.85);
  color: #ffffff;
  font-size: 38px;
  font-weight: 800;
  text-transform: lowercase;
  text-shadow: 0 2px 0 rgba(140, 38, 18, 0.45);
  box-shadow:
    inset 0 3px 0 rgba(255, 255, 255, 0.5),
    0 5px 0 #bd462e;
  display: grid;
  place-items: center;
}

.slot:nth-child(2n) .slot-tile {
  background: linear-gradient(180deg, #98e6c1 0%, #56c592 100%);
  text-shadow: 0 2px 0 rgba(22, 102, 66, 0.45);
  box-shadow: inset 0 3px 0 rgba(255, 255, 255, 0.55), 0 5px 0 #349468;
}

.slot:nth-child(3n) .slot-tile {
  background: linear-gradient(180deg, #ffe37e 0%, #f5b82e 100%);
  color: #563505;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.6);
  box-shadow: inset 0 3px 0 rgba(255, 255, 255, 0.65), 0 5px 0 #c4880c;
}

.tiles-tray {
  width: 100%;
  min-height: 92px;
  padding: 12px;
  border-radius: 26px;
  background: linear-gradient(180deg, #dcc096 0%, #cca978 100%);
  border: 3px solid #f0dec0;
  box-shadow:
    inset 0 4px 8px rgba(96, 62, 24, 0.22),
    0 7px 0 #a67d48;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.tile {
  min-width: 68px;
  min-height: 68px;
  padding: 0 16px;
  border-radius: 20px;
  background: linear-gradient(180deg, #a8edd0 0%, #6dd1a4 100%);
  border: 2px solid rgba(255, 255, 255, 0.82);
  color: #194d35;
  box-shadow:
    inset 0 3px 0 rgba(255, 255, 255, 0.6),
    0 6px 0 #429e75,
    0 8px 14px rgba(46, 32, 16, 0.16);
  font-size: 34px;
  font-weight: 800;
  text-transform: lowercase;
  touch-action: none;
  user-select: none;
  transition: transform 0.1s ease;
}

.tile:nth-child(2n) {
  background: linear-gradient(180deg, #fff1a8 0%, #f6cf5b 100%);
  color: #593b08;
  box-shadow: inset 0 3px 0 rgba(255, 255, 255, 0.65), 0 6px 0 #c69820, 0 8px 14px rgba(46, 32, 16, 0.16);
}

.tile:nth-child(3n) {
  background: linear-gradient(180deg, #a6dff8 0%, #68bce6 100%);
  color: #124563;
  box-shadow: inset 0 3px 0 rgba(255, 255, 255, 0.6), 0 6px 0 #3b8cb8, 0 8px 14px rgba(46, 32, 16, 0.16);
}

.tile:nth-child(4n) {
  background: linear-gradient(180deg, #d7beff 0%, #af8bf2 100%);
  color: #3c1f74;
  box-shadow: inset 0 3px 0 rgba(255, 255, 255, 0.6), 0 6px 0 #7b56c2, 0 8px 14px rgba(46, 32, 16, 0.16);
}

.tile:active:not(:disabled) {
  transform: translateY(3px);
}

.tile.dragging {
  opacity: 0.28;
}

.ghost {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 25;
  min-width: 74px;
  min-height: 74px;
  margin: -37px 0 0 -37px;
  display: grid;
  place-items: center;
  border-radius: 22px;
  background: linear-gradient(180deg, #ffe999 0%, #ffbe3b 100%);
  border: 3px solid #ffffff;
  color: #4f2e04;
  font-size: 36px;
  font-weight: 800;
  pointer-events: none;
  opacity: 0;
  visibility: hidden;
  box-shadow:
    0 8px 0 #c9850c,
    0 0 24px rgba(255, 214, 74, 0.85);
  text-transform: lowercase;
}

.ghost.show {
  opacity: 1;
  visibility: visible;
}

.slot-tile.digraph {
  font-size: 28px;
  letter-spacing: -0.02em;
}

.tile.digraph {
  font-size: 28px;
  padding: 0 14px;
  letter-spacing: -0.02em;
}

.hint {
  margin: 0;
}
</style>
