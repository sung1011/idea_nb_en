<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import bigButton from '../components/bigButton.vue'
import collectionTabs from '../components/collectionTabs.vue'
import starBar from '../components/starBar.vue'
import { flyStarFrom, tweenPulse, tweenShake } from '../composables/useMotion'
import { useStickerAlbum, type AlbumSlot } from '../composables/useStickerAlbum'
import { playNudge, playPop } from '../composables/useSfx'
import { speakZh, stopSpeech } from '../composables/useSpeech'
import { stickerImage, stickerIsFullMedallion } from '../data/stickers'

const router = useRouter()
const { slots, isEmpty } = useStickerAlbum()
const busy = ref(false)
const broken = ref<Record<string, boolean>>({})

async function onTap(item: AlbumSlot, event: MouseEvent) {
  if (busy.value) return
  const target = event.currentTarget instanceof Element ? event.currentTarget : null
  if (!item.owned) {
    playNudge()
    void speakZh('快去闯关赢徽章吧！')
    await tweenShake(target, 6)
    return
  }
  busy.value = true
  playPop(2)
  void flyStarFrom(target)
  void tweenPulse(target)
  await speakZh(item.label)
  busy.value = false
}

function markBroken(id: string) {
  broken.value = { ...broken.value, [id]: true }
}

function goIsland() {
  stopSpeech()
  void router.push('/animal-island')
}

onUnmounted(() => {
  stopSpeech()
})
</script>

<template>
  <section class="screen album">
    <header class="top-row">
      <button class="ghost-btn" type="button" @click="router.push('/')">← 首页</button>
      <star-bar />
    </header>

    <collection-tabs active="stickers" />
    <p class="sub tip-line">点点软陶徽章，听听它的名字</p>

    <div v-if="isEmpty" class="card empty-card">
      <p class="empty-line">手账本还是空的，快去动物岛闯关赢第一枚徽章吧！</p>
      <big-button class="empty-go" @click="goIsland">▶ 去动物岛闯关</big-button>
    </div>

    <div class="notebook">
      <div class="grid" role="list">
        <button
          v-for="item in slots"
          :key="item.id"
          class="slot"
          :class="{ locked: !item.owned }"
          type="button"
          role="listitem"
          :aria-label="item.owned ? item.label : '还没拿到的贴纸'"
          @click="onTap(item, $event)"
        >
          <span
            class="medallion"
            :class="{ 'coin-frame': !stickerIsFullMedallion(item.id) }"
            aria-hidden="true"
          >
            <img
              v-if="stickerImage(item.id) && !broken[item.id]"
              :src="stickerImage(item.id) ?? ''"
              alt=""
              loading="lazy"
              decoding="async"
              @error="markBroken(item.id)"
            />
            <span v-else class="fallback-emoji">{{ item.emoji }}</span>
          </span>
          <span v-if="item.owned" class="label">{{ item.label }}</span>
          <span v-else class="mystery" aria-hidden="true">?</span>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.album {
  gap: 10px;
}

.album-crest {
  display: flex;
  align-items: center;
  gap: 12px;
  text-align: left;
}

.crest-img {
  width: 60px;
  height: 60px;
  object-fit: contain;
  filter: drop-shadow(0 5px 8px rgba(62, 42, 30, 0.16));
}

.empty-card {
  display: grid;
  gap: 12px;
  text-align: center;
}

.empty-line {
  margin: 0;
  font-size: 17px;
  font-weight: 750;
  line-height: 1.4;
}

.notebook {
  background: rgba(255, 253, 248, 0.9);
  border: 1.5px solid rgba(255, 255, 255, 0.96);
  border-radius: 26px;
  padding: 14px 12px 16px;
  box-shadow: 0 12px 26px rgba(42, 74, 96, 0.08);
}

.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 11px 10px;
}

@media (min-width: 600px) {
  .grid {
    grid-template-columns: repeat(4, 1fr);
  }
}

.slot {
  min-height: 124px;
  padding: 10px 6px;
  border-radius: 22px;
  background: #ffffff;
  border: 1.5px solid #f2e8d4;
  box-shadow:
    0 3px 0 rgba(188, 165, 128, 0.34),
    0 8px 16px rgba(42, 74, 96, 0.06);
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 6px;
  transition: transform 0.12s ease;
}

.slot:active {
  transform: translateY(2px);
}

.medallion {
  width: 68px;
  height: 68px;
  display: grid;
  place-items: center;
}

.medallion.coin-frame {
  border-radius: 50%;
  padding: 9px;
  background: radial-gradient(circle at 35% 30%, #fff7d6 0%, #f5d076 72%, #d4982a 100%);
  border: 2.5px solid #e7b243;
  box-shadow: 0 3px 8px rgba(166, 108, 16, 0.24);
}

.medallion img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 3px 5px rgba(62, 42, 30, 0.16));
}

.fallback-emoji {
  font-size: 36px;
}

.label {
  font-size: 12.5px;
  font-weight: 750;
  color: var(--ink);
  line-height: 1.2;
  text-align: center;
}

.mystery {
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: rgba(255, 253, 248, 0.92);
  border: 1.5px solid #e6dcc8;
  color: #9e8a72;
  font-size: 13px;
  font-weight: 800;
}

.slot.locked {
  background: rgba(255, 253, 248, 0.65);
  border: 2px dashed rgba(176, 156, 126, 0.44);
  box-shadow: none;
}

.slot.locked .medallion {
  filter: grayscale(1) brightness(0.6) opacity(0.18);
}
</style>
