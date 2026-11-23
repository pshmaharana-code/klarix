<script setup>
import { ref, computed, watch } from 'vue'
import {
  Link2,
  LineChart,
  Sparkles,
  Brain,
  FileText,
  ZoomIn,
  Maximize2,
  ScanSearch,
  ArrowRight
} from 'lucide-vue-next'

const props = defineProps({
  activeStage: { type: Number, default: 0 },
  progress: { type: Number, default: 0 },
  ctaRoute: { type: String, default: '/login' }
})

const emit = defineEmits(['select-stage'])

const stages = [
  {
    index: '01',
    key: 'META SYNC',
    routeLabel: 'klarix.app / content',
    headline: 'Your live Instagram catalogue, structured automatically.',
    icon: Link2,
    image: '/landing/screens/stage-01-catalogue.webp',
    alt: 'Klarix Content Catalogue showing synced Instagram Reels and Carousels',
    // Smart default crop trims the sidebar & outer margins so content fills the bezel near 1:1 scale
    focus: { scale: 1.24, x: 56, y: 50 },
    hotspots: [
      {
        id: 'sync-badge',
        x: 50,
        y: 24,
        tag: 'AUTO-AUDIT QUEUE',
        text: 'Every synced Reel & Carousel is tagged and queued for Visual + Metrics AI diagnosis.'
      },
      {
        id: 'sync-filters',
        x: 79,
        y: 14,
        tag: 'META GRAPH INGEST',
        text: 'Read-only OAuth pulls Reels, Carousels, Videos & Images without touching your account.'
      },
      {
        id: 'sync-metrics',
        x: 56,
        y: 84,
        tag: 'PER-POST SNAPSHOTS',
        text: 'Locks reach, likes, comments & watch-time history per asset for cohort tracking.'
      }
    ]
  },
  {
    index: '02',
    key: 'DUAL AI AUDIT',
    routeLabel: 'klarix.app / analytics',
    headline: 'Every post scored against your own empirical baseline.',
    icon: LineChart,
    image: '/landing/screens/stage-02-analytics.webp',
    alt: 'Klarix Account Analytics showing interaction rate trendline against 13.97% baseline',
    focus: { scale: 1.26, x: 56, y: 49 },
    hotspots: [
      {
        id: 'audit-node',
        x: 42.5,
        y: 54,
        tag: 'OUTLIER DETECTION',
        text: 'Acid Volt nodes isolate Reels breaking above baseline—click any square to inspect.'
      },
      {
        id: 'audit-baseline',
        x: 80,
        y: 61,
        tag: '13.97% REAL BASELINE',
        text: 'Benchmarked strictly against your own historical performance—zero generic averages.'
      },
      {
        id: 'audit-velocity',
        x: 41,
        y: 38,
        tag: 'MACRO VELOCITY',
        text: 'Instant directional verdict tracking whether interaction velocity is climbing or slipping.'
      }
    ]
  },
  {
    index: '03',
    key: 'PATTERNS',
    routeLabel: 'klarix.app / patterns',
    headline: 'Repeatable signals isolated. Random luck discarded.',
    icon: Sparkles,
    image: '/landing/screens/stage-03-patterns.webp',
    alt: 'Klarix Verified Signals showing Aesthetic Contrast Anchoring and Existential Curiosity Polarity',
    focus: { scale: 1.34, x: 56.5, y: 37 },
    hotspots: [
      {
        id: 'pat-anchor',
        x: 38,
        y: 43,
        tag: 'AESTHETIC ANCHORING',
        text: 'Contrasts weak tactical decoys against high-contrast framing that actually holds viewers.'
      },
      {
        id: 'pat-signal',
        x: 74,
        y: 43,
        tag: '85% EVIDENCE GATE',
        text: 'Klarix blocks hallucinated tips—only statistically supported patterns pass discovery.'
      },
      {
        id: 'pat-discover',
        x: 84,
        y: 17,
        tag: 'ON-DEMAND SYNTHESIS',
        text: 'Re-run pattern discovery anytime after syncing fresh Reels to catch emerging lifts.'
      }
    ]
  },
  {
    index: '04',
    key: 'BRAND MEMORY',
    routeLabel: 'klarix.app / memory',
    headline: 'Governed rules your AI never forgets next Tuesday.',
    icon: Brain,
    image: '/landing/screens/stage-04-memory.webp',
    alt: 'Klarix Brand Memory constitution showing 3 locked active rules and revoke controls',
    focus: { scale: 1.26, x: 56.5, y: 50 },
    hotspots: [
      {
        id: 'mem-rule',
        x: 48,
        y: 45,
        tag: 'LOCKED CONSTITUTION',
        text: 'Promoted rules persist permanently and steer every future strategy and script.'
      },
      {
        id: 'mem-revoke',
        x: 82,
        y: 36,
        tag: 'HUMAN GOVERNANCE',
        text: 'Approve winning signals or revoke outdated rules in one click—never a black box.'
      },
      {
        id: 'mem-conf',
        x: 45,
        y: 88,
        tag: '95% WEIGHTED VOICE',
        text: 'Each voice and visual guardrail stays anchored to its verified confidence weight.'
      }
    ]
  },
  {
    index: '05',
    key: 'STRATEGY',
    routeLabel: 'klarix.app / strategy',
    headline: 'From proven memory straight to pillars, ideas & scripts.',
    icon: FileText,
    image: '/landing/screens/stage-05-strategy.webp',
    alt: 'Klarix Brand Strategy blueprint showing Core Objective, Content Pillars, and Ideation Board button',
    focus: { scale: 1.26, x: 56.5, y: 49 },
    hotspots: [
      {
        id: 'strat-obj',
        x: 48,
        y: 39,
        tag: 'EVIDENCE POSITIONING',
        text: 'Translates your locked Brand Memory into a sharp algorithmic positioning blueprint.'
      },
      {
        id: 'strat-pillars',
        x: 36,
        y: 74,
        tag: 'PROVEN PILLARS',
        text: 'Repeatable creative angles built directly from your own winning posts.'
      },
      {
        id: 'strat-board',
        x: 73,
        y: 17,
        tag: 'IDEATION & SCRIPTS',
        text: 'Jump straight into draft concepts, replace weak ideas, and refine shot-ready scripts.'
      }
    ]
  }
]

