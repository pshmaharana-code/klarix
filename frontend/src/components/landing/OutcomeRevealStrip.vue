<script setup>
import { ref } from 'vue'
import { ArrowUpRight } from 'lucide-vue-next'

const props = defineProps({
  ctaRoute: { type: String, default: '/login' }
})

const hoveredIndex = ref(null)

const cards = [
  {
    code: '01 / AUDIT',
    badge: 'DUAL-AGENT AI',
    title: 'Dissect every Reel before you guess again.',
    description:
      'Visual AI audits hook timing, framing, and pacing while Metrics AI benchmarks saves, shares, and skip-rate against your own baseline.',
    metricLabel: 'HOOK RETENTION LIFT',
    metricValue: '+41.2%',
    image: '/landing/post-proof-01.webp',
    alt: 'Founder speaking directly to camera in studio lighting'
  },
  {
    code: '02 / MEMORY',
    badge: 'BRAND CONSTITUTION',
    title: 'Lock verified truth into permanent memory.',
    description:
      'Approve statistically proven patterns—or revoke them anytime. Your voice, visual rules, and anti-patterns persist across every session.',
    metricLabel: 'ACTIVE PROOF RULES',
    metricValue: '14 LOCKED',
    image: '/landing/hero-lit.webp',
    alt: 'Founder reviewing brand intelligence on laptop'
  },
  {
    code: '03 / EXECUTE',
    badge: 'SCRIPT & REVISION',
    title: 'Walk on camera with a script built from proof.',
    description:
      'Turn Brand Memory into positioned ideas, accept or replace drafts, and refine hooks with direct feedback—exported cleanly for Notion.',
    metricLabel: 'VOICE MATCH CHECK',
    metricValue: '96% ALIGNED',
    image: '/landing/editorial-studio-band.webp',
    alt: 'Young founder reviewing script and production setup'
  }
]
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
    <router-link
      v-for="(card, idx) in cards"
      :key="card.code"
      :to="props.ctaRoute"
      @mouseenter="hoveredIndex = idx"
      @mouseleave="hoveredIndex = null"
      class="group relative min-h-[410px] sm:min-h-[450px] border border-obsidian-border hover:border-volt bg-obsidian-surface rounded-[2px] overflow-hidden flex flex-col justify-between p-6 transition-all duration-300"
    >
      <!-- Full-Bleed Atmospheric Image (Subtle at rest, crisp illumination on hover) -->
      <img
        :src="card.image"
        :alt="card.alt"
        loading="lazy"
        class="absolute inset-0 w-full h-full object-cover object-center transition-all duration-500 ease-out"
        :class="
          hoveredIndex === idx
            ? 'opacity-50 scale-[1.04] grayscale-0'
            : 'opacity-20 scale-100 grayscale'
        "
      />

      <!-- Editorial Contrast Gradient -->
      <div
        class="absolute inset-0 bg-gradient-to-b from-obsidian/85 via-obsidian/55 to-obsidian/95 pointer-events-none"
        aria-hidden="true"
      ></div>

      <!-- Top Branded Telemetry Header -->
      <div class="relative z-10 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <span
            class="w-2 h-2 transition-colors duration-200"
            :class="hoveredIndex === idx ? 'bg-volt' : 'bg-obsidian-border'"
          ></span>
          <span class="klx-mono-label text-obsidian-ink">{{ card.code }}</span>
        </div>

        <span
          class="klx-badge border transition-colors duration-200"
          :class="
            hoveredIndex === idx
              ? 'bg-volt text-ink border-volt'
              : 'bg-obsidian/80 text-obsidian-muted border-obsidian-border'
          "
        >
          {{ card.badge }}
        </span>
      </div>

      <!-- Bottom Outcome Copy & Branded Proof Metric -->
      <div class="relative z-10 space-y-5">
        <div>
          <h3 class="font-display font-bold text-2xl tracking-[-0.025em] leading-[1.1] text-obsidian-ink">
            {{ card.title }}
          </h3>
          <p class="mt-3 text-sm leading-relaxed text-obsidian-muted group-hover:text-obsidian-ink/85 transition-colors">
            {{ card.description }}
          </p>
        </div>

        <div class="pt-4 border-t border-obsidian-border/90 flex items-end justify-between gap-3">
          <div>
            <div class="font-mono text-[10px] uppercase tracking-[0.12em] text-obsidian-muted">
              {{ card.metricLabel }}
            </div>
            <div class="mt-1 font-mono text-lg font-bold text-volt klx-kpi">
              {{ card.metricValue }}
            </div>
          </div>

          <span
            class="w-8 h-8 border rounded-[2px] flex items-center justify-center transition-colors duration-200"
            :class="
              hoveredIndex === idx
                ? 'border-volt bg-volt text-ink'
                : 'border-obsidian-border text-obsidian-muted'
            "
          >
            <ArrowUpRight class="w-4 h-4" :stroke-width="2" />
          </span>
        </div>
      </div>
    </router-link>
  </div>
</template>