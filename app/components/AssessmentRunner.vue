<script setup lang="ts">
import type { Assessment } from '#shared/learning'
import { assessmentKey, scoreAssessment } from '#shared/learning'

const props = defineProps<{ assessment: Assessment }>()
const { catalog, courses } = useFemoAccess()
const { activity, recordAssessment } = useFemoActivity()
const mode = ref<'intro' | 'questions' | 'result'>('intro')
const ready = ref(false)
const index = ref(0)
const answers = ref<number[]>([])
const selected = ref<number>()
const quiz = useTemplateRef('quiz')
const focusTarget = useTemplateRef<HTMLElement>('focus-target')
const question = computed(() => props.assessment.questions[index.value]!)
const variant = computed(() => {
  if (props.assessment.id === 'diagnostic') return 'diagnostic'
  if (props.assessment.id === 'olympiad') return 'olympiad'
  return 'test'
})
const questionSubject = computed(() => courses.value.find(course =>
  question.value?.path.startsWith('/subjects/' + course.slug + '/')))
const subjectSummary = computed(() => courses.value.flatMap((course) => {
  const count = props.assessment.questions.filter(item => item.path.startsWith('/subjects/' + course.slug + '/')).length
  return count ? [{ course, count }] : []
}))
const attemptKey = computed(() => assessmentKey(props.assessment))
const latest = computed(() => activity.value.assessments[attemptKey.value])
const latestScore = computed(() => latest.value ? scoreAssessment(props.assessment, latest.value.answers) : 0)
const correctCount = computed(() => scoreAssessment(props.assessment, answers.value))
const reviewLinks = computed(() => {
  const missed = props.assessment.questions.filter((item, position) => item.answer !== answers.value[position])
  return catalog.value.filter(entry => missed.some(item => item.path === entry.path))
})

onMounted(() => {
  ready.value = true
})

async function start() {
  index.value = 0
  answers.value = []
  selected.value = undefined
  mode.value = 'questions'
  await nextTick()
  quiz.value?.focus()
}

async function showLatest() {
  if (!latest.value) return
  answers.value = [...latest.value.answers]
  mode.value = 'result'
  await nextTick()
  focusTarget.value?.focus()
}

async function nextQuestion() {
  if (selected.value === undefined) return
  answers.value.push(selected.value)
  selected.value = undefined

  if (answers.value.length === props.assessment.questions.length) {
    recordAssessment(attemptKey.value, answers.value, correctCount.value, reviewLinks.value.map(entry => entry.path))
    mode.value = 'result'
  } else {
    index.value += 1
  }

  await nextTick()
  if (mode.value === 'questions') quiz.value?.focus()
  else focusTarget.value?.focus()
}
</script>