const stageRef = ref(null)
const activeHotspotIdx = ref(0)

// 'focus' = smart edge-to-edge content crop | 'pin' = 1.62x zoom on selected pin | 'full' = 1x full app window
const viewMode = ref('focus')
const loupeEnabled = ref(false)
const pointerInside = ref(false)

const cursorPxX = ref(0)
const cursorPxY = ref(0)
const stageWidth = ref(1200)
const stageHeight = ref(620)

const currentStage = computed(() => stages[props.activeStage] || stages[0])
const activeHotspot = computed(
  () => currentStage.value.hotspots[activeHotspotIdx.value] || currentStage.value.hotspots[0]
)

watch(
  () => props.activeStage,
  () => {
    activeHotspotIdx.value = 0
    if (viewMode.value === 'pin') viewMode.value = 'focus'
  }
)

const activeCamera = computed(() => {
  if (loupeEnabled.value || viewMode.value === 'full') {
    return { scale: 1, x: 50, y: 50 }
  }
  if (viewMode.value === 'pin' && activeHotspot.value) {
    return { scale: 1.62, x: activeHotspot.value.x, y: activeHotspot.value.y }
  }
  return currentStage.value.focus
})

const cameraStyle = computed(() => {
  const { scale, x, y } = activeCamera.value
  const maxShift = 50 * (1 - 1 / scale)
  const tx = Math.max(-maxShift, Math.min(maxShift, 50 - x))
  const ty = Math.max(-maxShift, Math.min(maxShift, 50 - y))

  return {
    transform: `scale(${scale}) translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0)`
  }
})

