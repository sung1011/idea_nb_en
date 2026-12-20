<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import atlasChapterHead from '../components/atlasChapterHead.vue'
import chapterJump from '../components/chapterJump.vue'
import numberClay from '../components/numberClay.vue'
import slowSpeechPill from '../components/slowSpeechPill.vue'
import starBar from '../components/starBar.vue'
import wordPic from '../components/wordPic.vue'
import { tweenPulse, tweenShake } from '../composables/useMotion'
import { playNudge, playPop, speak, speakZh, stopSpeech } from '../composables/useSpeech'
import { useWordAtlas } from '../composables/useWordAtlas'

type AtlasCard = {
  word: string
  zh: string
  numeral?: number
  unlocked: boolean
}

const router = useRouter()
const { chapters, unlockedCount, total } = useWordAtlas()
const busy = ref(false)
const atlasIcon = `${import.meta.env.BASE_URL}ui/dock-atlas.webp`

async function onTap(item: AtlasCard, event: MouseEvent) {
  if (busy.value) return
  const target = event.currentTarget instanceof Element ? event.currentTarget : null
  if (!item.unlocked) {
    playNudge()
    void speakZh('去动物岛闯关就能收集它哦！')
    await tweenShake(target, 6)
    return
  }
  busy.value = true
  playPop()
  void tweenPulse(target)
  await speak(item.word)
  busy.value = false
}

async function hearZh(item: AtlasCard) {
  if (!item.unlocked || !item.zh || busy.value) return
  busy.value = true
  playPop()
  await speakZh(item.zh)
  busy.value = false
}

function onLeave() {
  stopSpeech()
  void router.push('/')
}

onUnmounted(() => {
  stopSpeech()
})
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

    <div class="hero-bar">
      <img :src="atlasIcon" alt="" class="hero-icon" />
      <div>
        <h1 class="title-lg">单词图鉴</h1>
        <p class="sub">已收集 {{ unlockedCount }} / {{ total }} · 点词读英文，点中文听释义</p>
      </div>
    </div>

    <chapter-jump :chapters="chapters" />

    <div class="book">
      <section v-for="group in chapters" :key="group.chapterId" class="chapter" :data-chapter="group.chapterId">
        <atlas-chapter-head :chapter-no="group.chapterNo" :animal-id="group.animalId" :animal-zh="group.animalZh" />
        <div class="grid">
          <button
            v-for="item in group.words"
            :key="item.word"
            class="card-btn"
            :class="{ locked: !item.unlocked }"
            type="button"
            :data-word="item.word"
            :aria-label="item.unlocked ? item.word : '还没收集的单词'"
            @click="onTap(item, $event)"
          >
            <span class="pic">
              <number-clay v-if="item.numeral != null" :value="item.numeral" size="sm" />
              <word-pic v-else wide :word="item.word" />
            </span>
            <template v-if="item.unlocked">
              <span class="word">{{ item.word }}</span>
              <span
                v-if="item.zh"
                class="zh-chip"
                role="button"
                tabindex="0"
                :aria-label="`读中文 ${item.zh}`"
                @click.stop="hearZh(item)"
                @keydown.enter.stop.prevent="hearZh(item)"
              >
                {{ item.zh }} <i aria-hidden="true">🔊</i>
              </span>
            </template>
            <span v-else class="mystery" aria-hidden="true">?</span>
          </button>
        </div>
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

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

@media (min-width: 600px) {
  .grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.card-btn {
  min-height: 146px;
  min-width: 0;
  padding: 10px 8px 12px;
  border-radius: 26px;
  background: linear-gradient(180deg, #fffdf9 0%, #faecd0 100%);
  border: 3px solid #ffffff;
  box-shadow:
    inset 0 3px 0 #ffffff,
    0 7px 0 #d5bc92,
    0 12px 18px rgba(62, 42, 30, 0.08);
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 4px;
  transition: transform 0.12s ease;
}

.card-btn:active {
  transform: translateY(3px);
}

.pic {
  width: 100%;
  aspect-ratio: 4 / 3;
  max-height: 112px;
  height: auto;
  font-size: 48px;
  line-height: 1;
  display: grid;
  place-items: center;
}

.pic :deep(.word-pic) {
  width: 100%;
  height: 100%;
}

.pic :deep(.number-clay) {
  transform: scale(1);
}

.word {
  font-size: 21px;
  font-weight: 800;
  letter-spacing: 0.02em;
  color: var(--ink);
}

.zh-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: 100%;
  padding: 2px 9px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.78);
  border: 1.5px solid #edd9b4;
  font-size: 13px;
  line-height: 1.2;
  font-weight: 750;
  color: var(--muted);
  text-align: center;
}

.zh-chip i {
  font-style: normal;
  font-size: 11px;
}

.mystery {
  min-width: 28px;
  min-height: 26px;
  padding: 0 8px;
  display: grid;
  place-items: center;
  border-radius: 999px;
  background: #dfd1b8;
  color: #7d6449;
  font-size: 16px;
  font-weight: 800;
}

.locked {
  background: #eadbc2;
  border-color: rgba(255, 255, 255, 0.45);
  box-shadow: inset 0 3px 6px rgba(112, 76, 36, 0.16);
}

.locked .pic {
  filter: brightness(0.18) sepia(0.45) opacity(0.24);
}
</style>
