<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { tweenCelebrate, tweenPulse } from '../composables/useMotion'
import { useProgress } from '../composables/useProgress'

const props = withDefaults(
  defineProps<{
    size?: 'compact' | 'default' | 'large'
    showLabel?: boolean
    celebrateOnGain?: boolean
  }>(),
  {
    size: 'default',
    showLabel: true,
    celebrateOnGain: true,
  },
)

const { today, ensureTodayTask } = useProgress()
ensureTodayTask()

const earned = computed(() => Math.max(0, Math.floor(today.starsEarned)))
const goal = computed(() => Math.max(1, Math.floor(today.starsGoal ?? 4)))
const filledCount = computed(() => Math.min(earned.value, goal.value))
const slots = computed(() =>
  Array.from({ length: goal.value }, (_, index) => ({
    index,
    filled: index < filledCount.value,
  })),
)
const labelText = computed(() => `过关星星 ${filledCount.value}/${goal.value}`)

const popping = ref<number | null>(null)
const starMap = new Map<number, HTMLElement>()

function bindStar(el: Element | null, index: number) {
  if (el instanceof HTMLElement) starMap.set(index, el)
  else starMap.delete(index)
}

watch(earned, async (next, prev) => {
  if (!props.celebrateOnGain) return
  if (typeof prev !== 'number' || next <= prev) return
  const just = Math.min(next, goal.value) - 1
  if (just < 0) return
  popping.value = just
  await nextTick()
  const el = starMap.get(just)
  if (el) {
    await Promise.all([tweenCelebrate(el), tweenPulse(el)])
  }
  if (popping.value === just) popping.value = null
})
</script>

<template>
  <div
    class="today-stars"
    :class="[size, { done: filledCount >= goal, crowded: goal > 6 }]"
    data-today-star-bar
    :aria-label="labelText"
  >
    <p v-if="showLabel" class="today-stars-label">过关星星</p>
    <div class="today-stars-row">
      <span
        v-for="slot in slots"
        :key="slot.index"
        :ref="(el) => bindStar(el as Element | null, slot.index)"
        class="slot"
        :class="{ on: slot.filled, pop: popping === slot.index }"
        :data-today-star-slot="slot.filled ? 'filled' : 'empty'"
        aria-hidden="true"
      >
        <svg class="pip-svg" viewBox="0 0 36 36">
          <path
            d="M18 3c1.2 0 2.3.7 2.8 1.8l2.9 6.1 6.7 1c1.2.2 2.2 1 2.6 2.2.3 1.2 0 2.5-.9 3.3l-4.8 4.7 1.1 6.7c.2 1.2-.3 2.5-1.3 3.2-1 .7-2.3.8-3.4.2L18 29.1l-5.7 3.1c-1.1.6-2.4.5-3.4-.2-1-.7-1.5-2-1.3-3.2l1.1-6.7-4.8-4.7c-.9-.8-1.2-2.1-.9-3.3.4-1.2 1.4-2 2.6-2.2l6.7-1L15.2 4.8C15.7 3.7 16.8 3 18 3z"
          />
        </svg>
      </span>
    </div>
    <p v-if="size !== 'compact'" class="today-stars-count">{{ filledCount }}/{{ goal }}</p>
  </div>
</template>

<style scoped>
.today-stars {
  display: grid;
  justify-items: center;
  gap: 5px;
  min-width: 0;
  padding: 9px 14px;
  border-radius: 999px;
  color: var(--ink);
  background: linear-gradient(180deg, #f3e3c6 0%, #e6cfa9 100%);
  border: 2px solid rgba(255, 255, 255, 0.88);
  box-shadow:
    inset 0 3px 6px rgba(124, 84, 38, 0.18),
    0 5px 0 #cca978,
    0 8px 16px rgba(62, 42, 30, 0.08);
}

.today-stars.done {
  background: linear-gradient(180deg, #fff3bd 0%, #ffe083 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.8),
    0 5px 0 #df9d10;
}

.today-stars-label {
  margin: 0;
  font-size: 14px;
  font-weight: 800;
  color: #6f4a23;
  letter-spacing: 0.04em;
}

.today-stars-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 7px;
}

.slot {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: rgba(138, 96, 48, 0.16);
  box-shadow:
    inset 0 3px 5px rgba(92, 58, 22, 0.28),
    0 1px 0 rgba(255, 255, 255, 0.65);
  transition: transform 0.2s ease, background 0.2s ease;
}

.pip-svg {
  width: 26px;
  height: 26px;
  fill: #cbb28c;
  stroke: #b1966e;
  stroke-width: 1.6;
  stroke-linejoin: round;
}

.slot.on {
  background: radial-gradient(circle at 50% 35%, #fff8cf 0%, #ffe074 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3px 0 #d48c08,
    0 0 12px rgba(255, 206, 56, 0.55);
}

.slot.on .pip-svg {
  fill: #ffc928;
  stroke: #b56d04;
  filter: drop-shadow(0 1px 0 rgba(255, 255, 255, 0.6));
}

.slot.pop {
  animation: popin 0.45s ease;
}

.today-stars.crowded .slot {
  width: 30px;
  height: 30px;
}

.today-stars.crowded .pip-svg {
  width: 21px;
  height: 21px;
}

.today-stars.crowded.compact .slot {
  width: 26px;
  height: 26px;
}

.today-stars.crowded.compact .pip-svg {
  width: 18px;
  height: 18px;
}

.today-stars-count {
  margin: 0;
  font-size: 15px;
  font-weight: 800;
  color: #6b4620;
}

.today-stars.compact {
  padding: 6px 12px;
  border-radius: 999px;
}

.today-stars.compact .today-stars-row {
  gap: 5px;
}

.today-stars.compact .slot {
  width: 32px;
  height: 32px;
}

.today-stars.compact .pip-svg {
  width: 22px;
  height: 22px;
}

.today-stars.large {
  padding: 12px 18px;
  border-radius: 30px;
}

.today-stars.large .today-stars-row {
  gap: 10px;
}

.today-stars.large .slot {
  width: 48px;
  height: 48px;
}

.today-stars.large .pip-svg {
  width: 34px;
  height: 34px;
}
</style>
