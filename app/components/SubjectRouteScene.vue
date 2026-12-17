<script setup lang="ts">
import type { SubjectSlug } from '#shared/learning'
import type { RouteClip, RoutePoint, SubjectRouteLayout } from '~/utils/subject-route'
import { routeCurves } from '~/utils/subject-route'
import RouteTopicBackdrop from './RouteTopicBackdrop.vue'

const props = defineProps<{
  layout: SubjectRouteLayout
  clip: RouteClip
  scale: number
  subject: SubjectSlug
  topic: string
  accent: string
  paths?: string[]
}>()
const emit = defineEmits<{ lesson: [event: MouseEvent] }>()
const canvas = useTemplateRef<HTMLCanvasElement>('route-canvas')
const compact = computed(() => props.paths !== undefined)
const points = computed(() => {
  if (!props.paths) return props.layout.points
  const paths = new Set(props.paths)
  return props.layout.points.filter(point => paths.has(point.path))
})
const showsStart = computed(() => points.value[0]?.path === props.layout.points[0]?.path && points.value.length)
const showsFinish = computed(() => points.value.at(-1)?.path === props.layout.points.at(-1)?.path && points.value.length)
const worldStyle = computed(() => ({
  width: `${props.clip.width * props.scale}px`,
  height: `${props.clip.height * props.scale}px`
}))
const surfaceStyle = computed(() => ({
  width: `${props.layout.width}px`,
  height: `${props.layout.height}px`,
  transform: `matrix(${props.scale}, 0, 0, ${props.scale}, ${-props.clip.x * props.scale}, ${-props.clip.y * props.scale})`
}))

function position(point: RoutePoint) {
  return { left: `${point.x}px`, top: `${point.y}px` }
}

function draw() {
  const context = canvas.value?.getContext('2d')
  if (!context) return
  const { points, start, finish, width, height } = props.layout
  context.clearRect(0, 0, width, height)
  const route = [start, ...points, finish]
  const selected = props.paths ? new Set(props.paths) : null
  context.lineCap = 'round'
  context.lineJoin = 'round'
  for (let index = 1; index < route.length; index++) {
    if (selected && !selected.has(points[index - 2]?.path ?? '') && !selected.has(points[index - 1]?.path ?? '')) continue
    const from = route[index - 1]!
    const to = route[index]!
    const state = points[index - 1]?.state
    const reached = state === 'current' || state === 'done'
    context.beginPath()
    context.moveTo(from.x, from.y)
    for (const { firstHandle, secondHandle, to: destination } of routeCurves(from, to)) {
      context.bezierCurveTo(firstHandle.x, firstHandle.y, secondHandle.x, secondHandle.y, destination.x, destination.y)
    }
    context.strokeStyle = '#fffdfa'
    context.lineWidth = 13
    context.stroke()
    context.strokeStyle = reached ? props.accent : '#7a9182'
    context.globalAlpha = 0.24
    context.lineWidth = 9
    context.stroke()
    context.globalAlpha = 1
    context.lineWidth = reached ? 4.5 : 3.5
    context.stroke()
  }
}

onMounted(draw)
watch(() => [props.layout, props.accent, props.paths], draw, { flush: 'post' })
</script>

<template>
  <div
    class="subject-route-world"
    :style="worldStyle"
  >
    <div
      class="subject-route-surface"
      :style="surfaceStyle"
    >
      <div
        class="subject-route-decoration-bounds"
        :style="{ left: `${clip.x}px`, top: `${clip.y}px`, width: `${clip.width}px`, height: `${clip.height}px` }"
        aria-hidden="true"
      >
        <RouteTopicBackdrop
          class="subject-route-decor"
          :subject="subject"
          :topic="topic"
        />
      </div>
      <canvas
        ref="route-canvas"
        :width="layout.width"
        :height="layout.height"
        aria-hidden="true"
      />
      <span
        v-if="showsStart"
        class="subject-route-endpoint"
        :style="position(layout.start)"
        aria-hidden="true"
      ><UIcon name="i-lucide-map-pin" /> Начало</span>
      <ol
        class="subject-route-track"
        :start="points[0]?.number"
        aria-label="Темы по порядку"
      >
        <li
          v-for="point in points"
          :key="point.path"
        >
          <NuxtLink
            :id="compact && point.state === 'current' ? 'current-route-step' : undefined"
            :to="point.path"
            :style="position(point)"
            :data-x="point.x"
            :data-y="point.y"
            :data-state="point.state"
            :aria-current="point.state === 'current' ? 'step' : undefined"
            class="subject-route-node"
            @click="emit('lesson', $event)"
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
      <span
        v-if="showsFinish"
        class="subject-route-endpoint"
        :style="position(layout.finish)"
        aria-hidden="true"
      ><UIcon name="i-lucide-flag" /> Финиш</span>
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

.subject-route-decoration-bounds { position: absolute; pointer-events: none; }
.subject-route-decor { --path-accent: var(--map-accent); --path-tint: var(--map-tint); opacity: .65; pointer-events: none; }
.subject-route-surface canvas { position: absolute; z-index: 1; inset: 0; pointer-events: none; }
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

.subject-route-endpoint {
  position: absolute;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 5px;
  min-height: 25px;
  padding: 2px 7px;
  transform: translate(-50%, -50%);
  border: 1px solid #c5d1c6;
  border-radius: 15px;
  background: #fffdfa;
  color: #425749;
  font-size: 11px;
  font-weight: 850;
  white-space: nowrap;
}
</style>
