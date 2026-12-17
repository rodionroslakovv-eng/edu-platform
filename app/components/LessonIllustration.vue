<script setup lang="ts">
import type { Application, Ticker } from 'pixi.js'
import type { LessonGuide, SubjectSlug } from '#shared/learning'
import { labParameters, labReadout, timelineLabels } from '~/utils/lesson-lab'
import { createSubjectScene, lessonVisualSize } from '~/utils/lesson-visual'
import { createPhysicsScene, physicsSceneSize } from '~/utils/physics-scene'

const props = defineProps<{
  illustration: NonNullable<LessonGuide['illustration']>
  subject: SubjectSlug
  lesson: string
  mode: 'intro' | 'forecast' | 'explore' | 'review'
  previewVariant?: number
  exampleStep?: number
  workedView?: NonNullable<LessonGuide['exampleViews']>[number]
}>()
const emit = defineEmits<{ observation: [text: string] }>()

const zoomDialog = useTemplateRef<HTMLDialogElement>('zoom-dialog')
const zoomButton = useTemplateRef<HTMLButtonElement>('zoom-button')
const enlarged = ref(false)

async function toggleSize() {
  if (enlarged.value) {
    zoomDialog.value?.close()
    return
  }
  enlarged.value = true
  await nextTick()
  zoomDialog.value?.showModal()
  zoomButton.value?.focus()
}

async function restoreSize() {
  enlarged.value = false
  await nextTick()
  zoomButton.value?.focus({ preventScroll: true })
}

const host = useTemplateRef<HTMLElement>('canvas-host')
const variant = defineModel<number>('variant', { default: 0 })
const guided = computed(() => props.mode === 'intro')
const picked = computed(() => props.workedView?.variant ?? (guided.value ? (props.previewVariant ?? 0) : variant.value))
const showControls = computed(() => !props.workedView && (props.mode === 'explore' || props.mode === 'review'))
const showPresets = computed(() => props.lesson !== 'motion' || props.mode !== 'explore')
const ready = ref(false)
const drawn = ref(false)
const reducedMotion = ref(false)
const playbackOverride = ref<boolean>()
const autoplay = computed(() => playbackOverride.value ?? !reducedMotion.value)
const panel = computed(() => props.illustration.variants[picked.value]!)
const isPond = props.lesson === 'ecosystems'
const pondTask = computed(() => isPond && props.exampleStep)
const foodSpots = ref<1 | 2>(1)
const temperature = ref(20)
const largeScreen = ref(false)
const pondInstruction = computed(() => {
  if (props.exampleStep === 1) return 'Посмотри, куда плывут рыбы. Если убрать их из пруда, что всё ещё можно будет измерить?'
  if (props.exampleStep === 2) return 'Уменьши свет до 30% и измени температуру воды. Какие показания можно снять с приборов?'
  return 'Переключи одну кормушку на две. Сравни, как меняются пути рыб, когда корм лежит в разных местах.'
})
const parameter = labParameters[props.lesson]
const amount = ref(parameter?.start ?? 0)
const sceneAmount = computed(() => props.workedView?.angle ?? (guided.value ? (preset(picked.value) ?? amount.value) : amount.value))
const position = ref(0)
const finished = computed(() => !isPond && position.value === 1)
const motionEnabled = computed(() => autoplay.value && !finished.value)
const playLabel = computed(() => motionEnabled.value ? 'Пауза' : finished.value ? 'Воспроизвести' : 'Продолжить')
const scenePosition = computed(() => props.workedView ? 1 : position.value)
const timelinePosition = computed(() => Math.round(position.value * 100))
const readout = computed(() => labReadout(props.lesson, picked.value, sceneAmount.value, isPond ? 1 : scenePosition.value))
const observation = computed(() => readout.value?.note ?? panel.value.explanation)
const duration = isPond ? 6000 : (props.subject === 'physics' ? 4800 : 3000)
let visible = false
let app: Application | undefined
let scene: ReturnType<typeof createSubjectScene> | undefined
let observer: IntersectionObserver | undefined
let preference: MediaQueryList | undefined
let disposed = false

