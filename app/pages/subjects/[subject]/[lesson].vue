<script setup lang="ts">
import { lessonPath } from '#shared/learning'
import type { CapsulePractice } from '~/composables/useFemoActivity'

definePageMeta({ layout: 'capsule', key: route => route.path })

const route = useRoute()
const router = useRouter()
const { courses, access } = useFemoAccess()
const course = courses.value.find(entry => entry.slug === route.params.subject)
const lesson = course?.lessons.find(entry => entry.slug === route.params.lesson)
if (!course || !lesson) throw createError({ statusCode: 404, statusMessage: 'Урок не найден', fatal: true })

const { complete } = useLearningProgress()
const { activity, ready, saveCapsuleStage, saveCapsulePractice, saveCapsulePrediction, saveWalkthroughStep, solveCapsuleFormula } = useFemoActivity()
const path = lessonPath(course, lesson)
const guide = access.value?.guides[path]
const illustration = guide?.illustration
const experiment = guide?.experiment
const explanation = guide?.explanation
const formulaLab = guide?.formulaLab
const extraCases = guide?.additionalExamples ?? []
const examples = [lesson.example, ...extraCases]
const lessonIndex = course.lessons.indexOf(lesson)
const nextLesson = course.lessons[lessonIndex + 1]
const nextPath = nextLesson ? lessonPath(course, nextLesson) : undefined
const coursePath = `/subjects/${course.slug}`

type Stage
  = | { id: string, kind: 'opening', label: string, icon: string, point: number }
    | { id: string, kind: 'example', label: string, icon: string, number: number }
    | { id: string, kind: 'forecast' | 'model' | 'formula' | 'reflection' | 'practice', label: string, icon: string }

const openingSteps = explanation?.steps ?? [{ title: lesson.concept, text: lesson.rule }]

const stages: Stage[] = [
  ...openingSteps.map((_, point) => ({
    id: point ? `intro-${point + 1}` : 'intro',
    kind: 'opening' as const,
    label: openingSteps.length > 1 ? `Объяснение · ${point + 1} из ${openingSteps.length}` : 'Объяснение на примере',
    icon: 'i-lucide-book-open',
    point
  })),
  ...(experiment && illustration ? [{ id: 'forecast', kind: 'forecast' as const, label: 'Прогноз', icon: 'i-lucide-lightbulb' }] : []),
  ...(illustration ? [{ id: 'model', kind: 'model' as const, label: 'Проверь на модели', icon: 'i-lucide-scan-line' }] : []),
  ...(formulaLab ? [{ id: 'formula', kind: 'formula' as const, label: 'Формула в задаче', icon: 'i-lucide-calculator' }] : []),
  ...examples.map((_, number) => ({
    id: number ? `example-${number + 1}` : 'example',
    kind: 'example' as const,
    number,
    label: `Разбор задачи · ${number + 1} из ${examples.length}`,
    icon: 'i-lucide-list-ordered'
  })),
  ...(guide ? [{ id: 'reflection', kind: 'reflection' as const, label: 'Самопроверка', icon: 'i-lucide-message-square-text' }] : []),
  ...(lesson.questions.length ? [{ id: 'practice', kind: 'practice' as const, label: 'Практика', icon: 'i-lucide-pencil-line' }] : [])
]

