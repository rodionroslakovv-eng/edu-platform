<script setup lang="ts">
import { assessmentKey, lessonPath, scoreAssessment } from '#shared/learning'

const { completed } = useLearningProgress()
const { activity } = useFemoActivity()
const { access, assessments, courses, totalLessons } = useFemoAccess()
const rows = computed(() => courses.value.map((course) => {
  const test = assessments.value.find(entry => entry.id === course.slug)
  const diagnostic = assessments.value.find(entry => entry.id === 'diagnostic')
  const attempt = test ? activity.value.assessments[assessmentKey(test)] : undefined
  const diagnosticAnswers = diagnostic ? activity.value.assessments[assessmentKey(diagnostic)]?.answers : undefined
  const questions = (diagnostic?.questions ?? []).flatMap((question, index) => question.path.startsWith(`/subjects/${course.slug}/`) ? [{ question, index }] : [])
  return {
    course,
    done: course.lessons.filter(lesson => completed.value.includes(lessonPath(course, lesson))).length,
    test: test && attempt ? `${scoreAssessment(test, attempt.answers)} из ${test.questions.length}` : 'Ещё не пройден',
    diagnostic: diagnosticAnswers ? `${questions.filter(item => item.question.answer === diagnosticAnswers[item.index]).length} из ${questions.length}` : 'Ещё не пройдена'
  }
}))
const count = computed(() => rows.value.reduce((sum, row) => sum + row.done, 0))

useSeoMeta({ title: 'Отчёт для родителей' })
</script>

<template>
  <div class="page-container feature-page studio-support">
    <FeatureHeader
      title="Отчёт для родителей"
      description="Последние результаты по предметам. Данные хранятся в этом браузере."
      icon="i-lucide-file-chart-column"
    />
    <div class="studio-report-summary">
      <div>
        <span>Ученик · 7 класс</span>
        <strong>{{ activity.name || access?.account?.name || 'Имя не указано' }}</strong>
      </div>
      <div>
        <span>Пройдено уроков</span>
        <strong>{{ count }} <small>из {{ totalLessons }}</small></strong>
      </div>
      <div>
        <span>Подключено предметов</span>
        <strong>{{ rows.length }}</strong>
      </div>
    </div>
    <section
      class="studio-section"
      aria-labelledby="report-subjects"
    >
      <div class="studio-section-head">
        <h2 id="report-subjects">
          Результаты по предметам
        </h2>
      </div>
      <div class="studio-course-stats">
        <article
          v-for="row in rows"
          :key="row.course.slug"
          class="studio-card studio-report-subject"
        >
          <header>
            <span
              class="subject-icon"
              :style="{ color: row.course.color, background: row.course.tint }"
            ><UIcon :name="row.course.icon" /></span>
            <h3>{{ row.course.title }}</h3>
          </header>
          <dl class="report-stats">
            <div><dt>Диагностика</dt><dd>{{ row.diagnostic }}</dd></div>
            <div><dt>Уроки</dt><dd>{{ row.done }} из {{ row.course.lessons.length }}</dd></div>
            <div><dt>Тест</dt><dd>{{ row.test }}</dd></div>
          </dl>
        </article>
      </div>
    </section>
  </div>
</template>
