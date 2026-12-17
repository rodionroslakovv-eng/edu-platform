<script setup lang="ts">
import type { SubjectSlug } from '#shared/learning'

const props = defineProps<{
  subject: SubjectSlug
  topic: string
}>()

interface TopicMotifs {
  icons: [string, string, string]
  mark: string
}

const motifsBySubject: Record<SubjectSlug, TopicMotifs> = {
  physics: { icons: ['i-lucide-timer', 'i-lucide-ruler', 'i-lucide-move-right'], mark: 'v = s / t' },
  algebra: { icons: ['i-lucide-superscript', 'i-lucide-calculator', 'i-lucide-sigma'], mark: 'aᵐ · aⁿ' },
  geometry: { icons: ['i-lucide-drafting-compass', 'i-lucide-triangle-right', 'i-lucide-ruler'], mark: '∠ AOB' },
  chemistry: { icons: ['i-lucide-flask-conical', 'i-lucide-blend', 'i-lucide-droplet'], mark: 'H₂O + NaCl' },
  biology: { icons: ['i-lucide-leaf', 'i-lucide-sprout', 'i-lucide-network'], mark: 'CO₂ + H₂O' }
}

const particles: TopicMotifs = {
  icons: ['i-lucide-atom', 'i-lucide-orbit', 'i-lucide-circle-dot'],
  mark: 'CO₂'
}

const motifs = computed(() => {
  if (props.subject === 'chemistry' && props.topic === 'Строение вещества') return particles
  return motifsBySubject[props.subject]
})
</script>

<template>
  <div
    class="route-topic-backdrop"
    :data-subject="subject"
    aria-hidden="true"
  >
    <span
      v-for="(icon, index) in motifs.icons"
      :key="icon"
      class="route-topic-object"
      :class="`route-topic-object-${index + 1}`"
    >
      <UIcon :name="icon" />
    </span>
    <span class="route-topic-mark">{{ motifs.mark }}</span>
  </div>
</template>

<style scoped>
.route-topic-backdrop {
  position: absolute;
  z-index: 0;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  container-type: size;
  --topic-ink: var(--path-accent, #566781);
  --topic-paper: var(--path-tint, #e7edf2);
}

.route-topic-object, .route-topic-mark {
  position: absolute;
  display: grid;
  place-items: center;
  pointer-events: none;
  transform: rotate(var(--tilt));
  animation: route-topic-drift var(--period) ease-in-out var(--delay) infinite;
}

.route-topic-object {
  width: var(--size);
  aspect-ratio: 1;
  border: 1px solid color-mix(in srgb, var(--topic-ink) 38%, #fff);
  border-radius: 24%;
  background: linear-gradient(145deg, #fffdf9 15%, color-mix(in srgb, var(--topic-paper) 72%, #fffdf9));
  color: var(--topic-ink);
  box-shadow:
    0 8px 24px color-mix(in srgb, var(--topic-ink) 17%, transparent),
    inset 0 1px 0 #fff;
  font-size: calc(var(--size) * .49);
  opacity: .72;
}

.route-topic-object .iconify {
  width: 1em;
  height: 1em;
}

.route-topic-object-1 {
  top: 23%;
  right: 17%;
  --size: clamp(61px, 7vw, 90px);
  --tilt: 12deg;
  --dx: -7px;
  --dy: -10px;
  --period: 10s;
  --delay: -3s;
}

.route-topic-object-2 {
  top: 39%;
  right: 6%;
  --size: clamp(43px, 4.7vw, 64px);
  --tilt: -14deg;
  --dx: 6px;
  --dy: -8px;
  --period: 12s;
  --delay: -7s;
}

.route-topic-object-3 {
  bottom: 17%;
  left: 14%;
  --size: clamp(51px, 5.4vw, 73px);
  --tilt: -11deg;
  --dx: 8px;
  --dy: -9px;
  --period: 11s;
  --delay: -6s;
}

.route-topic-mark {
  bottom: 27%;
  left: 25%;
  padding: 7px 11px;
  border: 1px solid color-mix(in srgb, var(--topic-ink) 31%, transparent);
  border-radius: 8px;
  background: color-mix(in srgb, var(--topic-paper) 51%, #fffdf9);
  color: var(--topic-ink);
  font-family: ui-monospace, monospace;
  font-size: clamp(13px, 1.55vw, 20px);
  font-weight: 650;
  white-space: nowrap;
  opacity: .7;
  --tilt: 8deg;
  --dx: -4px;
  --dy: -9px;
  --period: 13s;
  --delay: -8s;
}

@keyframes route-topic-drift {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(var(--tilt)); }
  50% { transform: translate3d(var(--dx), var(--dy), 0) rotate(calc(var(--tilt) + 6deg)); }
}

@container (min-width: 620px) and (max-height: 355px) {
  .route-topic-object-3 {
    right: 26%;
    bottom: 13%;
    left: auto;
    --size: 48px;
  }

  .route-topic-mark {
    right: 8%;
    bottom: 13%;
    left: auto;
  }
}

@media (max-width: 1020px) {
  .route-topic-object-1 {
    top: 9px;
    right: 18px;
    --size: 31px;
    --dx: 2px;
    --dy: -4px;
  }

  .route-topic-object-2, .route-topic-object-3, .route-topic-mark {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .route-topic-object, .route-topic-mark {
    animation: none;
  }
}
</style>
