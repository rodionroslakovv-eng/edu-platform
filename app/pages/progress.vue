<script setup lang="ts">
import { lessonPath } from '#shared/learning'

const { completed } = useLearningProgress()
const { courses, totalLessons } = useFemoAccess()
const { activity, lessonsThisWeek } = useFemoActivity()
const subjects = computed(() => courses.value.map(course => ({
  course,
  done: course.lessons.filter(lesson => completed.value.includes(lessonPath(course, lesson))).length
})))
const count = computed(() => subjects.value.reduce((sum, subject) => sum + subject.done, 0))
const weekly = computed(() => Math.min(100, Math.round(lessonsThisWeek.value / activity.value.weeklyGoal * 100)))
function state(path: string) {
  if (completed.value.includes(path)) return 'Пройдено'
  return activity.value.capsules[path] ? 'Продолжить' : 'Начать'
}
useSeoMeta({ title: 'Мой прогресс' })
</script>

<template>
  <div class="page-container studio-support report-page">
    <header>
      <h1>Мой прогресс</h1>
      <NuxtLink
        to="/parent"
        class="button button-outline"
      >
        <UIcon name="i-lucide-file-chart-column" /> Отчёт для родителей
      </NuxtLink>
    </header>
    <div
      v-if="subjects.length"
      class="report-overview"
    >
      <NextCapsule />
      <section class="week-summary">
        <div
          class="week-ring"
          :style="{ '--weekly': weekly + '%' }"
        >
          <UIcon name="i-lucide-target" />
        </div>
        <div>
          <h2>Уроков на неделю</h2>
          <p><strong>{{ lessonsThisWeek }}</strong> из {{ activity.weeklyGoal }}</p>
          <NuxtLink
            to="/goal"
            class="studio-text-link"
          >
            {{ weekly === 100 ? 'Цель достигнута' : 'План на неделю' }} <UIcon name="i-lucide-arrow-right" />
          </NuxtLink>
        </div>
      </section>
    </div>
    <section
      v-if="subjects.length"
      class="report-index"
    >
      <header>
        <h2>Пройдено уроков <span>{{ count }} из {{ totalLessons }}</span></h2>
        <NuxtLink
          class="studio-text-link"
          to="/achievements"
        >
          <UIcon name="i-lucide-medal" /> Достижения
        </NuxtLink>
      </header>
      <div
        v-for="{ course, done } in subjects"
        :key="course.slug"
        class="report-row"
        :style="{ '--subject': course.color, '--tint': course.tint }"
      >
        <NuxtLink
          class="report-course"
          :to="'/subjects/' + course.slug"
        >
          <span><UIcon :name="course.icon" /></span>
          {{ course.title }}
          <UIcon name="i-lucide-arrow-up-right" />
        </NuxtLink>
        <div class="report-lessons">
          <NuxtLink
            v-for="lesson in course.lessons"
            :key="lesson.slug"
            :to="lessonPath(course, lesson)"
            :data-done="completed.includes(lessonPath(course, lesson))"
          >
            <UIcon :name="completed.includes(lessonPath(course, lesson)) ? 'i-lucide-circle-check' : 'i-lucide-circle-play'" />
            <div>
              <strong>{{ lesson.title }}</strong>
              <small>{{ state(lessonPath(course, lesson)) }} · {{ lesson.minutes }} мин</small>
            </div>
          </NuxtLink>
        </div>
        <div class="report-meter">
          {{ done }} / {{ course.lessons.length }}
          <progress
            :value="done"
            :max="course.lessons.length"
            :aria-label="'Прогресс по предмету ' + course.title"
          />
        </div>
      </div>
    </section>
    <NuxtLink
      v-else
      class="button button-dark"
      to="/subscribe"
    >
      Выбрать предмет <UIcon name="i-lucide-arrow-up-right" />
    </NuxtLink>
  </div>
</template>

<style scoped>
.report-page { display: grid; gap: 22px; align-content: start; padding-bottom: 45px; }
header, .week-summary, .report-course, .report-lessons a { display: flex; align-items: center; gap: 12px; }
header { justify-content: space-between; flex-wrap: wrap; }
h1 { font-size: clamp(32px, 3.4vw, 48px); }
h1, h2 { font-weight: 820; line-height: 1.14; letter-spacing: -.04em; }
h2 { font-size: clamp(20px, 1.9vw, 26px); }
.report-overview { display: grid; grid-template-columns: 1.7fr minmax(320px, 1fr); gap: 18px; }
.week-summary, .report-index { border-radius: 22px; border: 1px solid var(--studio-line); background: var(--studio-paper); }
.week-summary { justify-content: center; gap: 20px; padding: 20px; }
.week-summary p { font-size: 16px; font-weight: 650; color: var(--studio-muted); margin: 6px 0 13px; }
.week-summary strong { font-size: 34px; color: var(--studio-ink); }
.week-ring { display: grid; flex: none; place-items: center; width: clamp(76px, 7.6vw, 118px); aspect-ratio: 1; background: conic-gradient(#36b993 var(--weekly), var(--studio-line) 0); border-radius: 50%; }
.week-ring::before, .week-ring .iconify { grid-area: 1 / 1; }
.week-ring::before { content: ''; width: 86%; height: 86%; background: var(--studio-paper); border-radius: 50%; }
.week-ring .iconify { color: #38a684; font-size: 36px; }
.report-index { padding-inline: clamp(14px, 2vw, 28px); }
.report-index header { padding-block: 21px; }
.report-index h2 span { font-size: 16px; margin-left: 8px; color: var(--studio-muted); letter-spacing: normal; }
.report-row { display: grid; grid-template-columns: minmax(155px, .6fr) 2fr 76px; gap: 16px; align-items: center; padding-block: 12px; border-top: 1px solid var(--studio-line); }
.report-course { font-weight: 800; }
.report-course > span:not(.iconify) { background: var(--tint); color: var(--subject); display: grid; place-items: center; width: 41px; height: 41px; border-radius: 12px; font-size: 22px; }
.report-course > .iconify, .report-lessons small { color: var(--studio-muted); }
.report-lessons { display: grid; gap: 8px; grid-template-columns: 1fr 1fr; }
.report-lessons a { padding: 9px 12px; border-radius: 13px; font-size: 14px; line-height: 1.4; }
.report-lessons a:hover, .report-course:hover { background: color-mix(in srgb, var(--subject) 10%, transparent); border-radius: 12px; }
.report-lessons small { display: block; margin-top: 3px; font-size: 13px; }
.report-lessons .iconify { flex: none; font-size: 20px; color: var(--studio-muted); }
.report-lessons [data-done=true] .iconify { color: #35a380; }
.report-meter { display: grid; gap: 7px; text-align: right; font-size: 14px; font-weight: 800; }
.report-meter progress { width: 100%; height: 6px; background: var(--studio-line); }
@media (max-width: 1080px) {
  .report-overview { grid-template-columns: 1fr; }
  .week-summary { justify-content: start; }
  .report-row { grid-template-columns: 1fr 70px; }
  .report-lessons { grid-area: 2 / 1 / auto / -1; }
}
@media (max-width: 600px) {
  .report-lessons { grid-template-columns: 1fr; }
  .report-lessons a { padding: 6px 4px; }
  .week-summary { padding: 16px; gap: 14px; }
}
</style>
