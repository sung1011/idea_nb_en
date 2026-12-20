<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useSentenceAtlas } from '../composables/useSentenceAtlas'
import { playTap } from '../composables/useSfx'
import { stopSpeech } from '../composables/useSpeech'
import { useStickerAlbum } from '../composables/useStickerAlbum'
import { useWordAtlas } from '../composables/useWordAtlas'

export type CollectionTabKey = 'words' | 'sentences' | 'stickers'

const props = defineProps<{
  active: CollectionTabKey
}>()

const router = useRouter()
const wordAtlas = useWordAtlas()
const sentenceAtlas = useSentenceAtlas()
const stickerAlbum = useStickerAlbum()

const base = import.meta.env.BASE_URL

const tabs = computed(() => [
  {
    key: 'words' as const,
    label: '单词',
    count: `${wordAtlas.unlockedCount.value}/${wordAtlas.total}`,
    icon: `${base}ui/dock-atlas.webp`,
    path: '/word-atlas',
  },
  {
    key: 'sentences' as const,
    label: '句子',
    count: `${sentenceAtlas.unlockedCount.value}/${sentenceAtlas.total}`,
    icon: `${base}ui/dock-sentences.webp`,
    path: '/sentence-atlas',
  },
  {
    key: 'stickers' as const,
    label: '贴纸',
    count: `${stickerAlbum.ownedCount.value}/${stickerAlbum.total}`,
    icon: `${base}ui/dock-album.webp`,
    path: '/sticker-album',
  },
])

function switchTab(key: CollectionTabKey, path: string) {
  if (key === props.active) return
  stopSpeech()
  playTap()
  void router.replace(path)
}
</script>

<template>
  <nav class="collection-tabs" role="tablist" aria-label="收藏手账分类">
    <button
      v-for="tab in tabs"
      :key="tab.key"
      class="col-tab"
      :class="[tab.key, { active: active === tab.key }]"
      type="button"
      role="tab"
      :aria-selected="active === tab.key"
      :data-collection-tab="tab.key"
      @click="switchTab(tab.key, tab.path)"
    >
      <img class="col-icon" :src="tab.icon" alt="" decoding="async" />
      <span class="col-text">
        <b>{{ tab.label }}</b>
        <small>{{ tab.count }}</small>
      </span>
    </button>
  </nav>
</template>

<style scoped>
.collection-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  padding: 6px;
  border-radius: 24px;
  background: rgba(255, 250, 238, 0.84);
  border: 2px solid rgba(255, 255, 255, 0.92);
  box-shadow:
    inset 0 2px 4px rgba(132, 96, 48, 0.08),
    0 5px 0 rgba(164, 122, 68, 0.16);
}

.col-tab {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 54px;
  padding: 6px 8px;
  border-radius: 18px;
  background: transparent;
  color: var(--muted);
  transition: transform 0.12s ease, background 0.15s ease, box-shadow 0.15s ease;
}

.col-tab:active {
  transform: translateY(2px);
}

.col-tab.active {
  border: 2px solid #ffffff;
  color: var(--ink);
}

.col-tab.words.active {
  background: linear-gradient(180deg, #ffba9f 0%, #f58665 100%);
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.55), 0 4px 0 #c45232;
  color: #ffffff;
  text-shadow: 0 1px 0 rgba(132, 36, 12, 0.4);
}

.col-tab.sentences.active {
  background: linear-gradient(180deg, #c5affc 0%, #9979ee 100%);
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.55), 0 4px 0 #6a48c4;
  color: #ffffff;
  text-shadow: 0 1px 0 rgba(68, 36, 140, 0.4);
}

.col-tab.stickers.active {
  background: linear-gradient(180deg, #ffea8a 0%, #f8c93f 100%);
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.65), 0 4px 0 #c79312;
  color: #543804;
}

.col-icon {
  width: 32px;
  height: 32px;
  object-fit: contain;
  flex-shrink: 0;
  filter: drop-shadow(0 2px 3px rgba(42, 28, 14, 0.18));
}

.col-text {
  display: grid;
  text-align: left;
  line-height: 1.1;
}

.col-text b {
  font-size: 16px;
  font-weight: 800;
}

.col-text small {
  font-size: 11px;
  font-weight: 700;
  opacity: 0.88;
}

@media (max-width: 390px) {
  .col-tab {
    flex-direction: column;
    gap: 2px;
    padding: 5px 4px;
  }

  .col-icon {
    width: 26px;
    height: 26px;
  }

  .col-text {
    text-align: center;
  }

  .col-text b {
    font-size: 14px;
  }
}
</style>
