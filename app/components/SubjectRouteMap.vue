<script setup lang="ts">
import type { SubjectSlug } from '#shared/learning'
import type { RouteClip, RoutePoint, SubjectRouteLesson } from '~/utils/subject-route'
import { createConstellation } from '~/utils/subject-constellation'
import SubjectRouteScene from './SubjectRouteScene.vue'

const props = defineProps<{
  subject: SubjectSlug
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
const highlighted = ref<string>()
const directory = useTemplateRef<HTMLElement>('directory')
let worldMotion: Animation | undefined
let pointerMoved = false
let dragOrigin: { id: number, x: number, y: number, left: number, top: number } | null = null

const mapTheme = computed(() => ({ '--map-accent': props.accent, '--map-tint': props.tint }))
const constellation = computed(() => createConstellation(props.subject, props.entries))
const compactPoints = computed(() => {
  const paths = new Set(props.visiblePaths)
  return constellation.value.points.filter(point => paths.has(point.path))
})
const clip = computed<RouteClip>(() => ({ x: 0, y: 0, width: constellation.value.width, height: constellation.value.height }))
const compactScale = computed(() => Math.min(
  (compactWidth.value || 400) / clip.value.width,
  (compactHeight.value || 350) / clip.value.height
))
const scale = computed(() => expanded.value ? zoom.value : compactScale.value)
const current = computed(() => constellation.value.points.find(point => point.state === 'current') ?? constellation.value.points[0] ?? constellation.value.start)
const currentLesson = computed(() => props.entries.find(entry => entry.state === 'current'))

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
  if (!expanded.value) {
    const link = directory.value?.querySelector<HTMLElement>('[aria-current="step"]')
    if (focus) link?.focus({ preventScroll: true })
    if (directory.value) directory.value.scrollTop = link ? link.offsetTop - 6 : 0
    return
  }
  if (zoom.value < 0.7) {
    zoom.value = 0.85
    void nextTick(() => alignCurrent(focus))
    return
  }
  const area = viewport.value
  const link = area?.querySelector<HTMLElement>('[aria-current="step"]')
  if (!area || !link) {
    alignCamera(current.value)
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
  const origin = area.getBoundingClientRect()
  highlighted.value = undefined
  zoom.value = compactScale.value
  worldMotion?.cancel()
  expanded.value = true
  wheelActive.value = activateWheel
  emit('expanded', true)
  void nextTick(() => {
    if (!expanded.value) return
    fitRoute()
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const bounds = area.getBoundingClientRect()
      const dx = origin.left + origin.width / 2 - bounds.left - bounds.width / 2
      const dy = origin.top + origin.height / 2 - bounds.top - bounds.height / 2
      worldMotion = area.querySelector('.subject-route-world')?.animate(
        [{ transform: `translate(${dx}px, ${dy}px) scale(${compactScale.value / zoom.value})` }, { transform: 'none' }],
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
    alignCurrent()
    if (opener?.isConnected) opener.focus({ preventScroll: true })
    opener = null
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
  if (!expanded.value || !area || event.pointerType !== 'mouse' || event.button !== 0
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
  alignCurrent()
  document.addEventListener('pointerdown', releaseWheelOutside, true)
})
onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  document.removeEventListener('pointerdown', releaseWheelOutside, true)
  worldMotion?.cancel()
})
watch(() => props.visiblePaths, () => {
  highlighted.value = undefined
  if (expanded.value) fitRoute()
  else alignCurrent()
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
        :layout="constellation"
        :clip="clip"
        :scale="scale"
        :subject="subject"
        :highlighted="highlighted"
        :paths="expanded ? undefined : visiblePaths"
      />
    </div>

    <ol
      v-if="!expanded"
      ref="directory"
      class="route-directory"
      :start="compactPoints[0]?.number"
      aria-label="Темы по порядку"
    >
      <li
        v-for="point in compactPoints"
        :key="point.path"
      >
        <NuxtLink
          class="subject-route-node"
          :to="point.path"
          :data-x="point.x"
          :data-y="point.y"
          :data-state="point.state"
          :aria-current="point.state === 'current' ? 'step' : undefined"
          @mouseenter="highlighted = point.path"
          @mouseleave="highlighted = undefined"
          @focus="highlighted = point.path"
          @blur="highlighted = undefined"
        >
          <span class="directory-number">{{ String(point.number).padStart(2, '0') }}</span>
          <strong>{{ point.title }}</strong>
          <span v-if="point.state === 'current'">Открыть урок</span>
          <span
            v-else-if="point.state === 'done'"
            class="directory-done"
          ><UIcon name="i-lucide-circle-check" /> Пройдено</span>
          <span v-else-if="point.state === 'review'">Повторить</span>
          <UIcon
            v-else
            :name="point.state === 'placeholder' ? 'i-lucide-clock' : 'i-lucide-arrow-right'"
            :aria-label="point.state === 'placeholder' ? 'В разработке' : undefined"
          />
        </NuxtLink>
      </li>
    </ol>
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
  cursor: zoom-in;
  scrollbar-width: thin;
  touch-action: pan-x pan-y pinch-zoom;
}

.subject-route-viewport {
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
.subject-route-map-expanded .subject-route-viewport { cursor: grab; }
.subject-route-map-frame:not(.subject-route-map-expanded) {
  display: grid;
  contain: size;
  min-height: 0;
  grid-template-columns: minmax(0, 1.22fr) minmax(330px, 1fr);
  grid-template-rows: minmax(0, 1fr);
  background: #101d36;
}
.route-directory {
  position: relative;
  container-type: size;
  min-height: 0;
  overflow-y: auto;
  list-style: none;
  padding: 10px;
  color: #eff6ff;
  background: #182943;
  scrollbar-width: thin;
  scrollbar-color: #425777 #172740;
}
.route-directory .subject-route-node {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: clamp(40px, 12.5cqh, 68px);
  padding: 5px 12px;
  border-radius: 11px;
  font-size: 14px;
  line-height: 1.3;
}
.route-directory strong { flex: 1; font-weight: 730; }
.route-directory .directory-done { display: inline-flex; gap: 4px; align-items: center; color: #94efcc; font-size: 12px; font-weight: 750; }
.directory-number {
  display: grid;
  flex: none;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 1px solid #6281a7;
  border-radius: 50%;
  font-size: 12px;
  font-weight: 850;
}
.route-directory [data-state="placeholder"] { color: #b5c6de; }
.route-directory [aria-current] { background: #304669; }
.route-directory [aria-current] .directory-number { background: #ffdf95; color: #142846; border-color: #ffdf95; }
.route-directory [aria-current] span:last-child { color: #ffdf95; font-size: 12px; font-weight: 800; }
.route-directory a:hover, .route-directory a:focus-visible { background: #344f76; }
.route-directory .iconify { flex: none; }
@media (max-width: 850px) {
  .subject-route-map-frame:not(.subject-route-map-expanded) {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1.25fr) minmax(96px, 1fr);
  }
  .subject-route-map-frame:not(.subject-route-map-expanded) .subject-route-viewport { min-height: 0; }
  .route-directory { padding: 5px; }
  .route-directory .subject-route-node { gap: 7px; padding: 6px; font-size: 13px; }
  .route-directory [aria-current] span:last-child { font-size: 11px; }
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