<template>
  <div
    class="page-container studio-flow studio-flow-cabinet"
    :data-mode="mode"
  >
    <NuxtLink
      v-if="variant === 'test'"
      class="studio-flow-back"
      to="/tests"
    >
      <UIcon name="i-lucide-arrow-left" /> Все тесты
    </NuxtLink>
    <header class="studio-flow-heading studio-assessment-heading">
      <SubjectSketch
        v-if="mode === 'intro'"
        :name="variant === 'test' ? assessment.id : variant === 'olympiad' ? 'geometry' : 'physics'"
        class="flow-sketch"
      />
      <p class="studio-flow-kicker">
        <UIcon :name="assessment.icon" />
        {{ variant === 'diagnostic' ? 'Старт обучения' : variant === 'olympiad' ? 'Задачи повышенной сложности' : 'Тест по предмету' }}
      </p>
      <h1>{{ assessment.title }}</h1>
      <p v-if="mode === 'intro'">
        {{ variant === 'test' ? 'Проверь, как ты усвоил темы предмета. После теста посмотри разбор каждого задания.' : assessment.description }}
      </p>
    </header>

    <div
      v-if="mode === 'intro'"
      class="studio-flow-grid studio-assessment-grid"
    >
      <section class="studio-flow-card studio-assessment-intro">
        <div class="studio-assessment-emblem">
          <UIcon :name="assessment.icon" />
        </div>
        <div class="studio-assessment-intro-copy">
          <p class="studio-flow-kicker">
            Заданий: {{ assessment.questions.length }}
          </p>
          <h2>{{ variant === 'diagnostic' ? 'Проверь свой уровень' : variant === 'olympiad' ? 'Попробуй задачи посложнее' : 'Проверь себя' }}</h2>
          <p v-if="latest">
            Последний результат {{ latestScore }} из {{ assessment.questions.length }}.
          </p>
          <p v-else>
            Выбирай один ответ в каждом задании. Объяснения откроются после последнего ответа.
          </p>
        </div>
        <div class="studio-flow-actions">
          <button
            type="button"
            class="studio-flow-button studio-flow-primary"
            :disabled="!ready"
            @click="start"
          >
            {{ latest ? 'Пройти ещё раз' : 'Начать' }}
            <UIcon name="i-lucide-arrow-right" />
          </button>
          <button
            v-if="latest"
            type="button"
            class="studio-flow-button studio-flow-secondary"
            @click="showLatest"
          >
            Посмотреть результат
          </button>
        </div>
      </section>

      <aside class="studio-flow-card studio-entry-subjects">
        <h2>{{ variant === 'test' ? 'Предмет теста' : 'Предметы в подборке' }}</h2>
        <ul>
          <li
            v-for="{ course, count } in subjectSummary"
            :key="course.slug"
          >
            <span
              class="studio-flow-icon"
              :style="{ color: course.color, background: course.tint }"
            ><UIcon :name="course.icon" /></span>
            <strong>{{ course.title }}</strong>
            <span class="studio-assessment-count">{{ count }}</span>
          </li>
        </ul>
      </aside>
    </div>

    <StudioFlowQuiz
      v-else-if="mode === 'questions'"
      ref="quiz"
      v-model="selected"
      class="studio-assessment-question"
      :question="question"
      :position="index + 1"
      :total="assessment.questions.length"
      :subject="questionSubject"
      step-label="Задание"
      :submit-label="index === assessment.questions.length - 1 ? 'Показать результат' : 'Дальше'"
      @submit="nextQuestion"
    />

    <div
      v-else
      class="studio-flow-grid studio-assessment-grid"
    >
      <section class="studio-flow-card studio-result-card">
        <h2
          ref="focus-target"
          tabindex="-1"
        >
          Результат
        </h2>
        <p class="studio-result-total">
          <strong>{{ correctCount }}</strong> из {{ assessment.questions.length }} верно
        </p>
        <progress
          class="studio-flow-meter"
          :value="correctCount"
          :max="assessment.questions.length"
          aria-label="Правильных ответов"
        />

        <div class="studio-assessment-breakdown">
          <h3>Разбор ответов</h3>
          <details
            v-for="(item, position) in assessment.questions"
            :key="position"
          >
            <summary>
              <span
                class="studio-result-status"
                :data-answer-correct="answers[position] === item.answer"
              >
                <UIcon :name="answers[position] === item.answer ? 'i-lucide-check' : 'i-lucide-x'" />
                <span class="sr-only">{{ answers[position] === item.answer ? 'Верно' : 'Ошибка' }}</span>
              </span>
              <span>{{ item.prompt }}</span>
              <UIcon
                class="studio-result-chevron"
                name="i-lucide-chevron-down"
              />
            </summary>
            <div class="studio-result-explanation">
              <p v-if="answers[position] !== item.answer && answers[position] !== undefined">
                Твой ответ — {{ item.options[answers[position]!] }}
              </p>
              <p><strong>Правильный ответ — {{ item.options[item.answer] }}</strong></p>
              <p>{{ item.explanation }}</p>
            </div>
          </details>
        </div>
      </section>

      <aside class="studio-flow-card studio-flow-side">
        <span class="studio-flow-icon"><UIcon :name="reviewLinks.length ? 'i-lucide-book-open' : 'i-lucide-circle-check'" /></span>
        <template v-if="reviewLinks.length">
          <h2>Темы для повторения</h2>
          <ul class="studio-assessment-review">
            <li
              v-for="entry in reviewLinks"
              :key="entry.path"
            >
              <NuxtLink :to="entry.path">
                {{ entry.lesson.title }} <UIcon name="i-lucide-arrow-up-right" />
              </NuxtLink>
            </li>
          </ul>
        </template>
        <template v-else>
          <h2>Все ответы верны</h2>
          <p>Можно продолжить обучение или пройти задания ещё раз.</p>
        </template>
        <div class="studio-flow-actions">
          <NuxtLink
            v-if="!reviewLinks.length"
            class="studio-flow-button studio-flow-primary"
            to="/path"
          >Мой путь <UIcon name="i-lucide-arrow-right" /></NuxtLink>
          <button
            class="studio-flow-button studio-flow-secondary"
            type="button"
            @click="start"
          >
            Решить ещё раз
          </button>
        </div>
      </aside>
    </div>
  </div>
</template>
