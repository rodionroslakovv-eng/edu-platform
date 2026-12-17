<script setup lang="ts">
const props = defineProps<{ title: string, description?: string, icon: string }>()

const instruments: Record<string, { layout: 'plot' | 'orbit' | 'ledger', accent: string, tone: string, companion: string }> = {
  'i-lucide-chart-no-axes-column-increasing': { layout: 'plot', accent: '#9ee9ce', tone: '#d5eadc', companion: 'i-lucide-activity' },
  'i-lucide-repeat': { layout: 'orbit', accent: '#ffd294', tone: '#fae4cb', companion: 'i-lucide-undo-2' },
  'i-lucide-circle-user-round': { layout: 'orbit', accent: '#bcd3ff', tone: '#e0e9f5', companion: 'i-lucide-fingerprint' },
  'i-lucide-calendar-days': { layout: 'ledger', accent: '#bcd3ff', tone: '#e0e9f5', companion: 'i-lucide-clock-3' },
  'i-lucide-file-chart-column': { layout: 'ledger', accent: '#9ee9ce', tone: '#d5eadc', companion: 'i-lucide-chart-no-axes-combined' },
  'i-lucide-lightbulb': { layout: 'ledger', accent: '#ffd294', tone: '#fae4cb', companion: 'i-lucide-book-open' },
  'i-lucide-target': { layout: 'orbit', accent: '#f5c5df', tone: '#f2e0eb', companion: 'i-lucide-navigation' },
  'i-lucide-trophy': { layout: 'orbit', accent: '#ffd294', tone: '#fae4cb', companion: 'i-lucide-sparkles' },
  'i-lucide-list-checks': { layout: 'ledger', accent: '#9ee9ce', tone: '#d5eadc', companion: 'i-lucide-check' }
}
const instrument = computed(() => instruments[props.icon] ?? instruments['i-lucide-target']!)
</script>

<template>
  <header
    class="studio-feature-hero"
    :style="{ '--feature-tone': instrument.tone, '--feature-accent': instrument.accent }"
  >
    <div class="studio-feature-copy">
      <h1>{{ title }}</h1>
      <p v-if="description">
        {{ description }}
      </p>
      <div
        v-if="$slots.actions"
        class="studio-feature-actions"
      >
        <slot name="actions" />
      </div>
    </div>

    <div
      class="studio-feature-art"
      :class="`studio-feature-art-${instrument.layout}`"
      aria-hidden="true"
    >
      <div class="studio-feature-instrument">
        <span class="studio-feature-chip"><UIcon :name="icon" /></span>
        <span class="studio-feature-companion"><UIcon :name="instrument.companion" /></span>
      </div>
    </div>
  </header>
</template>

<style scoped>
.studio-feature-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(165px, .42fr);
  align-items: stretch;
  gap: clamp(11px, 2vw, 24px);
  margin-bottom: clamp(15px, 2.4vw, 30px);
  overflow: hidden;
  box-shadow: 0 6px 24px #26345a08;
  border: 1px solid color-mix(in srgb, var(--feature-tone) 70%, #afb8c3);
  border-radius: 25px;
  background: linear-gradient(106deg, #fffdf9 20%, var(--feature-tone) 97%);
  color: #172b42;
}

.studio-feature-copy {
  display: grid;
  align-content: center;
  justify-items: start;
  min-width: 0;
  padding: clamp(22px, 2.6vw, 36px);
}

.studio-feature-copy h1 {
  margin: 0;
  font-size: clamp(30px, 3.45vw, 48px);
  font-weight: 850;
  line-height: 1.12;
  letter-spacing: -.042em;
  text-wrap: balance;
}

.studio-feature-copy p {
  max-width: 52ch;
  margin: 12px 0 0;
  color: #4a586a;
  font-size: clamp(13px, 1.25vw, 17px);
  font-weight: 600;
  line-height: 1.55;
  text-wrap: pretty;
}

.studio-feature-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 17px; }

.studio-feature-actions :deep(.button) {
  min-height: 40px;
  padding-inline: 13px;
  border-color: #d8d9d4;
  background: #fffdf8;
  color: #172b42;
  text-align: start;
}

.studio-feature-actions :deep(.button:hover) {
  border-color: #9baaa5;
  background: var(--feature-tone);
}

