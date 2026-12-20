<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import bigButton from '../components/bigButton.vue'
import starBar from '../components/starBar.vue'
import { flyStarFrom, tweenPulse, tweenShake } from '../composables/useMotion'
import { useStickerAlbum, type AlbumSlot } from '../composables/useStickerAlbum'
import { playNudge, playPop } from '../composables/useSfx'
import { speakZh, stopSpeech } from '../composables/useSpeech'
import { stickerImage, stickerIsFullMedallion } from '../data/stickers'

const router = useRouter()
const { slots, ownedCount, total, isEmpty } = useStickerAlbum()
const busy = ref(false)
const broken = ref<Record<string, boolean>>({})
const albumIcon = `${import.meta.env.BASE_URL}ui/dock-album.webp`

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

    <div class="hero center">
      <div class="album-crest">
        <img :src="albumIcon" alt="" class="crest-img" />
        <div>
          <h1 class="title-lg">贴纸手账本</h1>
          <p class="sub">已收集 {{ ownedCount }} / {{ total }} 枚软陶徽章</p>
        </div>
      </div>
    </div>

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
  background: linear-gradient(180deg, #fffdf7 0%, #f9edd4 100%);
  border: 3px solid #ffffff;
  border-radius: 30px;
  padding: 14px 12px 18px;
  box-shadow:
    inset 0 3px 0 #ffffff,
    0 10px 0 rgba(168, 128, 76, 0.22),
    0 16px 28px rgba(62, 42, 30, 0.1);
}

.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px 10px;
}

@media (min-width: 600px) {
  .grid {
    grid-template-columns: repeat(4, 1fr);
  }
}

.slot {
  min-height: 128px;
  padding: 10px 6px 10px;
  border-radius: 24px;
  background: linear-gradient(180deg, #ffffff 0%, #fff7e6 100%);
  border: 2px solid #ffffff;
  box-shadow:
    0 6px 0 #dec69d,
    0 10px 16px rgba(62, 42, 30, 0.08);
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 6px;
  transition: transform 0.12s ease;
}

.slot:active {
  transform: translateY(3px);
}

.medallion {
  width: 72px;
  height: 72px;
  display: grid;
  place-items: center;
}

.medallion.coin-frame {
  border-radius: 50%;
  padding: 9px;
  background: radial-gradient(circle at 35% 30%, #fff7d6 0%, #f5d076 72%, #d4982a 100%);
  border: 3px solid #e7b243;
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.78),
    0 4px 0 rgba(166, 108, 16, 0.35);
}

.medallion img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 3px 5px rgba(62, 42, 30, 0.18));
}

.fallback-emoji {
  font-size: 38px;
}

.label {
  font-size: 13px;
  font-weight: 750;
  color: var(--ink);
  line-height: 1.2;
  text-align: center;
}

.mystery {
  min-width: 28px;
  min-height: 24px;
  padding: 0 8px;
  display: grid;
  place-items: center;
  border-radius: 999px;
  background: #dfd1b8;
  color: #7d6449;
  font-size: 15px;
  font-weight: 800;
}

.slot.locked {
  background: #eadbc2;
  border-color: rgba(255, 255, 255, 0.45);
  box-shadow: inset 0 3px 6px rgba(112, 76, 36, 0.16);
}

.slot.locked .medallion {
  filter: brightness(0.18) sepia(0.5) opacity(0.22);
}
</style>