watch(observation, text => emit('observation', text), { immediate: true })

function paint() {
  scene?.paint(pondTask.value ? 0 : picked.value, sceneAmount.value, scenePosition.value, props.workedView?.labels,
    pondTask.value ? { foodSpots: foodSpots.value, temperature: temperature.value } : undefined)
}

watch([pondTask, foodSpots, temperature], () => {
  paint()
  app?.render()
})

function updateScreen() {
  largeScreen.value = window.innerWidth > 760 && window.innerHeight >= 780
}

function syncPlayback() {
  if (!app) return
  if (!props.workedView && motionEnabled.value && visible && !document.hidden) app.start()
  else app.stop()
}

function frame(ticker: Ticker) {
  const next = position.value + ticker.deltaMS / duration
  position.value = isPond ? next % 1 : Math.min(next, 1)
  paint()
  if (finished.value) syncPlayback()
}

function resetPlayback() {
  if (!isPond) position.value = autoplay.value ? 0 : 1
  paint()
  app?.render()
  syncPlayback()
}

function updateMotionPreference() {
  reducedMotion.value = preference?.matches ?? false
  playbackOverride.value = undefined
  resetPlayback()
}

function preset(index: number) {
  switch (props.lesson) {
    case 'speed': return index ? 15 : 0
    case 'lines-and-angles': return props.illustration.variants[index]?.angle
    case 'substances': return index ? 2 : 0
    default: return undefined
  }
}

function selected(index: number) {
  if (props.lesson === 'substances') return index === Number(amount.value > 0)
  const value = preset(index)
  return value === undefined ? picked.value === index : value === amount.value
}

function applyVariant(index: number) {
  const value = preset(index)
  if (value !== undefined) amount.value = value
  resetPlayback()
}

function select(index: number) {
  if (variant.value === index) applyVariant(index)
  else variant.value = index
}

watch(variant, applyVariant)
watch(() => props.previewVariant, () => {
  if (guided.value) resetPlayback()
})
watch([() => props.mode, () => props.workedView], () => {
  paint()
  app?.render()
  syncPlayback()
})

function adjust(event: Event, control: 'position' | 'amount') {
  const value = (event.target as HTMLInputElement).valueAsNumber
  if (control === 'position') {
    position.value = value / 100
  } else {
    amount.value = value
    if (!isPond) position.value = 1
  }
  if (!isPond && control === 'position') playbackOverride.value = false
  paint()
  app?.render()
  syncPlayback()
}

function togglePlayback() {
  playbackOverride.value = !motionEnabled.value
  if (finished.value) resetPlayback()
  else syncPlayback()
}

onMounted(async () => {
  ready.value = true
  updateScreen()
  window.addEventListener('resize', updateScreen)
  preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  updateMotionPreference()
  preference.addEventListener('change', updateMotionPreference)
  let instance: Application | undefined
  try {
    const pixi = await import('pixi.js')
    if (disposed) return
    instance = new pixi.Application()
    await instance.init({
      ...(props.subject === 'physics' ? physicsSceneSize : lessonVisualSize),
      preference: 'canvas',
      backgroundAlpha: 0,
      resolution: isPond ? Math.min(window.devicePixelRatio, 1.5) : 2,
      autoDensity: true,
      autoStart: false,
      sharedTicker: false
    })
    if (disposed || !host.value) {
      instance.destroy({ removeView: true }, { children: true })
      return
    }
    app = instance
    scene = props.subject === 'physics' ? createPhysicsScene(pixi, props.lesson) : createSubjectScene(pixi, props.subject, props.lesson)
    instance.stage.addChild(scene.view)
    paint()
    instance.render()
    instance.ticker.maxFPS = isPond ? 60 : 35
    instance.ticker.add(frame)
    const canvas = instance.canvas
    canvas.setAttribute('aria-hidden', 'true')
    host.value.appendChild(canvas)
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(([entry]) => {
        visible = Boolean(entry?.isIntersecting)
        syncPlayback()
      }, { threshold: 0.15 })
      observer.observe(host.value)
    } else {
      visible = true
      syncPlayback()
    }
    drawn.value = true
    document.addEventListener('visibilitychange', syncPlayback)
  } catch {
    // Static terms and explanations remain available without a canvas.
    if (instance?.renderer && instance.ticker) instance.destroy({ removeView: true }, { children: true })
    app = undefined
    scene = undefined
  }
})

