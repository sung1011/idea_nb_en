<script setup lang="ts">
defineProps<{
  variant?: 'primary' | 'soft' | 'outline' | 'listen' | 'danger'
  compact?: boolean
}>()
</script>

<template>
  <button class="big-btn" :class="[variant ?? 'primary', { compact }]" type="button">
    <span class="big-btn-shine" aria-hidden="true" />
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
  padding: 14px 22px;
  border-radius: 999px;
  font-size: 24px;
  font-weight: 800;
  letter-spacing: 0.02em;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.12s cubic-bezier(0.22, 0.8, 0.3, 1), box-shadow 0.12s ease;
}

.big-btn-shine {
  position: absolute;
  left: 20px;
  right: 20px;
  top: 6px;
  height: 11px;
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.62) 0%, rgba(255, 255, 255, 0) 100%);
  pointer-events: none;
}

.big-btn-content {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.big-btn:active:not(:disabled) {
  transform: translateY(4px);
}

.big-btn:disabled {
  opacity: 0.62;
}

.primary {
  background: linear-gradient(180deg, #ffd875 0%, #ffa333 52%, #f48116 100%);
  border: 2px solid rgba(255, 245, 214, 0.85);
  color: #fffdf9;
  text-shadow: 0 2px 0 rgba(154, 68, 4, 0.55);
  box-shadow:
    inset 0 -3px 0 rgba(180, 78, 4, 0.28),
    0 7px 0 #c65d07,
    0 12px 22px rgba(198, 93, 7, 0.28);
}

.primary:active:not(:disabled) {
  box-shadow:
    inset 0 -2px 0 rgba(180, 78, 4, 0.28),
    0 3px 0 #c65d07,
    0 6px 12px rgba(198, 93, 7, 0.2);
}

.soft {
  background: linear-gradient(180deg, #ffffff 0%, #faedd4 100%);
  border: 2px solid #ffffff;
  color: var(--ink);
  box-shadow:
    inset 0 -2px 0 rgba(204, 177, 134, 0.35),
    0 6px 0 #d5be97,
    0 10px 18px rgba(62, 42, 30, 0.08);
}

.soft:active:not(:disabled) {
  box-shadow: 0 2px 0 #d5be97;
}

.outline {
  background: rgba(255, 251, 240, 0.7);
  color: var(--ink);
  box-shadow: 0 4px 0 rgba(180, 148, 102, 0.25);
  border: 3px solid #dcc59e;
}

.outline .big-btn-shine {
  display: none;
}

.listen {
  background: linear-gradient(180deg, #b89eff 0%, #8a6df2 54%, #7251e3 100%);
  border: 2px solid rgba(236, 228, 255, 0.72);
  color: #ffffff;
  text-shadow: 0 2px 0 rgba(68, 42, 152, 0.45);
  box-shadow:
    inset 0 -3px 0 rgba(68, 42, 152, 0.28),
    0 7px 0 #5136ad,
    0 12px 20px rgba(81, 54, 173, 0.24);
}

.listen:active:not(:disabled) {
  box-shadow: 0 3px 0 #5136ad;
}

.danger {
  background: linear-gradient(180deg, #ffb49e 0%, #ff7b54 100%);
  border: 2px solid rgba(255, 232, 224, 0.8);
  color: #ffffff;
  text-shadow: 0 2px 0 rgba(146, 44, 16, 0.45);
  box-shadow: 0 7px 0 #cc4b26;
}

.compact {
  min-height: 54px;
  padding: 10px 18px;
  font-size: 18px;
}
</style>
