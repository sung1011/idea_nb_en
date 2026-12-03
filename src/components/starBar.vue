<script setup lang="ts">
import { useProgress } from '../composables/useProgress'

const { state } = useProgress()
</script>

<template>
  <div class="stars" aria-label="星星数量">
    <svg class="clay-star" viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="starClayFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFE875" />
          <stop offset="55%" stop-color="#FFC82C" />
          <stop offset="100%" stop-color="#F09D0A" />
        </linearGradient>
      </defs>
      <path
        d="M20 3.2c1.4 0 2.6.8 3.2 2.1l3.3 6.8 7.5 1.1c1.4.2 2.5 1.2 2.9 2.5.4 1.3 0 2.8-1 3.7l-5.4 5.3 1.3 7.5c.2 1.4-.3 2.8-1.5 3.6-1.1.8-2.6.9-3.9.3L20 32.5l-6.4 3.4c-1.3.7-2.8.6-3.9-.3-1.2-.8-1.7-2.2-1.5-3.6l1.3-7.5-5.4-5.3c-1-.9-1.4-2.4-1-3.7.4-1.3 1.5-2.3 2.9-2.5l7.5-1.1 3.3-6.8c.6-1.3 1.8-2.1 3.2-2.1z"
        fill="url(#starClayFill)"
        stroke="#B97106"
        stroke-width="2.2"
        stroke-linejoin="round"
      />
      <ellipse cx="15.5" cy="14" rx="4.2" ry="2.1" transform="rotate(-24 15.5 14)" fill="#FFF7C2" opacity="0.75" />
    </svg>
    <strong>{{ state.stars }}</strong>
  </div>
</template>

<style scoped>
.stars {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 50px;
  padding: 6px 16px 6px 12px;
  border-radius: 999px;
  background: linear-gradient(180deg, #fffef9 0%, #f7ebd2 100%);
  border: 2px solid rgba(255, 255, 255, 0.94);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 5px 0 #d5be97,
    0 8px 16px rgba(62, 42, 30, 0.1);
}

.clay-star {
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  filter: drop-shadow(0 2px 0 rgba(185, 113, 6, 0.28));
}

strong {
  font-size: 24px;
  font-weight: 800;
  color: #5c3713;
  letter-spacing: 0.01em;
}
</style>
