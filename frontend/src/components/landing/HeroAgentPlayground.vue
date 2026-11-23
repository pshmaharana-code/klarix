<script setup>
import { ref, computed } from 'vue'
import { Check, Sparkles, ShieldAlert, Lock } from 'lucide-vue-next'
import KlarixAgentCanvas from './KlarixAgentCanvas.vue'

const hoveredSlot = ref(-1)
const lockedIds = ref(['REEL_01'])
const activeSlot = ref(0)
const hopTick = ref(0)

const reels = [
  {
    id: 'REEL_01',
    slot: 0,
    image: '/landing/post-proof-01.webp',
    format: 'REEL · 0:42',
    visualSignal: '2.1s COLD OPEN',
    metricSignal: '+41.2%',
    isWinner: true,
    memoryTag: 'HOOK LOCKED',
    generatedHook:
      '“Your last Reel didn’t flop because of the algorithm. You spent four seconds saying hello.”'
  },
  {
    id: 'REEL_02',
    slot: 1,
    image: '/landing/post-proof-02.webp',
    format: 'REEL · 0:31',
    visualSignal: 'SIDE KEY LIGHT',
    metricSignal: '+28.6%',
    isWinner: true,
    memoryTag: 'VISUAL LOCKED',
    generatedHook:
      '“Cut straight to eye-level contrast on breath one—stop opening on a soft intro fade.”'
  },
  {
    id: 'REEL_03',
    slot: 2,
    image: '/landing/post-proof-03.webp',
    format: 'CAROUSEL · 7P',
    visualSignal: '4.8s INTRO',
    metricSignal: '-14.6%',
    isWinner: false,
    memoryTag: 'AVOID RULE',
    generatedHook:
      '“Guardrail active: skip static recap slides without a tension line on frame one.”'
  }
]

const currentReel = computed(() => {
  const idx = hoveredSlot.value >= 0 ? hoveredSlot.value : activeSlot.value
  return reels[idx] || reels[0]
})

const agentEyeTone = computed(() => {
  if (hoveredSlot.value >= 0) {
    return reels[hoveredSlot.value].isWinner ? 'volt' : 'alert'
  }
  return reels[activeSlot.value].isWinner ? 'volt' : 'alert'
})

const statusLabel = computed(() => {
  if (hoveredSlot.value >= 0) {
    const r = reels[hoveredSlot.value]
    return r.isWinner
      ? `AUDITING ${r.id} // WINNER SIGNAL`
      : `AUDITING ${r.id} // DROP FLAGGED`
  }
  return 'HOVER REELS TO AUDIT · CLICK TO LOCK MEMORY'
})

function handleSelectReel(reel) {
  activeSlot.value = reel.slot
  if (!lockedIds.value.includes(reel.id)) {
    lockedIds.value = [...lockedIds.value, reel.id]
  }
  hopTick.value += 1
}

const isLocked = (id) => lockedIds.value.includes(id)
</script>

