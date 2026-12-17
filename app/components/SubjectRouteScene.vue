<script setup lang="ts">
import type { SubjectSlug } from '#shared/learning'
import type { RouteClip, RoutePoint, SubjectRouteLayout } from '~/utils/subject-route'

const props = defineProps<{
  layout: SubjectRouteLayout
  clip: RouteClip
  scale: number
  subject: SubjectSlug
  highlighted?: string
  paths?: string[]
}>()
const compact = computed(() => props.paths !== undefined)
const points = computed(() => {
  if (!props.paths) return props.layout.points
  const paths = new Set(props.paths)
  return props.layout.points.filter(point => paths.has(point.path))
})
const hovered = ref<string>()
const preview = computed(() => points.value.find(point => point.path === (props.highlighted ?? hovered.value))
  ?? points.value.find(point => point.state === 'current') ?? points.value[0])
const outline = computed(() => props.layout.points.map(point => `${point.x},${point.y}`).join(' '))
const sectionLine = computed(() => points.value.map(point => `${point.x},${point.y}`).join(' '))
const overview = computed(() => compact.value || props.scale < 0.68)
const worldStyle = computed(() => ({
  width: `${props.clip.width * props.scale}px`,
  height: `${props.clip.height * props.scale}px`
}))
const surfaceStyle = computed(() => ({
  '--pin-size': `${Math.min(176, Math.max(48, 34 / props.scale))}px`,
  '--pin-font': `${Math.min(70, Math.max(16, 12 / props.scale))}px`,
  'width': `${props.layout.width}px`,
  'height': `${props.layout.height}px`,
  'transform': `matrix(${props.scale}, 0, 0, ${props.scale}, ${-props.clip.x * props.scale}, ${-props.clip.y * props.scale})`
}))

function position(point: RoutePoint) {
  return { left: `${point.x}px`, top: `${point.y}px` }
}
</script>

<template>
  <div
    class="subject-route-world"
    :style="worldStyle"
  >
    <div
      class="subject-route-surface"
      :class="{ constellation: true, overview, compact, miniature: compact && scale < 0.13 }"
      :style="surfaceStyle"
    >
      <svg
        class="constellation-lines"
        :viewBox="`0 0 ${layout.width} ${layout.height}`"
        aria-hidden="true"
      >
        <polygon
          :points="outline"
          fill="#6ed9ff"
          fill-opacity=".045"
          stroke="#90c8ff"
          stroke-opacity=".48"
          stroke-dasharray="15 25"
          stroke-width="8"
        />
        <polyline
          :points="sectionLine"
          fill="none"
          stroke="#a6e4ff"
          :stroke-width="compact ? 15 : 9"
          stroke-linejoin="round"
        />
        <template v-if="compact">
          <circle
            v-for="point in layout.points"
            :key="point.path"
            :cx="point.x"
            :cy="point.y"
            r="28"
            fill="#6f94c2"
          />
        </template>
      </svg>
      <div
        v-if="overview && preview"
        class="constellation-center"
        :class="{ 'two-loops': subject === 'algebra' }"
        aria-hidden="true"
      >
        <UIcon :name="compact && scale < 0.13 ? 'i-lucide-maximize-2' : 'i-lucide-sparkles'" />
        <small>Капсула {{ preview.number }}</small>
        <strong>{{ preview.title }}</strong>
        <span v-if="preview.state === 'placeholder'">В разработке</span>
      </div>
      <ol
        class="subject-route-track"
        :start="points[0]?.number"
        :aria-label="compact ? 'Капсулы на карте' : 'Темы по порядку'"
      >
        <li
          v-for="point in points"
          :key="point.path"
        >
          <NuxtLink
            :tabindex="compact ? -1 : undefined"
            :aria-label="compact ? `Капсула ${point.number}` : undefined"
            :data-highlight="highlighted === point.path"
            :to="point.path"
            :style="position(point)"
            :data-x="point.x"
            :data-y="point.y"
            :data-state="point.state"
            :aria-current="point.state === 'current' ? 'step' : undefined"
            class="subject-route-node"
            :data-section="point.beginsSection"
            :title="overview ? point.title : undefined"
            @mouseenter="hovered = point.path"
            @mouseleave="hovered = undefined"
            @focus="hovered = point.path"
            @blur="hovered = undefined"
          >
            <span
              class="subject-route-node-pin"
              aria-hidden="true"
            >
              <UIcon
                v-if="point.state === 'done'"
                name="i-lucide-check"
              />
              <template v-else>{{ String(point.number).padStart(2, '0') }}</template>
            </span>
            <span class="subject-route-node-label">
              <span
                v-if="point.beginsSection"
                class="subject-route-node-topic"
              >{{ point.topic }}</span>
              <strong>{{ point.title }}</strong>
              <template v-if="point.state === 'placeholder'">
                <span
                  v-if="point.title !== 'Пустая капсула'"
                  class="subject-route-node-topic"
                >Пустая капсула</span>
                <span class="sr-only">{{ point.number }}</span>
              </template>
              <span
                v-if="point.state === 'current'"
                class="subject-route-node-status"
              >Открыть урок</span>
              <span
                v-else-if="point.state === 'review'"
                class="subject-route-node-status"
              >Повторить</span>
              <span
                v-else-if="point.state === 'done'"
                class="subject-route-node-status"
              >Пройдено</span>
            </span>
          </NuxtLink>
        </li>
      </ol>
    </div>
  </div>
</template>