.studio-feature-art {
  position: relative;
  display: grid;
  min-width: 0;
  min-height: clamp(134px, 12vw, 172px);
  overflow: hidden;
  isolation: isolate;
  place-items: center;
  background: radial-gradient(circle, #1d34452a 1px, transparent 1.3px) center / 18px 18px;
  mask-image: linear-gradient(to right, transparent, #000 22%);
  color: var(--feature-accent);
}

.studio-feature-art::after {
  position: absolute;
  z-index: -1;
  width: 77%;
  aspect-ratio: 1;
  border: 1px solid #ffffffb8;
  border-radius: 50%;
  box-shadow: 0 0 0 32px #ffffff33, 0 0 0 65px #ffffff25;
  content: "";
}

.studio-feature-instrument {
  position: relative;
  display: grid;
  width: clamp(88px, 8.5vw, 122px);
  aspect-ratio: 1;
  isolation: isolate;
  place-items: center;
}

.studio-feature-instrument::before, .studio-feature-instrument::after {
  position: absolute;
  z-index: -1;
  content: "";
}

.studio-feature-art-orbit .studio-feature-instrument::before {
  inset: -15% -17%;
  border: 1px dashed #4665797a;
  border-radius: 50%;
  transform: rotate(-19deg) scaleY(.67);
}

.studio-feature-art-orbit .studio-feature-instrument::after {
  inset: -7%;
  border: 1px solid #4665797a;
  border-radius: 50%;
  transform: rotate(38deg) scaleY(.83);
}

.studio-feature-art-ledger .studio-feature-instrument::before,
.studio-feature-art-ledger .studio-feature-instrument::after {
  width: 74%;
  height: 77%;
  border: 1px solid color-mix(in srgb, currentColor 58%, transparent);
  border-radius: 11px;
  background: repeating-linear-gradient(transparent 0 11px, #b3dee024 11px 12px), #193348;
}

.studio-feature-art-ledger .studio-feature-instrument::before { transform: translate(-28%, -12%) rotate(-14deg); }
.studio-feature-art-ledger .studio-feature-instrument::after { transform: translate(25%, 10%) rotate(16deg); }

.studio-feature-art-plot .studio-feature-instrument::before {
  inset: 13% -30%;
  border-bottom: 1px solid currentColor;
  border-left: 1px solid currentColor;
  background:
    linear-gradient(to top, currentColor 36%, transparent 36%) 14% bottom / 14% 75%,
    linear-gradient(to top, currentColor 49%, transparent 49%) 35% bottom / 14% 75%,
    linear-gradient(to top, currentColor 70%, transparent 70%) 61% bottom / 14% 75%,
    linear-gradient(to top, currentColor 100%, transparent 100%) 86% bottom / 14% 75%;
  background-repeat: no-repeat;
  color: #30596a;
  opacity: .35;
}

.studio-feature-art-plot .studio-feature-instrument::after {
  inset: 32% -35% 57%;
  border-top: 1px dashed currentColor;
  opacity: .52;
  transform: rotate(-22deg);
}

.studio-feature-chip, .studio-feature-companion {
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, currentColor 76%, transparent);
  box-shadow: 0 9px 16px #16294324;
}

.studio-feature-chip {
  width: 71%;
  aspect-ratio: 1;
  border-radius: 23%;
  background: linear-gradient(165deg, #2a5064, #162f44);
  font-size: clamp(30px, 3vw, 46px);
  transform: rotate(-9deg);
}

.studio-feature-chip :deep(.iconify) { transform: rotate(9deg); }

.studio-feature-companion {
  position: absolute;
  right: -5%;
  bottom: 7%;
  width: 34%;
  aspect-ratio: 1;
  border-color: transparent;
  border-radius: 29%;
  background: var(--feature-accent);
  color: #203347;
  font-size: clamp(16px, 2vw, 29px);
  transform: rotate(11deg);
}

@media (max-width: 650px) {
  .studio-feature-hero {
    position: relative;
    display: block;
    padding: 6px;
    border-radius: 19px;
  }

  .studio-feature-copy {
    position: relative;
    z-index: 1;
    min-height: 117px;
    padding: 15px 79px 15px 11px;
  }

  .studio-feature-copy h1 { font-size: clamp(23px, 6.8vw, 37px); line-height: 1.06; }
  .studio-feature-copy p { margin-top: 8px; font-size: 14px; }
  .studio-feature-actions { margin-top: 11px; }
  .studio-feature-actions :deep(.button) { min-height: 40px; padding: 7px 10px; font-size: 13px; }
  .studio-feature-art { position: absolute; inset: 6px 6px 6px auto; width: 73px; min-height: 0; border-radius: 13px; }
  .studio-feature-art { mask-image: none; background: none; }
  .studio-feature-instrument { width: 60px; }
  .studio-feature-chip { font-size: 22px; }
  .studio-feature-companion { right: 0; font-size: 12px; }
}
</style>
