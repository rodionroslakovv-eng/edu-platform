<script setup lang="ts">
defineProps<{ subject?: string }>()
</script>

<template>
  <div
    class="study-backdrop"
    :class="{ 'study-backdrop-general': !subject }"
    aria-hidden="true"
  >
    <SubjectSketch
      class="sketch-left"
      :name="subject === 'biology' ? 'cell' : subject ? subject + '-alt' : 'physics'"
    />
    <SubjectSketch
      class="sketch-right"
      :name="subject || 'chemistry'"
    />
    <SubjectSketch
      v-if="!subject || subject === 'biology'"
      class="sketch-bottom"
      name="biology-alt"
    />
    <SubjectSketch
      class="sketch-detail"
      :name="subject === 'biology' ? 'biology-alt' : subject ? subject + '-detail' : 'geometry-alt'"
    />
  </div>
</template>

<style>
.study-backdrop {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
  color: var(--workspace-accent, var(--capsule-accent));
  background:
    radial-gradient(circle, currentColor .8px, transparent 1px) center / 23px 23px,
    linear-gradient(110deg, var(--workspace-tint, var(--capsule-tint)), transparent);
  mask-image: linear-gradient(to right, #000, #0002 24%, transparent 45%, #0002 76%, #000);
  opacity: .38;
}

.study-backdrop svg {
  position: absolute;
  width: clamp(160px, calc(50% - 596px), min(32dvh, 340px));
}

.sketch-left { top: 5%; left: 0; transform: rotate(-14deg) scale(.85); }
.sketch-right { top: 2%; right: 0; }
.sketch-bottom { bottom: 0; left: -1%; transform: scale(1.16); }
.sketch-detail { right: 0; bottom: 6%; transform: rotate(-14deg) scale(.74); }
.study-backdrop-general { opacity: .21; }
.study-backdrop-general .sketch-left { left: -4%; }
.study-backdrop-general .sketch-right { right: -3%; }
.study-backdrop .sketch-detail:has(use[href$="#biology-alt"]) { transform: scale(-1, 1) rotate(24deg); }

@media (min-width: 721px) and (max-width: 1730px) {
  .workspace-main:has(.learning-program) .study-backdrop {
    mask-image: none;
    opacity: .18;
  }
  .workspace-main:has(.learning-program) .sketch-right {
    width: 126px;
    top: 4px;
    right: calc(50% - 63px);
  }
}

@media (max-width: 1730px) {
  .study-backdrop { opacity: .17; }
  .sketch-left { left: -55px; }
  .sketch-right { right: -24px; }
  .capsule .study-backdrop { opacity: .1; }
}

@media (max-width: 720px) {
  .study-backdrop { mask-image: linear-gradient(110deg, #0003, #000); }
  .study-backdrop .sketch-right { right: -12px; top: 36px; width: 132px; }
  .study-backdrop .sketch-left, .capsule .study-backdrop { display: none; }
}
</style>
