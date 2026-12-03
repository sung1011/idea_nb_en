<script setup lang="ts">
import { meadowSrc } from '../meadow/meadowConfig'
import { stickerImage } from '../data/stickers'

defineProps<{
  chapterNo: number
  animalId: string
  animalZh: string
}>()
</script>

<template>
  <header class="chapter-head">
    <span class="avatar-ring">
      <img v-if="animalId" class="animal" :src="meadowSrc(animalId)" alt="" />
    </span>
    <div class="head-copy">
      <b>第{{ chapterNo }}章</b>
      <span v-if="animalZh"> · {{ animalZh }}伙伴</span>
    </div>
    <img
      v-if="stickerImage(`rise${chapterNo}`)"
      class="badge-mini"
      :src="stickerImage(`rise${chapterNo}`) ?? ''"
      alt=""
    />
  </header>
</template>

<style scoped>
.chapter-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 10px;
  padding: 6px 12px 6px 8px;
  border-radius: 20px;
  background: linear-gradient(180deg, #fffdf8 0%, #f6e7c9 100%);
  border: 2px solid #ffffff;
  box-shadow: 0 4px 0 #d5bc92;
}

.avatar-ring {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  background: radial-gradient(circle at 50% 40%, #c8f3ba 0%, #7ad070 100%);
  border: 2px solid #ffffff;
  display: grid;
  place-items: center;
  padding: 2px;
  flex-shrink: 0;
}

.animal {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.head-copy {
  flex: 1;
  min-width: 0;
}

b {
  font-size: 18px;
  font-weight: 800;
}

.head-copy span {
  color: var(--muted);
  font-size: 15px;
  font-weight: 700;
}

.badge-mini {
  width: 38px;
  height: 38px;
  object-fit: contain;
  flex-shrink: 0;
  filter: drop-shadow(0 2px 4px rgba(62, 42, 30, 0.16));
}
</style>
