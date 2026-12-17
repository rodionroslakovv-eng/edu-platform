<script setup lang="ts">
import { assessmentKey, lessonPath } from '#shared/learning'

const { completed } = useLearningProgress()
const { activity } = useFemoActivity()
const { catalog, courses, assessments } = useFemoAccess()
const count = computed(() => catalog.value.filter(entry => completed.value.includes(entry.path)).length)
function result(id: string) {
  const assessment = assessments.value.find(entry => entry.id === id)
  return assessment ? activity.value.assessments[assessmentKey(assessment)] : undefined
}
const badges = computed(() => [
  { title: 'Входная диагностика', description: 'Заверши входную диагностику.', icon: 'i-lucide-scan-search', earned: Boolean(result('diagnostic')) },
  { title: 'Первый урок', description: 'Пройди один урок.', icon: 'i-lucide-file-check-2', earned: count.value >= 1 },
  { title: 'Пять уроков', description: 'Пройди пять уроков.', icon: 'i-lucide-files', earned: count.value >= 5 },
  { title: 'Курс завершён', description: 'Пройди все доступные уроки одного предмета.', icon: 'i-lucide-book-check', earned: courses.value.some(course => course.lessons.length && course.lessons.every(lesson => completed.value.includes(lessonPath(course, lesson)))) },
  { title: 'Все предметы в работе', description: 'Пройди хотя бы один урок по каждому подключённому предмету.', icon: 'i-lucide-layers', earned: courses.value.length > 0 && courses.value.every(course => course.lessons.some(lesson => completed.value.includes(lessonPath(course, lesson)))) },
  { title: 'Олимпиада без ошибок', description: 'Реши все задачи олимпиадной подборки.', icon: 'i-lucide-award', earned: (result('olympiad')?.bestScore ?? -1) === assessments.value.find(entry => entry.id === 'olympiad')?.questions.length }
])
const earned = computed(() => badges.value.filter(badge => badge.earned).length)

useSeoMeta({ title: 'Достижения' })
</script>

<template>
  <div class="page-container feature-page studio-support">
    <FeatureHeader
      title="Достижения"
      icon="i-lucide-trophy"
    >
      <template #actions>
        <NuxtLink
          class="button button-outline"
          to="/progress"
        >
          Мой прогресс <UIcon name="i-lucide-arrow-up-right" />
        </NuxtLink>
      </template>
    </FeatureHeader>
    <p class="studio-achievements-total">
      Получено <strong>{{ earned }} из {{ badges.length }}</strong>
    </p>
    <div class="studio-badges">
      <article
        v-for="badge in badges"
        :key="badge.title"
        class="studio-card studio-badge"
        :class="{ 'studio-badge-earned': badge.earned }"
      >
        <header>
          <span class="studio-badge-icon"><UIcon :name="badge.icon" /></span>
          <span
            class="studio-status"
            :class="{ 'studio-status-success': badge.earned }"
          >
            <UIcon
              v-if="badge.earned"
              name="i-lucide-circle-check"
            /> {{ badge.earned ? 'Получено' : 'Впереди' }}
          </span>
        </header>
        <h2>{{ badge.title }}</h2>
        <p class="studio-meta">
          {{ badge.description }}
        </p>
      </article>
    </div>
  </div>
</template>
