<template>
  <div class="min-h-screen bg-canvas text-ink font-sans selection:bg-volt selection:text-ink flex flex-col">
    <!-- Top Architectural Bar -->
    <header class="h-16 bg-surface border-b border-border-hairline sticky top-0 z-30">
      <div class="max-w-4xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-4">
        <router-link to="/" class="flex items-center gap-3">
          <img
            src="/brand/logo-volt.svg"
            alt="Klarix"
            class="w-7 h-7 rounded-[2px] border border-ink"
          />
          <span class="font-display font-extrabold text-lg tracking-tight leading-none">
            KLARIX
          </span>
        </router-link>

        <router-link
          to="/"
          class="inline-flex items-center gap-1.5 klx-mono-label text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft class="w-3.5 h-3.5" :stroke-width="1.75" />
          <span>Back to Home</span>
        </router-link>
      </div>
    </header>

    <!-- Main Legal Content -->
    <main class="flex-1 max-w-4xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-8">
      <!-- Document Switcher Tabs -->
      <nav class="inline-flex flex-wrap border border-border-strong bg-surface rounded-[2px] p-1 gap-1" aria-label="Legal documents">
        <router-link
          to="/privacy"
          class="px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider rounded-[2px] transition-colors"
          :class="doc === 'privacy' ? 'bg-ink text-surface' : 'text-ink-secondary hover:text-ink'"
        >
          01 Privacy Policy
        </router-link>
        <router-link
          to="/terms"
          class="px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider rounded-[2px] transition-colors"
          :class="doc === 'terms' ? 'bg-ink text-surface' : 'text-ink-secondary hover:text-ink'"
        >
          02 Terms of Service
        </router-link>
        <router-link
          to="/data-deletion"
          class="px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider rounded-[2px] transition-colors"
          :class="doc === 'data-deletion' ? 'bg-ink text-surface' : 'text-ink-secondary hover:text-ink'"
        >
          03 Data Deletion
        </router-link>
      </nav>

      <!-- ══════════════════════════════════════════════════════════════════
           01. PRIVACY POLICY
           ══════════════════════════════════════════════════════════════════ -->
      <article v-if="doc === 'privacy'" class="klx-card p-6 sm:p-10 space-y-7">
        <header class="pb-6 border-b border-border-hairline">
          <p class="klx-mono-label text-volt-ink mb-2">COMPLIANCE // PRIVACY POLICY</p>
          <h1 class="font-display font-extrabold text-3xl sm:text-4xl tracking-[-0.03em] text-ink">
            Privacy Policy
          </h1>
          <p class="mt-2 font-mono text-xs text-ink-muted">
            Effective Date: December 2026 &middot; Klarix V2 (Closed Beta)
          </p>
        </header>

        <section class="space-y-2.5 text-sm leading-relaxed text-ink-secondary">
          <h2 class="font-display font-bold text-lg text-ink">1. Information We Collect</h2>
          <p>
            When you create a Klarix workspace and connect an Instagram Professional account, we collect only the minimum data needed to deliver content intelligence:
          </p>
          <ul class="list-disc pl-5 space-y-1.5">
            <li><strong class="text-ink">Account Identity:</strong> Your email address and Google account identifier when signing in via Google OAuth.</li>
            <li><strong class="text-ink">Meta / Instagram Read-Only Data:</strong> Your Instagram handle, published media catalogue (Reels, carousels, images, captions, thumbnails), and account/post-level engagement metrics (reach, likes, comments, saves, shares, watch-time) retrieved strictly via official Meta Graph API scopes you authorize.</li>
            <li><strong class="text-ink">Workspace Outputs:</strong> Brand positioning inputs, AI-generated performance diagnoses, discovered patterns, Brand Memory rules, strategies, and production scripts you create inside Klarix.</li>
          </ul>
        </section>

        <section class="space-y-2.5 text-sm leading-relaxed text-ink-secondary">
          <h2 class="font-display font-bold text-lg text-ink">2. How We Use Your Data</h2>
          <ul class="list-disc pl-5 space-y-1.5">
            <li>To compute your private account baselines, analyze creative hooks, and generate brand-specific strategies and scripts.</li>
            <li>To authenticate sessions securely via encrypted HTTP-only cookies and enforce tenant isolation across workspaces.</li>
            <li><strong class="text-ink">No Publishing or Selling:</strong> Klarix never posts, edits, or deletes content on your Instagram account, and we never sell your data or share your private metrics with third-party advertisers.</li>
          </ul>
        </section>

        <section class="space-y-2.5 text-sm leading-relaxed text-ink-secondary">
          <h2 class="font-display font-bold text-lg text-ink">3. Sub-Processors &amp; AI Processing</h2>
          <p>
            Klarix sends authorized post content and metrics to the Google Gemini API solely to perform visual/metric analysis and generate your private workspace outputs. Your Instagram OAuth tokens are encrypted at rest before storage in PostgreSQL.
          </p>
        </section>

        <section class="space-y-2.5 text-sm leading-relaxed text-ink-secondary">
          <h2 class="font-display font-bold text-lg text-ink">4. Data Retention &amp; Your Rights</h2>
          <p>
            We retain your synced catalogue and Brand Memory only while your workspace remains active. You may revoke Instagram permissions or request full permanent deletion of your account and all synced data at any time by following our
            <router-link to="/data-deletion" class="text-ink font-semibold underline underline-offset-4">
              Data Deletion Instructions
            </router-link>.
          </p>
        </section>

        <section class="space-y-2 text-sm leading-relaxed text-ink-secondary pt-4 border-t border-border-hairline">
          <h2 class="font-display font-bold text-lg text-ink">5. Contact</h2>
          <p>
            For privacy questions or data requests, email
            <a :href="`mailto:${supportEmail}`" class="text-ink font-mono underline underline-offset-4">{{ supportEmail }}</a>.
          </p>
        </section>
      </article>

      <!-- ══════════════════════════════════════════════════════════════════
           02. TERMS OF SERVICE
           ══════════════════════════════════════════════════════════════════ -->
      <article v-else-if="doc === 'terms'" class="klx-card p-6 sm:p-10 space-y-7">
        <header class="pb-6 border-b border-border-hairline">
          <p class="klx-mono-label text-volt-ink mb-2">COMPLIANCE // TERMS OF SERVICE</p>
          <h1 class="font-display font-extrabold text-3xl sm:text-4xl tracking-[-0.03em] text-ink">
            Terms of Service
          </h1>
          <p class="mt-2 font-mono text-xs text-ink-muted">
            Effective Date: December 2026 &middot; Klarix V2 (Closed Beta)
          </p>
        </header>

        <section class="space-y-2.5 text-sm leading-relaxed text-ink-secondary">
          <h2 class="font-display font-bold text-lg text-ink">1. Beta Software Notice</h2>
          <p>
            Klarix is currently offered as a closed beta product for testing and feedback. Features, analytics pipelines, and availability may change without notice, and the service is provided on an "as-is" basis without uptime guarantees during beta testing.
          </p>
        </section>

        <section class="space-y-2.5 text-sm leading-relaxed text-ink-secondary">
          <h2 class="font-display font-bold text-lg text-ink">2. Account &amp; Authorized Connections</h2>
          <p>
            You agree to connect only Instagram Professional accounts that you own or are explicitly authorized to manage. You are responsible for maintaining access control over your Google login and Klarix workspace.
          </p>
        </section>

        <section class="space-y-2.5 text-sm leading-relaxed text-ink-secondary">
          <h2 class="font-display font-bold text-lg text-ink">3. Ownership of Content &amp; AI Outputs</h2>
          <p>
            You retain full ownership of your Instagram media, brand data, and any strategies or production scripts generated for your workspace. AI-generated recommendations are analytical guidance; you remain solely responsible for what you publish on social platforms.
          </p>
        </section>

        <section class="space-y-2.5 text-sm leading-relaxed text-ink-secondary">
          <h2 class="font-display font-bold text-lg text-ink">4. Acceptable Use</h2>
          <p>
            You agree not to abuse rate limits, attempt cross-tenant access, scrape data belonging to other users, or use Klarix in violation of Meta Platform Terms.
          </p>
        </section>

        <section class="space-y-2 text-sm leading-relaxed text-ink-secondary pt-4 border-t border-border-hairline">
          <h2 class="font-display font-bold text-lg text-ink">5. Contact</h2>
          <p>
            Questions regarding these terms may be sent to
            <a :href="`mailto:${supportEmail}`" class="text-ink font-mono underline underline-offset-4">{{ supportEmail }}</a>.
          </p>
        </section>
      </article>

      <!-- ══════════════════════════════════════════════════════════════════
           03. USER DATA DELETION INSTRUCTIONS (Required by Meta Policy)
           ══════════════════════════════════════════════════════════════════ -->
      <article v-else class="klx-card p-6 sm:p-10 space-y-7">
        <header class="pb-6 border-b border-border-hairline">
          <p class="klx-mono-label text-volt-ink mb-2">COMPLIANCE // META &amp; USER DATA DELETION</p>
          <h1 class="font-display font-extrabold text-3xl sm:text-4xl tracking-[-0.03em] text-ink">
            User Data Deletion Instructions
          </h1>
          <p class="mt-2 font-mono text-xs text-ink-muted">
            Effective Date: December 2026 &middot; Complete Account &amp; Meta Token Removal
          </p>
        </header>

        <p class="text-sm leading-relaxed text-ink-secondary">
          You can revoke Klarix's access to your Instagram account and request permanent deletion of all stored account data, encrypted OAuth tokens, synced posts, metrics, Brand Memory rules, and generated scripts at any time.
        </p>

        <div class="space-y-4">
          <div class="p-4 bg-canvas border border-border-hairline rounded-[2px]">
            <div class="klx-mono-label text-ink mb-1.5">Step 01 // Revoke Access on Instagram / Meta</div>
            <p class="text-sm text-ink-secondary leading-relaxed">
              Open Instagram &rarr; <strong class="text-ink">Settings and privacy</strong> &rarr; <strong class="text-ink">Website permissions</strong> &rarr; <strong class="text-ink">Apps and websites</strong>, locate <strong class="text-ink">Klarix</strong>, and click <strong class="text-ink">Remove</strong>. This immediately invalidates Meta Graph access.
            </p>
          </div>

          <div class="p-4 bg-canvas border border-border-hairline rounded-[2px]">
            <div class="klx-mono-label text-ink mb-1.5">Step 02 // Request Complete Database Deletion</div>
            <p class="text-sm text-ink-secondary leading-relaxed">
              Send an email from your registered account address to
              <a :href="`mailto:${supportEmail}?subject=Klarix%20Data%20Deletion%20Request`" class="text-ink font-mono font-semibold underline underline-offset-4">{{ supportEmail }}</a>
              with the subject line <span class="font-mono text-xs bg-surface px-1.5 py-0.5 border border-border-hairline text-ink">Klarix Data Deletion Request</span> and include your Instagram handle.
            </p>
          </div>

          <div class="p-4 bg-canvas border-l-2 border-volt border-y border-r border-border-hairline rounded-[2px]">
            <div class="klx-mono-label text-ink mb-1.5">Step 03 // Confirmation &amp; Timeline</div>
            <p class="text-sm text-ink-secondary leading-relaxed">
              We permanently purge your User record, Brand workspaces, encrypted OAuth credentials, synced media snapshots, patterns, Brand Memory entries, and scripts from our PostgreSQL database within <strong class="text-ink">72 hours</strong> and reply with written confirmation.
            </p>
          </div>
        </div>
      </article>
    </main>

    <!-- Minimal Legal Footer -->
    <footer class="border-t border-border-hairline bg-surface py-6">
      <div class="max-w-4xl mx-auto px-5 sm:px-8 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
        <span>Klarix &copy; 2026</span>
        <div class="flex items-center gap-5">
          <router-link to="/privacy" class="hover:text-ink">Privacy</router-link>
          <router-link to="/terms" class="hover:text-ink">Terms</router-link>
          <router-link to="/data-deletion" class="hover:text-ink">Data Deletion</router-link>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ArrowLeft } from 'lucide-vue-next'

defineProps({
  doc: {
    type: String,
    default: 'privacy'
  }
})

const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || 'pshmaharana@gmail.com'
</script>