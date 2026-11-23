<script setup>
import { ref, computed, watch } from 'vue'
import {
  Link2,
  LineChart,
  Sparkles,
  Brain,
  FileText,
  ZoomIn,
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
    hotspots: [
      {
        id: 'sync-badge',
        x: 50,
        y: 25,
        align: 'right',
        tag: 'AUTO-AUDIT QUEUE',
        text: 'Every synced Reel & Carousel is tagged and queued for Visual + Metrics AI diagnosis.'
      },
      {
        id: 'sync-filters',
        x: 81,
        y: 14,
        align: 'left',
        tag: 'META GRAPH INGEST',
        text: 'Read-only OAuth pulls Reels, Carousels, Videos & Images without touching your account.'
      },
      {
        id: 'sync-metrics',
        x: 56,
        y: 86,
        align: 'top',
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
    hotspots: [
      {
        id: 'audit-node',
        x: 42,
        y: 54,
        align: 'right',
        tag: 'OUTLIER DETECTION',
        text: 'Acid Volt nodes isolate Reels breaking above baseline—click any square to inspect.'
      },
      {
        id: 'audit-baseline',
        x: 80,
        y: 61,
        align: 'left',
        tag: '13.97% REAL BASELINE',
        text: 'Benchmarked strictly against your own historical performance—zero generic averages.'
      },
      {
        id: 'audit-velocity',
        x: 41,
        y: 38,
        align: 'right',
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
    hotspots: [
      {
        id: 'pat-signal',
        x: 68,
        y: 41,
        align: 'left',
        tag: 'NAMED SIGNAL PROOF',
        text: 'Distills top-cohort hooks and framing mechanics into repeatable creative principles.'
      },
      {
        id: 'pat-conf',
        x: 81,
        y: 57,
        align: 'left',
        tag: '85% EVIDENCE GATE',
        text: 'Klarix blocks hallucinated tips—only statistically supported patterns pass discovery.'
      },
      {
        id: 'pat-discover',
        x: 85,
        y: 17,
        align: 'left',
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
    hotspots: [
      {
        id: 'mem-rule',
        x: 31,
        y: 45,
        align: 'right',
        tag: 'LOCKED CONSTITUTION',
        text: 'Promoted rules persist permanently and steer every future strategy and script.'
      },
      {
        id: 'mem-revoke',
        x: 82,
        y: 36,
        align: 'left',
        tag: 'HUMAN GOVERNANCE',
        text: 'Approve winning signals or revoke outdated rules in one click—never a black box.'
      },
      {
        id: 'mem-conf',
        x: 45,
        y: 88,
        align: 'top',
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
    hotspots: [
      {
        id: 'strat-obj',
        x: 36,
        y: 39,
        align: 'right',
        tag: 'EVIDENCE POSITIONING',
        text: 'Translates your locked Brand Memory into a sharp algorithmic positioning blueprint.'
      },
      {
        id: 'strat-pillars',
        x: 36,
        y: 74,
        align: 'top',
        tag: 'PROVEN PILLARS',
        text: 'Repeatable creative angles built directly from your own winning posts.'
      },
      {
        id: 'strat-board',
        x: 73,
        y: 17,
        align: 'left',
        tag: 'IDEATION & SCRIPTS',
        text: 'Jump straight into draft concepts, replace weak ideas, and refine shot-ready scripts.'
      }
    ]
  }
]

const stageRef = ref(null)
const activeHotspotIdx = ref(0)
const loupeEnabled = ref(false)
const pointerInside = ref(false)

// Smooth 3D tilt + optical glare + loupe position state
const tiltX = ref(0)
const tiltY = ref(0)
const cursorPctX = ref(50)
const cursorPctY = ref(50)
const cursorPxX = ref(0)
const cursorPxY = ref(0)
const stageWidth = ref(1000)
const stageHeight = ref(560)

const currentStage = computed(() => stages[props.activeStage] || stages[0])
const activeHotspot = computed(
  () => currentStage.value.hotspots[activeHotspotIdx.value] || currentStage.value.hotspots[0]
)

// Reset active hotspot cleanly to Pin 1 whenever user scrolls to a new agent stage
watch(
  () => props.activeStage,
  () => {
    activeHotspotIdx.value = 0
  }
)

function onStageMove(e) {
  const el = stageRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  stageWidth.value = rect.width
  stageHeight.value = rect.height

  const px = Math.max(0, Math.min(rect.width, e.clientX - rect.left))
  const py = Math.max(0, Math.min(rect.height, e.clientY - rect.top))
  const nx = px / rect.width
  const ny = py / rect.height

  pointerInside.value = true
  cursorPxX.value = px
  cursorPxY.value = py
  cursorPctX.value = nx * 100
  cursorPctY.value = ny * 100

  // Subtle physical bezel tilt (±2.4 deg)
  tiltY.value = (nx - 0.5) * 4.8
  tiltX.value = (0.5 - ny) * 3.8
}

function onStageLeave() {
  pointerInside.value = false
  tiltX.value = 0
  tiltY.value = 0
}

const bezelTransformStyle = computed(() => ({
  transform: `rotateX(${tiltX.value.toFixed(2)}deg) rotateY(${tiltY.value.toFixed(2)}deg)`
}))

const glareStyle = computed(() => ({
  opacity: pointerInside.value ? 1 : 0,
  background: `radial-gradient(circle 340px at ${cursorPctX.value.toFixed(1)}% ${cursorPctY.value.toFixed(1)}%, rgba(255, 255, 255, 0.16), transparent 68%)`
}))

const loupeStyle = computed(() => {
  const zoom = 2.15
  const size = 184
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

function tooltipPositionClass(align) {
  if (align === 'left') return 'right-full mr-3 top-1/2 -translate-y-1/2'
  if (align === 'top') return 'bottom-full mb-3 left-1/2 -translate-x-1/2'
  return 'left-full ml-3 top-1/2 -translate-y-1/2'
}
</script>

<template>
  <div class="w-full space-y-5">
    <!-- =================================================================
         TOP HEADER & FIXED-GAP MECHANICAL PROGRESS READOUT
         ================================================================= -->
    <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
      <div>
        <p class="klx-mono-label text-volt mb-2">01 / Live Product Walkthrough</p>
        <h2 class="font-display font-bold text-2xl sm:text-4xl lg:text-[2.65rem] tracking-[-0.03em] leading-[1.02] text-obsidian-ink">
          {{ currentStage.headline }}
        </h2>
      </div>

      <!-- Fixed Gap Telemetry Counter (Zero Text Collision) -->
      <div class="flex flex-col items-start lg:items-end gap-2 shrink-0 min-w-[260px]">
        <div class="w-full flex items-center justify-between gap-4 klx-mono-label text-obsidian-muted">
          <span class="whitespace-nowrap">AGENT {{ currentStage.index }} / 05</span>
          <span class="text-volt whitespace-nowrap">{{ currentStage.key }}</span>
        </div>
        <div class="w-full h-1 bg-obsidian-border overflow-hidden">
          <div
            class="h-full bg-volt transition-all duration-100"
            :style="{ width: `${Math.max(8, Math.round(progress * 100))}%` }"
          ></div>
        </div>
      </div>
    </div>

    <!-- =================================================================
         5-STEP HORIZONTAL AGENT RAIL (Zero Text Walls, Instant Jump)
         ================================================================= -->
    <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
      <button
        v-for="(stage, idx) in stages"
        :key="stage.key"
        type="button"
        @click="emit('select-stage', idx)"
        class="px-3 py-2.5 border rounded-[2px] flex items-center justify-between gap-2 transition-all duration-200 cursor-pointer backdrop-blur-md text-left"
        :class="
          activeStage === idx
            ? 'bg-obsidian/92 border-volt text-obsidian-ink'
            : 'bg-obsidian/55 border-obsidian-border/80 text-obsidian-muted hover:text-obsidian-ink hover:border-obsidian-muted'
        "
      >
        <span class="flex items-center gap-2 min-w-0">
          <component
            :is="stage.icon"
            class="w-3.5 h-3.5 shrink-0"
            :class="activeStage === idx ? 'text-volt' : 'text-obsidian-muted'"
            :stroke-width="2"
          />
          <span class="font-mono text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider truncate">
            {{ stage.index }} {{ stage.key }}
          </span>
        </span>
        <span
          class="w-1.5 h-1.5 shrink-0"
          :class="activeStage === idx ? 'bg-volt' : 'bg-obsidian-border'"
        ></span>
      </button>
    </div>

    <!-- =================================================================
         3D INTERACTIVE REAL PRODUCT SHOWCASE STAGE (~78% Visual Gravity)
         ================================================================= -->
    <div class="klx-perspective">
      <div
        class="klx-bezel border border-obsidian-border/90 bg-obsidian/92 rounded-[3px] overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.65)]"
        :style="bezelTransformStyle"
      >
        <!-- Slim Machined Browser/App Utility Chrome -->
        <div class="px-4 py-2.5 bg-obsidian-surface border-b border-obsidian-border flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <img src="/brand/logo-volt.svg" alt="Klarix" class="w-4 h-4 rounded-[1px]" />
            <span class="font-mono text-[11px] text-obsidian-ink tracking-wider uppercase">
              {{ currentStage.routeLabel }}
            </span>
            <span class="hidden sm:inline text-obsidian-border">/</span>
            <span class="hidden sm:inline font-mono text-[10px] text-volt uppercase tracking-wider">
              LIVE ACCOUNT · @PIXELPATHFINDER_I
            </span>
          </div>

          <div class="flex items-center gap-2">
            <!-- Optical 2x Loupe Toggle -->
            <button
              type="button"
              @click="loupeEnabled = !loupeEnabled"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 border rounded-[2px] font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
              :class="
                loupeEnabled
                  ? 'bg-volt text-ink border-volt font-bold'
                  : 'bg-obsidian text-obsidian-muted border-obsidian-border hover:text-obsidian-ink'
              "
            >
              <ZoomIn class="w-3 h-3" :stroke-width="2" />
              <span>{{ loupeEnabled ? 'Loupe 2× ON' : 'Inspect 2×' }}</span>
            </button>

            <router-link
              :to="ctaRoute"
              class="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 bg-obsidian border border-obsidian-border hover:border-volt text-obsidian-ink hover:text-volt rounded-[2px] font-mono text-[10px] uppercase tracking-wider transition-colors"
            >
              <span>Try Live</span>
              <ArrowRight class="w-3 h-3" :stroke-width="2" />
            </router-link>
          </div>
        </div>

        <!-- Real Klarix V2 Screenshot Canvas + Interactive X-Ray Hotspots -->
        <div
          ref="stageRef"
          @pointermove="onStageMove"
          @pointerleave="onStageLeave"
          class="relative w-full aspect-[16/9] max-h-[540px] bg-[#F7F7F5] overflow-hidden select-none"
          :class="loupeEnabled ? 'cursor-none' : 'cursor-default'"
        >
          <!-- Cross-Morphing Real Product Screenshots (All 5 mounted for zero flicker on scrub) -->
          <img
            v-for="(stage, idx) in stages"
            :key="stage.image"
            :src="stage.image"
            :alt="stage.alt"
            class="absolute inset-0 w-full h-full object-cover object-top transition-all duration-300 ease-out"
            :class="
              activeStage === idx
                ? 'opacity-100 scale-100 z-[1]'
                : idx < activeStage
                  ? 'opacity-0 scale-[0.985] -translate-y-2 z-0 pointer-events-none'
                  : 'opacity-0 scale-[1.015] translate-y-2 z-0 pointer-events-none'
            "
          />

          <!-- Subtle Optical Glass Glare Sweeping With Cursor -->
          <div
            class="pointer-events-none absolute inset-0 z-[2] transition-opacity duration-200 mix-blend-overlay"
            :style="glareStyle"
            aria-hidden="true"
          ></div>

          <!-- Interactive #CBFF00 X-Ray Signal Hotspots (Hidden while 2x Loupe is actively inspecting) -->
          <div
            v-if="!loupeEnabled"
            class="absolute inset-0 z-[4] pointer-events-none"
          >
            <div
              v-for="(pin, pIdx) in currentStage.hotspots"
              :key="pin.id"
              class="absolute pointer-events-auto"
              :style="{ left: `${pin.x}%`, top: `${pin.y}%` }"
            >
              <div class="relative -translate-x-1/2 -translate-y-1/2">
                <!-- Pulsing Acid Volt Target Ring -->
                <button
                  type="button"
                  @mouseenter="activeHotspotIdx = pIdx"
                  @focus="activeHotspotIdx = pIdx"
                  @click="activeHotspotIdx = pIdx"
                  :aria-label="pin.tag"
                  class="relative w-7 h-7 flex items-center justify-center cursor-pointer group focus:outline-none"
                >
                  <span
                    class="absolute inset-0 rounded-[2px] border border-ink bg-volt/45"
                    :class="activeHotspotIdx === pIdx ? 'animate-ping opacity-75' : 'opacity-40'"
                  ></span>
                  <span
                    class="relative w-3.5 h-3.5 rounded-[1px] border border-ink transition-transform duration-150"
                    :class="
                      activeHotspotIdx === pIdx
                        ? 'bg-volt scale-110 shadow-[0_0_0_3px_rgba(2,2,2,0.85)]'
                        : 'bg-ink group-hover:bg-volt'
                    "
                  ></span>
                </button>

                <!-- Floating Razor-Sharp Annotation Callout (Desktop) -->
                <div
                  v-if="activeHotspotIdx === pIdx"
                  class="hidden md:block absolute z-20 w-64 p-3 bg-obsidian/95 border border-volt rounded-[2px] shadow-[0_14px_34px_rgba(0,0,0,0.55)] backdrop-blur-md pointer-events-none"
                  :class="tooltipPositionClass(pin.align)"
                >
                  <div class="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-volt">
                    <span class="w-1.5 h-1.5 bg-volt"></span>
                    <span>{{ pin.tag }}</span>
                  </div>
                  <p class="mt-1.5 text-xs leading-relaxed text-obsidian-ink/90">
                    {{ pin.text }}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <!-- Precision 2x Optical Magnifying Loupe -->
          <div
            v-if="loupeEnabled && pointerInside"
            class="pointer-events-none absolute z-30 rounded-[2px] border-2 border-volt shadow-[0_18px_45px_rgba(0,0,0,0.65)] overflow-hidden"
            :style="loupeStyle"
            aria-hidden="true"
          >
            <div class="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-obsidian/90 text-volt font-mono text-[9px] uppercase tracking-wider">
              2.1× LOUPE
            </div>
          </div>
        </div>

        <!-- Bottom Interactive Hotspot Selector Strip (Also serves as mobile callout readout) -->
        <div class="px-4 py-3 bg-obsidian-surface border-t border-obsidian-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="klx-badge bg-volt text-ink shrink-0">
              {{ activeHotspot.tag }}
            </span>
            <p class="text-xs text-obsidian-ink/90 truncate">
              {{ activeHotspot.text }}
            </p>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <button
              v-for="(pin, pIdx) in currentStage.hotspots"
              :key="`btn-${pin.id}`"
              type="button"
              @click="activeHotspotIdx = pIdx"
              class="px-2 py-1 border rounded-[2px] font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
              :class="
                activeHotspotIdx === pIdx
                  ? 'border-volt bg-volt/15 text-volt font-bold'
                  : 'border-obsidian-border text-obsidian-muted hover:text-obsidian-ink'
              "
            >
              0{{ pIdx + 1 }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.klx-perspective {
  perspective: 1400px;
}

.klx-bezel {
  transform-style: preserve-3d;
  transition: transform 140ms ease-out;
  will-change: transform;
}
</style>