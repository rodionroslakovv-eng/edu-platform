<script setup lang="ts">
import { subjects } from '#shared/learning'
import { entryQuestions } from '~/data/entry-assessment'

definePageMeta({ layout: 'public' })
useSeoMeta({ title: 'Бесплатная диагностика' })

const answers = ref<number[]>([])
const selected = ref<number>()
const ready = ref(false)
const quiz = useTemplateRef('quiz')
const resultHeading = useTemplateRef<HTMLHeadingElement>('result-heading')
const question = computed(() => entryQuestions[answers.value.length])
const subject = computed(() => subjects.find(entry => entry.slug === question.value?.subject))
const result = computed(() => subjects.map((item) => {
  const tasks = entryQuestions.flatMap((entry, index) => entry.subject === item.slug ? [{ entry, index }] : [])
  const correct = tasks.filter(task => answers.value[task.index] === task.entry.answer).length
  return { ...item, correct, total: tasks.length }
}))
const revision = computed(() => result.value.filter(entry => entry.correct < entry.total).map(entry => entry.slug))
const offer = computed(() => ({ path: '/subscribe', query: revision.value.length ? { subject: revision.value.join(',') } : {} }))

onMounted(() => {
  ready.value = true
})

async function submit() {
  if (selected.value === undefined || !question.value) return
  answers.value.push(selected.value)
  selected.value = undefined
  await nextTick()
  if (question.value) quiz.value?.focus()
  else resultHeading.value?.focus()
}

async function restart() {
  answers.value = []
  selected.value = undefined
  await nextTick()
  quiz.value?.focus()
}
</script>

<template>
  <div class="page-container public-page studio-flow studio-flow-public">
    <header class="studio-flow-heading">
      <SubjectSketch
        name="physics"
        class="flow-sketch"
      />
      <p class="studio-flow-kicker">
        <UIcon name="i-lucide-scan-line" /> 7 класс · бесплатно
      </p>
      <h1>Входная диагностика</h1>
      <p>{{ entryQuestions.length }} вопросов по пяти предметам. В конце узнаешь, что уже получается и с чего начать обучение.</p>
    </header>

    <div
      v-if="question"
      class="studio-flow-grid studio-entry-grid"
    >
      <StudioFlowQuiz
        ref="quiz"
        v-model="selected"
        :question="question"
        :subject="subject"
        :position="answers.length + 1"
        :total="entryQuestions.length"
        step-label="Вопрос"
        :submit-label="answers.length + 1 === entryQuestions.length ? 'Посмотреть результат' : 'Следующий вопрос'"
        :disabled="!ready"
        @submit="submit"
      />

      <aside class="studio-flow-card studio-entry-subjects">
        <h2>Предметы диагностики</h2>
        <ul>
          <li
            v-for="item in subjects"
            :key="item.slug"
            :aria-current="item.slug === subject?.slug ? 'step' : undefined"
          >
            <span
              class="studio-flow-icon"
              :style="{ color: item.color, background: item.tint }"
            ><UIcon :name="item.icon" /></span>
            <strong>{{ item.title }}</strong>
            <span
              v-if="item.slug === subject?.slug"
              class="studio-entry-current"
            >Сейчас</span>
          </li>
        </ul>
      </aside>
    </div>

    <section
      v-else
      class="studio-flow-grid studio-entry-grid"
      aria-labelledby="entry-result"
    >
      <div class="studio-flow-card studio-result-card">
        <h2
          id="entry-result"
          ref="result-heading"
          tabindex="-1"
        >
          Результат по предметам
        </h2>
        <ul class="studio-entry-results">
          <li
            v-for="row in result"
            :key="row.slug"
          >
            <span
              class="studio-flow-icon"
              :style="{ color: row.color, background: row.tint }"
            ><UIcon :name="row.icon" /></span>
            <span>
              <strong>{{ row.title }}</strong>
              <small>{{ row.correct === row.total ? 'Базовые вопросы решены' : 'Стоит повторить основы' }}</small>
            </span>
            <strong class="studio-entry-score">{{ row.correct }} из {{ row.total }}</strong>
          </li>
        </ul>
      </div>

      <aside class="studio-flow-card studio-flow-side">
        <span class="studio-flow-icon"><UIcon name="i-lucide-compass" /></span>
        <h2>С чего начать</h2>
        <p>{{ revision.length ? 'Мы отметили предметы, где стоит повторить основы. На следующем шаге ты сможешь изменить выбор.' : 'Ты справился со всеми базовыми вопросами. Выбери предметы, в которых хочешь двигаться дальше.' }}</p>
        <div class="studio-flow-actions">
          <NuxtLink
            class="studio-flow-button studio-flow-primary"
            :to="offer"
          >Выбрать предметы <UIcon name="i-lucide-arrow-right" /></NuxtLink>
          <button
            class="studio-flow-button studio-flow-secondary"
            type="button"
            @click="restart"
          >
            Пройти ещё раз
          </button>
        </div>
      </aside>
    </section>
  </div>
</template>
