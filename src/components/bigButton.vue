<script setup lang="ts">
defineProps<{
  variant?: 'primary' | 'soft' | 'outline' | 'listen' | 'danger'
  compact?: boolean
}>()
</script>

<template>
  <button class="big-btn" :class="[variant ?? 'primary', { compact }]" type="button">
    <span class="big-btn-content">
      <slot />
    </span>
  </button>
</template>

<style scoped>
.big-btn {
  position: relative;
  width: 100%;
  min-height: var(--touch);
  padding: 13px 22px;
  border-radius: 22px;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 0.015em;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.12s cubic-bezier(0.22, 0.8, 0.3, 1), box-shadow 0.12s ease, opacity 0.16s ease;
}

.big-btn-content {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.big-btn:active:not(:disabled) {
  transform: translateY(3px);
}

.big-btn:disabled {
  background: linear-gradient(180deg, #f3ede0 0%, #e7decb 100%);
  border: 1.5px solid rgba(255, 255, 255, 0.85);
  color: #a1917d;
  text-shadow: none;
  box-shadow: 0 3px 0 rgba(176, 158, 130, 0.45);
  opacity: 0.92;
}

.primary {
  background: linear-gradient(180deg, #ffae42 0%, #f5821f 100%);
  border: 1.5px solid rgba(255, 240, 210, 0.72);
  color: #ffffff;
  text-shadow: 0 1px 2px rgba(154, 68, 4, 0.35);
  box-shadow:
    inset 0 1.5px 0 rgba(255, 255, 255, 0.42),
    0 5px 0 #c9620d,
    0 12px 24px rgba(214, 108, 18, 0.24);
}

.primary:active:not(:disabled) {
  box-shadow:
    inset 0 1.5px 0 rgba(255, 255, 255, 0.35),
    0 2px 0 #c9620d,
    0 6px 12px rgba(214, 108, 18, 0.18);
}

.soft {
  background: linear-gradient(180deg, #ffffff 0%, #fbf3e4 100%);
  border: 1.5px solid rgba(255, 255, 255, 0.96);
  color: var(--ink);
  box-shadow:
    inset 0 1px 0 #ffffff,
    0 4px 0 rgba(196, 174, 140, 0.55),
    0 10px 20px rgba(45, 74, 96, 0.08);
}

.soft:active:not(:disabled) {
  box-shadow: 0 2px 0 rgba(196, 174, 140, 0.55);
}

.outline {
  background: rgba(255, 253, 248, 0.86);
  color: var(--ink);
  border: 2px solid #e2d2b5;
  box-shadow: 0 3px 0 rgba(188, 162, 122, 0.28);
}

.listen {
  background: linear-gradient(180deg, #9b84f7 0%, #7658e6 100%);
  border: 1.5px solid rgba(235, 228, 255, 0.65);
  color: #ffffff;
  text-shadow: 0 1px 2px rgba(64, 38, 145, 0.32);
  box-shadow:
    inset 0 1.5px 0 rgba(255, 255, 255, 0.38),
    0 5px 0 #553ab5,
    0 12px 22px rgba(92, 64, 186, 0.24);
}

.listen:active:not(:disabled) {
  box-shadow: 0 2px 0 #553ab5;
}

.danger {
  background: linear-gradient(180deg, #ff9678 0%, #f0623f 100%);
  border: 1.5px solid rgba(255, 228, 218, 0.72);
  color: #ffffff;
  text-shadow: 0 1px 2px rgba(146, 44, 16, 0.35);
  box-shadow:
    inset 0 1.5px 0 rgba(255, 255, 255, 0.38),
    0 5px 0 #c14424;
}

.compact {
  min-height: 48px;
  padding: 9px 16px;
  border-radius: 18px;
  font-size: 16px;
}
</style>