<style scoped>
.subject-route-world { position: relative; flex: none; margin: auto; overflow: hidden; }

.subject-route-surface {
  position: absolute;
  inset: 0 auto auto 0;
  transform-origin: top left;
  background: radial-gradient(ellipse at 55% 45%, color-mix(in srgb, var(--map-tint) 66%, transparent), transparent 69%);
}

.subject-route-track { list-style: none; }

.subject-route-node {
  position: absolute;
  z-index: 2;
  display: flex;
  width: 180px;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  transform: translate(-50%, -22px);
  border-radius: 10px;
  text-align: center;
}

.subject-route-node:hover, .subject-route-node:focus-visible { z-index: 3; }

.subject-route-node-pin {
  display: grid;
  width: 44px;
  height: 44px;
  flex: none;
  place-items: center;
  border: 2px solid #aab7ad;
  border-radius: 50%;
  background: #fffdfa;
  color: #415248;
  box-shadow: 0 0 0 4px #fffdfa;
  font-size: 15px;
  font-weight: 850;
  font-variant-numeric: tabular-nums;
}

.subject-route-node-label {
  display: grid;
  justify-items: center;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
  padding: 8px 10px;
  border: 1px solid #e0e5dc;
  border-radius: 10px;
  background: #fffdfa;
  color: #172642;
  box-shadow: 0 4px 13px #17264211;
  overflow-wrap: anywhere;
  font-size: 15px;
  line-height: 1.22;
}

.subject-route-node-label strong { font-weight: 850; }
.subject-route-node-topic { color: #4d5d73; font-size: 11px; font-weight: 750; }
.subject-route-node-status { color: var(--map-accent); font-size: 11px; font-weight: 850; }
.subject-route-node[data-state="done"] .subject-route-node-pin { border-color: var(--map-accent); background: var(--map-tint); color: var(--map-accent); }
.subject-route-node[data-state="review"] .subject-route-node-pin { border-color: #a77239; background: #fff3e0; color: #835324; }
.subject-route-node[data-state="placeholder"] .subject-route-node-pin { border-style: dashed; color: #596760; }
.subject-route-node[data-state="placeholder"] .subject-route-node-label { color: #4e5b53; }
.subject-route-node[data-state="current"] .subject-route-node-pin { border-color: var(--map-accent); background: var(--map-accent); color: #fff; box-shadow: 0 0 0 4px #fffdfa, 0 0 0 7px var(--map-tint); }
.subject-route-node[data-state="current"] .subject-route-node-label, .subject-route-node:hover .subject-route-node-label { border-color: var(--map-accent); }

.constellation { background: none; }
.constellation-lines {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  filter: drop-shadow(0 0 8px #66bbff80);
}
.constellation-center {
  position: absolute;
  top: 50%;
  left: 50%;
  display: grid;
  justify-items: center;
  gap: 22px;
  width: 33%;
  color: #fff;
  text-align: center;
  overflow-wrap: anywhere;
  pointer-events: none;
  transform: translate(-50%, -50%);
}
.constellation-center.two-loops { left: 26%; width: 22%; }
.constellation-center.two-loops strong { font-size: 65px; }
.constellation-center.two-loops .iconify { font-size: 100px; }
.constellation-center .iconify { color: #ffd689; font-size: 142px; }
.constellation-center small, .constellation-center span { color: #a7e4ff; font-size: 60px; font-weight: 750; }
.constellation-center strong { font-size: 88px; font-weight: 850; line-height: 1.16; }
.constellation .subject-route-node {
  transform: translate(-50%, calc(-.5 * var(--pin-size)));
}
.constellation .subject-route-node-pin {
  width: var(--pin-size);
  height: var(--pin-size);
  background: #1d375b;
  color: #e5f3ff;
  border: calc(var(--pin-size) * .055) solid #86b5e4;
  box-shadow: 0 0 0 calc(var(--pin-size) * .11) #122442, 0 0 calc(var(--pin-size) * .5) #74c5ff66;
  font-size: var(--pin-font);
}
.constellation [data-state="placeholder"] .subject-route-node-pin { color: #c8dbf4; border-style: solid; }
.constellation [data-section="true"] .subject-route-node-pin { border-radius: 28%; border-color: #f6d290; }
.constellation [data-state="done"] .subject-route-node-pin { background: #94efcc; color: #172f42; }
.constellation [data-state="review"] .subject-route-node-pin { background: #ffd49b; color: #132846; }
.constellation :is([data-state="current"], [data-highlight="true"], .subject-route-node:hover, .subject-route-node:focus-visible) .subject-route-node-pin {
  color: #122442;
  background: #ffdf95;
  border-color: #fff7de;
  box-shadow: 0 0 0 calc(var(--pin-size) * .14) #ffc65d4f, 0 0 calc(var(--pin-size) * .8) #ffbb47b0;
}
.overview .subject-route-node { width: var(--pin-size); }
.overview .subject-route-node-label {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  clip-path: inset(50%);
  overflow: hidden;
}
.compact .subject-route-node-pin { border-color: #bce7ff; }
.compact .subject-route-node { cursor: pointer; }
.compact .constellation-center strong { font-size: 99px; }
.compact .constellation-center.two-loops strong { font-size: 69px; }
.miniature .constellation-center > :not(.iconify) { display: none; }
.miniature .constellation-center .iconify { font-size: 235px; }
.miniature .subject-route-node { pointer-events: none; }
.miniature .subject-route-node-pin { font-size: 0; }
</style>
