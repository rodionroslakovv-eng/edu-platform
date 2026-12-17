<script setup lang="ts">
import type { SubjectSlug } from '#shared/learning'
import type { RouteClip, RoutePoint, SubjectRouteLesson } from '~/utils/subject-route'
import { createSubjectRouteLayout, routeArea } from '~/utils/subject-route'
import { createConstellation } from '~/utils/subject-constellation'
import SubjectRouteScene from './SubjectRouteScene.vue'

const props = defineProps<{
  title: string
  subject: SubjectSlug
  topic: string
  accent: string
  tint: string
  entries: SubjectRouteLesson[]
  visiblePaths: string[]
}>()
const emit = defineEmits<{ expanded: [value: boolean] }>()
const frame = useTemplateRef<HTMLElement>('map-frame')
const viewport = useTemplateRef<HTMLElement>('map-viewport')
const compactWidth = ref(0)
const compactHeight = ref(0)
const narrowMap = ref(false)
const expanded = ref(false)
const minZoom = 0.04
const maxZoom = 1.55
const zoom = ref(1)
const dragging = ref(false)
const wheelActive = ref(false)
const helpId = useId()
let resizeObserver: ResizeObserver | undefined
let opener: HTMLElement | null = null
let compactCamera: RoutePoint | undefined
let worldMotion: Animation | undefined
let pointerMoved = false
let dragOrigin: { id: number, x: number, y: number, left: number, top: number } | null = null

const mapTheme = computed(() => ({ '--map-accent': props.accent, '--map-tint': props.tint }))
const layout = computed(() => createSubjectRouteLayout(props.title, props.entries))
const constellation = computed(() => createConstellation(props.subject, props.entries))
const compactPoints = computed(() => {
  const paths = new Set(props.visiblePaths)
  return layout.value.points.filter(point => paths.has(point.path))
})
const compactClip = computed(() => {
  const { width, height, points, start, finish } = layout.value
  const visible: RoutePoint[] = [...compactPoints.value]
  if (compactPoints.value[0]?.path === points[0]?.path) visible.push(start)
  if (compactPoints.value.at(-1)?.path === points.at(-1)?.path) visible.push(finish)
  return routeArea(visible, width, height)
})
const worldClip = computed<RouteClip>(() => ({ x: 0, y: 0, width: constellation.value.width, height: constellation.value.height }))
const compactScale = computed(() => Math.max(
  compactWidth.value < 600 ? 0.83 : 0.75,
  Math.min(1.1, (compactWidth.value || 830) / compactClip.value.width)
))
const clip = computed(() => expanded.value ? worldClip.value : compactClip.value)
const scale = computed(() => expanded.value ? zoom.value : compactScale.value)
const current = computed(() => layout.value.points.find(point => point.state === 'current') ?? layout.value.points[0] ?? layout.value.start)
const currentLesson = computed(() => props.entries.find(entry => entry.state === 'current'))
const compactFocus = computed(() => compactPoints.value.find(point => point.state === 'current') ?? compactPoints.value[0] ?? current.value)

function worldAt(area: HTMLElement, offset: RoutePoint, areaClip: RouteClip, magnification: number): RoutePoint {
  const freeX = Math.max(0, area.clientWidth - areaClip.width * magnification) / 2
  const freeY = Math.max(0, area.clientHeight - areaClip.height * magnification) / 2
  return {
    x: areaClip.x + (area.scrollLeft + offset.x - freeX) / magnification,
    y: areaClip.y + (area.scrollTop + offset.y - freeY) / magnification
  }
}

function alignCamera(point: RoutePoint, offset?: RoutePoint) {
  const area = viewport.value
  if (!area) return
  const { width, height, x, y } = clip.value
  const magnification = scale.value
  const freeX = Math.max(0, area.clientWidth - width * magnification) / 2
  const freeY = Math.max(0, area.clientHeight - height * magnification) / 2
  const anchor = offset ?? { x: area.clientWidth / 2, y: area.clientHeight / 2 }
  area.scrollTo({
    left: (point.x - x) * magnification + freeX - anchor.x,
    top: (point.y - y) * magnification + freeY - anchor.y
  })
}

function viewportCenter(area: HTMLElement): RoutePoint {
  return worldAt(area, { x: area.clientWidth / 2, y: area.clientHeight / 2 }, clip.value, scale.value)
}

