<script setup lang="ts">
import { assessmentKey, scoreAssessment } from '#shared/learning'

const { activity } = useFemoActivity()
const { courses, assessments } = useFemoAccess()
const courseTests = computed(() => courses.value.flatMap((course) => {
  const test = assessments.value.find(entry => entry.id === course.slug)
  if (!test) return []
  const attempt = activity.value.assessments[assessmentKey(test)]
  return [{ course, test, score: attempt ? scoreAssessment(test, attempt.answers) : null }]
}))

useSeoMeta({ title: 'Тесты' })
</script>

<template>
  <div class="page-container studio-flow studio-flow-cabinet">
    <header class="studio-flow-heading">
      <SubjectSketch
        name="geometry-alt"
        class="flow-sketch"
      />
      <p class="studio-flow-kicker">
        <UIcon name="i-lucide-clipboard-check" /> Проверка знаний
      </p>
      <h1>Тесты</h1>
      <p>Проверь, какие темы ты уже усвоил. После каждого теста можно разобрать ответы и вернуться к урокам.</p>
    </header>

    <ul
      v-if="courseTests.length"
      class="studio-test-grid"
    >
      <li
        v-for="{ course, test, score } in courseTests"
        :key="test.id"
      >
        <NuxtLink
          class="studio-flow-card studio-test-card"
          :style="{ '--flow-subject': course.color, '--flow-tint': course.tint }"
          :to="'/tests/' + test.id"
        >
          <SubjectSketch
            class="studio-test-mark"
            :name="course.slug"
          />
          <span class="studio-flow-icon"><UIcon :name="test.icon" /></span>
          <h2>{{ test.title }}</h2>
          <p>Заданий: {{ test.questions.length }}</p>
          <div class="studio-test-card-footer">
            <span>{{ score === null ? 'Начать тест' : 'Последний результат ' + score + ' из ' + test.questions.length }}</span>
            <span class="studio-test-arrow"><UIcon name="i-lucide-arrow-up-right" /></span>
          </div>
        </NuxtLink>
      </li>
    </ul>
    <section
      v-else
      class="studio-flow-card studio-flow-side"
    >
      <h2>Тестов пока нет</h2>
      <p>Проверочные задания появятся здесь, когда будут готовы для твоих предметов.</p>
      <NuxtLink
        class="studio-flow-button studio-flow-primary"
        to="/path"
      >Открыть учебный план <UIcon name="i-lucide-arrow-right" /></NuxtLink>
    </section>
  </div>
</template>