const index = ref(0)
const revealed = ref(1)
const stage = computed(() => stages[index.value]!)
const extraCase = computed(() => stage.value.kind === 'example' ? extraCases[stage.value.number - 1] : undefined)
const example = computed(() => extraCase.value ?? examples[0]!)
const solvedSteps = computed(() => {
  const saved = activity.value.capsules[path]
  const legacy = stage.value.id === 'example' ? saved?.solvedSteps : 0
  return Math.min(example.value.steps.length, saved?.solvedExamples?.[stage.value.id] ?? legacy ?? 0)
})
const transferSolved = ref(false)
function onAnswered(solved: boolean) {
  if (solved && revealed.value > solvedSteps.value) saveWalkthroughStep(path, stage.value.id, revealed.value)
}
const prediction = computed(() => {
  const answer = activity.value.capsules[path]?.prediction
  return answer !== undefined && experiment?.prediction.options[answer] !== undefined ? answer : null
})
const formulaSolved = computed(() => activity.value.capsules[path]?.formulaSolved === true)
const modelVariant = ref(0)
const observation = ref('')
const finished = ref(false)
const review = ref(false)
const mounted = ref(false)
const stageHeading = useTemplateRef<HTMLElement>('stage-heading')
const referenceDialog = useTemplateRef<HTMLDialogElement>('reference-dialog')
const formulaDialog = useTemplateRef<HTMLDialogElement>('formula-dialog')
const openingPoint = computed(() => stage.value.kind === 'opening' ? openingSteps[stage.value.point] : undefined)
const firstOpening = computed(() => stage.value.kind === 'opening' && stage.value.point === 0)
const lastOpening = computed(() => stage.value.kind === 'opening' && stage.value.point === openingSteps.length - 1)
const workedView = computed(() => {
  const views = guide?.exampleViews
  if (stage.value.kind !== 'example' || extraCase.value || !views?.length) return undefined
  return views[Math.min(revealed.value - 1, views.length - 1)]
})
const previewVariant = computed(() => {
  if (stage.value.kind !== 'opening' || !illustration) return undefined
  const variants = illustration.variants.length
  return variants > 2 ? Math.min(stage.value.point, variants - 1) : Number(variants > 1 && stage.value.point >= Math.min(2, openingSteps.length - 1))
})
const showIllustration = computed(() => Boolean(illustration) && stage.value.kind !== 'practice' && !finished.value)
const blocks = [
  { name: 'Объяснение', count: `${openingSteps.length} шагов`, short: 'Теория', icon: 'i-lucide-book-open' },
  { name: 'Разбор ситуаций', count: `${examples.length} ситуации`, short: 'Разбор', icon: 'i-lucide-scan-line' },
  { name: 'Реши сам', count: `${lesson.questions.length} задач`, short: 'Реши сам', icon: 'i-lucide-pencil-line' }
]
const blockIndex = computed(() => stage.value.kind === 'opening' ? 0 : stage.value.kind === 'practice' || finished.value ? 2 : 1)
const blockProgress = computed(() => {
  if (finished.value) return 1
  if (blockIndex.value === 0) return (index.value + 1) / openingSteps.length
  if (blockIndex.value === 2) return ((activity.value.capsules[path]?.practice?.index ?? 0) + 1) / lesson.questions.length
  const offset = stage.value.kind === 'example' ? revealed.value / example.value.steps.length : 1
  return (index.value - openingSteps.length + offset) / (stages.length - openingSteps.length - 1)
})
watch(index, () => {
  transferSolved.value = false
})
const modelMode = computed(() => {
  switch (stage.value.kind) {
    case 'opening': return 'intro'
    case 'forecast': return 'forecast'
    case 'model': return 'explore'
    default: return 'review'
  }
})
const compareReference = course.slug === 'physics' && lesson.slug === 'motion'
const canUseCapsule = computed(() => mounted.value && ready.value)
const canAdvance = computed(() => {
  if (!canUseCapsule.value) return false
  if (stage.value.kind === 'forecast') return prediction.value !== null
  if (stage.value.kind === 'formula') return formulaSolved.value
  if (stage.value.kind === 'example') return revealed.value <= solvedSteps.value
  if (stage.value.kind === 'reflection' && experiment) return transferSolved.value
  return true
})
const action = computed(() => {
  if (stages[index.value + 1]?.kind === 'opening') return 'Дальше в объяснении'
  if (stages[index.value + 1]?.kind === 'forecast') return 'К прогнозу'
  if (stages[index.value + 1]?.kind === 'model') return 'К модели'
  if (stages[index.value + 1]?.kind === 'formula') return 'К формулам'
  if (stage.value.kind === 'example' && revealed.value < example.value.steps.length) {
    return 'Следующий шаг решения'
  }
  if (stages[index.value + 1]?.kind === 'example') return stage.value.kind === 'example' ? 'Следующая ситуация' : 'К разбору'
  if (stages[index.value + 1]?.kind === 'practice') return 'К задачам'
  return index.value + 1 === stages.length ? 'Завершить капсулу' : 'Дальше'
})