<template>
  <div class="w-full space-y-4">
    <!-- Whisper-Quiet Top Telemetry Line (Zero Box Wrapper) -->
    <div class="flex flex-wrap items-center justify-between gap-2 px-0.5">
      <div class="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em]">
        <span
          class="w-1.5 h-1.5 transition-colors"
          :class="agentEyeTone === 'alert' ? 'bg-status-negative' : 'bg-volt'"
        ></span>
        <span class="text-obsidian-muted">{{ statusLabel }}</span>
      </div>

      <div class="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em]">
        <img src="/brand/logo-volt.svg" alt="Klarix" class="w-3.5 h-3.5 rounded-[1px]" />
        <span class="text-obsidian-muted">MEMORY</span>
        <span class="text-volt font-bold klx-kpi">{{ lockedIds.length }}/3</span>
      </div>
    </div>

    <!-- Borderless Open Obsidian Agent Stage -->
    <div class="relative w-full h-[185px] sm:h-[220px] -mb-2">
      <KlarixAgentCanvas
        :focus-slot="hoveredSlot"
        :eye-tone="agentEyeTone"
        :hop-tick="hopTick"
      />
    </div>

    <!-- 3 Spacious Floating Interactive Reel Cards -->
    <div
      class="grid grid-cols-3 gap-3 sm:gap-4"
      @mouseleave="hoveredSlot = -1"
    >
      <button
        v-for="reel in reels"
        :key="reel.id"
        type="button"
        @mouseenter="hoveredSlot = reel.slot"
        @focus="hoveredSlot = reel.slot"
        @click="handleSelectReel(reel)"
        class="group relative text-left border rounded-[2px] overflow-hidden transition-all duration-200 cursor-pointer bg-obsidian-surface/60"
        :class="[
          hoveredSlot === reel.slot || activeSlot === reel.slot
            ? reel.isWinner
              ? 'border-volt -translate-y-0.5'
              : 'border-status-negative -translate-y-0.5'
            : 'border-obsidian-border/80 hover:border-obsidian-muted'
        ]"
      >
        <div class="relative aspect-[4/3] sm:aspect-[5/4] overflow-hidden">
          <img
            :src="reel.image"
            :alt="reel.visualSignal"
            class="w-full h-full object-cover transition-all duration-300"
            :class="
              hoveredSlot === reel.slot || activeSlot === reel.slot
                ? 'opacity-90 scale-[1.04]'
                : 'opacity-45 grayscale'
            "
          />

          <div
            v-if="hoveredSlot === reel.slot"
            class="klx-scanline pointer-events-none absolute inset-x-0 h-0.5 bg-white/95 shadow-[0_0_12px_rgba(255,255,255,0.9)]"
            aria-hidden="true"
          ></div>

          <div class="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/30 to-transparent"></div>

          <div class="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
            <span class="px-1.5 py-0.5 bg-obsidian/80 font-mono text-[9px] uppercase tracking-wider text-obsidian-ink/90">
              {{ reel.format }}
            </span>

            <span
              v-if="isLocked(reel.id)"
              class="w-4 h-4 rounded-[1px] flex items-center justify-center"
              :class="reel.isWinner ? 'bg-volt text-ink' : 'bg-status-negative text-white'"
            >
              <Check class="w-2.5 h-2.5" :stroke-width="3" />
            </span>
            <span
              v-else
              class="w-4 h-4 rounded-[1px] border border-obsidian-border/80 bg-obsidian/70 flex items-center justify-center text-obsidian-muted"
            >
              <Lock class="w-2.5 h-2.5" :stroke-width="2" />
            </span>
          </div>

          <div class="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1">
            <span class="font-mono text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-obsidian-ink truncate">
              {{ reel.visualSignal }}
            </span>
            <span
              class="px-1.5 py-0.5 font-mono text-[9px] sm:text-[10px] font-bold uppercase tracking-wider rounded-[1px] klx-kpi shrink-0"
              :class="reel.isWinner ? 'bg-volt text-ink' : 'bg-status-negative text-white'"
            >
              {{ reel.metricSignal }}
            </span>
          </div>
        </div>
      </button>
    </div>

    <!-- Clean Left-Bordered Proof -> Next Hook Output (Zero Heavy Box) -->
    <div
      class="pt-2 pl-3.5 border-l-2 transition-colors flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-3"
      :class="currentReel.isWinner ? 'border-volt' : 'border-status-negative'"
    >
      <div class="flex items-center gap-1.5 shrink-0">
        <Sparkles
          v-if="currentReel.isWinner"
          class="w-3 h-3 text-volt"
          :stroke-width="2"
        />
        <ShieldAlert
          v-else
          class="w-3 h-3 text-status-negative"
          :stroke-width="2"
        />
        <span
          class="font-mono text-[10px] font-bold uppercase tracking-[0.12em]"
          :class="currentReel.isWinner ? 'text-volt' : 'text-status-negative'"
        >
          {{ currentReel.memoryTag }}
        </span>
      </div>

      <p class="text-xs sm:text-sm text-obsidian-ink/85 leading-snug">
        {{ currentReel.generatedHook }}
      </p>
    </div>
  </div>
</template>

<style scoped>
@keyframes klx-scan {
  0% {
    top: 0%;
    opacity: 0;
  }
  15% {
    opacity: 1;
  }
  85% {
    opacity: 1;
  }
  100% {
    top: 100%;
    opacity: 0;
  }
}

.klx-scanline {
  animation: klx-scan 1.25s cubic-bezier(0.2, 0, 0, 1) infinite;
}
</style>