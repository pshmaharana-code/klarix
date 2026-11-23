<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import {
  ArrowRight,
  ArrowDown,
  Check,
  Copy,
  X,
  Menu,
  Eye,
  BarChart3,
  Sparkles,
  Brain,
  FileText,
  AlertTriangle,
  ShieldCheck,
  Link2,
  RotateCcw
} from 'lucide-vue-next'

import ScrollVideoCanvas from '../components/landing/ScrollVideoCanvas.vue'
import VideoText from '../components/landing/VideoText.vue'
import VectorWordmarkCanvas from '../components/landing/VectorWordmarkCanvas.vue'
import OutcomeRevealStrip from '../components/landing/OutcomeRevealStrip.vue'
import HeroAgentPlayground from '../components/landing/HeroAgentPlayground.vue'

gsap.registerPlugin(ScrollTrigger)

const router = useRouter()
const authStore = useAuthStore()

// ─── Navigation & Surface Theme State ───
const navIsDaylight = ref(false)
const navScrolled = ref(false)
const mobileMenuOpen = ref(false)

const primaryCtaLabel = computed(() =>
  authStore.isAuthenticated ? 'Open Workspace' : 'Start Free'
)
const primaryCtaRoute = computed(() =>
  authStore.isAuthenticated ? '/dashboard' : '/login'
)

// ─── Section Refs ───
const heroSectionRef = ref(null)
const pipelineWrapperRef = ref(null)
const daylightZoneRef = ref(null)
const footerSectionRef = ref(null)

// ─── 5-Agent Scroll-Scrubbed Pipeline State ───
const activeStage = ref(0)
const pipelineProgress = ref(0)

const demoRuleLocked = ref(true)
const demoScriptVersion = ref(1)

const pipelineStages = [
  {
    index: '01',
    key: 'META SYNC',
    agent: 'INGESTION ENGINE',
    icon: Link2,
    title: 'Connect Instagram via Meta Graph.',
    description:
      'One read-only OAuth handshake pulls your Reels, carousels, reach, saves, shares, and watch-time into a structured catalogue.'
  },
  {
    index: '02',
    key: 'DUAL AI AUDIT',
    agent: 'VISUAL + METRICS AGENTS',
    icon: Eye,
    title: 'Two specialized agents dissect every post.',
    description:
      'Visual AI reads hook timing, pacing, and framing while Metrics AI benchmarks saves, shares, and skip-rate against your historical baseline.'
  },
  {
    index: '03',
    key: 'PATTERN SYNTHESIS',
    agent: 'COHORT ENGINE',
    icon: Sparkles,
    title: 'Cluster repeatable proof, discard luck.',
    description:
      'Klarix compares your top-performing cohort against your baseline—publishing only statistical signals backed by linked post evidence.'
  },
  {
    index: '04',
    key: 'BRAND MEMORY',
    agent: 'CONSTITUTION GOVERNANCE',
    icon: Brain,
    title: 'Approve or revoke rules permanently.',
    description:
      'Promote verified patterns into your Brand Constitution so Klarix remembers your voice, visual mechanics, and anti-patterns forever.'
  },
  {
    index: '05',
    key: 'STRATEGY & SCRIPT',
    agent: 'PRODUCTION ENGINE',
    icon: FileText,
    title: 'Position, script, and refine in seconds.',
    description:
      'Generate strategy pillars, accept or replace draft ideas, and iterate shot-ready scripts with direct feedback before filming.'
  }
]

// ─── Real Monochrome Proof Posts ───
const proofPosts = [
  {
    id: 'POST_014',
    image: '/landing/post-proof-01.webp',
    format: 'REEL',
    duration: '0:42',
    title: 'Direct-to-camera cold open under 2.5s',
    reach: '48.2K',
    rate: '8.9%',
    delta: '+41.2%',
    isWinner: true
  },
  {
    id: 'POST_019',
    image: '/landing/post-proof-02.webp',
    format: 'REEL',
    duration: '0:31',
    title: 'High-contrast directional framing anchor',
    reach: '34.6K',
    rate: '7.4%',
    delta: '+28.6%',
    isWinner: true
  },
  {
    id: 'POST_023',
    image: '/landing/post-proof-03.webp',
    format: 'CAROUSEL',
    duration: '7 SLIDES',
    title: 'Static summary without opening tension',
    reach: '11.4K',
    rate: '3.1%',
    delta: '-12.4%',
    isWinner: false
  }
]

// ─── Interactive Daylight Workspace Preview Tabs ───
const activeWorkspaceTab = ref('patterns')
const copiedScript = ref(false)

const workspaceTabs = [
  { id: 'patterns', code: '01', label: 'Patterns' },
  { id: 'memory', code: '02', label: 'Brand Memory' },
  { id: 'script', code: '03', label: 'Production Script' }
]

const memoryRules = [
  {
    domain: 'HOOK',
    rule: 'Open directly with a concrete result or contrarian tension within the first 2.5 seconds—zero throat-clearing intros.',
    evidence: 'Verified across 14 Reels',
    confidence: 92
  },
  {
    domain: 'VISUAL',
    rule: 'Anchor talking-head authority frames in high-contrast directional light with tight eye-level framing.',
    evidence: 'Verified across 9 Reels',
    confidence: 88
  },
  {
    domain: 'VOICE',
    rule: 'Write in crisp peer-level candor; eliminate hype adjectives, exclamation chains, and generic agency filler.',
    evidence: 'Brand Constitution Locked',
    confidence: 96
  },
  {
    domain: 'AVOID',
    rule: 'Deprioritize multi-slide static summaries without an explicit opening hook—consistently -12% below baseline saves.',
    evidence: 'Verified across 11 Posts',
    confidence: 84
  }
]

const sampleScriptMarkdown = `# Production Script — Why Your Best Hook Still Lost 60% of Viewers

**Format:** Direct-to-Camera Reel | **Est. Duration:** 42s | **Voice Check:** MATCHED

## 01 / HOOK (0:00 – 0:03)
"Your last Reel didn't flop because of the algorithm. You spent four seconds saying hello."

## 02 / OPENING (0:03 – 0:11)
Pull straight into the retention drop curve from your own last 14 posts—contrast the 2.5s cold open against the slow intro.

## 03 / BODY (0:11 – 0:34)
1. Show the side-by-side baseline comparison (+41.2% interaction lift on cold opens).
2. Break down the exact 1-sentence visual + verbal tension formula locked in Brand Memory.
3. Give the viewer the exact 3-word edit check before exporting.

## 04 / CTA (0:34 – 0:42)
"Audit your last five intros before you film tomorrow—comment 'BASELINE' if you want the exact checklist."

## VISUAL DIRECTION
Tight eye-level medium shot, single directional side key light, clean studio backdrop. Cut immediately on the first breath with zero intro fade.`

async function copySampleScript() {
  try {
    await navigator.clipboard.writeText(sampleScriptMarkdown)
    copiedScript.value = true
    setTimeout(() => {
      copiedScript.value = false
    }, 2200)
  } catch {
    copiedScript.value = false
  }
}

