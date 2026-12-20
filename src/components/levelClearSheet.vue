<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { playTap } from '../composables/useSfx'
import { chapterDoneCopy, replayAgainCopy } from '../data/todayTasks'
import bigButton from './bigButton.vue'
import uiIcon from './uiIcon.vue'

const props = defineProps<{
  open: boolean
  chapterComplete?: boolean
  chapterNo?: number
  fromPractice?: boolean
  hasNext?: boolean
}>()

const emit = defineEmits<{
  replay: []
  next: []
  lobby: []
}>()

const router = useRouter()
const title = computed(() => (props.chapterComplete ? '太棒啦！过关啦' : '又完成一遍啦'))
const lead = computed(() =>
  props.chapterComplete
    ? chapterDoneCopy(props.chapterNo ?? 1)
    : '再玩一遍也很棒，星星已经收好啦',
)
const showNext = computed(() => Boolean(props.hasNext) && !props.fromPractice)
const starMascot = `${import.meta.env.BASE_URL}ui/home-island.webp`

function goHome() {
  playTap()
  void router.push('/')
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="clear-mask"
      data-level-clear-sheet
      role="dialog"
      aria-modal="true"
      aria-labelledby="clear-sheet-title"
    >
      <div class="clear-card popin">
        <div class="seal-wrap" aria-hidden="true">
          <img class="seal-island" :src="starMascot" alt="" />
        </div>
        <p class="eyebrow">Wonderful!</p>
        <h2 id="clear-sheet-title" class="title">{{ title }}</h2>
        <p class="lead">{{ lead }}</p>
        <big-button v-if="showNext" data-clear-next @click="emit('next')">
          <ui-icon name="play" :size="18" />
          <span>去下一关</span>
        </big-button>
        <big-button :variant="showNext ? 'soft' : 'primary'" data-clear-lobby @click="emit('lobby')">
          <ui-icon name="map" :size="18" />
          <span>回本岛选关</span>
        </big-button>
        <div class="clear-sub-row">
          <big-button compact variant="outline" data-clear-replay @click="emit('replay')">
            {{ replayAgainCopy() }}
          </big-button>
          <big-button compact variant="outline" @click="goHome">
            <ui-icon name="home" :size="17" />
            <span>回首页</span>
          </big-button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.clear-mask {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: grid;
  place-items: center;
  padding: 24px 16px;
  background: rgba(24, 48, 66, 0.52);
  backdrop-filter: blur(6px);
}

.clear-card {
  width: min(100%, 380px);
  padding: 20px 20px 18px;
  border-radius: 34px;
  background: linear-gradient(180deg, #fffef9 0%, #fff4da 100%);
  border: 3px solid #ffffff;
  box-shadow:
    inset 0 3px 0 #ffffff,
    0 12px 0 #c99d60,
    0 24px 42px rgba(24, 32, 44, 0.28);
  display: grid;
  gap: 10px;
  text-align: center;
}

.seal-wrap {
  display: grid;
  place-items: center;
  margin: -46px auto 0;
  width: 148px;
  height: 112px;
  filter: drop-shadow(0 8px 12px rgba(62, 42, 30, 0.18));
}

.seal-island {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.eyebrow {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  color: #d97706;
  letter-spacing: 0.04em;
}

.title {
  margin: 0;
  font-size: 28px;
  font-weight: 800;
  line-height: 1.15;
  color: var(--ink);
}

.lead {
  margin: 0 0 4px;
  font-size: 16px;
  font-weight: 650;
  color: var(--muted);
  line-height: 1.4;
}

.clear-sub-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
</style>