function alignCurrent(focus = false) {
  if (expanded.value && zoom.value < 0.7) {
    zoom.value = 0.85
    void nextTick(() => alignCurrent(focus))
    return
  }
  const area = viewport.value
  const link = area?.querySelector<HTMLElement>('[aria-current="step"]')
  if (!area || !link) {
    alignCamera(expanded.value ? current.value : compactFocus.value)
    return
  }
  const bounds = area.getBoundingClientRect()
  const step = link.getBoundingClientRect()
  area.scrollBy(
    step.left + step.width / 2 - bounds.left - area.clientWidth / 2,
    step.top + step.height / 2 - bounds.top - area.clientHeight / 2
  )
  if (focus) link.focus({ preventScroll: true })
}

function adjustZoom(value: number, point?: RoutePoint, offset?: RoutePoint) {
  const area = viewport.value
  if (!expanded.value || !area) return
  const target = point ?? viewportCenter(area)
  zoom.value = Math.min(maxZoom, Math.max(minZoom, value))
  void nextTick(() => alignCamera(target, offset))
}

function fitRoute() {
  const area = viewport.value
  if (!area) return
  const { width, height } = constellation.value
  adjustZoom(Math.min(1, area.clientWidth / width, (area.clientHeight - 88) / height), {
    x: width / 2, y: height / 2
  })
}

function open(trigger?: HTMLElement, activateWheel = false) {
  const area = viewport.value
  if (!area || expanded.value) return
  opener = trigger ?? area
  compactCamera = viewportCenter(area)
  zoom.value = compactScale.value
  worldMotion?.cancel()
  expanded.value = true
  wheelActive.value = activateWheel
  emit('expanded', true)
  void nextTick(() => {
    if (!expanded.value) return
    fitRoute()
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      worldMotion = area.querySelector('.subject-route-world')?.animate(
        [{ transform: 'scale(.88)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
        { duration: 380, easing: 'ease-out' }
      )
    }
    area.focus({ preventScroll: true })
  })
}

function close() {
  if (!expanded.value) return
  worldMotion?.cancel()
  expanded.value = false
  wheelActive.value = false
  emit('expanded', false)
  void nextTick(() => {
    if (expanded.value) return
    alignCamera(compactCamera ?? compactFocus.value)
    if (opener?.isConnected) opener.focus({ preventScroll: true })
    opener = null
    compactCamera = undefined
  })
}

function clickBackground(event: MouseEvent) {
  const wasDragging = pointerMoved
  pointerMoved = false
  if (wasDragging || !(event.target instanceof Element) || event.target.closest('a,button')) return
  if (expanded.value) {
    wheelActive.value = true
    viewport.value?.focus({ preventScroll: true })
  } else open(viewport.value ?? undefined, true)
}

function releaseWheelOutside(event: PointerEvent) {
  if (wheelActive.value && event.target instanceof Node && !frame.value?.contains(event.target)) wheelActive.value = false
}

function zoomWheel(event: WheelEvent) {
  const area = viewport.value
  if (!area || !expanded.value || !wheelActive.value || event.ctrlKey || event.metaKey
    || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
  event.preventDefault()
  const bounds = area.getBoundingClientRect()
  const offset = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
  const anchor = worldAt(area, offset, clip.value, scale.value)
  const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? area.clientHeight : 1
  const speed = Math.max(-0.32, Math.min(0.32, -event.deltaY * multiplier * 0.0016))
  adjustZoom(zoom.value * Math.exp(speed), anchor, offset)
}

function startDrag(event: PointerEvent) {
  const area = viewport.value
  pointerMoved = false
  if (!area || event.pointerType !== 'mouse' || event.button !== 0
    || (event.target instanceof Element && event.target.closest('a,button'))) return
  event.preventDefault()
  area.focus({ preventScroll: true })
  dragOrigin = { id: event.pointerId, x: event.clientX, y: event.clientY, left: area.scrollLeft, top: area.scrollTop }
  area.setPointerCapture(event.pointerId)
  dragging.value = true
}

function moveDrag(event: PointerEvent) {
  const area = viewport.value
  if (!area || dragOrigin?.id !== event.pointerId) return
  const dx = dragOrigin.x - event.clientX
  const dy = dragOrigin.y - event.clientY
  if (Math.hypot(dx, dy) > 5) pointerMoved = true
  area.scrollLeft = dragOrigin.left + dx
  area.scrollTop = dragOrigin.top + dy
}

function stopDrag() {
  dragOrigin = null
  dragging.value = false
}

function panKey(event: KeyboardEvent) {
  const area = viewport.value
  if (!area || event.target !== area) return
  if (event.key === 'Enter' && !expanded.value) {
    event.preventDefault()
    open(area)
    return
  }
  const distance = event.shiftKey ? 250 : 75
  const x = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')
  const y = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp')
  if (!(x || y)) return
  event.preventDefault()
  area.scrollBy(x * distance, y * distance)
}

function handleEscape(event: KeyboardEvent) {
  if (!expanded.value) return
  event.preventDefault()
  event.stopPropagation()
  close()
}

onMounted(() => {
  const area = viewport.value
  if (!area) return
  compactWidth.value = area.clientWidth
  compactHeight.value = area.clientHeight
  resizeObserver = new ResizeObserver(() => {
    narrowMap.value = area.clientWidth <= 535
    if (expanded.value) {
      if (zoom.value < 0.5) fitRoute()
      return
    }
    compactWidth.value = area.clientWidth
    compactHeight.value = area.clientHeight
  })
  resizeObserver.observe(area)
  document.addEventListener('pointerdown', releaseWheelOutside, true)
})
onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  document.removeEventListener('pointerdown', releaseWheelOutside, true)
  worldMotion?.cancel()
})
watch([compactClip, compactWidth, compactHeight], () => {
  if (!expanded.value && !compactCamera) alignCurrent()
}, { flush: 'post' })
watch(() => props.visiblePaths, () => {
  if (expanded.value) fitRoute()
}, { flush: 'post' })
defineExpose({ open, close, alignCurrent })
</script>

