<template>
  <svg
    class="tj-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <template v-if="name === 'sun'">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
    </template>
    <template v-else-if="name === 'moon'">
      <path d="M20.2 14.5A8.3 8.3 0 0 1 9.5 3.8a8.4 8.4 0 1 0 10.7 10.7Z" />
    </template>
    <template v-else-if="name === 'compass'">
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </template>
    <template v-else-if="name === 'chat'">
      <path d="M20 11.5a7.5 7.5 0 0 1-11.2 6.6L4 19.5l1.5-4.2A7.5 7.5 0 1 1 20 11.5Z" />
      <path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" stroke-width="2.2" />
    </template>
    <template v-else-if="name === 'book'">
      <path d="M4 5.2c2.6-.8 5.3-.6 8 1v13c-2.7-1.6-5.4-1.8-8-1V5.2ZM20 5.2c-2.6-.8-5.3-.6-8 1v13c2.7-1.6 5.4-1.8 8-1V5.2Z" />
    </template>
    <template v-else-if="name === 'shield'">
      <path d="M12 3 5 5.8v5.7c0 4.2 2.8 7.6 7 9.5 4.2-1.9 7-5.3 7-9.5V5.8L12 3Z" />
      <path d="m9 12 2.2 2.2L15.3 10" />
    </template>
    <template v-else-if="name === 'spark'">
      <path d="M12 2.8 13.9 9l6.1 2-6.1 2L12 19.2 10.1 13 4 11l6.1-2L12 2.8Z" />
      <path d="M19 17.5v2M18 18.5h2" />
    </template>
    <template v-else-if="name === 'arrow'">
      <path d="M5 12h13M13 6.5 18.5 12 13 17.5" />
    </template>
    <template v-else-if="name === 'check'">
      <path d="m5 12.5 4.4 4.4L19 6.8" />
    </template>
    <template v-else-if="name === 'clock'">
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.4V12l3.2 1.9" />
    </template>
    <template v-else-if="name === 'lock'">
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.4" />
      <path d="M8.3 10.5V8a3.7 3.7 0 0 1 7.4 0v2.5M12 14.2v2.2" />
    </template>
    <template v-else-if="name === 'layers'">
      <path d="m12 3 8.5 4.7L12 12.4 3.5 7.7 12 3Z" />
      <path d="m4 12 8 4.5 8-4.5M4 16.2l8 4.5 8-4.5" />
    </template>
    <template v-else-if="name === 'chart'">
      <path d="M4 19V5M4 19h16" />
      <path d="M8 15v-3M12 15V8M16 15v-5" stroke-width="2" />
    </template>
    <template v-else-if="name === 'mountain'">
      <path d="m3 18.5 6-10 4 6 2-3 6 7H3Z" />
      <path d="m8 10.5 1.6 1.2L11 10" />
    </template>
    <template v-else-if="name === 'leaf'">
      <path d="M19.5 4.5c-7.5.4-12 2.9-12 8.2 0 2.6 2 4.8 4.7 4.8 5.7 0 7.3-5.3 7.3-13Z" />
      <path d="M5 20c2.5-4 5.2-6.6 9.5-8.8" />
    </template>
    <template v-else-if="name === 'flame'">
      <path d="M12.3 3.2c.4 3.1-2.3 4.4-2.3 7.2 0 1.4 1 2.4 2.2 2.4 1.4 0 2.2-1.1 2.2-2.4 0-.8-.2-1.5-.5-2.1 2.7 1.5 4.4 4 4.4 6.4 0 3-2.5 5.3-6.1 5.3s-6.2-2.3-6.2-5.5c0-4.5 5.2-6.7 6.3-11.3Z" />
    </template>
    <template v-else-if="name === 'orbit'">
      <circle cx="12" cy="12" r="2.2" />
      <ellipse cx="12" cy="12" rx="9.2" ry="4.2" />
      <ellipse cx="12" cy="12" rx="9.2" ry="4.2" transform="rotate(60 12 12)" />
    </template>
    <template v-else-if="name === 'scale'">
      <path d="M12 4v16M7 20h10M5 7h14M8 7l-3 6h6L8 7ZM16 7l-3 6h6l-3-6Z" />
    </template>
    <template v-else-if="name === 'heart'">
      <path d="M12 20s-7.5-4.4-7.5-9.6A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 7.5 3C19.5 15.6 12 20 12 20Z" />
    </template>
    <template v-else-if="name === 'pen'">
      <path d="m15.5 4.5 4 4L8.5 19.5 4 20l.5-4.5 11-11Z" />
      <path d="m13.5 6.5 4 4" />
    </template>
    <template v-else-if="name === 'search'">
      <circle cx="10.8" cy="10.8" r="6.5" />
      <path d="m16 16 4.2 4.2" />
    </template>
    <template v-else-if="name === 'chevron'">
      <path d="m7 10 5 5 5-5" />
    </template>
    <template v-else-if="name === 'menu'">
      <path d="M4 7h16M4 12h16M4 17h10" />
    </template>
    <template v-else-if="name === 'close'">
      <path d="m6 6 12 12M18 6 6 18" />
    </template>
    <template v-else-if="name === 'user'">
      <circle cx="12" cy="8" r="4" />
      <path d="M4.8 20c.7-4 3.4-6 7.2-6s6.5 2 7.2 6" />
    </template>
    <template v-else-if="name === 'seed'">
      <path d="M12 21V10M12 14c-3.8 0-6-2.1-6.4-5.5 3.7-.4 6.4 1.4 6.4 5.5ZM12 11.4c3.2 0 5.4-1.8 5.8-4.9-3.3-.4-5.8 1.2-5.8 4.9Z" />
    </template>
    <template v-else>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8v8M8 12h8" />
    </template>
  </svg>
</template>

<script setup lang="ts">
export type AugurIconName =
  | 'sun' | 'moon' | 'compass' | 'chat' | 'book' | 'shield' | 'spark' | 'arrow'
  | 'check' | 'clock' | 'lock' | 'layers' | 'chart' | 'mountain' | 'leaf'
  | 'flame' | 'orbit' | 'scale' | 'heart' | 'pen' | 'search' | 'user' | 'seed'
  | 'chevron' | 'menu' | 'close'

withDefaults(defineProps<{ name?: AugurIconName }>(), { name: 'spark' })
</script>

<style scoped>
.tj-icon {
  display: inline-block;
  width: 1em;
  height: 1em;
  flex: none;
  vertical-align: -0.14em;
}
</style>