function openSavedStage() {
  if (!canUseCapsule.value) return
  const hash = /^#(?:theory|concept-\d+)$/.test(route.hash) ? '#intro' : route.hash
  const hashIndex = stages.findIndex(item => `#${item.id}` === hash)
  const savedIndex = stages.findIndex(item => item.id === activity.value.capsules[path]?.stage)
  index.value = Math.max(0, hashIndex >= 0 ? hashIndex : savedIndex)
  if (stage.value.kind === 'example') revealed.value = Math.min(solvedSteps.value + 1, example.value.steps.length)
}

onMounted(() => {
  mounted.value = true
  openSavedStage()
})

watch(ready, openSavedStage)
watch(() => route.hash, () => {
  if (route.hash && !finished.value) openSavedStage()
})

async function focusStage() {
  await nextTick()
  window.scrollTo({ top: 0, behavior: 'instant' })
  const heading = stageHeading.value ?? document.getElementById('capsule-question-heading')
  heading?.focus({ preventScroll: true })
}

function goTo(next: number) {
  if (!canUseCapsule.value || !stages[next]) return
  const returning = next < index.value
  index.value = next
  if (stage.value.kind === 'example') {
    revealed.value = returning ? Math.min(solvedSteps.value + 1, example.value.steps.length) : 1
  }
  saveCapsuleStage(path, stage.value.id)
  if (route.hash) void router.replace({ path: route.path, query: route.query, hash: '' })
  void focusStage()
}

function finish(needsReview: boolean) {
  complete(path, needsReview)
  review.value = needsReview
  finished.value = true
  void focusStage()
}

function advance() {
  if (!canAdvance.value) return
  if (stage.value.kind === 'example' && revealed.value < example.value.steps.length) {
    revealed.value += 1
  } else if (index.value + 1 < stages.length) {
    goTo(index.value + 1)
  } else {
    finish(false)
  }
}

function backward() {
  if (stage.value.kind === 'example' && revealed.value > 1) {
    revealed.value -= 1
  } else {
    goTo(index.value - 1)
  }
}

function recordPractice(value: CapsulePractice) {
  saveCapsulePractice(path, value)
}

function restart() {
  finished.value = false
  revealed.value = 1
  modelVariant.value = 0
  goTo(0)
}

useSeoMeta({ title: lesson.title, description: lesson.description })
</script>

