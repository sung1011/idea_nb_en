<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import atlasChapterHead from '../components/atlasChapterHead.vue'
import chapterJump from '../components/chapterJump.vue'
import collectionTabs from '../components/collectionTabs.vue'
import numberClay from '../components/numberClay.vue'
import slowSpeechPill from '../components/slowSpeechPill.vue'
import starBar from '../components/starBar.vue'
import wordPic from '../components/wordPic.vue'
import { tweenPulse } from '../composables/useMotion'
import { playPop, speak, stopSpeech } from '../composables/useSpeech'
import { useSentenceAtlas } from '../composables/useSentenceAtlas'

type SentenceRow = {
  word: string
  zh: string
  sentence: string
  numeral?: number
  unlocked: boolean
}

const router = useRouter()
const { chapters } = useSentenceAtlas()
const busy = ref(false)

async function onTap(row: SentenceRow, event: MouseEvent) {
  if (!row.unlocked || busy.value) return
  const target = event.currentTarget instanceof Element ? event.currentTarget : null
  busy.value = true
  playPop()
  void tweenPulse(target)
  await speak(row.sentence)
  busy.value = false
}

function onLeave() {
  stopSpeech()
  void router.push('/')
}
</script>

<template>
  <section class="screen atlas">
    <header class="top-row">
      <button class="ghost-btn" type="button" @click="onLeave">← 首页</button>
      <div class="top-tools-row">
        <slow-speech-pill />
        <star-bar />
      </div>
    </header>

    <collection-tabs active="sentences" />
    <p class="sub tip-line">点句子听地道朗读，慢速可切左上角小乌龟</p>

    <chapter-jump :chapters="chapters" />

    <div class="book">
      <section v-for="group in chapters" :key="group.chapterId" class="chapter" :data-chapter="group.chapterId">
        <atlas-chapter-head :chapter-no="group.chapterNo" :animal-id="group.animalId" :animal-zh="group.animalZh" />
        <section v-for="lesson in group.lessons" :key="lesson.lessonId" class="lesson" :data-lesson="lesson.lessonId">
          <p class="lesson-tag">第{{ lesson.order }}课<span v-if="lesson.review"> · 复习</span></p>
          <div class="rows">
            <button
              v-for="(row, index) in lesson.rows"
              :key="`${lesson.lessonId}-${index}`"
              class="sentence-row"
              :class="{ locked: !row.unlocked }"
              type="button"
              :data-sentence="row.sentence"
              :aria-label="row.unlocked ? row.sentence : 'locked sentence'"
              @click="onTap(row, $event)"
            >
              <span class="thumb">
                <number-clay v-if="row.numeral != null" :value="row.numeral" size="sm" />
                <word-pic v-else :word="row.word" :size="68" />
              </span>
              <span class="copy">
                <b>{{ row.sentence }}</b>
                <small v-if="row.zh">{{ row.zh }}</small>
              </span>
              <span v-if="row.unlocked" class="speak-dot" aria-hidden="true">🔊</span>
            </button>
          </div>
        </section>
      </section>
    </div>
  </section>
</template>

<style scoped>
.atlas {
  gap: 10px;
  height: 100dvh;
  max-height: 100dvh;
  overflow-y: auto;
}

.atlas > * {
  flex-shrink: 0;
}

.top-tools-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.hero-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 4px 2px;
}

.hero-icon {
  width: 58px;
  height: 58px;
  object-fit: contain;
  filter: drop-shadow(0 5px 8px rgba(62, 42, 30, 0.18));
}

.book {
  display: grid;
  gap: 20px;
  margin-top: 2px;
  padding-bottom: 14px;
}

.chapter {
  scroll-margin-top: 72px;
}

.lesson {
  margin-top: 8px;
}

.lesson-tag {
  margin: 0 0 6px 4px;
  font-size: 14px;
  font-weight: 800;
  color: var(--muted);
}

.rows {
  display: grid;
  gap: 9px;
}

.sentence-row {
  width: 100%;
  min-height: 76px;
  padding: 9px 14px 9px 10px;
  border-radius: 22px;
  background: rgba(255, 253, 248, 0.96);
  border: 1.5px solid #ffffff;
  box-shadow:
    0 3px 0 rgba(188, 165, 128, 0.34),
    0 10px 20px rgba(42, 74, 96, 0.07);
  display: grid;
  grid-template-columns: 72px 1fr auto;
  gap: 12px;
  align-items: center;
  text-align: left;
  transition: transform 0.12s ease;
}

.sentence-row:active:not(.locked) {
  transform: translateY(2px);
}

.thumb {
  width: 72px;
  height: 72px;
  border-radius: 16px;
  background: #f6efe1;
  display: grid;
  place-items: center;
}

.thumb :deep(.number-clay) {
  transform: scale(0.85);
}

.copy {
  min-width: 0;
  display: grid;
  gap: 3px;
}

.copy b {
  font-size: 16.5px;
  font-weight: 800;
  line-height: 1.25;
  color: var(--ink);
}

.copy small {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--muted);
}

.speak-dot {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #efe7ff;
  display: grid;
  place-items: center;
  font-size: 15px;
}

.locked {
  background: rgba(255, 253, 248, 0.66);
  border: 2px dashed rgba(176, 156, 126, 0.45);
  box-shadow: none;
  color: #9e8a72;
}

.locked .thumb {
  background: rgba(255, 253, 248, 0.55);
  filter: grayscale(1) brightness(0.62) opacity(0.18);
}

.locked .copy b,
.locked .copy small {
  color: #9e8a72;
}
</style>
