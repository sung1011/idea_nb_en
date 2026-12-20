<script setup lang="ts">
export type UiIconName =
  | 'home'
  | 'map'
  | 'lock'
  | 'play'
  | 'back'
  | 'star'
  | 'book'
  | 'turtle'
  | 'bag'
  | 'flash'
  | 'monster'
  | 'bubble'
  | 'whack'
  | 'fish'
  | 'echo'
  | 'story'
  | 'spell'
  | 'finale'
  | 'number'

withDefaults(
  defineProps<{
    name: UiIconName
    size?: number
  }>(),
  { size: 20 },
)
</script>

<template>
  <svg
    class="ui-icon"
    :style="{ width: `${size}px`, height: `${size}px` }"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <template v-if="name === 'home'">
      <path
        d="M4.2 10.6 12 4.3l7.8 6.3v8.1a1.8 1.8 0 0 1-1.8 1.8H6a1.8 1.8 0 0 1-1.8-1.8v-8.1Z"
        fill="#FFE6B3"
        stroke="#6B4423"
        stroke-width="1.9"
        stroke-linejoin="round"
      />
      <path
        d="M2.8 11.4 12 4l9.2 7.4"
        stroke="#F27D52"
        stroke-width="2.4"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <rect x="9.6" y="13.8" width="4.8" height="6.7" rx="2" fill="#F27D52" stroke="#6B4423" stroke-width="1.6" />
    </template>

    <template v-else-if="name === 'map'">
      <path
        d="M3.5 6.4 9 4.5l6 2 5.5-1.9v13l-5.5 1.9-6-2-5.5 1.9v-13Z"
        fill="#D6F4C8"
        stroke="#4E6F3A"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
      <path d="M9 4.5v13M15 6.5v13" stroke="#75A859" stroke-width="1.6" />
      <circle cx="12" cy="11.2" r="2.1" fill="#FF8455" stroke="#6B4423" stroke-width="1.4" />
    </template>

    <template v-else-if="name === 'lock'">
      <path
        d="M8.2 10.5V8.3a3.8 3.8 0 0 1 7.6 0v2.2"
        stroke="#8C735B"
        stroke-width="2.2"
        stroke-linecap="round"
      />
      <rect
        x="5.5"
        y="10.2"
        width="13"
        height="10.2"
        rx="3.4"
        fill="#FFD873"
        stroke="#9A6824"
        stroke-width="1.8"
      />
      <circle cx="12" cy="14.7" r="1.4" fill="#6B4423" />
      <path d="M12 16.1v1.8" stroke="#6B4423" stroke-width="1.8" stroke-linecap="round" />
    </template>

    <template v-else-if="name === 'play'">
      <path
        d="M7.5 5.4c0-1.1 1.2-1.8 2.2-1.2l9.2 5.6c.9.6.9 1.9 0 2.5l-9.2 5.6c-1 .6-2.2-.1-2.2-1.2V5.4Z"
        fill="currentColor"
      />
    </template>

    <template v-else-if="name === 'back'">
      <path
        d="M14.8 6.2 8.8 12l6 5.8"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </template>

    <template v-else-if="name === 'star'">
      <path
        d="M12 3.1c.6 0 1.2.4 1.5.9l2 4.1 4.5.7c1.2.2 1.7 1.7.8 2.5l-3.3 3.2.8 4.5c.2 1.2-1.1 2.1-2.1 1.6L12 18.5l-4.2 2.1c-1 .5-2.3-.4-2.1-1.6l.8-4.5-3.3-3.2c-.9-.8-.4-2.3.8-2.5l4.5-.7 2-4.1c.3-.5.9-.9 1.5-.9Z"
        fill="currentColor"
      />
    </template>

    <template v-else-if="name === 'book'">
      <path
        d="M4.5 5.8A2.3 2.3 0 0 1 6.8 3.5h11.4a1.3 1.3 0 0 1 1.3 1.3v13.9a1.8 1.8 0 0 1-1.8 1.8H6.8a2.3 2.3 0 0 1-2.3-2.3V5.8Z"
        fill="#E9DDFF"
        stroke="#5E45A6"
        stroke-width="1.8"
      />
      <path d="M8.4 3.5v17" stroke="#8C6DE8" stroke-width="1.7" />
      <path d="M11.3 8.8h5.2M11.3 12.2h4" stroke="#5E45A6" stroke-width="1.7" stroke-linecap="round" />
    </template>

    <template v-else-if="name === 'turtle'">
      <ellipse cx="11.5" cy="14" rx="6.8" ry="4.8" fill="#6FD18A" stroke="#286B43" stroke-width="1.7" />
      <path d="M8.5 10.6c1.8 1.2 4.2 1.2 6 0M11.5 9.2v6.6" stroke="#286B43" stroke-width="1.4" stroke-linecap="round" />
      <circle cx="19" cy="13.2" r="2.6" fill="#9AE6A6" stroke="#286B43" stroke-width="1.6" />
      <circle cx="19.8" cy="12.7" r="0.7" fill="#286B43" />
      <path d="M7 18.2v1.6M15.4 18.2v1.6" stroke="#286B43" stroke-width="2" stroke-linecap="round" />
    </template>

    <template v-else-if="name === 'bag'">
      <path
        d="M8.8 8.2V6.7a3.2 3.2 0 0 1 6.4 0v1.5"
        stroke="#8C5A16"
        stroke-width="2"
        stroke-linecap="round"
      />
      <rect x="5" y="8" width="14" height="12.5" rx="4" fill="#FFE07D" stroke="#8C5A16" stroke-width="1.8" />
      <path
        d="M12 11.4l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3.9-1.8Z"
        fill="#F59E0B"
      />
    </template>

    <template v-else-if="name === 'flash'">
      <rect x="4.5" y="4.5" width="15" height="15" rx="4" fill="#FFF2B8" stroke="#B47614" stroke-width="1.8" />
      <path
        d="M12 8.2l1.1 2.2 2.4.4-1.7 1.7.4 2.4-2.2-1.1-2.2 1.1.4-2.4-1.7-1.7 2.4-.4L12 8.2Z"
        fill="#F59E0B"
      />
    </template>

    <template v-else-if="name === 'monster'">
      <rect x="4.5" y="5" width="15" height="14" rx="6" fill="#A5E8A8" stroke="#2F7A47" stroke-width="1.8" />
      <circle cx="9.2" cy="10.2" r="1.4" fill="#2F3B2F" />
      <circle cx="14.8" cy="10.2" r="1.4" fill="#2F3B2F" />
      <path d="M8.8 14.3c1.6 1.5 4.8 1.5 6.4 0" stroke="#2F7A47" stroke-width="1.9" stroke-linecap="round" />
    </template>

    <template v-else-if="name === 'bubble'">
      <circle cx="10.5" cy="13" r="6" fill="#C7EEFF" stroke="#2984B8" stroke-width="1.8" />
      <circle cx="17.2" cy="7.6" r="3" fill="#E3F7FF" stroke="#2984B8" stroke-width="1.6" />
      <path d="M8.2 10.6a2.8 2.8 0 0 1 2.4-1.4" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" />
    </template>

    <template v-else-if="name === 'whack'">
      <ellipse cx="12" cy="17.8" rx="7.6" ry="2.6" fill="#D5B285" stroke="#7A5329" stroke-width="1.6" />
      <path d="M7.5 16.8v-4.2a4.5 4.5 0 0 1 9 0v4.2" fill="#F0B784" stroke="#7A5329" stroke-width="1.8" />
      <circle cx="10.3" cy="12" r="1" fill="#4A2E14" />
      <circle cx="13.7" cy="12" r="1" fill="#4A2E14" />
    </template>

    <template v-else-if="name === 'fish'">
      <path
        d="M17.2 12c0 3-3.1 5.2-6.8 5.2-2.6 0-4.9-1.2-6.1-3l-1.8 1.6v-7.6l1.8 1.6c1.2-1.8 3.5-3 6.1-3 3.7 0 6.8 2.2 6.8 5.2Z"
        fill="#FFB47D"
        stroke="#A44D18"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
      <circle cx="13.6" cy="11.1" r="1.1" fill="#4A260D" />
    </template>

    <template v-else-if="name === 'echo'">
      <rect x="9" y="4.5" width="6" height="10" rx="3" fill="#D7C4FF" stroke="#5A3FB5" stroke-width="1.8" />
      <path d="M6.4 11.8a5.6 5.6 0 0 0 11.2 0M12 17.4v2.6M9.2 20h5.6" stroke="#5A3FB5" stroke-width="1.8" stroke-linecap="round" />
    </template>

    <template v-else-if="name === 'story'">
      <path
        d="M3.8 6.4c2.4-.9 5.5-.6 8.2 1.2 2.7-1.8 5.8-2.1 8.2-1.2v11.8c-2.4-.8-5.5-.5-8.2 1.1-2.7-1.6-5.8-1.9-8.2-1.1V6.4Z"
        fill="#FFF3D6"
        stroke="#8C5D24"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
      <path d="M12 7.6v11.7" stroke="#C08F4B" stroke-width="1.6" />
    </template>

    <template v-else-if="name === 'spell'">
      <rect x="4" y="6.2" width="7.4" height="11.6" rx="2.5" fill="#FFE0A3" stroke="#9B5E14" stroke-width="1.7" />
      <rect x="12.6" y="6.2" width="7.4" height="11.6" rx="2.5" fill="#C9ECFF" stroke="#246B9C" stroke-width="1.7" />
      <path d="M7.7 10.2v3.6M16.3 10.2v3.6" stroke="#4D3422" stroke-width="1.8" stroke-linecap="round" />
    </template>

    <template v-else-if="name === 'finale'">
      <path
        d="M6.5 6.2h11v4.4a5.5 5.5 0 0 1-11 0V6.2Z"
        fill="#FFE066"
        stroke="#A46B0A"
        stroke-width="1.8"
      />
      <path d="M12 16.1v3.4M8.5 19.5h7" stroke="#A46B0A" stroke-width="2" stroke-linecap="round" />
    </template>

    <template v-else>
      <rect x="4.5" y="4.5" width="15" height="15" rx="4.5" fill="#D4F5E0" stroke="#2E7D50" stroke-width="1.8" />
      <path d="M10.2 10.2h2.2v5.4M10.2 15.6h4.2" stroke="#2E7D50" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
    </template>
  </svg>
</template>

<style scoped>
.ui-icon {
  display: inline-block;
  flex-shrink: 0;
  vertical-align: middle;
}
</style>
