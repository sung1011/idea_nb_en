<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  makeParentChallenge,
  parentState,
  restCurtainVisible,
  snoozeRestCurtain,
} from '../composables/useParentTools'
import { playNudge, playPop } from '../composables/useSfx'
import { meadowSrc } from '../meadow/meadowConfig'

const bunnyArt = meadowSrc('bunny')
const askingUnlock = ref(false)
const challenge = ref(makeParentChallenge())
const wrongOption = ref<number | null>(null)

watch(restCurtainVisible, (vis) => {
  if (vis) {
    askingUnlock.value = false
    wrongOption.value = null
  }
})

function openParentUnlock() {
  playPop()
  challenge.value = makeParentChallenge()
  wrongOption.value = null
  askingUnlock.value = true
}

function pickAnswer(opt: number) {
  if (opt === challenge.value.answer) {
    playPop()
    askingUnlock.value = false
    snoozeRestCurtain()
    return
  }
  playNudge()
  wrongOption.value = opt
  window.setTimeout(() => {
    challenge.value = makeParentChallenge()
    wrongOption.value = null
  }, 450)
}
</script>

<template>
  <Teleport to="body">
    <div v-if="restCurtainVisible" class="rest-curtain" role="dialog" aria-modal="true" aria-labelledby="rest-title">
      <div class="stars-bg" aria-hidden="true">
        <span class="twinkle t1">✦</span>
        <span class="twinkle t2">★</span>
        <span class="twinkle t3">✦</span>
      </div>

      <div class="rest-card popin">
        <img :src="bunnyArt" alt="" class="sleepy-bunny floaty" />
        <p class="moon-pill">🌙 护眼小憩时间</p>
        <h2 id="rest-title" class="rest-title">小兔子困啦，歇歇眼睛吧</h2>
        <p class="rest-sub">
          今天已经连续玩满 {{ parentState.restLimitMinutes }} 分钟啦！去喝口水、看看窗外绿树，眼睛更明亮哦。
        </p>

        <div v-if="askingUnlock" class="gate-box">
          <p class="gate-prompt">家长验证后延长一次：{{ challenge.prompt }}</p>
          <div class="gate-opts">
            <button
              v-for="opt in challenge.options"
              :key="opt"
              type="button"
              class="gate-opt"
              :class="{ shake: wrongOption === opt }"
              @click="pickAnswer(opt)"
            >
              {{ opt }}
            </button>
          </div>
        </div>
        <button v-else type="button" class="parent-unlock-link" @click="openParentUnlock">
          家长再延一会
        </button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.rest-curtain {
  position: fixed;
  inset: 0;
  z-index: 95;
  display: grid;
  place-items: center;
  padding: 24px 18px;
  background: radial-gradient(circle at 50% 22%, #35477d 0%, #1c2547 64%, #11162e 100%);
  color: #fffdf8;
}

.stars-bg {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.twinkle {
  position: absolute;
  color: #ffe382;
  font-size: 22px;
  opacity: 0.75;
  animation: floaty 3s ease-in-out infinite;
}

.twinkle.t1 { left: 16%; top: 14%; }
.twinkle.t2 { right: 18%; top: 18%; animation-delay: 0.8s; }
.twinkle.t3 { left: 22%; bottom: 16%; animation-delay: 1.5s; }

.rest-card {
  position: relative;
  z-index: 1;
  width: min(100%, 380px);
  padding: 24px 20px 18px;
  border-radius: 34px;
  background: linear-gradient(180deg, #2b3868 0%, #1f2950 100%);
  border: 3px solid rgba(255, 240, 200, 0.35);
  box-shadow: 0 20px 44px rgba(6, 10, 24, 0.55);
  display: grid;
  justify-items: center;
  gap: 10px;
  text-align: center;
}

.sleepy-bunny {
  width: 112px;
  height: 112px;
  object-fit: contain;
  filter: drop-shadow(0 8px 14px rgba(8, 12, 28, 0.45));
}

.moon-pill {
  margin: 0;
  padding: 4px 14px;
  border-radius: 999px;
  background: rgba(255, 224, 130, 0.18);
  color: #ffe48a;
  font-size: 14px;
  font-weight: 800;
}

.rest-title {
  margin: 0;
  font-size: 25px;
  font-weight: 800;
  line-height: 1.2;
}

.rest-sub {
  margin: 0;
  font-size: 15px;
  font-weight: 650;
  line-height: 1.45;
  color: #d7e0fa;
}

.parent-unlock-link {
  margin-top: 6px;
  padding: 8px 16px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  color: #b8c7ef;
  font-size: 13px;
  font-weight: 700;
}

.gate-box {
  width: 100%;
  margin-top: 6px;
  padding: 12px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.08);
  display: grid;
  gap: 8px;
}

.gate-prompt {
  margin: 0;
  font-size: 15px;
  font-weight: 800;
  color: #ffe48a;
}

.gate-opts {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.gate-opt {
  min-height: 46px;
  border-radius: 14px;
  background: linear-gradient(180deg, #fffdf8 0%, #f3e2c2 100%);
  color: #3e2a1e;
  font-size: 18px;
  font-weight: 800;
  box-shadow: 0 4px 0 #bfa274;
}
</style>