// ─── Cost of Posting Blind ───
const riskBlocks = [
  {
    code: 'RISK 01 // WITHOUT KLARIX',
    title: 'You burn 10+ hours every week filming on intuition.',
    stat: '68%',
    statCaption: 'of creator Reels repeat the exact same 3-second drop-off mistake',
    points: [
      'You blame the Instagram algorithm instead of seeing which exact visual or pacing mechanic killed retention.',
      'Every Tuesday you open a blank AI prompt and waste 20 minutes re-explaining your brand voice from scratch.',
      'When a post unexpectedly spikes, you have zero statistical proof of why—so you can never replicate it on demand.'
    ]
  },
  {
    code: 'RISK 02 // LEAVING HALFWAY',
    title: 'Stopping early breaks the compounding memory loop.',
    stat: '3.2x',
    statCaption: 'faster pattern precision after 3+ consecutive sync and approval cycles',
    points: [
      'Brand Memory is not a static prompt—every synced Reel and approved rule sharpens the next strategy cycle.',
      'Abandoning governance halfway resets your positioning back to generic baseline templates while proof-backed peers compound.',
      'Your past catalogue already paid the price of experimentation. Walking away leaves your highest-leverage data unused.'
    ]
  }
]

// ─── Proof vs. Guesswork Matrix ───
const comparisonRows = [
  {
    dimension: 'Data Source',
    generic: 'Blank prompt box & generic trends',
    klarix: 'Your live Meta Graph post & metric history'
  },
  {
    dimension: 'AI Analysis',
    generic: 'Single chatbot guessing from text only',
    klarix: 'Dedicated Visual Agent + Metrics Agent on every Reel'
  },
  {
    dimension: 'Memory',
    generic: 'Forgets your brand voice every session',
    klarix: 'Governed Brand Memory locked from real proof'
  },
  {
    dimension: 'Governance',
    generic: 'Black-box advice with zero citations',
    klarix: 'You approve or revoke every rule with post evidence'
  },
  {
    dimension: 'Execution',
    generic: 'Robotic copy you rewrite from scratch',
    klarix: 'Strategy pillars, replaceable ideas & revisable scripts'
  }
]

// ─── Motion & Pure Optical White Cursor Light Handles ───
let lenisInstance = null
let gsapTickerFn = null
let gsapCtx = null
let beamRafId = null
let cleanupBeam = null
let fallbackScrollHandler = null

function scrollToSection(selector) {
  mobileMenuOpen.value = false
  const target = document.querySelector(selector)
  if (!target) return
  if (lenisInstance) {
    lenisInstance.scrollTo(target, { offset: -64, duration: 1.1 })
  } else {
    target.scrollIntoView({ behavior: 'smooth' })
  }
}

function goToPrimary() {
  mobileMenuOpen.value = false
  router.push(primaryCtaRoute.value)
}

function selectStage(idx) {
  activeStage.value = idx
  pipelineProgress.value = idx / (pipelineStages.length - 1)
}

function initClarityBeam() {
  const section = heroSectionRef.value
  if (!section) return () => {}

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const pointer = {
    tx: 0.5,
    ty: 0.34,
    cx: 0.5,
    cy: 0.34,
    active: false,
    lastMove: 0
  }

  function applyOpticalVars(width, height) {
    const originX = width * 0.5
    const originY = -height * 0.14
    const targetX = pointer.cx * width
    const targetY = pointer.cy * height

    const cssDeg = (Math.atan2(targetY - originY, targetX - originX) * 180) / Math.PI + 90
    const coneHalfWidth = width < 768 ? 28 : 22

    section.style.setProperty('--mx', `${targetX.toFixed(1)}px`)
    section.style.setProperty('--my', `${targetY.toFixed(1)}px`)
    section.style.setProperty('--beam-from', `${(cssDeg - coneHalfWidth).toFixed(2)}deg`)
  }

  function onPointerMove(e) {
    const rect = section.getBoundingClientRect()
    pointer.tx = Math.max(0.04, Math.min(0.96, (e.clientX - rect.left) / rect.width))
    pointer.ty = Math.max(0.06, Math.min(0.94, (e.clientY - rect.top) / rect.height))
    pointer.active = true
    pointer.lastMove = performance.now()
  }

  function onPointerLeave() {
    pointer.active = false
  }

  section.addEventListener('pointermove', onPointerMove, { passive: true })
  section.addEventListener('pointerleave', onPointerLeave, { passive: true })

  const initRect = section.getBoundingClientRect()
  applyOpticalVars(initRect.width || window.innerWidth, initRect.height || window.innerHeight)

  function tick(now) {
    const rect = section.getBoundingClientRect()
    const width = rect.width || window.innerWidth
    const height = rect.height || window.innerHeight

    const idleFor = now - pointer.lastMove
    if (!reducedMotion && (!pointer.active || idleFor > 4200)) {
      const t = now * 0.0004
      pointer.tx = 0.5 + Math.cos(t) * 0.26
      pointer.ty = 0.34 + Math.sin(t * 1.2) * 0.1
    }

    const ease = reducedMotion ? 1 : 0.085
    pointer.cx += (pointer.tx - pointer.cx) * ease
    pointer.cy += (pointer.ty - pointer.cy) * ease

    applyOpticalVars(width, height)

    if (!reducedMotion) {
      beamRafId = requestAnimationFrame(tick)
    }
  }

  if (!reducedMotion) {
    beamRafId = requestAnimationFrame(tick)
  }

  return () => {
    if (beamRafId) cancelAnimationFrame(beamRafId)
    section.removeEventListener('pointermove', onPointerMove)
    section.removeEventListener('pointerleave', onPointerLeave)
  }
}

onMounted(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  cleanupBeam = initClarityBeam()

  if (!reducedMotion) {
    lenisInstance = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true
    })

    lenisInstance.on('scroll', () => {
      ScrollTrigger.update()
      navScrolled.value = window.scrollY > 24
    })

    gsapTickerFn = (time) => {
      lenisInstance?.raf(time * 1000)
    }
    gsap.ticker.add(gsapTickerFn)
    gsap.ticker.lagSmoothing(0)
  } else {
    fallbackScrollHandler = () => {
      navScrolled.value = window.scrollY > 24
    }
    window.addEventListener('scroll', fallbackScrollHandler, { passive: true })
  }

  gsapCtx = gsap.context(() => {
    if (daylightZoneRef.value) {
      ScrollTrigger.create({
        trigger: daylightZoneRef.value,
        start: 'top 64px',
        end: 'bottom 64px',
        onEnter: () => (navIsDaylight.value = true),
        onLeave: () => (navIsDaylight.value = false),
        onEnterBack: () => (navIsDaylight.value = true),
        onLeaveBack: () => (navIsDaylight.value = false)
      })
    }

    const mm = gsap.matchMedia()

    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      if (!pipelineWrapperRef.value) return

      ScrollTrigger.create({
        trigger: pipelineWrapperRef.value,
        start: 'top top',
        end: '+=320%',
        pin: true,
        scrub: 0.45,
        anticipatePin: 1,
        onUpdate: (self) => {
          pipelineProgress.value = self.progress
          const nextIdx = Math.min(
            pipelineStages.length - 1,
            Math.floor(self.progress * pipelineStages.length)
          )
          activeStage.value = nextIdx
        }
      })
    })

    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      if (!pipelineWrapperRef.value) return

      ScrollTrigger.create({
        trigger: pipelineWrapperRef.value,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          pipelineProgress.value = self.progress
        }
      })
    })
  })
})

onUnmounted(() => {
  if (cleanupBeam) cleanupBeam()
  if (fallbackScrollHandler) window.removeEventListener('scroll', fallbackScrollHandler)
  if (gsapCtx) gsapCtx.revert()
  if (gsapTickerFn) gsap.ticker.remove(gsapTickerFn)
  if (lenisInstance) {
    lenisInstance.destroy()
    lenisInstance = null
  }
})
</script>