<template>
  <div
    id="subject-route-map"
    ref="map-frame"
    class="subject-route-map-frame"
    :class="{ 'subject-route-map-expanded': expanded }"
    :style="mapTheme"
    :role="expanded ? 'region' : undefined"
    :aria-label="expanded ? 'Карта маршрута' : undefined"
    :data-wheel-zoom="expanded ? wheelActive : undefined"
    @keydown.esc="handleEscape"
  >
    <header
      v-if="expanded"
      class="subject-route-toolbar"
    >
      <div class="subject-route-tools">
        <button
          type="button"
          aria-label="К текущей капсуле"
          title="К текущей капсуле"
          @click="alignCurrent()"
        >
          <UIcon name="i-lucide-locate-fixed" />
        </button>
        <button
          type="button"
          aria-label="Вместить маршрут"
          title="Вместить маршрут"
          @click="fitRoute"
        >
          <UIcon name="i-lucide-maximize" />
        </button>
        <div class="subject-route-zoom">
          <button
            type="button"
            aria-label="Уменьшить карту"
            :disabled="zoom <= minZoom"
            @click="adjustZoom(zoom / 1.25)"
          >
            <UIcon name="i-lucide-minus" />
          </button>
          <span>{{ Math.round(zoom * 100) }}%</span>
          <button
            type="button"
            aria-label="Увеличить карту"
            :disabled="zoom >= maxZoom"
            @click="adjustZoom(zoom * 1.25)"
          >
            <UIcon name="i-lucide-plus" />
          </button>
        </div>
        <button
          type="button"
          aria-label="Закрыть карту"
          title="Закрыть карту"
          @click="close"
        >
          <UIcon name="i-lucide-minimize-2" />
        </button>
      </div>
    </header>

    <div
      ref="map-viewport"
      class="learning-route-map subject-route-viewport"
      :class="{ 'subject-route-dragging': dragging }"
      :aria-label="expanded ? 'Область карты' : 'Маршрут капсул'"
      :aria-describedby="expanded ? helpId : undefined"
      role="region"
      tabindex="0"
      @click="clickBackground"
      @pointerdown="startDrag"
      @pointermove="moveDrag"
      @pointerup="stopDrag"
      @pointercancel="stopDrag"
      @lostpointercapture="stopDrag"
      @keydown="panKey"
      @wheel="zoomWheel"
    >
      <SubjectRouteScene
        :layout="expanded ? constellation : layout"
        :clip="clip"
        :scale="scale"
        :subject="subject"
        :topic="topic"
        :accent="accent"
        :paths="expanded ? undefined : visiblePaths"
      />
    </div>

    <NuxtLink
      v-if="expanded && narrowMap && currentLesson && zoom < 0.19"
      :to="currentLesson.path"
      class="map-continue"
      :aria-label="`Открыть текущую капсулу №${currentLesson.number}`"
    >
      <span><small>Капсула {{ currentLesson.number }}</small>{{ currentLesson.title }}</span>
      <UIcon name="i-lucide-arrow-right" />
    </NuxtLink>
    <p
      v-if="expanded"
      :id="helpId"
      class="subject-route-hint"
    >
      <UIcon
        :name="wheelActive ? 'i-lucide-mouse' : 'i-lucide-hand'"
        aria-hidden="true"
      />
      {{ wheelActive ? 'Колесо меняет масштаб' : 'Кликни по карте, чтобы менять масштаб колесом' }}
    </p>
  </div>
