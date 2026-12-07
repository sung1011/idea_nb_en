<script setup lang="ts">
import { computed } from 'vue'
import { persistState } from '../composables/progressStore'
import {
  accessoryAnchor,
  accessoryFile,
  MEADOW_ROSTER,
  meadowSrc,
  type MeadowAnimalId,
} from '../meadow/meadowConfig'

const props = defineProps<{
  animalId: string
}>()

const safeId = computed<MeadowAnimalId>(() => {
  const hit = MEADOW_ROSTER.find((item) => item.id === props.animalId)
  return hit ? hit.id : 'bunny'
})

const savedAnimal = computed(() =>
  persistState.meadow.owned.find((item) => item.id === safeId.value) ?? null,
)

const bodySrc = computed(() => meadowSrc(safeId.value))

const wornKind = computed(() => {
  const saved = savedAnimal.value
  if (!saved || saved.accessory === 'none' || (saved.hearts ?? 0) < 3) return null
  return saved.accessory
})

const accSrc = computed(() => {
  if (!wornKind.value) return null
  const file = accessoryFile(wornKind.value)
  return file ? meadowSrc(file) : null
})

const accStyle = computed(() => {
  if (!wornKind.value) return undefined
  const anchor = accessoryAnchor(safeId.value, wornKind.value)
  return {
    left: `${anchor.x}%`,
    top: `${anchor.y}%`,
    width: `${anchor.scale * 100}%`,
    transform: `translate(-50%, -50%) rotate(${anchor.rot}deg)`,
  }
})
</script>

<template>
  <span class="animal-avatar" :data-animal="safeId" :data-accessory="wornKind ?? 'none'">
    <img class="avatar-body" :src="bodySrc" alt="" draggable="false" decoding="async" />
    <img
      v-if="accSrc && accStyle"
      class="avatar-acc"
      :src="accSrc"
      alt=""
      draggable="false"
      decoding="async"
      :style="accStyle"
    />
  </span>
</template>

<style scoped>
.animal-avatar {
  display: inline-block;
  position: relative;
  pointer-events: none;
  user-select: none;
}

.avatar-body {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.avatar-acc {
  position: absolute;
  height: auto;
  pointer-events: none;
}
</style>