// Counter-scale pin badges so they stay razor-sharp & consistent size at any camera zoom
const pinInverseScaleStyle = computed(() => ({
  transform: `translate(-50%, -50%) scale(${(1 / activeCamera.value.scale).toFixed(3)})`
}))

function onPinClick(idx) {
  loupeEnabled.value = false
  if (viewMode.value === 'pin' && activeHotspotIdx.value === idx) {
    viewMode.value = 'focus'
  } else {
    activeHotspotIdx.value = idx
    viewMode.value = 'pin'
  }
}

function toggleViewMode(mode) {
  loupeEnabled.value = false
  viewMode.value = mode
}

function toggleLoupe() {
  loupeEnabled.value = !loupeEnabled.value
  if (loupeEnabled.value) {
    viewMode.value = 'full'
  } else {
    viewMode.value = 'focus'
  }
}

function onStageMove(e) {
  const el = stageRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  stageWidth.value = rect.width
  stageHeight.value = rect.height
  pointerInside.value = true
  cursorPxX.value = Math.max(0, Math.min(rect.width, e.clientX - rect.left))
  cursorPxY.value = Math.max(0, Math.min(rect.height, e.clientY - rect.top))
}

function onStageLeave() {
  pointerInside.value = false
}

const loupeStyle = computed(() => {
  const zoom = 2.4
  const size = 210
  const bgX = -(cursorPxX.value * zoom - size / 2)
  const bgY = -(cursorPxY.value * zoom - size / 2)

  return {
    width: `${size}px`,
    height: `${size}px`,
    left: `${cursorPxX.value - size / 2}px`,
    top: `${cursorPxY.value - size / 2}px`,
    backgroundImage: `url('${currentStage.value.image}')`,
    backgroundRepeat: 'no-repeat',
    backgroundSize: `${stageWidth.value * zoom}px ${stageHeight.value * zoom}px`,
    backgroundPosition: `${bgX}px ${bgY}px`
  }
})
</script>