</template>

<style scoped>
.subject-route-map-frame {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  background: #f2f4ed;
  color: #172642;
}

.subject-route-toolbar {
  position: absolute;
  z-index: 3;
  inset: 8px 8px auto;
  pointer-events: none;
}

.subject-route-tools, .subject-route-zoom { display: flex; align-items: center; gap: 5px; }
.subject-route-tools { flex-wrap: wrap; }
.subject-route-tools > :last-child { margin-inline-start: auto; }
.subject-route-tools button {
  display: grid;
  flex: none;
  width: 39px;
  min-height: 39px;
  place-items: center;
  border: 1px solid #e2e4dd;
  border-radius: 9px;
  background: #fffdfa;
  color: #34445c;
  font-size: 16px;
  pointer-events: auto;
}

.subject-route-tools button:hover:enabled { border-color: var(--map-accent); background: var(--map-tint); }
.subject-route-tools button:disabled { opacity: .38; }
.subject-route-zoom { gap: 3px; border-radius: 9px; background: #fffdfa; }
.subject-route-zoom > span { min-width: 36px; color: #59647a; text-align: center; font-size: 11px; font-weight: 800; }

.subject-route-viewport {
  position: relative;
  display: flex;
  flex: 1;
  width: 100%;
  min-width: 0;
  min-height: 120px;
  overflow: auto;
  overscroll-behavior: contain;
  contain: size;
  background: radial-gradient(circle, #57745b38 1px, transparent 1.2px) 4px 4px / 22px 22px #f2f4ed;
  cursor: grab;
  scrollbar-width: thin;
  touch-action: pan-x pan-y pinch-zoom;
}

.subject-route-map-expanded .subject-route-viewport {
  background:
    radial-gradient(ellipse at 32% 20%, #3053865c, transparent 55%),
    radial-gradient(ellipse at 80% 85%, #49477a55, transparent 58%),
    radial-gradient(circle, #fff9 1px, transparent 1.2px) 8px 27px / 137px 157px,
    radial-gradient(circle, #92caed77 .8px, transparent 1.1px) 0 0 / 83px 73px,
    radial-gradient(circle, #98b0db44 .7px, transparent 1px) 17px 8px / 49px 61px,
    #101d36;
  scrollbar-color: #425777 #172740;
}
.subject-route-map-expanded .subject-route-hint {
  background: #192b49dc;
  border-color: #ffffff21;
  color: #ccd9ed;
}
.subject-route-viewport:focus-visible { outline: 2px solid var(--map-accent); outline-offset: -2px; }
.subject-route-dragging { cursor: grabbing; user-select: none; }

.map-continue { display: none; }
@media (max-width: 535px) and (min-height: 690px) {
  .map-continue {
    display: flex;
    position: absolute;
    inset: auto 14px 14px;
    padding: 10px 14px;
    justify-content: space-between;
    gap: 10px;
    align-items: center;
    color: white;
    background: #223a60;
    border: 1px solid #7ba3d555;
    border-radius: 14px;
    font-size: 14px;
    font-weight: 800;
    line-height: 1.3;
  }
  .map-continue small { display: block; color: #ffdb99; margin-bottom: 3px; }
  .map-continue .iconify { flex: none; font-size: 21px; }
}

.subject-route-hint {
  position: absolute;
  bottom: 12px;
  left: 13px;
  display: flex;
  align-items: center;
  gap: 6px;
  margin-right: 13px;
  padding: 6px 9px;
  border: 1px solid #dde4db;
  border-radius: 8px;
  background: #fffdfaf5;
  color: #4c5f54;
  font-size: 11px;
  font-weight: 800;
  pointer-events: none;
}

@media (max-width: 535px) {
  .subject-route-tools button { width: 36px; min-height: 36px; }
}

@media (hover: none), (max-width: 535px), (max-height: 650px) {
  .subject-route-hint { display: none; }
}
</style>
