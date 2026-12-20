<script setup lang="ts">
import { useProgress } from '../composables/useProgress'

const { state } = useProgress()
</script>

<template>
  <div class="stars" aria-label="星星数量">
    <svg class="clay-star" viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="starClayFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFE66D" />
          <stop offset="60%" stop-color="#FFC226" />
          <stop offset="100%" stop-color="#F2990A" />
        </linearGradient>
      </defs>
      <path
        d="M20 3.5c1.3 0 2.5.8 3.1 2l3.2 6.6 7.3 1.1c1.3.2 2.4 1.1 2.8 2.4.4 1.3 0 2.7-.9 3.6l-5.3 5.1 1.2 7.3c.2 1.3-.3 2.7-1.4 3.5-1.1.8-2.5.9-3.7.3L20 32l-6.3 3.4c-1.2.6-2.6.5-3.7-.3-1.1-.8-1.6-2.2-1.4-3.5l1.2-7.3-5.3-5.1c-.9-.9-1.3-2.3-.9-3.6.4-1.3 1.5-2.2 2.8-2.4l7.3-1.1 3.2-6.6c.6-1.2 1.8-2 3.1-2z"
        fill="url(#starClayFill)"
        stroke="#C2780A"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
    </svg>
    <strong>{{ state.stars }}</strong>
  </div>
</template>

<style scoped>
.stars {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 5px 14px 5px 10px;
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.94);
  border: 1.5px solid rgba(255, 255, 255, 0.96);
  box-shadow:
    0 3px 0 rgba(188, 165, 128, 0.42),
    0 8px 18px rgba(45, 76, 98, 0.1);
}

.clay-star {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
}

strong {
  font-size: 20px;
  font-weight: 800;
  color: var(--ink);
  letter-spacing: 0.01em;
}
</style>
