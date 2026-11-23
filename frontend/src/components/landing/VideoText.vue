<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'

let clipCounter = 0

const props = defineProps({
  text: { type: String, default: 'PROOF.' },
  src: { type: String, default: '/landing/loop-a.mp4' },
  fontFamily: { type: String, default: '"Bricolage Grotesque", sans-serif' },
  fontWeight: { type: [Number, String], default: 800 },
  letterSpacing: { type: String, default: '-0.045em' }
})

const containerRef = ref(null)
const width = ref(0)
const height = ref(0)
const fontsReady = ref(0)
const clipId = `klx-video-text-clip-${++clipCounter}`

let resizeObserver = null
let cancelled = false

// Auto-fit monumental text width cleanly across mobile and ultrawide screens
const computedFontSize = computed(() => {
  if (!width.value || !height.value) return 140
  const charFactor = Math.max(4.4, props.text.length * 0.72)
  return Math.min((width.value * 0.94) / (charFactor * 0.54), height.value * 0.86)
})

const textStyle = computed(() => ({
  fontFamily: props.fontFamily,
  fontWeight: props.fontWeight,
  fontSize: `${computedFontSize.value}px`,
  letterSpacing: props.letterSpacing
}))

const hasSize = computed(() => width.value > 0 && height.value > 0)

function syncSize() {
  const el = containerRef.value
  if (!el) return
  const nextW = Math.max(0, Math.floor(el.clientWidth))
  const nextH = Math.max(0, Math.floor(el.clientHeight))
  if (nextW !== width.value || nextH !== height.value) {
    width.value = nextW
    height.value = nextH
  }
}

onMounted(() => {
  syncSize()
  resizeObserver = new ResizeObserver(syncSize)
  if (containerRef.value) resizeObserver.observe(containerRef.value)

  if (typeof document !== 'undefined' && document.fonts) {
    document.fonts.ready
      .then(() => {
        if (!cancelled) fontsReady.value += 1
      })
      .catch(() => {})
  }
})

onUnmounted(() => {
  cancelled = true
  if (resizeObserver) resizeObserver.disconnect()
})
</script>

<template>
  <div
    ref="containerRef"
    class="relative w-full h-full overflow-hidden select-none"
    style="contain: paint; isolation: isolate"
  >
    <!-- SVG ClipPath Definition -->
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      class="absolute w-0 h-0 overflow-hidden pointer-events-none"
    >
      <defs>
        <clipPath :id="clipId" clipPathUnits="userSpaceOnUse">
          <text
            :key="fontsReady"
            :x="width / 2"
            :y="height / 2"
            text-anchor="middle"
            dominant-baseline="central"
            :style="textStyle"
          >
            {{ text }}
          </text>
        </clipPath>
      </defs>
    </svg>

    <!-- Live Looping Video Clipped Directly Inside the Typography -->
    <video
      v-if="src && hasSize"
      :src="src"
      autoplay
      muted
      loop
      playsinline
      preload="metadata"
      class="absolute inset-0 w-full h-full object-cover object-center pointer-events-none scale-[1.12]"
      :style="{
        clipPath: `url(#${clipId})`,
        WebkitClipPath: `url(#${clipId})`
      }"
    ></video>

    <!-- Subtle Hairline Typographic Outline so Dark Video Moments Remain Razor-Legible -->
    <svg
      v-if="hasSize"
      :width="width"
      :height="height"
      aria-hidden="true"
      class="absolute inset-0 w-full h-full pointer-events-none"
    >
      <text
        :key="`outline-${fontsReady}`"
        :x="width / 2"
        :y="height / 2"
        text-anchor="middle"
        dominant-baseline="central"
        fill="none"
        stroke="rgba(250, 250, 250, 0.16)"
        stroke-width="1.25"
        :style="textStyle"
      >
        {{ text }}
      </text>
    </svg>

    <!-- Screen-Reader Accessible Text -->
    <span class="sr-only">{{ text }}</span>
  </div>
</template>