<template>
  <div class="w-full space-y-3">
    <!-- =================================================================
         COMPACT SINGLE-BAND HEADER + PROGRESS (Maximizes Screenshot Height)
         ================================================================= -->
    <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
      <div class="min-w-0">
        <div class="flex items-center gap-3 mb-1">
          <span class="klx-mono-label text-volt">01 / LIVE PRODUCT WALKTHROUGH</span>
          <span class="hidden sm:inline text-obsidian-border">/</span>
          <span class="hidden sm:inline klx-mono-label text-obsidian-muted">
            AGENT {{ currentStage.index }} OF 05 — {{ currentStage.key }}
          </span>
        </div>
        <h2 class="font-display font-bold text-xl sm:text-3xl tracking-[-0.03em] leading-[1.05] text-obsidian-ink truncate">
          {{ currentStage.headline }}
        </h2>
      </div>

      <!-- Compact 5-Step Switcher Rail -->
      <div class="flex flex-wrap items-center gap-1.5 shrink-0">
        <button
          v-for="(stage, idx) in stages"
          :key="stage.key"
          type="button"
          @click="emit('select-stage', idx)"
          class="px-2.5 py-1.5 border rounded-[2px] flex items-center gap-1.5 transition-all duration-150 cursor-pointer backdrop-blur-md"
          :class="
            activeStage === idx
              ? 'bg-volt text-ink border-volt font-bold'
              : 'bg-obsidian/70 border-obsidian-border text-obsidian-muted hover:text-obsidian-ink hover:border-obsidian-muted'
          "
        >
          <component
            :is="stage.icon"
            class="w-3 h-3 shrink-0"
            :stroke-width="2.2"
          />
          <span class="font-mono text-[10px] uppercase tracking-wider whitespace-nowrap">
            {{ stage.index }} {{ stage.key }}
          </span>
        </button>
      </div>
    </div>

    <!-- Thin Mechanical Scroll Progress Rail -->
    <div class="w-full h-[2px] bg-obsidian-border/80 overflow-hidden">
      <div
        class="h-full bg-volt transition-all duration-100"
        :style="{ width: `${Math.max(8, Math.round(progress * 100))}%` }"
      ></div>
    </div>

    <!-- =================================================================
         LARGE, READABLE REAL PRODUCT BEZEL (Exact 1.937:1 Aspect, Near 1:1 Text)
         ================================================================= -->
    <div
      class="mx-auto border border-obsidian-border/90 bg-obsidian rounded-[3px] overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.7)]"
      style="width: min(100%, calc(68vh * 1.937))"
    >
      <!-- Slim Machined Utility Chrome -->
      <div class="px-3.5 py-2 bg-obsidian-surface border-b border-obsidian-border flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2.5">
          <img src="/brand/logo-volt.svg" alt="Klarix" class="w-4 h-4 rounded-[1px]" />
          <span class="font-mono text-[11px] text-obsidian-ink tracking-wider uppercase">
            {{ currentStage.routeLabel }}
          </span>
          <span class="hidden md:inline text-obsidian-border">/</span>
          <span class="hidden md:inline font-mono text-[10px] text-volt uppercase tracking-wider">
            @PIXELPATHFINDER_I
          </span>
        </div>

        <!-- View & Magnification Controls -->
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            @click="toggleViewMode('focus')"
            class="inline-flex items-center gap-1 px-2.5 py-1 border rounded-[2px] font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
            :class="
              !loupeEnabled && viewMode === 'focus'
                ? 'bg-obsidian-ink text-obsidian border-obsidian-ink font-bold'
                : 'bg-obsidian text-obsidian-muted border-obsidian-border hover:text-obsidian-ink'
            "
          >
            <ScanSearch class="w-3 h-3" :stroke-width="2" />
            <span>Focused</span>
          </button>

          <button
            type="button"
            @click="toggleViewMode('full')"
            class="inline-flex items-center gap-1 px-2.5 py-1 border rounded-[2px] font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
            :class="
              !loupeEnabled && viewMode === 'full'
                ? 'bg-obsidian-ink text-obsidian border-obsidian-ink font-bold'
                : 'bg-obsidian text-obsidian-muted border-obsidian-border hover:text-obsidian-ink'
            "
          >
            <Maximize2 class="w-3 h-3" :stroke-width="2" />
            <span>Full Frame</span>
          </button>

          <button
            type="button"
            @click="toggleLoupe"
            class="inline-flex items-center gap-1 px-2.5 py-1 border rounded-[2px] font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
            :class="
              loupeEnabled
                ? 'bg-volt text-ink border-volt font-bold'
                : 'bg-obsidian text-obsidian-muted border-obsidian-border hover:text-obsidian-ink'
            "
          >
            <ZoomIn class="w-3 h-3" :stroke-width="2" />
            <span>{{ loupeEnabled ? 'Loupe ON' : 'Loupe 2.4×' }}</span>
          </button>

          <router-link
            :to="ctaRoute"
            class="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 bg-volt text-ink rounded-[2px] font-mono text-[10px] font-bold uppercase tracking-wider hover:opacity-90 transition-opacity ml-1"
          >
            <span>Try Live</span>
            <ArrowRight class="w-3 h-3" :stroke-width="2.2" />
          </router-link>
        </div>
      </div>

      <!-- Real Klarix V2 Product Canvas (1600:826 Exact Aspect — Zero Coordinate Drift) -->
      <div
        ref="stageRef"
        @pointermove="onStageMove"
        @pointerleave="onStageLeave"
        @click="viewMode === 'pin' ? (viewMode = 'focus') : null"
        class="relative w-full aspect-[1600/826] bg-[#F7F7F5] overflow-hidden select-none"
        :class="loupeEnabled ? 'cursor-none' : viewMode === 'pin' ? 'cursor-zoom-out' : 'cursor-default'"
      >
        <!-- Guided Camera Layer (Image + Locked Numbered Pins Move Together) -->
        <div
          class="klx-camera-layer absolute inset-0 w-full h-full"
          :style="cameraStyle"
        >
          <img
            v-for="(stage, idx) in stages"
            :key="stage.image"
            :src="stage.image"
            :alt="stage.alt"
            class="absolute inset-0 w-full h-full object-fill transition-opacity duration-300 ease-out"
            :class="activeStage === idx ? 'opacity-100 z-[1]' : 'opacity-0 z-0 pointer-events-none'"
          />

          <!-- Clean Numbered Acid Volt Hotspot Markers (Never Obscure Text With Giant Boxes) -->
          <div
            v-if="!loupeEnabled"
            class="absolute inset-0 z-[4] pointer-events-none"
          >
            <button
              v-for="(pin, pIdx) in currentStage.hotspots"
              :key="pin.id"
              type="button"
              @mouseenter="activeHotspotIdx = pIdx"
              @focus="activeHotspotIdx = pIdx"
              @click.stop="onPinClick(pIdx)"
              :aria-label="`${pin.tag} — click to zoom`"
              class="absolute pointer-events-auto cursor-pointer group focus:outline-none"
              :style="[
                { left: `${pin.x}%`, top: `${pin.y}%` },
                pinInverseScaleStyle
              ]"
            >
              <span
                class="relative flex items-center justify-center w-6 h-6 rounded-[2px] border border-ink font-mono text-[10px] font-bold transition-all duration-150"
                :class="
                  activeHotspotIdx === pIdx
                    ? 'bg-volt text-ink shadow-[0_0_0_3px_rgba(2,2,2,0.85)] scale-110'
                    : 'bg-obsidian/90 text-volt border-volt/80 hover:bg-volt hover:text-ink'
                "
              >
                <span
                  v-if="activeHotspotIdx === pIdx"
                  class="absolute inset-0 rounded-[2px] bg-volt/50 animate-ping pointer-events-none"
                ></span>
                <span class="relative">0{{ pIdx + 1 }}</span>
              </span>
            </button>
          </div>
        </div>

        <!-- Precision 2.4x Optical Magnifying Loupe -->
        <div
          v-if="loupeEnabled && pointerInside"
          class="pointer-events-none absolute z-30 rounded-[2px] border-2 border-volt shadow-[0_18px_45px_rgba(0,0,0,0.65)] overflow-hidden"
          :style="loupeStyle"
          aria-hidden="true"
        >
          <div class="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-obsidian/90 text-volt font-mono text-[9px] uppercase tracking-wider">
            2.4× LOUPE
          </div>
        </div>
      </div>

      <!-- Unobstructed Bottom Active Inspector & Zoom Strip -->
      <div class="px-4 py-2.5 bg-obsidian-surface border-t border-obsidian-border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="klx-badge bg-volt text-ink shrink-0">
            0{{ activeHotspotIdx + 1 }} · {{ activeHotspot.tag }}
          </span>
          <p class="text-xs sm:text-sm text-obsidian-ink/95 truncate">
            {{ activeHotspot.text }}
          </p>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <span class="hidden lg:inline font-mono text-[10px] uppercase tracking-wider text-obsidian-muted mr-1">
            {{ viewMode === 'pin' ? 'CLICK SCREEN TO RESET' : 'CLICK PIN TO ZOOM' }}
          </span>

          <button
            v-for="(pin, pIdx) in currentStage.hotspots"
            :key="`btn-${pin.id}`"
            type="button"
            @click="onPinClick(pIdx)"
            class="px-2 py-1 border rounded-[2px] font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
            :class="
              activeHotspotIdx === pIdx
                ? viewMode === 'pin'
                  ? 'border-volt bg-volt text-ink font-bold'
                  : 'border-volt bg-volt/15 text-volt font-bold'
                : 'border-obsidian-border text-obsidian-muted hover:text-obsidian-ink'
            "
          >
            0{{ pIdx + 1 }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.klx-camera-layer {
  transform-origin: 50% 50%;
  transition: transform 480ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}
</style>