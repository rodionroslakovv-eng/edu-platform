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
  workedView?: NonNullable<LessonGuide['exampleViews']>[number]
}>()
const emit = defineEmits<{ observation: [text: string] }>()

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
const motionEnabled = computed(() => playbackOverride.value ?? !reducedMotion.value)
const panel = computed(() => props.illustration.variants[picked.value]!)
const isPond = props.lesson === 'ecosystems'
const parameter = labParameters[props.lesson]
const amount = ref(parameter?.start ?? 0)
const sceneAmount = computed(() => props.workedView?.angle ?? (guided.value ? (preset(picked.value) ?? amount.value) : amount.value))
const position = ref(1)
const scenePosition = computed(() => props.workedView ? 1 : position.value)
const timelinePosition = computed(() => Math.round(position.value * 100))
const readout = computed(() => labReadout(props.lesson, picked.value, sceneAmount.value, isPond ? 1 : scenePosition.value))
const observation = computed(() => readout.value?.note ?? panel.value.explanation)
const duration = isPond ? 6000 : (props.subject === 'physics' ? 4800 : 3000)
const cycle = duration + (isPond ? 0 : 1100)
let elapsed = 0
let visible = false
let app: Application | undefined
let scene: ReturnType<typeof createSubjectScene> | undefined
let observer: IntersectionObserver | undefined
let preference: MediaQueryList | undefined
let inspection: ReturnType<typeof setTimeout> | undefined
let disposed = false

watch(observation, text => emit('observation', text), { immediate: true })

function paint() {
  scene?.paint(picked.value, sceneAmount.value, scenePosition.value, props.workedView?.labels)
}

function syncPlayback() {
  if (!app) return
  if (!props.workedView && motionEnabled.value && visible && !document.hidden && !inspection) app.start()
  else app.stop()
}

function frame(ticker: Ticker) {
  elapsed = (elapsed + ticker.deltaMS) % cycle
  const next = Math.min(elapsed / duration, 1)
  if (next === position.value) return
  position.value = next
  paint()
}

function updateMotionPreference() {
  reducedMotion.value = preference?.matches ?? false
  playbackOverride.value = undefined
  syncPlayback()
}

function holdFrame() {
  clearTimeout(inspection)
  inspection = setTimeout(() => {
    inspection = undefined
    syncPlayback()
  }, 1800)
  syncPlayback()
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
  if (!isPond) {
    position.value = motionEnabled.value ? 0 : 1
    elapsed = position.value * duration
  }
  clearTimeout(inspection)
  inspection = undefined
  paint()
  app?.render()
  syncPlayback()
}

function select(index: number) {
  if (variant.value === index) applyVariant(index)
  else variant.value = index
}

watch(variant, applyVariant)
watch(() => props.previewVariant, () => {
  if (!guided.value) return
  if (!isPond) {
    position.value = motionEnabled.value ? 0 : 1
    elapsed = position.value * duration
  }
  paint()
  app?.render()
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
  if (!isPond) elapsed = position.value * duration
  paint()
  app?.render()
  if (!isPond) holdFrame()
}

function togglePlayback() {
  playbackOverride.value = !motionEnabled.value
  clearTimeout(inspection)
  inspection = undefined
  syncPlayback()
}

onMounted(async () => {
  ready.value = true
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
      resolution: Math.min(window.devicePixelRatio, isPond ? 1.5 : 2),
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
  clearTimeout(inspection)
  observer?.disconnect()
  preference?.removeEventListener('change', updateMotionPreference)
  document.removeEventListener('visibilitychange', syncPlayback)
  app?.destroy({ removeView: true }, { children: true })
})
</script>

<template>
  <figure class="lesson-model">
    <figcaption class="lesson-model-heading">
      <span><UIcon name="i-lucide-scan-line" /> {{ workedView ? 'Угол из задачи' : guided ? panel.label : illustration.title }}</span>
      <button
        v-if="drawn && !workedView"
        type="button"
        class="lesson-model-play"
        :aria-label="motionEnabled ? 'Пауза' : 'Продолжить движение'"
        @click="togglePlayback"
      >
        <UIcon :name="motionEnabled ? 'i-lucide-pause' : 'i-lucide-play'" />
        <span>{{ motionEnabled ? 'Пауза' : 'Продолжить' }}</span>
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
            v-if="!picked"
            class="lesson-pond-plants"
          >{{ panel.terms[0]?.value }}</span>
          <span :class="picked ? 'lesson-pond-water' : 'lesson-pond-fish'">{{ panel.terms[1]?.value }}</span>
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
      :open="mode === 'explore'"
    >
      <summary>Управление моделью <UIcon name="i-lucide-chevron-down" /></summary>
      <div
        v-if="showPresets"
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
</template>
