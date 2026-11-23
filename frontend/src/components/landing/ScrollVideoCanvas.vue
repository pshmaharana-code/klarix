<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'

const props = defineProps({
  basePath: { type: String, default: '/landing/seq-a' },
  frameCount: { type: Number, default: 78 },
  progress: { type: Number, default: 0 },
  enableParallax: { type: Boolean, default: true }
})

const containerRef = ref(null)
const canvasRef = ref(null)

const frames = new Array(props.frameCount).fill(null)
let ctx = null
let rafId = null
let resizeObserver = null
let isDestroyed = false

// Smooth interpolation state (scroll frame + cursor offset)
const state = {
  targetFrame: 0,
  currentFrame: 0,
  lastDrawnIndex: -1,
  targetPx: 0,
  targetPy: 0,
  px: 0,
  py: 0,
  width: 0,
  height: 0,
  dpr: 1
}

const frameUrl = (index) =>
  `${props.basePath}/frame_${String(index + 1).padStart(4, '0')}.webp`

function getNearestLoadedFrame(targetIdx) {
  const clamped = Math.max(0, Math.min(props.frameCount - 1, targetIdx))
  if (frames[clamped]) return frames[clamped]

  // Search outward for the closest already-decoded frame so scrolling never flickers
  for (let offset = 1; offset < props.frameCount; offset++) {
    if (clamped - offset >= 0 && frames[clamped - offset]) return frames[clamped - offset]
    if (clamped + offset < props.frameCount && frames[clamped + offset]) {
      return frames[clamped + offset]
    }
  }
  return null
}

function drawFrame(force = false) {
  if (!ctx || !state.width || !state.height) return

  const frameIdx = Math.round(state.currentFrame)
  const img = getNearestLoadedFrame(frameIdx)
  if (!img) return

  const movedEnough =
    force ||
    frameIdx !== state.lastDrawnIndex ||
    Math.abs(state.targetPx - state.px) > 0.05 ||
    Math.abs(state.targetPy - state.py) > 0.05

  if (!movedEnough) return

  state.lastDrawnIndex = frameIdx

  const cw = state.width
  const ch = state.height
  const iw = img.naturalWidth || 1280
  const ih = img.naturalHeight || 720

  // 1.07x cover overscan: gives room for cursor pan AND crops out corner watermarks cleanly
  const scale = Math.max(cw / iw, ch / ih) * 1.075
  const dw = iw * scale
  const dh = ih * scale
  const dx = (cw - dw) / 2 + state.px
  const dy = (ch - dh) / 2 + state.py

  ctx.clearRect(0, 0, cw, ch)
  ctx.drawImage(img, dx, dy, dw, dh)
}

function resize() {
  const host = containerRef.value
  const canvas = canvasRef.value
  if (!host || !canvas) return

  const rect = host.getBoundingClientRect()
  state.width = Math.max(1, Math.floor(rect.width))
  state.height = Math.max(1, Math.floor(rect.height))
  state.dpr = Math.min(window.devicePixelRatio || 1, 2)

  canvas.width = Math.floor(state.width * state.dpr)
  canvas.height = Math.floor(state.height * state.dpr)
  ctx = canvas.getContext('2d', { alpha: false })
  if (ctx) {
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
  }
  drawFrame(true)
}

function preloadFrames() {
  // Prioritize keyframes first (every 4th frame), then fill in the rest for instant scrubbing
  const orderedIndices = []
  for (let i = 0; i < props.frameCount; i += 4) orderedIndices.push(i)
  for (let i = 0; i < props.frameCount; i++) {
    if (i % 4 !== 0) orderedIndices.push(i)
  }

  let cursor = 0
  const concurrency = 6

  function loadNext() {
    if (isDestroyed || cursor >= orderedIndices.length) return
    const idx = orderedIndices[cursor++]
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      if (isDestroyed) return
      frames[idx] = img
      if (idx === 0 || Math.abs(idx - Math.round(state.currentFrame)) <= 2) {
        drawFrame(true)
      }
      loadNext()
    }
    img.onerror = () => {
      loadNext()
    }
    img.src = frameUrl(idx)
  }

  for (let w = 0; w < concurrency; w++) {
    loadNext()
  }
}

function onPointerMove(e) {
  if (!props.enableParallax) return
  const nx = e.clientX / Math.max(window.innerWidth, 1) - 0.5
  const ny = e.clientY / Math.max(window.innerHeight, 1) - 0.5
  state.targetPx = nx * -22
  state.targetPy = ny * -14
}

watch(
  () => props.progress,
  (val) => {
    const clamped = Math.max(0, Math.min(1, Number(val) || 0))
    state.targetFrame = clamped * (props.frameCount - 1)
  },
  { immediate: true }
)

onMounted(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  resize()
  preloadFrames()

  resizeObserver = new ResizeObserver(resize)
  if (containerRef.value) resizeObserver.observe(containerRef.value)

  if (!reducedMotion && props.enableParallax) {
    window.addEventListener('pointermove', onPointerMove, { passive: true })
  }

  const loop = () => {
    if (isDestroyed) return
    const ease = reducedMotion ? 1 : 0.16
    state.currentFrame += (state.targetFrame - state.currentFrame) * ease
    state.px += (state.targetPx - state.px) * 0.08
    state.py += (state.targetPy - state.py) * 0.08

    drawFrame(false)
    rafId = requestAnimationFrame(loop)
  }

  rafId = requestAnimationFrame(loop)
})

onUnmounted(() => {
  isDestroyed = true
  if (rafId) cancelAnimationFrame(rafId)
  if (resizeObserver) resizeObserver.disconnect()
  window.removeEventListener('pointermove', onPointerMove)
})
</script>

<template>
  <div
    ref="containerRef"
    class="absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none"
    aria-hidden="true"
  >
    <canvas ref="canvasRef" class="block w-full h-full"></canvas>
  </div>
</template>