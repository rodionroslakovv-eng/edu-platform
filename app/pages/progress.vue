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
const percentage = computed(() => totalLessons.value ? Math.round(count.value / totalLessons.value * 100) : 0)

useSeoMeta({ title: 'Мой прогресс' })
</script>

<template>
  <div class="page-container feature-page studio-support studio-progress">
    <FeatureHeader
      title="Мой прогресс"
      description="Уроки по предметам и результат за текущую неделю."
      icon="i-lucide-chart-no-axes-column-increasing"
    >
      <template #actions>
        <NuxtLink
          to="/parent"
          class="button button-outline"
        >
          <UIcon name="i-lucide-file-chart-column" /> Отчёт для родителей
        </NuxtLink>
      </template>
    </FeatureHeader>
    <div class="studio-metrics">
      <section
        class="studio-metric studio-metric-primary"
        aria-labelledby="overall-progress"
      >
        <div>
          <h2 id="overall-progress">
            Пройдено уроков
          </h2>
          <p class="studio-stat">
            {{ count }} <small>из {{ totalLessons }}</small>
          </p>
          <NuxtLink
            to="/path"
            class="studio-metric-link"
          >
            Открыть мой путь <UIcon name="i-lucide-arrow-up-right" />
          </NuxtLink>
        </div>
        <div
          class="studio-dial"
          :style="{ '--progress': `${percentage}%` }"
          :aria-label="`Общий прогресс ${percentage}%`"
          role="img"
        >
          <span>{{ percentage }}%</span>
        </div>
      </section>
      <section
        class="studio-metric studio-metric-secondary"
        aria-labelledby="weekly-progress"
      >
        <div>
          <h2 id="weekly-progress">
            На этой неделе
          </h2>
          <p class="studio-stat">
            {{ lessonsThisWeek }} <small>из {{ activity.weeklyGoal }}</small>
          </p>
          <NuxtLink
            to="/goal"
            class="studio-metric-link"
          >
            Настроить цель <UIcon name="i-lucide-arrow-up-right" />
          </NuxtLink>
        </div>
        <UIcon
          name="i-lucide-target"
          class="studio-metric-icon"
        />
      </section>
    </div>
    <section
      class="studio-section"
      aria-labelledby="subject-progress"
    >
      <div class="studio-section-head">
        <h2 id="subject-progress">
          Прогресс по предметам
        </h2>
        <NuxtLink
          class="studio-text-link"
          to="/achievements"
        >
          Достижения <UIcon name="i-lucide-arrow-up-right" />
        </NuxtLink>
      </div>
      <ul
        v-if="subjects.length"
        class="studio-course-stats"
      >
        <li
          v-for="{ course, done } in subjects"
          :key="course.slug"
        >
          <NuxtLink
            class="studio-card studio-course-stat"
            :to="`/subjects/${course.slug}`"
            :style="{ '--subject': course.color, '--tint': course.tint }"
          >
            <span class="studio-course-stat-label">
              <span class="subject-icon"><UIcon :name="course.icon" /></span>
              <strong>{{ course.title }}</strong>
              <UIcon
                name="i-lucide-arrow-up-right"
                class="studio-course-arrow"
              />
            </span>
            <progress
              :value="done"
              :max="course.lessons.length"
              :aria-label="`Прогресс по предмету ${course.title}`"
            />
            <span class="studio-meta">{{ done }} из {{ course.lessons.length }} уроков</span>
          </NuxtLink>
        </li>
      </ul>
      <div
        v-else
        class="studio-card progress-empty"
      >
        <p>Подключи предмет, чтобы отслеживать пройденные уроки.</p>
        <NuxtLink
          class="button button-dark"
          to="/subscribe"
        >
          Выбрать предмет <UIcon
            name="i-lucide-arrow-up-right"
            aria-hidden="true"
          />
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.progress-empty {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: clamp(13px, 2.5vw, 25px);
  background: #fdf9f1;
}

.progress-empty p { color: #4a586a; font-size: 14px; font-weight: 650; line-height: 1.5; }
</style>