<template>
  <div class="min-h-screen bg-obsidian text-obsidian-ink selection:bg-volt selection:text-ink">
    <!-- ===================================================================
         FIXED ARCHITECTURAL NAV BAR (Obsidian <-> Daylight adaptive)
         =================================================================== -->
    <header
      class="fixed top-0 left-0 right-0 z-50 h-16 transition-colors duration-200 border-b"
      :class="[
        navIsDaylight
          ? 'bg-surface/92 text-ink border-border-hairline backdrop-blur-md'
          : navScrolled
            ? 'bg-obsidian/90 text-obsidian-ink border-obsidian-border backdrop-blur-md'
            : 'bg-transparent text-obsidian-ink border-transparent'
      ]"
    >
      <div class="max-w-7xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between">
        <a
          href="#top"
          @click.prevent="scrollToSection('#top')"
          class="flex items-center gap-3 group"
        >
          <img
            src="/brand/logo-volt.svg"
            alt="Klarix"
            class="w-7 h-7 rounded-[2px] border"
            :class="navIsDaylight ? 'border-ink' : 'border-volt'"
          />
          <span class="font-display font-extrabold text-xl tracking-tight leading-none">
            KLARIX
          </span>
          <span
            class="hidden md:inline-block h-4 w-px"
            :class="navIsDaylight ? 'bg-border-hairline' : 'bg-obsidian-border'"
          ></span>
          <span
            class="hidden md:inline-block klx-mono-label"
            :class="navIsDaylight ? 'text-ink-muted' : 'text-obsidian-muted'"
          >
            Instagram Content Intelligence
          </span>
        </a>

        <nav class="hidden md:flex items-center gap-8 text-sm font-medium">
          <button
            type="button"
            @click="scrollToSection('#pipeline')"
            class="cursor-pointer transition-colors"
            :class="
              navIsDaylight
                ? 'text-ink-secondary hover:text-ink'
                : 'text-obsidian-muted hover:text-obsidian-ink'
            "
          >
            5-Agent Engine
          </button>
          <button
            type="button"
            @click="scrollToSection('#workspace')"
            class="cursor-pointer transition-colors"
            :class="
              navIsDaylight
                ? 'text-ink-secondary hover:text-ink'
                : 'text-obsidian-muted hover:text-obsidian-ink'
            "
          >
            Workspace
          </button>
          <button
            type="button"
            @click="scrollToSection('#why-klarix')"
            class="cursor-pointer transition-colors"
            :class="
              navIsDaylight
                ? 'text-ink-secondary hover:text-ink'
                : 'text-obsidian-muted hover:text-obsidian-ink'
            "
          >
            Why Klarix
          </button>
        </nav>

        <div class="hidden md:flex items-center gap-5">
          <router-link
            v-if="!authStore.isAuthenticated"
            to="/login"
            class="text-sm font-medium transition-colors"
            :class="
              navIsDaylight
                ? 'text-ink-secondary hover:text-ink'
                : 'text-obsidian-muted hover:text-obsidian-ink'
            "
          >
            Sign In
          </router-link>

          <button
            type="button"
            @click="goToPrimary"
            class="klx-btn-volt px-4 py-2 text-xs uppercase tracking-wider font-mono"
            :class="!navIsDaylight ? '!shadow-none !border-volt' : ''"
          >
            <span>{{ primaryCtaLabel }}</span>
            <ArrowRight class="w-3.5 h-3.5" :stroke-width="2" />
          </button>
        </div>

        <button
          type="button"
          @click="mobileMenuOpen = !mobileMenuOpen"
          class="md:hidden p-2 border rounded-[2px]"
          :class="
            navIsDaylight
              ? 'border-border-hairline text-ink'
              : 'border-obsidian-border text-obsidian-ink'
          "
          aria-label="Toggle menu"
        >
          <X v-if="mobileMenuOpen" class="w-5 h-5" :stroke-width="1.75" />
          <Menu v-else class="w-5 h-5" :stroke-width="1.75" />
        </button>
      </div>

      <!-- Mobile Drawer -->
      <div
        v-if="mobileMenuOpen"
        class="md:hidden border-b px-5 py-6 space-y-4"
        :class="
          navIsDaylight
            ? 'bg-surface text-ink border-border-hairline'
            : 'bg-obsidian text-obsidian-ink border-obsidian-border'
        "
      >
        <div class="flex flex-col gap-3 text-sm font-medium">
          <button type="button" @click="scrollToSection('#pipeline')" class="text-left py-1">
            5-Agent Engine
          </button>
          <button type="button" @click="scrollToSection('#workspace')" class="text-left py-1">
            Workspace
          </button>
          <button type="button" @click="scrollToSection('#why-klarix')" class="text-left py-1">
            Why Klarix
          </button>
        </div>
        <div class="pt-4 border-t border-current/15 flex flex-col gap-3">
          <router-link
            v-if="!authStore.isAuthenticated"
            to="/login"
            @click="mobileMenuOpen = false"
            class="text-sm font-medium py-1"
          >
            Sign In
          </router-link>
          <button
            type="button"
            @click="goToPrimary"
            class="klx-btn-volt w-full py-3 text-xs uppercase tracking-wider font-mono !shadow-none"
          >
            <span>{{ primaryCtaLabel }}</span>
            <ArrowRight class="w-3.5 h-3.5" :stroke-width="2" />
          </button>
        </div>
      </div>
    </header>

    <!-- ===================================================================
         01. PATH A INTERACTIVE HERO
         Pure Optical White Cursor Light + KLARIX Vector Rig + Obsidian Agent Playground
         =================================================================== -->
    <section
      id="top"
      ref="heroSectionRef"
      class="theme-obsidian relative min-h-screen flex flex-col justify-between overflow-hidden pt-20 pb-7 border-b border-obsidian-border"
    >
      <!-- Pure Optical White / Silver Cursor Light Stage (Zero Murky Green Fog) -->
      <div
        class="absolute inset-0 pointer-events-none select-none overflow-hidden z-0"
        aria-hidden="true"
      >
        <div class="hero-surface-grid hero-lit-reveal absolute inset-0"></div>
        <div class="hero-light-cone absolute inset-0"></div>
        <div class="hero-light-pool absolute inset-0"></div>
        <div class="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-obsidian to-transparent"></div>
      </div>

      <!-- Center Visual Storytelling Stack -->
      <div class="relative z-10 max-w-7xl w-full mx-auto px-5 sm:px-8 my-auto space-y-4">
        <!-- Interactive WebGL KLARIX Vector Rig -->
        <div class="w-full h-[145px] sm:h-[185px] lg:h-[215px]">
          <VectorWordmarkCanvas
            text="KLARIX"
            background="transparent"
            :track-window="true"
          />
        </div>

        <!-- Playable Obsidian Agent + 3 Interactive Instagram Reels -->
        <HeroAgentPlayground />
      </div>

      <!-- Compact Bottom Headline + Conversion Row -->
      <div class="relative z-10 max-w-7xl w-full mx-auto px-5 sm:px-8 pt-6 space-y-5">
        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <h1
            class="font-display font-extrabold text-obsidian-ink tracking-[-0.035em] leading-[1.02] text-2xl sm:text-4xl max-w-2xl"
          >
            Build your next post on your own
            <span class="text-volt">proof.</span>
          </h1>

          <div class="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              @click="goToPrimary"
              class="klx-btn-volt px-6 py-3 text-sm font-semibold"
            >
              <span>{{ authStore.isAuthenticated ? 'Open Workspace' : 'Connect Instagram' }}</span>
              <ArrowRight class="w-4 h-4" :stroke-width="2" />
            </button>

            <button
              type="button"
              @click="scrollToSection('#pipeline')"
              class="klx-btn-outline px-5 py-3 text-sm text-obsidian-ink border-obsidian-border bg-obsidian/55 backdrop-blur-sm hover:border-obsidian-ink"
            >
              <span>Explore 5-Agent Engine</span>
              <ArrowDown class="w-4 h-4" :stroke-width="1.75" />
            </button>
          </div>
        </div>

        <div class="pt-4 border-t border-obsidian-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 klx-mono-label text-obsidian-muted">
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span>01 Meta Sync</span>
            <span class="text-obsidian-border">/</span>
            <span>02 Visual + Metrics AI</span>
            <span class="text-obsidian-border">/</span>
            <span>03 Pattern Proof</span>
            <span class="text-obsidian-border">/</span>
            <span>04 Brand Memory</span>
            <span class="text-obsidian-border">/</span>
            <span>05 Scripts</span>
          </div>
          <div class="text-obsidian-ink">Clarity that remembers.</div>
        </div>
      </div>
    </section>

    <!-- ===================================================================
         02. SCROLL-SCRUBBED 5-AGENT ENGINE (78-FRAME VEO BACKGROUND SEQUENCE)
         =================================================================== -->
    <section
      id="pipeline"
      ref="pipelineWrapperRef"
      class="theme-obsidian relative min-h-screen flex items-center py-20 lg:py-0 overflow-hidden border-b border-obsidian-border"
    >
      <ScrollVideoCanvas
        base-path="/landing/seq-a"
        :frame-count="78"
        :progress="pipelineProgress"
        :enable-parallax="true"
      />

      <div
        class="absolute inset-0 bg-gradient-to-r from-obsidian/92 via-obsidian/74 to-obsidian/58 pointer-events-none z-[1]"
        aria-hidden="true"
      ></div>
      <div
        class="absolute inset-0 bg-gradient-to-b from-obsidian/70 via-transparent to-obsidian/80 pointer-events-none z-[1]"
        aria-hidden="true"
      ></div>

      <div class="relative z-10 max-w-7xl w-full mx-auto px-5 sm:px-8">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 lg:mb-10">
          <div>
            <p class="klx-mono-label text-volt mb-2.5">01 / The 5-Agent Architecture</p>
            <h2 class="font-display font-bold text-3xl sm:text-5xl tracking-[-0.03em] leading-[1.02]">
              How Klarix turns your feed into certainty.
            </h2>
          </div>

          <div class="flex flex-col items-start md:items-end gap-2 min-w-[240px]">
            <div class="w-full flex items-center justify-between klx-mono-label text-obsidian-muted">
              <span>AGENT {{ pipelineStages[activeStage].index }} / 05</span>
              <span class="text-volt">{{ pipelineStages[activeStage].key }}</span>
            </div>
            <div class="w-full h-1 bg-obsidian-border overflow-hidden">
              <div
                class="h-full bg-volt transition-all duration-100"
                :style="{ width: `${Math.max(6, Math.round(pipelineProgress * 100))}%` }"
              ></div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div class="lg:col-span-5 space-y-2.5">
            <button
              v-for="(stage, idx) in pipelineStages"
              :key="stage.key"
              type="button"
              @click="selectStage(idx)"
              class="w-full text-left px-4 py-3.5 border rounded-[2px] transition-all duration-200 cursor-pointer backdrop-blur-md"
              :class="
                activeStage === idx
                  ? 'bg-obsidian/90 border-volt'
                  : 'bg-obsidian/55 border-obsidian-border/80 opacity-65 hover:opacity-95'
              "
            >
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2.5">
                  <component
                    :is="stage.icon"
                    class="w-3.5 h-3.5 shrink-0"
                    :class="activeStage === idx ? 'text-volt' : 'text-obsidian-muted'"
                    :stroke-width="2"
                  />
                  <span
                    class="klx-mono-label"
                    :class="activeStage === idx ? 'text-volt' : 'text-obsidian-muted'"
                  >
                    {{ stage.index }} — {{ stage.key }}
                  </span>
                </div>
                <span v-if="activeStage === idx" class="w-2 h-2 bg-volt"></span>
              </div>

              <h3 class="mt-1.5 font-display font-bold text-lg text-obsidian-ink tracking-tight">
                {{ stage.title }}
              </h3>

              <p
                v-if="activeStage === idx"
                class="mt-1.5 text-xs sm:text-sm leading-relaxed text-obsidian-muted"
              >
                {{ stage.description }}
              </p>
            </button>
          </div>

          <div class="lg:col-span-7">
            <div class="border border-obsidian-border bg-obsidian/88 backdrop-blur-md rounded-[2px] p-5 sm:p-6 min-h-[430px] flex flex-col justify-between">
              <div class="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-obsidian-border">
                <div class="flex items-center gap-2.5">
                  <img src="/brand/logo-volt.svg" alt="Klarix" class="w-5 h-5 rounded-[2px]" />
                  <span class="klx-mono-label text-obsidian-ink">
                    {{ pipelineStages[activeStage].agent }}
                  </span>
                </div>
                <span class="klx-badge bg-volt text-ink">
                  STEP {{ pipelineStages[activeStage].index }} ACTIVE
                </span>
              </div>

              <!-- STAGE 01: META GRAPH CATALOGUE SYNC -->
              <div v-if="activeStage === 0" class="space-y-4 my-auto">
                <div class="flex items-center justify-between text-xs font-mono text-obsidian-muted">
                  <span>INSTAGRAM GRAPH API // @FOUNDER_STUDIO</span>
                  <span class="text-volt">55 ASSETS SYNCED</span>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <article
                    v-for="post in proofPosts"
                    :key="post.id"
                    class="border border-obsidian-border bg-obsidian-surface rounded-[2px] overflow-hidden"
                  >
                    <div class="relative aspect-[4/5] overflow-hidden">
                      <img :src="post.image" :alt="post.title" class="w-full h-full object-cover" />
                      <span class="absolute top-2 left-2 klx-badge bg-obsidian/90 text-obsidian-ink border border-obsidian-border">
                        {{ post.format }}
                      </span>
                    </div>
                    <div class="p-3 space-y-1.5">
                      <div class="text-xs font-medium text-obsidian-ink line-clamp-1">{{ post.title }}</div>
                      <div class="flex items-center justify-between font-mono text-[11px] text-obsidian-muted klx-kpi">
                        <span>{{ post.reach }} reach</span>
                        <span class="text-obsidian-ink">{{ post.rate }}</span>
                      </div>
                    </div>
                  </article>
                </div>
              </div>

              <!-- STAGE 02: DUAL AI AUDIT -->
              <div v-else-if="activeStage === 1" class="space-y-4 my-auto">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div class="p-4 border border-volt/80 bg-obsidian-surface rounded-[2px] space-y-3">
                    <div class="flex items-center justify-between">
                      <span class="klx-mono-label text-volt flex items-center gap-1.5">
                        <Eye class="w-3.5 h-3.5" :stroke-width="2" />
                        <span>Visual AI Agent</span>
                      </span>
                      <span class="font-mono text-[10px] text-obsidian-muted">FRAME SCAN</span>
                    </div>
                    <div class="space-y-2 text-xs">
                      <div class="p-2.5 bg-obsidian border border-obsidian-border rounded-[2px]">
                        <div class="font-mono text-[10px] text-obsidian-muted">HOOK WINDOW</div>
                        <div class="mt-0.5 text-obsidian-ink font-medium">
                          Cold open statement lands at 0:02.1 — zero greeting friction.
                        </div>
                      </div>
                      <div class="p-2.5 bg-obsidian border border-obsidian-border rounded-[2px]">
                        <div class="font-mono text-[10px] text-obsidian-muted">VISUAL MECHANIC</div>
                        <div class="mt-0.5 text-obsidian-ink font-medium">
                          Tight eye-level framing + directional key light contrast.
                        </div>
                      </div>
                    </div>
                  </div>

                  <div class="p-4 border border-obsidian-border bg-obsidian-surface rounded-[2px] space-y-3">
                    <div class="flex items-center justify-between">
                      <span class="klx-mono-label text-obsidian-ink flex items-center gap-1.5">
                        <BarChart3 class="w-3.5 h-3.5 text-volt" :stroke-width="2" />
                        <span>Metrics AI Agent</span>
                      </span>
                      <span class="font-mono text-[10px] text-volt">P94 COHORT</span>
                    </div>
                    <div class="grid grid-cols-2 gap-2.5 klx-kpi">
                      <div class="p-2.5 bg-obsidian border border-obsidian-border rounded-[2px]">
                        <div class="font-mono text-[10px] text-obsidian-muted">INTERACTION</div>
                        <div class="mt-1 text-lg font-bold text-volt">8.9%</div>
                      </div>
                      <div class="p-2.5 bg-obsidian border border-obsidian-border rounded-[2px]">
                        <div class="font-mono text-[10px] text-obsidian-muted">VS BASELINE</div>
                        <div class="mt-1 text-lg font-bold text-obsidian-ink">+41.2%</div>
                      </div>
                      <div class="p-2.5 bg-obsidian border border-obsidian-border rounded-[2px]">
                        <div class="font-mono text-[10px] text-obsidian-muted">SAVE VELOCITY</div>
                        <div class="mt-1 text-lg font-bold text-obsidian-ink">2.4x</div>
                      </div>
                      <div class="p-2.5 bg-obsidian border border-obsidian-border rounded-[2px]">
                        <div class="font-mono text-[10px] text-obsidian-muted">3S SKIP RATE</div>
                        <div class="mt-1 text-lg font-bold text-volt">-19.4%</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- STAGE 03: PATTERN SYNTHESIS COHORT -->
              <div v-else-if="activeStage === 2" class="space-y-4 my-auto">
                <div class="p-4 border border-volt bg-obsidian-surface rounded-[2px] space-y-3">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="klx-badge bg-volt text-ink">EMPIRICAL PATTERN VERIFIED</span>
                    <span class="font-mono text-xs text-obsidian-ink klx-kpi">92% CONFIDENCE · 14 POSTS</span>
                  </div>
                  <h4 class="font-display font-bold text-xl text-obsidian-ink">
                    Sub-2.5s Direct Cold Opens Outperform Contextual Intros
                  </h4>
                  <p class="text-xs sm:text-sm text-obsidian-muted leading-relaxed">
                    Synthesized across your top 14 Reels versus 11 baseline posts. Opening directly
                    on observable tension lifts save-to-reach ratios and eliminates early drop-offs.
                  </p>
                </div>

                <div class="grid grid-cols-3 gap-3 klx-kpi">
                  <div class="p-3.5 border border-obsidian-border bg-obsidian-surface rounded-[2px]">
                    <div class="font-mono text-[10px] text-obsidian-muted">TOP COHORT</div>
                    <div class="mt-1 text-2xl font-bold text-obsidian-ink">8.4%</div>
                  </div>
                  <div class="p-3.5 border border-obsidian-border bg-obsidian-surface rounded-[2px]">
                    <div class="font-mono text-[10px] text-obsidian-muted">BASELINE</div>
                    <div class="mt-1 text-2xl font-bold text-obsidian-muted">5.1%</div>
                  </div>
                  <div class="p-3.5 border border-volt bg-volt/12 rounded-[2px]">
                    <div class="font-mono text-[10px] text-volt">RELATIVE LIFT</div>
                    <div class="mt-1 text-2xl font-bold text-volt">+64.7%</div>
                  </div>
                </div>
              </div>

              <!-- STAGE 04: BRAND MEMORY GOVERNANCE -->
              <div v-else-if="activeStage === 3" class="space-y-4 my-auto">
                <div
                  class="p-4 sm:p-5 border rounded-[2px] transition-colors space-y-4"
                  :class="demoRuleLocked ? 'border-volt bg-obsidian-surface' : 'border-obsidian-border bg-obsidian-surface/70'"
                >
                  <div class="flex flex-wrap items-center justify-between gap-3">
                    <div class="flex items-center gap-2">
                      <ShieldCheck class="w-4 h-4 text-volt" :stroke-width="2" />
                      <span class="klx-mono-label text-obsidian-ink">CONSTITUTION RULE // HOOK</span>
                    </div>
                    <span
                      class="klx-badge"
                      :class="demoRuleLocked ? 'bg-volt text-ink' : 'border border-obsidian-border text-obsidian-muted'"
                    >
                      {{ demoRuleLocked ? 'LOCKED IN MEMORY' : 'REVOKED' }}
                    </span>
                  </div>

                  <p class="text-sm sm:text-base text-obsidian-ink leading-relaxed pl-3.5 border-l-2 border-volt">
                    “Lead direct-to-camera Reels with a concrete proof statement inside 2.5 seconds.
                    Never open with greetings, channel intros, or vague hype.”
                  </p>

                  <div class="pt-3 border-t border-obsidian-border flex flex-wrap items-center justify-between gap-3">
                    <span class="font-mono text-[11px] text-obsidian-muted">
                      Try governance control:
                    </span>
                    <button
                      type="button"
                      @click="demoRuleLocked = !demoRuleLocked"
                      class="px-3.5 py-2 rounded-[2px] font-mono text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer"
                      :class="
                        demoRuleLocked
                          ? 'border border-obsidian-border text-obsidian-muted hover:text-obsidian-ink hover:border-obsidian-ink'
                          : 'bg-volt text-ink'
                      "
                    >
                      {{ demoRuleLocked ? 'Revoke Rule ✕' : 'Approve to Brand Memory →' }}
                    </button>
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-3 font-mono text-[11px] text-obsidian-muted">
                  <div class="p-3 border border-obsidian-border bg-obsidian rounded-[2px]">
                    <span class="text-obsidian-ink block font-semibold">Zero AI Amnesia</span>
                    Persists across every future script automatically.
                  </div>
                  <div class="p-3 border border-obsidian-border bg-obsidian rounded-[2px]">
                    <span class="text-obsidian-ink block font-semibold">100% Evidence Linked</span>
                    Every rule cites the exact posts that proved it.
                  </div>
                </div>
              </div>

              <!-- STAGE 05: STRATEGY, SCRIPT & REVISION -->
              <div v-else class="space-y-4 my-auto">
                <div class="p-4 border border-volt bg-obsidian-surface rounded-[2px] space-y-3">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                      <span class="klx-badge bg-volt text-ink">
                        SCRIPT V{{ demoScriptVersion }}
                      </span>
                      <span class="font-mono text-[11px] text-obsidian-muted">REEL · EST. 38S</span>
                    </div>
                    <span class="font-mono text-[11px] text-volt">BRAND MEMORY APPLIED</span>
                  </div>

                  <div class="p-3 bg-obsidian border-l-2 border-volt rounded-[2px]">
                    <div class="font-mono text-[10px] text-obsidian-muted mb-1">01 / HOOK (0:00 – 0:03)</div>
                    <p class="font-display font-bold text-base sm:text-lg text-obsidian-ink leading-snug">
                      {{
                        demoScriptVersion === 1
                          ? '“Most founders think the algorithm buried their Reel—but 60% of viewers left during their greeting.”'
                          : '“Your last Reel didn’t flop because of the algorithm. You spent four seconds saying hello.”'
                      }}
                    </p>
                  </div>

                  <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-obsidian-border">
                    <span class="font-mono text-[11px] text-obsidian-muted">
                      Feedback: “Make the hook sharper and punchier.”
                    </span>
                    <button
                      type="button"
                      @click="demoScriptVersion = demoScriptVersion === 1 ? 2 : 1"
                      class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-volt text-ink rounded-[2px] font-mono text-[11px] font-bold uppercase tracking-wider cursor-pointer"
                    >
                      <RotateCcw class="w-3 h-3" :stroke-width="2.25" />
                      <span>{{ demoScriptVersion === 1 ? 'Apply Revision (v2)' : 'View Original (v1)' }}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div class="mt-5 pt-3.5 border-t border-obsidian-border/80 flex items-center justify-between font-mono text-[11px] text-obsidian-muted">
                <span>Scroll to scrub background optics &amp; advance agents</span>
                <router-link :to="primaryCtaRoute" class="text-volt hover:underline">
                  Run on Your Account &rarr;
                </router-link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ===================================================================
         CRISP DAYLIGHT ZONE (Sections 03 & 04)
         =================================================================== -->
    <div ref="daylightZoneRef" class="bg-canvas text-ink">
      <!-- 03. INTERACTIVE WORKSPACE PREVIEW -->
      <section id="workspace" class="py-24 sm:py-32 border-b border-border-hairline">
        <div class="max-w-7xl mx-auto px-5 sm:px-8">
          <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
            <div class="max-w-2xl">
              <p class="klx-mono-label text-volt-ink mb-3">02 / Inside the Workspace</p>
              <h2 class="font-display font-extrabold text-3xl sm:text-5xl tracking-[-0.035em] leading-[1.02]">
                Designed like an instrument, not a chat box.
              </h2>
            </div>

            <div class="inline-flex border border-border-strong bg-surface rounded-[2px] p-1 self-start">
              <button
                v-for="tab in workspaceTabs"
                :key="tab.id"
                type="button"
                @click="activeWorkspaceTab = tab.id"
                class="px-4 py-2 text-xs font-mono font-semibold uppercase tracking-wider rounded-[2px] transition-colors cursor-pointer"
                :class="
                  activeWorkspaceTab === tab.id
                    ? 'bg-ink text-surface'
                    : 'text-ink-secondary hover:text-ink'
                "
              >
                <span class="opacity-60 mr-1.5">{{ tab.code }}</span>{{ tab.label }}
              </button>
            </div>
          </div>

          <div class="klx-card overflow-hidden">
            <div class="px-5 py-3.5 bg-surface border-b border-border-hairline flex flex-wrap items-center justify-between gap-4">
              <div class="flex items-center gap-3">
                <img src="/brand/logo-volt.svg" alt="" class="w-5 h-5 rounded-[2px] border border-ink" />
                <span class="font-display font-bold text-sm tracking-tight">KLARIX WORKSPACE</span>
                <span class="text-border-hairline">/</span>
                <span class="klx-mono-label text-ink-muted">
                  {{
                    activeWorkspaceTab === 'patterns'
                      ? 'Patterns · Cohort Evidence'
                      : activeWorkspaceTab === 'memory'
                        ? 'Brand Memory · Active Constitution'
                        : 'Strategy · Production Script'
                  }}
                </span>
              </div>

              <div class="flex items-center gap-2 klx-mono-label text-ink-muted">
                <span class="w-2 h-2 bg-status-positive"></span>
                <span>55 POSTS ANALYZED</span>
              </div>
            </div>

            <!-- TAB 1: PATTERNS -->
            <div v-if="activeWorkspaceTab === 'patterns'" class="p-6 sm:p-8 bg-canvas">
              <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div class="lg:col-span-7 klx-card p-6 flex flex-col justify-between gap-6">
                  <div>
                    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <span class="klx-badge bg-volt text-ink border border-ink">
                        CONTENT_STRATEGY
                      </span>
                      <span class="klx-mono-label text-ink-muted">CONFIDENCE 92% · 14 POSTS</span>
                    </div>
                    <h3 class="font-display font-bold text-2xl tracking-tight text-ink">
                      Sub-2.5s Direct Cold Opens Outperform Contextual Intros
                    </h3>
                    <p class="mt-3 text-sm leading-relaxed text-ink-secondary">
                      Posts opening directly on an observable tension or hard metric without a
                      greeting retain viewers past the 3-second cliff and drive consistently higher
                      save-to-reach ratios across your catalogue.
                    </p>
                  </div>

                  <div class="grid grid-cols-3 gap-3 pt-5 border-t border-border-hairline">
                    <div class="p-3.5 bg-canvas border border-border-hairline rounded-[2px]">
                      <div class="klx-mono-label text-ink-muted">Top Cohort</div>
                      <div class="mt-1.5 text-2xl font-bold klx-kpi text-ink">8.4%</div>
                    </div>
                    <div class="p-3.5 bg-canvas border border-border-hairline rounded-[2px]">
                      <div class="klx-mono-label text-ink-muted">Baseline</div>
                      <div class="mt-1.5 text-2xl font-bold klx-kpi text-ink-secondary">5.1%</div>
                    </div>
                    <div class="p-3.5 bg-volt-tint border border-ink rounded-[2px]">
                      <div class="klx-mono-label text-ink">Measured Lift</div>
                      <div class="mt-1.5 text-2xl font-bold klx-kpi text-ink">+64.7%</div>
                    </div>
                  </div>
                </div>

                <div class="lg:col-span-5 klx-card p-6 flex flex-col justify-between gap-5">
                  <div class="flex items-center justify-between">
                    <span class="klx-mono-label text-ink-muted">Supporting Proof Frames</span>
                    <span class="klx-mono-label text-status-positive">VERIFIED</span>
                  </div>

                  <div class="grid grid-cols-3 gap-3">
                    <div
                      v-for="post in proofPosts"
                      :key="post.id"
                      class="border rounded-[2px] overflow-hidden"
                      :class="post.isWinner ? 'border-ink' : 'border-border-hairline opacity-50'"
                    >
                      <img
                        :src="post.image"
                        :alt="post.title"
                        loading="lazy"
                        class="w-full aspect-[4/5] object-cover"
                      />
                      <div class="p-2 bg-surface text-center klx-kpi text-[11px] font-semibold">
                        {{ post.delta }}
                      </div>
                    </div>
                  </div>

                  <div class="pt-4 border-t border-border-hairline flex items-center justify-between">
                    <span class="text-xs text-ink-secondary">Ready for governance approval</span>
                    <router-link
                      :to="primaryCtaRoute"
                      class="klx-btn-volt px-3.5 py-2 text-xs font-mono uppercase tracking-wider"
                    >
                      <span>Approve Rule</span>
                      <ArrowRight class="w-3.5 h-3.5" :stroke-width="2" />
                    </router-link>
                  </div>
                </div>
              </div>
            </div>

            <!-- TAB 2: BRAND MEMORY -->
            <div v-else-if="activeWorkspaceTab === 'memory'" class="p-6 sm:p-8 bg-canvas">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  v-for="item in memoryRules"
                  :key="item.domain"
                  class="klx-card p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div class="flex items-center justify-between mb-3">
                      <span
                        class="klx-badge border"
                        :class="
                          item.domain === 'AVOID'
                            ? 'bg-status-negative-bg text-status-negative border-status-negative/30'
                            : 'bg-canvas text-ink border-border-hairline'
                        "
                      >
                        {{ item.domain }}
                      </span>
                      <span class="klx-mono-label text-ink-muted">{{ item.evidence }}</span>
                    </div>
                    <p class="text-sm font-medium leading-relaxed text-ink">
                      {{ item.rule }}
                    </p>
                  </div>

                  <div class="pt-3 border-t border-border-hairline flex items-center justify-between gap-4">
                    <div class="flex-1 h-1.5 bg-surface-subtle overflow-hidden">
                      <div class="h-full bg-ink" :style="{ width: `${item.confidence}%` }"></div>
                    </div>
                    <span class="klx-kpi text-xs font-semibold text-ink">
                      {{ item.confidence }}% CONF
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <!-- TAB 3: PRODUCTION SCRIPT -->
            <div v-else class="p-6 sm:p-8 bg-canvas">
              <div class="klx-card p-6">
                <div class="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-border-hairline">
                  <div>
                    <div class="flex items-center gap-2.5 mb-1.5">
                      <span class="klx-badge bg-volt text-ink border border-ink">REEL SCRIPT</span>
                      <span class="klx-badge bg-status-positive-bg text-status-positive">
                        VOICE CHECK: MATCHED
                      </span>
                      <span class="klx-mono-label text-ink-muted">EST. 42 SECONDS</span>
                    </div>
                    <h3 class="font-display font-bold text-xl sm:text-2xl tracking-tight text-ink">
                      Why Your Best Hook Still Lost 60% of Viewers
                    </h3>
                  </div>

                  <button
                    type="button"
                    @click="copySampleScript"
                    class="klx-btn-outline px-4 py-2 text-xs font-mono uppercase tracking-wider"
                  >
                    <Check v-if="copiedScript" class="w-3.5 h-3.5 text-status-positive" :stroke-width="2" />
                    <Copy v-else class="w-3.5 h-3.5" :stroke-width="1.75" />
                    <span>{{ copiedScript ? 'Copied for Notion' : 'Copy Markdown' }}</span>
                  </button>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div class="lg:col-span-8 space-y-4">
                    <div class="p-4 bg-canvas border-l-2 border-volt border-y border-r border-border-hairline rounded-[2px]">
                      <div class="klx-mono-label text-ink-muted mb-1.5">01 / Hook (0:00 – 0:03)</div>
                      <p class="font-display font-semibold text-lg text-ink">
                        “Your last Reel didn't flop because of the algorithm. You spent four seconds saying hello.”
                      </p>
                    </div>

                    <div class="p-4 bg-surface border border-border-hairline rounded-[2px]">
                      <div class="klx-mono-label text-ink-muted mb-1.5">02 / Opening & Body (0:03 – 0:34)</div>
                      <p class="text-sm leading-relaxed text-ink-secondary">
                        Show the retention contrast across your last 14 posts (+41.2% interaction lift on
                        direct cold opens). Walk through the 1-sentence tension formula locked in your
                        Brand Memory and end with the 3-word pre-export cut check.
                      </p>
                    </div>
                  </div>

                  <div class="lg:col-span-4 p-4 bg-canvas border border-border-hairline rounded-[2px] space-y-4">
                    <div>
                      <div class="klx-mono-label text-ink-muted mb-1.5">Visual Direction</div>
                      <p class="text-xs leading-relaxed text-ink-secondary">
                        Eye-level medium shot, single directional side light, clean studio backdrop.
                        Hard cut on breath one—no fade-in or logo intro.
                      </p>
                    </div>
                    <div class="pt-3 border-t border-border-hairline">
                      <div class="klx-mono-label text-ink-muted mb-1.5">Memory Rules Applied</div>
                      <div class="flex flex-wrap gap-1.5">
                        <span class="klx-badge bg-surface border border-border-hairline text-ink">HOOK &lt; 2.5S</span>
                        <span class="klx-badge bg-surface border border-border-hairline text-ink">PEER VOICE</span>
                        <span class="klx-badge bg-surface border border-border-hairline text-ink">SIDE KEY LIGHT</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 04A. THE COST OF POSTING BLIND -->
      <section class="py-24 sm:py-28 border-b border-border-hairline">
        <div class="max-w-7xl mx-auto px-5 sm:px-8">
          <div class="max-w-3xl mb-12">
            <p class="klx-mono-label text-status-negative mb-3">03 / The Cost of Posting Blind</p>
            <h2 class="font-display font-extrabold text-3xl sm:text-5xl tracking-[-0.035em] leading-[1.02]">
              What you risk by guessing—or stopping halfway.
            </h2>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <article
              v-for="risk in riskBlocks"
              :key="risk.code"
              class="klx-card p-6 sm:p-8 flex flex-col justify-between gap-6 border-t-2 border-t-ink"
            >
              <div class="space-y-4">
                <div class="flex items-center justify-between gap-3">
                  <span class="klx-mono-label text-ink-muted">{{ risk.code }}</span>
                  <AlertTriangle class="w-4 h-4 text-status-negative shrink-0" :stroke-width="2" />
                </div>

                <h3 class="font-display font-bold text-2xl sm:text-3xl tracking-tight text-ink leading-tight">
                  {{ risk.title }}
                </h3>

                <ul class="space-y-3 pt-2">
                  <li
                    v-for="pt in risk.points"
                    :key="pt"
                    class="flex items-start gap-3 text-sm text-ink-secondary leading-relaxed"
                  >
                    <span class="w-1.5 h-1.5 bg-ink shrink-0 mt-2"></span>
                    <span>{{ pt }}</span>
                  </li>
                </ul>
              </div>

              <div class="pt-5 border-t border-border-hairline flex items-baseline gap-4">
                <span class="font-mono text-3xl sm:text-4xl font-bold klx-kpi text-ink">
                  {{ risk.stat }}
                </span>
                <span class="text-xs text-ink-muted leading-snug">
                  {{ risk.statCaption }}
                </span>
              </div>
            </article>
          </div>
        </div>
      </section>

      <!-- 04B. PROOF VS. GUESSWORK MATRIX -->
      <section id="why-klarix" class="py-24 sm:py-32">
        <div class="max-w-7xl mx-auto px-5 sm:px-8">
          <div class="max-w-2xl mb-12">
            <p class="klx-mono-label text-volt-ink mb-3">04 / Proof vs. Guesswork</p>
            <h2 class="font-display font-extrabold text-3xl sm:text-5xl tracking-[-0.035em] leading-[1.02]">
              Why serious creators stop prompting generic AI.
            </h2>
          </div>

          <div class="border border-border-strong bg-surface rounded-[2px] overflow-x-auto">
            <table class="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr class="border-b border-border-strong bg-canvas">
                  <th class="py-4 px-6 klx-mono-label text-ink-muted w-1/5">Dimension</th>
                  <th class="py-4 px-6 klx-mono-label text-ink-muted w-2/5">Generic AI Tools</th>
                  <th class="py-4 px-6 klx-mono-label text-ink bg-volt w-2/5 border-l border-border-strong">
                    Klarix V2
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border-hairline text-sm">
                <tr v-for="row in comparisonRows" :key="row.dimension">
                  <td class="py-5 px-6 font-mono text-xs uppercase tracking-wider text-ink-muted font-semibold">
                    {{ row.dimension }}
                  </td>
                  <td class="py-5 px-6 text-ink-secondary">
                    {{ row.generic }}
                  </td>
                  <td class="py-5 px-6 font-medium text-ink border-l border-border-hairline bg-surface">
                    <span class="inline-flex items-start gap-2.5">
                      <Check class="w-4 h-4 text-volt-ink shrink-0 mt-0.5" :stroke-width="2.25" />
                      <span>{{ row.klarix }}</span>
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>

    <!-- ===================================================================
         05. SIGNATURE BRAND FINALE
         =================================================================== -->
    <section class="theme-obsidian border-t border-obsidian-border">
      <div class="py-20 sm:py-28 border-b border-obsidian-border">
        <div class="max-w-7xl mx-auto px-5 sm:px-8 space-y-8">
          <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p class="klx-mono-label text-volt mb-2">05 / Signal Over Noise</p>
              <p class="font-display font-bold text-2xl sm:text-3xl tracking-tight text-obsidian-ink max-w-xl">
                Stop feeding blank prompts to AI that forgets you every Tuesday.
              </p>
            </div>
            <span class="klx-mono-label text-obsidian-muted">
              LIVE OPTICAL MASK // CLARITY THAT REMEMBERS
            </span>
          </div>

          <div class="w-full h-[180px] sm:h-[260px] lg:h-[330px] border border-obsidian-border/70 bg-obsidian rounded-[2px] overflow-hidden">
            <VideoText text="PROOF." src="/landing/loop-a.mp4" />
          </div>
        </div>
      </div>

      <div class="py-20 sm:py-24 border-b border-obsidian-border">
        <div class="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
          <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p class="klx-mono-label text-volt mb-2">06 / Compounding Workflow</p>
              <h2 class="font-display font-extrabold text-3xl sm:text-5xl tracking-[-0.035em] leading-[1.02]">
                Three steps from raw feed to locked execution.
              </h2>
            </div>
            <span class="klx-mono-label text-obsidian-muted">
              HOVER TO INSPECT EACH STAGE
            </span>
          </div>

          <OutcomeRevealStrip :cta-route="primaryCtaRoute" />
        </div>
      </div>
    </section>

    <!-- ===================================================================
         06. FINAL CONVERSION CTA & SEMANTIC FOOTER
         =================================================================== -->
    <footer ref="footerSectionRef" class="theme-obsidian pt-20 pb-12">
      <div class="max-w-7xl mx-auto px-5 sm:px-8">
        <div class="pb-16 border-b border-obsidian-border flex flex-col lg:flex-row lg:items-end justify-between gap-10">
          <div class="max-w-3xl">
            <p class="klx-mono-label text-obsidian-muted mb-4">07 / Initialize Workspace</p>
            <h2 class="font-display font-extrabold text-4xl sm:text-6xl tracking-[-0.04em] leading-[0.96]">
              Your past posts already contain your next breakthrough.
            </h2>
          </div>

          <button
            type="button"
            @click="goToPrimary"
            class="klx-btn-volt px-7 py-4 text-sm font-semibold shrink-0 self-start lg:self-end"
          >
            <span>{{ authStore.isAuthenticated ? 'Open Workspace' : 'Connect Instagram & Start Free' }}</span>
            <ArrowRight class="w-4 h-4" :stroke-width="2" />
          </button>
        </div>

        <div class="pt-10 flex flex-col md:flex-row md:items-center justify-between gap-8 text-xs text-obsidian-muted">
          <div class="flex items-center gap-3">
            <img src="/brand/logo-mono-light.svg" alt="Klarix" class="w-5 h-5" />
            <span class="font-display font-bold text-sm text-obsidian-ink tracking-tight">KLARIX</span>
            <span class="text-obsidian-border">/</span>
            <span class="font-mono uppercase tracking-wider">Clarity that remembers.</span>
          </div>

          <div class="flex flex-wrap items-center gap-6 font-mono uppercase tracking-wider">
            <button type="button" @click="scrollToSection('#pipeline')" class="hover:text-obsidian-ink cursor-pointer">
              5-Agent Engine
            </button>
            <button type="button" @click="scrollToSection('#workspace')" class="hover:text-obsidian-ink cursor-pointer">
              Workspace
            </button>
            <button type="button" @click="scrollToSection('#why-klarix')" class="hover:text-obsidian-ink cursor-pointer">
              Why Klarix
            </button>
            <router-link :to="primaryCtaRoute" class="text-volt hover:underline">
              {{ primaryCtaLabel }}
            </router-link>
          </div>

          <div class="font-mono text-obsidian-muted">
            &copy; 2026 Klarix. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
