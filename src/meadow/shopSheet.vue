<script setup lang="ts">
import { computed } from 'vue'
import {
  buyMeadowDecoration,
  buyMeadowPartyTreat,
  buyOrEquipMeadowSkyTheme,
  meadowStarsLeft,
  persistState,
} from '../composables/useProgress'
import { playPop } from '../composables/useSfx'
import {
  MEADOW_PARTY_TREAT_PRICE,
  MEADOW_SKY_THEMES,
  meadowShopCatalog,
  meadowSrc,
  type MeadowAnimalId,
  type MeadowDecorSave,
  type MeadowSkyThemeId,
} from './meadowConfig'

const emit = defineEmits<{
  close: []
  bought: [item: MeadowDecorSave]
  party: [boosted: MeadowAnimalId[]]
}>()

const starsLeft = computed(() => meadowStarsLeft())
const catalog = computed(() => meadowShopCatalog())
const ownedIds = computed(() => new Set(persistState.meadow.decorations.map((item) => item.id)))
const ownedThemes = computed(() => new Set(persistState.meadow.ownedThemes))
const activeTheme = computed(() => persistState.meadow.skyTheme)
const hasActivePets = computed(() => persistState.meadow.owned.some((p) => !(p.storedAt > 0)))

function owned(id: string) {
  return ownedIds.value.has(id)
}

function shortfall(price: number) {
  return Math.max(0, price - starsLeft.value)
}

function canBuy(id: string, price: number) {
  return !owned(id) && starsLeft.value >= price
}

function buy(id: string, price: number) {
  if (!canBuy(id, price)) return
  playPop(2)
  const row = buyMeadowDecoration(id)
  if (row) emit('bought', row)
}

function onTapTheme(id: MeadowSkyThemeId, price: number) {
  if (!ownedThemes.value.has(id) && starsLeft.value < price) return
  playPop(2)
  buyOrEquipMeadowSkyTheme(id)
}

function onBuyParty() {
  if (!hasActivePets.value || starsLeft.value < MEADOW_PARTY_TREAT_PRICE) return
  playPop(4)
  const boosted = buyMeadowPartyTreat()
  if (boosted.length) {
    emit('party', boosted)
    emit('close')
  }
}
</script>

<template>
  <div class="mask" @click.self="emit('close')">
    <section class="sheet" role="dialog" aria-modal="true" aria-labelledby="shop-title">
      <div class="head">
        <h2 id="shop-title">小商店</h2>
        <p class="purse" aria-label="可以花的星星">⭐ {{ starsLeft }}</p>
        <button class="close" type="button" @click="emit('close')">关掉</button>
      </div>

      <div class="party-banner">
        <div class="party-copy">
          <b>🎉 草地爱心礼花派对</b>
          <span>全场伙伴加爱心 · 欢呼撒花 ({{ MEADOW_PARTY_TREAT_PRICE }} ⭐)</span>
        </div>
        <button
          type="button"
          class="party-btn"
          :disabled="!hasActivePets || starsLeft < MEADOW_PARTY_TREAT_PRICE"
          @click="onBuyParty"
        >
          {{ !hasActivePets ? '需孵出伙伴' : starsLeft < MEADOW_PARTY_TREAT_PRICE ? `差${shortfall(MEADOW_PARTY_TREAT_PRICE)}⭐` : '开派对' }}
        </button>
      </div>

      <h3 class="sec-title">🌈 草地天色主题</h3>
      <div class="theme-grid">
        <button
          v-for="t in MEADOW_SKY_THEMES"
          :key="t.id"
          type="button"
          class="theme-card"
          :class="[t.id, { active: activeTheme === t.id }]"
          :disabled="!ownedThemes.has(t.id) && starsLeft < t.price"
          @click="onTapTheme(t.id, t.price)"
        >
          <span class="t-emoji" aria-hidden="true">{{ t.emoji }}</span>
          <b class="t-name">{{ t.zh }}</b>
          <span class="t-tag">
            <template v-if="activeTheme === t.id">使用中 ✓</template>
            <template v-else-if="ownedThemes.has(t.id)">换上</template>
            <template v-else>{{ t.price }} ⭐</template>
          </span>
        </button>
      </div>

      <h3 class="sec-title">🏡 草地玩具与小窝</h3>
      <div class="cards">
        <article v-for="item in catalog" :key="item.id" class="card">
          <img :src="meadowSrc(item.file)" alt="" draggable="false" />
          <p class="name">{{ item.zh }}</p>
          <p class="price">{{ item.price }} ⭐</p>
          <button
            class="buy"
            :class="{ short: !owned(item.id) && shortfall(item.price) > 0, owned: owned(item.id) }"
            type="button"
            :disabled="!canBuy(item.id, item.price)"
            @click="buy(item.id, item.price)"
          >
            <template v-if="owned(item.id)">已拥有</template>
            <template v-else-if="shortfall(item.price) > 0">还差 {{ shortfall(item.price) }} 颗星</template>
            <template v-else>买下</template>
          </button>
        </article>
      </div>
    </section>
  </div>