<template>
  <div
    class="capsule"
    :style="{ '--capsule-accent': course.color, '--capsule-tint': course.tint, '--subject': course.color }"
  >
    <StudyBackdrop :subject="course.slug" />
    <header class="capsule-top">
      <div class="capsule-top-inner">
        <AppLogo />
        <span class="capsule-subject-label"><UIcon :name="course.icon" /> {{ course.title }} · Капсула {{ lessonIndex + 1 }}</span>
        <div class="capsule-top-tools">
          <button
            v-if="formulaLab && stage.kind !== 'practice' && !finished"
            type="button"
            class="capsule-exit capsule-formula-open"
            aria-label="Формулы"
            :disabled="!canUseCapsule"
            @click="formulaDialog?.showModal()"
          >
            <UIcon name="i-lucide-square-function" /> <span class="capsule-button-label">Формулы</span>
          </button>
          <NuxtLink
            :to="coursePath"
            class="capsule-exit"
          >
            <UIcon name="i-lucide-x" /> К программе
          </NuxtLink>
        </div>
      </div>
    </header>

    <main
      id="capsule-main"
      class="capsule-main"
      :class="{ 'capsule-main-formula': stage.kind === 'formula' }"
    >
      <ol
        class="capsule-progress"
        aria-label="Блоки капсулы"
      >
        <li
          v-for="(block, i) in blocks"
          :key="block.name"
          :aria-current="!finished && blockIndex === i ? 'step' : undefined"
          :data-done="finished || i < blockIndex"
          :style="{ '--progress': (finished || i < blockIndex ? 100 : i === blockIndex ? blockProgress * 100 : 0) + '%' }"
        >
          <span class="capsule-block-icon">
            <UIcon :name="finished || i < blockIndex ? 'i-lucide-check' : block.icon" />
          </span>
          <span class="capsule-block-name">{{ block.name }}</span>
          <span class="capsule-block-short">{{ block.short }}</span>
          <span class="capsule-block-number">{{ block.count }}</span>
        </li>
      </ol>

      <div
        class="capsule-workspace capsule-frame"
        :class="{ 'capsule-workspace-with-model': showIllustration, 'capsule-case': extraCase && !finished }"
      >
        <div class="capsule-text-pane">
          <template v-if="finished">
            <section class="capsule-sheet capsule-result">
              <span class="capsule-result-icon"><UIcon name="i-lucide-circle-check" /></span>
              <h1
                ref="stage-heading"
                tabindex="-1"
              >
                Капсула пройдена
              </h1>
              <p>{{ lesson.title }}</p>
              <p class="capsule-rule">
                {{ lesson.rule }}
              </p>
              <div class="capsule-result-note">
                {{ review ? 'Все задачи решены. Темы, в которых были ошибки, можно найти в разделе «Повторение».' : 'Все задачи решены. Результат сохранён в твоём прогрессе.' }}
              </div>
            </section>
            <div class="capsule-actions">
              <button
                type="button"
                class="capsule-secondary"
                @click="restart"
              >
                <UIcon name="i-lucide-rotate-ccw" /> Пройти заново
              </button>
              <NuxtLink
                class="capsule-primary"
                :to="nextPath ?? coursePath"
              >
                {{ nextPath ? 'Следующая капсула' : 'К программе предмета' }} <UIcon name="i-lucide-arrow-right" />
              </NuxtLink>
            </div>
          </template>
          <LessonPractice
            v-else-if="stage.kind === 'practice'"
            :questions="lesson.questions"
            :state="activity.capsules[path]?.practice"
            :ready="canUseCapsule"
            @back="goTo(index - 1)"
            @change="recordPractice"
            @complete="finish"
          />
          <template v-else>
            <section
              :id="stage.id"
              :key="stage.id"
              class="capsule-sheet"
              :data-kind="stage.kind"
            >
              <p
                v-if="stage.kind !== 'opening'"
                class="capsule-stage-label"
              >
                <UIcon :name="stage.icon" /> {{ stage.label }}
              </p>
              <template v-if="stage.kind === 'opening'">
                <header class="capsule-opening-head">
                  <p class="capsule-stage-label">
                    <UIcon :name="stage.icon" /> {{ stage.label }}
                  </p>
                  <h1
                    ref="stage-heading"
                    tabindex="-1"
                  >
                    {{ firstOpening ? lesson.title : openingPoint?.title }}
                  </h1>
                  <p
                    v-if="firstOpening && explanation"
                    class="capsule-lead"
                  >
                    {{ explanation.context }}
                  </p>
                </header>
                <div class="capsule-opening-body">
                  <div
                    v-if="openingPoint"
                    class="capsule-teaching-point"
                  >
                    <h2 v-if="firstOpening && explanation">
                      {{ openingPoint.title }}
                    </h2>
                    <p>{{ openingPoint.text }}</p>
                  </div>
                  <p
                    v-if="lastOpening && explanation"
                    class="capsule-conclusion"
                  >
                    <UIcon name="i-lucide-lightbulb" /> <span>{{ explanation.conclusion }}</span>
                  </p>
                </div>
              </template>
              <template v-else-if="stage.kind === 'forecast' && experiment">
                <h1
                  id="prediction-question"
                  ref="stage-heading"
                  tabindex="-1"
                >
                  {{ experiment.prediction.prompt }}
                </h1>
                <div class="capsule-prediction">
                  <div
                    class="lesson-transfer-options"
                    role="group"
                    aria-labelledby="prediction-question"
                  >
                    <button
                      v-for="(option, optionIndex) in experiment.prediction.options"
                      :key="option"
                      type="button"
                      :aria-pressed="prediction === optionIndex"
                      :disabled="!canUseCapsule"
                      @click="saveCapsulePrediction(path, optionIndex)"
                    >
                      {{ option }}
                    </button>
                  </div>
                </div>
              </template>
              <template v-else-if="stage.kind === 'model' && illustration">
                <h1
                  ref="stage-heading"
                  tabindex="-1"
                >
                  {{ illustration.title }}
                </h1>
                <p
                  v-if="experiment"
                  class="lesson-lab-instruction"
                >
                  {{ experiment.instruction }}
                </p>
                <div
                  v-if="compareReference"
                  class="capsule-reference-choice"
                  role="group"
                  aria-label="С чем сравниваем пассажира"
                >
                  <button
                    type="button"
                    :aria-pressed="modelVariant === 0"
                    @click="modelVariant = 0"
                  >
                    <UIcon name="i-lucide-bus-front" /> С водителем
                  </button>
                  <button
                    type="button"
                    :aria-pressed="modelVariant === 1"
                    @click="modelVariant = 1"
                  >
                    <UIcon name="i-lucide-lightbulb" /> С фонарём
                  </button>
                </div>
                <div
                  v-if="observation"
                  class="capsule-observation"
                >
                  <h2>{{ compareReference ? modelVariant ? 'Пассажир движется относительно фонаря' : 'Пассажир покоится относительно водителя' : 'Что показывает модель' }}</h2>
                  <p>{{ observation }}</p>
                </div>
                <CapsuleForecastFeedback
                  v-if="experiment && prediction !== null"
                  :question="experiment.prediction"
                  :selection="prediction"
                />
              </template>
              <template v-else-if="stage.kind === 'formula' && formulaLab">
                <h1
                  ref="stage-heading"
                  tabindex="-1"
                >
                  Примени формулу
                </h1>
                <LessonFormulaLab
                  :lab="formulaLab"
                  :solved="formulaSolved"
                  @solved="solveCapsuleFormula(path)"
                />
              </template>
              <template v-else-if="stage.kind === 'example'">
                <h1
                  ref="stage-heading"
                  tabindex="-1"
                >
                  {{ extraCase?.title ?? 'Как решить задачу?' }}
                </h1>
                <LessonWalkthrough
                  :example="example"
                  :questions="extraCase?.questions"
                  :revealed="revealed"
                  :solved-steps="solvedSteps"
                  @answered="onAnswered"
                />
              </template>
              <template v-else-if="stage.kind === 'reflection' && guide">
                <h1
                  ref="stage-heading"
                  tabindex="-1"
                >
                  {{ experiment ? 'Попробуй сам' : 'Объясни своими словами' }}
                </h1>
                <LessonTransfer
                  v-if="experiment"
                  :task="experiment.transfer"
                  @solved="transferSolved = $event"
                />
                <p
                  v-else
                  class="capsule-reading"
                >
                  {{ guide.prompt }}
                </p>
                <div class="capsule-reflection-help">
                  <details class="capsule-details">
                    <summary>Сверить объяснение <UIcon name="i-lucide-chevron-down" /></summary>
                    <p v-if="experiment">
                      {{ guide.prompt }}
                    </p>
                    <ul>
                      <li
                        v-for="criterion in guide.criteria"
                        :key="criterion"
                      >
                        {{ criterion }}
                      </li>
                    </ul>
                  </details>
                  <details class="capsule-details">
                    <summary>Частая ошибка <UIcon name="i-lucide-chevron-down" /></summary>
                    <p><strong>{{ guide.trap }}</strong></p>
                    <p>{{ guide.correction }}</p>
                  </details>
                </div>
              </template>
            </section>
            <div class="capsule-actions">
              <button
                v-if="index"
                type="button"
                class="capsule-secondary"
                :disabled="!canUseCapsule"
                @click="backward"
              >
                <UIcon name="i-lucide-arrow-left" /> Назад
              </button>
              <button
                v-if="lastOpening && explanation"
                class="capsule-reference-open"
                type="button"
                aria-label="Определение и примеры"
                @click="referenceDialog?.showModal()"
              >
                <UIcon name="i-lucide-book-open" /> <span class="capsule-button-label">Справка</span>
              </button>
              <button
                class="capsule-primary"
                type="button"
                :disabled="!canAdvance"
                @click="advance"
              >
                {{ action }} <UIcon name="i-lucide-arrow-right" />
              </button>
            </div>
          </template>
        </div>
        <aside
          v-if="showIllustration && illustration"
          class="capsule-model-pane"
          :aria-label="extraCase ? 'Записи к задаче' : stage.kind === 'formula' ? 'Формулы по теме' : 'Модель урока'"
        >
          <ExampleNotes
            v-if="extraCase"
            :key="stage.id"
            :example="extraCase"
            :revealed="revealed"
            :solved="solvedSteps"
            :subject="course.slug"
          />
          <template v-if="formulaLab && stage.kind === 'formula'">
            <h2 class="capsule-formula-aside-heading">
              Формулы по теме
            </h2>
            <dl class="capsule-formula-reference">
              <div
                v-for="formula in formulaLab.formulas"
                :key="formula.id"
              >
                <dt>{{ formula.equation }}</dt>
                <dd>{{ formula.meaning }}</dd>
              </div>
            </dl>
          </template>
          <LessonIllustration
            v-show="stage.kind !== 'formula' && !extraCase"
            v-model:variant="modelVariant"
            :illustration="illustration"
            :subject="course.slug"
            :lesson="lesson.slug"
            :mode="modelMode"
            :preview-variant="previewVariant"
            :example-step="stage.kind === 'example' ? revealed : undefined"
            :worked-view="workedView"
            @observation="observation = $event"
          />
        </aside>
      </div>
    </main>
    <dialog
      ref="reference-dialog"
      class="capsule-reference-dialog"
      aria-labelledby="capsule-reference-title"
    >
      <form method="dialog">
        <button
          type="submit"
          class="capsule-secondary"
          aria-label="Закрыть справку"
        >
          <UIcon name="i-lucide-x" />
        </button>
      </form>
      <h2 id="capsule-reference-title">
        Определение и примеры
      </h2>
      <p class="capsule-rule">
        {{ lesson.rule }}
      </p>
      <section
        v-for="section in lesson.sections"
        :key="section.title"
      >
        <h3>{{ section.title }}</h3>
        <p>{{ section.text }}</p>
      </section>
    </dialog>
    <dialog
      v-if="formulaLab"
      ref="formula-dialog"
      class="capsule-reference-dialog"
      aria-labelledby="capsule-formula-title"
    >
      <form method="dialog">
        <button
          type="submit"
          class="capsule-secondary"
          aria-label="Закрыть формулы"
        >
          <UIcon name="i-lucide-x" />
        </button>
      </form>
      <h2 id="capsule-formula-title">
        Формулы по теме
      </h2>
      <dl class="capsule-formula-reference">
        <div
          v-for="formula in formulaLab.formulas"
          :key="formula.id"
        >
          <dt>{{ formula.equation }}</dt>
          <dd>{{ formula.meaning }}</dd>
        </div>
      </dl>
    </dialog>
  </div>
</template>