/* Subtle cool-silver architectural micro-ribbing revealed strictly inside the white light pool */
.hero-surface-grid {
  background-image:
    repeating-linear-gradient(
      90deg,
      rgba(255, 255, 255, 0.05) 0px,
      rgba(255, 255, 255, 0.05) 1px,
      transparent 1px,
      transparent 30px
    ),
    linear-gradient(
      to bottom,
      rgba(255, 255, 255, 0.045) 0%,
      rgba(255, 255, 255, 0.015) 55%,
      transparent 100%
    );
}

.hero-lit-reveal {
  -webkit-mask-image: radial-gradient(
    circle 420px at var(--mx, 50%) var(--my, 34%),
    rgba(0, 0, 0, 0.92) 0%,
    rgba(0, 0, 0, 0.35) 45%,
    transparent 100%
  );
  mask-image: radial-gradient(
    circle 420px at var(--mx, 50%) var(--my, 34%),
    rgba(0, 0, 0, 0.92) 0%,
    rgba(0, 0, 0, 0.35) 45%,
    transparent 100%
  );
}

/* Pure Achromatic Studio Light Cone (Crisp Silver-White, Zero Muddy Green Tint) */
.hero-light-cone {
  background: conic-gradient(
    from var(--beam-from, 158deg) at 50% -14%,
    transparent 0deg,
    rgba(255, 255, 255, 0.025) 8deg,
    rgba(244, 246, 255, 0.11) 17deg,
    rgba(255, 255, 255, 0.19) 22deg,
    rgba(244, 246, 255, 0.11) 27deg,
    rgba(255, 255, 255, 0.025) 36deg,
    transparent 44deg
  );
  -webkit-mask-image: radial-gradient(
    ellipse 86% 100% at 50% -6%,
    rgba(0, 0, 0, 1) 0%,
    rgba(0, 0, 0, 0.65) 42%,
    rgba(0, 0, 0, 0.14) 74%,
    transparent 100%
  );
  mask-image: radial-gradient(
    ellipse 86% 100% at 50% -6%,
    rgba(0, 0, 0, 1) 0%,
    rgba(0, 0, 0, 0.65) 42%,
    rgba(0, 0, 0, 0.14) 74%,
    transparent 100%
  );
  mix-blend-mode: screen;
}

/* Soft Pure-White Specular Pool Following Cursor */
.hero-light-pool {
  background: radial-gradient(
    circle 320px at var(--mx, 50%) var(--my, 34%),
    rgba(255, 255, 255, 0.09) 0%,
    rgba(235, 240, 255, 0.035) 42%,
    transparent 76%
  );
  mix-blend-mode: screen;
}
</style>