</template>

<style scoped>
.mask {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: flex;
  align-items: flex-end;
  background: rgba(14, 42, 58, 0.28);
}

.sheet {
  width: 100%;
  max-height: min(82dvh, 680px);
  overflow: auto;
  padding: 18px 16px calc(18px + env(safe-area-inset-bottom));
  border-radius: 32px 32px 0 0;
  background: #fffdf6;
  box-shadow:
    0 -8px 0 #f0c36a,
    0 -16px 0 rgba(45, 58, 74, 0.08);
}

.head {
  display: grid;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.head h2 {
  margin: 0;
  font-size: 26px;
}

.purse {
  margin: 0;
  padding: 6px 12px;
  border-radius: 999px;
  background: #fff4d2;
  color: #8a5a12;
  font-size: 18px;
  font-weight: 800;
}

.close {
  min-height: 44px;
  padding: 0 14px;
  border-radius: 999px;
  background: #fff;
  color: var(--ink);
  font-size: 16px;
  font-weight: 750;
  box-shadow: 0 4px 0 rgba(45, 58, 74, 0.12);
}

.sec-title {
  margin: 14px 0 8px;
  font-size: 16px;
  font-weight: 800;
  color: #6b4c2a;
}

.party-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 22px;
  background: linear-gradient(135deg, #fff1f2 0%, #fef3c7 100%);
  border: 2.5px solid #fda4af;
  box-shadow: 0 4px 0 rgba(244, 63, 94, 0.22);
}

.party-copy {
  display: grid;
  gap: 2px;
}

.party-copy b {
  font-size: 16px;
  color: #9f1239;
}

.party-copy span {
  font-size: 12px;
  font-weight: 700;
  color: #881337;
}

.party-btn {
  flex-shrink: 0;
  min-height: 40px;
  padding: 0 14px;
  border-radius: 999px;
  background: linear-gradient(180deg, #fb7185 0%, #e11d48 100%);
  border: 2px solid #ffffff;
  box-shadow: 0 3px 0 #9f1239;
  color: #ffffff;
  font-size: 14px;
  font-weight: 800;
}

.party-btn:disabled {
  opacity: 0.48;
  box-shadow: none;
}

.theme-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.theme-card {
  display: grid;
  justify-items: center;
  gap: 3px;
  padding: 10px 4px;
  border-radius: 20px;
  border: 2.5px solid #e5d5b5;
  background: linear-gradient(180deg, #e0f2fe 0%, #dcfce7 100%);
  box-shadow: 0 4px 0 rgba(45, 58, 74, 0.12);
}

.theme-card.sunset {
  background: linear-gradient(180deg, #fed7aa 0%, #fde68a 100%);
}

.theme-card.sakura {
  background: linear-gradient(180deg, #fce7f3 0%, #dcfce7 100%);
}

.theme-card.starry {
  background: linear-gradient(180deg, #312e81 0%, #1e3a8a 60%, #14532d 100%);
  color: #fef9c3;
}

.theme-card.active {
  border-color: #f59e0b;
  box-shadow:
    0 4px 0 #d97706,
    0 0 0 3px rgba(245, 158, 11, 0.25);
}

.theme-card:disabled {
  opacity: 0.52;
}

.t-emoji {
  font-size: 24px;
  line-height: 1;
}

.t-name {
  font-size: 12px;
  font-weight: 800;
}

.t-tag {
  font-size: 11px;
  font-weight: 800;
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.78);
  color: #5c432b;
}

.cards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.card {
  display: grid;
  justify-items: center;
  gap: 4px;
  padding: 12px 10px 14px;
  border: 3px solid #f0c36a;
  border-radius: 24px;
  background: linear-gradient(180deg, #fffef8 0%, #fff1c9 100%);
  box-shadow:
    0 6px 0 #f4b400,
    inset 0 2px 0 rgba(255, 255, 255, 0.9);
}

.card img {
  width: 92px;
  height: 92px;
  object-fit: contain;
  object-position: center bottom;
}

.name {
  margin: 0;
  font-size: 19px;
  font-weight: 800;
}

.price {
  margin: 0;
  color: #8a5a12;
  font-size: 15px;
  font-weight: 750;
}

.buy {
  width: 100%;
  min-height: 42px;
  margin-top: 4px;
  border-radius: 999px;
  background: #fff;
  color: var(--ink);
  font-size: 15px;
  font-weight: 800;
  box-shadow: 0 4px 0 rgba(45, 58, 74, 0.12);
}

.buy:disabled {
  box-shadow: none;
}

.buy.owned:disabled {
  background: #e7f8e4;
  color: #2f7d4a;
}

.buy.short:disabled {
  background: #e7f3ff;
  color: #5d7f9a;
}
</style>