onBeforeUnmount(() => {
  disposed = true
  window.removeEventListener('resize', updateScreen)
  observer?.disconnect()
  preference?.removeEventListener('change', updateMotionPreference)
  document.removeEventListener('visibilitychange', syncPlayback)
  app?.destroy({ removeView: true }, { children: true })
})
</script>

<template>
  <div class="lesson-model-host">
    <dialog
      ref="zoom-dialog"
      class="lesson-zoom-dialog"
      :aria-label="illustration.title"
      @close="restoreSize"
    />
    <Teleport
      :to="zoomDialog || 'body'"
      :disabled="!enlarged"
    >
      <figure class="lesson-model">
        <figcaption class="lesson-model-heading">
          <span><UIcon name="i-lucide-scan-line" /> {{ workedView ? 'Угол из задачи' : guided ? panel.label : illustration.title }}</span>
          <button
            v-if="drawn && !workedView"
            type="button"
            class="lesson-model-play"
            :aria-label="playLabel === 'Продолжить' ? 'Продолжить движение' : playLabel"
            :data-finished="finished"
            @click="togglePlayback"
          >
            <UIcon :name="motionEnabled ? 'i-lucide-pause' : finished ? 'i-lucide-rotate-ccw' : 'i-lucide-play'" />
            <span>{{ playLabel }}</span>
          </button>
          <button
            v-if="drawn"
            ref="zoom-button"
            class="lesson-model-play lesson-zoom"
            type="button"
            :aria-label="enlarged ? 'Свернуть модель' : 'Развернуть модель'"
            :title="enlarged ? 'Свернуть модель' : 'Развернуть модель'"
            @click="toggleSize"
          >
            <UIcon :name="enlarged ? 'i-lucide-minimize-2' : 'i-lucide-maximize-2'" />
          </button>
        </figcaption>
        <div class="lesson-model-display">
          <div
            class="lesson-model-plot"
            :data-subject="subject"
          >
            <div
              ref="canvas-host"
              class="lesson-model-canvas"
              aria-hidden="true"
            />
            <div
              v-if="drawn && isPond"
              class="lesson-pond-labels"
            >
              <span class="lesson-pond-light">Свет {{ sceneAmount }}%</span>
              <span
                v-if="pondTask"
                class="pond-temperature"
              >Вода {{ temperature }} °C</span>
              <span
                v-if="!picked && !pondTask"
                class="lesson-pond-plants"
              >{{ panel.terms[0]?.value }}</span>
              <span
                v-if="pondTask"
                class="lesson-pond-fish"
              >{{ foodSpots === 1 ? 'Одна кормушка' : 'Две кормушки' }}</span>
              <span
                v-else
                :class="picked ? 'lesson-pond-water' : 'lesson-pond-fish'"
              >{{ panel.terms[1]?.value }}</span>
            </div>
            <div
              v-if="!drawn"
              class="lesson-model-preview"
              aria-hidden="true"
            >
              <span
                v-for="term in panel.terms"
                :key="term.value"
              >
                <UIcon
                  v-if="term.icon"
                  :name="term.icon"
                />
                {{ term.value }}
              </span>
            </div>
          </div>
        </div>
        <div
          v-if="!parameter && !drawn"
          class="lesson-model-terms"
        >
          <template
            v-for="(term, index) in panel.terms"
            :key="index"
          >
            <span
              v-if="index && panel.connector"
              class="lesson-model-operator"
            >{{ panel.connector }}</span>
            <span><strong>{{ term.value }}</strong><small v-if="term.label">{{ term.label }}</small></span>
          </template>
        </div>
        <div
          v-if="readout && !isPond"
          class="lesson-lab-readout"
        >
          <span>{{ readout.label }}</span>
          <strong>{{ readout.value }}</strong>
        </div>
        <details
          v-if="showControls"
          class="lesson-model-settings"
          :open="mode === 'explore' || (!!exampleStep && largeScreen)"
        >
          <summary>Управление моделью <UIcon name="i-lucide-chevron-down" /></summary>
          <template v-if="pondTask">
            <p class="pond-instruction">
              <UIcon name="i-lucide-eye" />
              {{ pondInstruction }}
            </p>
            <div
              class="lesson-model-options"
              role="group"
              aria-label="Корм для рыб"
            >
              <button
                v-for="count in ([1, 2] as const)"
                :key="count"
                type="button"
                :aria-pressed="foodSpots === count"
                @click="foodSpots = count"
              >
                {{ count === 1 ? 'Одна кормушка' : 'Две кормушки' }}
              </button>
            </div>
          </template>
          <div
            v-else-if="showPresets"
            class="lesson-model-options"
            role="group"
            :aria-label="illustration.title"
          >
            <button
              v-for="(option, index) in illustration.variants"
              :key="option.label"
              type="button"
              :aria-pressed="selected(index)"
              :disabled="!ready"
              @click="select(index)"
            >
              {{ option.label }}
            </button>
          </div>
          <div class="lesson-lab-sliders">
            <label v-if="pondTask">
              <span>Температура воды <strong>{{ temperature }} °C</strong></span>
              <input
                v-model.number="temperature"
                type="range"
                min="10"
                max="30"
                aria-label="Температура воды"
              >
            </label>
            <label v-if="parameter">
              <span>{{ parameter.label }} <strong>{{ amount }}{{ parameter.unit }}</strong></span>
              <input
                type="range"
                :min="parameter.min"
                :max="parameter.max"
                :value="amount"
                :aria-label="parameter.label"
                :disabled="!ready"
                @input="adjust($event, 'amount')"
              >
            </label>
            <label v-if="subject !== 'geometry' && !isPond">
              <span>{{ timelineLabels[lesson] ?? 'Ход модели' }} <strong>{{ timelinePosition }}%</strong></span>
              <input
                type="range"
                min="0"
                max="100"
                :value="timelinePosition"
                :aria-label="timelineLabels[lesson] ?? 'Ход модели'"
                :disabled="!ready"
                @input="adjust($event, 'position')"
              >
            </label>
          </div>
        </details>
      </figure>
    </Teleport>
  </div>
</template>

<style scoped>
.lesson-model-host { display: contents; }
.pond-temperature { top: 8%; right: 32%; }
.pond-instruction {
  display: flex;
  gap: 10px;
  padding: 11px 14px;
  margin-bottom: 10px;
  border: 1px solid var(--lesson-border);
  border-radius: 12px;
  background: #ffffffdc;
  color: var(--study-ink);
  font-size: 15px;
  font-weight: 630;
  line-height: 1.45;
}
.pond-instruction .iconify { flex: none; margin-top: 3px; color: var(--capsule-accent); }
@media (max-width: 760px), (max-height: 740px) {
  .pond-instruction { margin-bottom: 5px; padding: 5px 8px; font-size: 12px; line-height: 1.3; }
  .lesson-model-settings:has(.pond-instruction) .lesson-lab-sliders { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .lesson-model-settings:has(.pond-instruction) label > span { font-size: 11px; }
}
</style>
