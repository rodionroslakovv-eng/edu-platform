<script setup lang="ts">
import { subjects, lessonPath } from '#shared/learning'

const props = defineProps<{ owned?: boolean, compact?: boolean }>()
const { courses } = useFemoAccess()
const { completed } = useLearningProgress()
const ownedCourses = computed(() => courses.value.map(({ lessons, ...course }) => ({
  ...course,
  total: lessons.length,
  done: lessons.filter(lesson => completed.value.includes(lessonPath(course, lesson))).length
})))
</script>

<template>
  <section
    v-if="props.owned"
    id="subjects"
    class="study-owned-subjects"
    aria-labelledby="owned-subjects-title"
  >
    <div class="study-curriculum-heading">
      <div>
        <h2 id="owned-subjects-title">
          Предметы
        </h2>
        <p>Доступны по твоей подписке</p>
      </div>
    </div>
    <div class="study-owned-grid">
      <NuxtLink
        v-for="course in ownedCourses"
        :key="course.slug"
        :to="`/subjects/${course.slug}`"
        class="study-owned-card"
        :style="{ '--subject': course.color, '--tint': course.tint }"
      >
        <span class="study-subject-icon"><UIcon :name="course.icon" /></span>
        <div class="study-owned-description">
          <h3>{{ course.title }}</h3>
          <p>{{ course.description }}</p>
        </div>
        <UIcon
          class="study-owned-arrow"
          name="i-lucide-arrow-up-right"
        />
        <div class="study-owned-progress">
          <progress
            :value="course.done"
            :max="Math.max(course.total, 1)"
            :aria-label="`Прогресс по предмету ${course.title}`"
          />
          <span>{{ course.done }} из {{ course.total }} пройдено</span>
        </div>
      </NuxtLink>
    </div>
  </section>
  <section
    v-else-if="compact"
    id="subjects"
    class="choices"
    aria-label="Предметы"
  >
    <NuxtLink
      v-for="course in subjects"
      :key="course.slug"
      :to="{ path: '/subscribe', query: { subject: course.slug } }"
    >
      <span :style="{ background: course.tint, color: course.color }"><UIcon :name="course.icon" /></span>
      {{ course.title }}
    </NuxtLink>
  </section>
  <section
    v-else
    id="subjects"
    class="home-section public-subjects"
    aria-labelledby="subjects-title"
  >
    <div class="section-heading">
      <h2 id="subjects-title">
        Предметы
      </h2>
      <span>{{ subjects.length }} предметов</span>
    </div>
    <div class="subject-grid">
      <NuxtLink
        v-for="course in subjects"
        :key="course.slug"
        :to="{ path: '/subscribe', query: { subject: course.slug } }"
        class="subject-card"
        :style="{ '--subject': course.color, '--tint': course.tint }"
      >
        <div
          class="subject-card-art"
          aria-hidden="true"
        >
          <span class="subject-icon"><UIcon :name="course.icon" /></span>
          <SubjectSketch
            class="subject-sketch"
            :name="course.slug"
          />
        </div>
        <div class="subject-card-text">
          <h3>{{ course.title }}</h3>
          <p>{{ course.description }}</p>
        </div>
        <div class="subject-card-footer">
          <span>Выбрать предмет</span>
          <UIcon name="i-lucide-arrow-up-right" />
        </div>
      </NuxtLink>
    </div>
  </section>
</template>

<style scoped>
.choices {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 14px clamp(20px, 5vw, 78px);
  border-block: 2px solid var(--studio-line);
  padding: 22px 12px;
}
.choices a { display: flex; align-items: center; gap: 10px; font-size: 18px; font-weight: 800; color: var(--studio-ink); }
.choices a > span { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 14px; font-size: 25px; }
.choices a:hover { transform: translateY(-3px); }
@media (max-width: 950px) {
  .choices { justify-content: space-evenly; gap: 4px; padding: 16px 3px; }
  .choices a { flex-direction: column; font-size: clamp(10px, 2.7vw, 15px); gap: 5px; }
}
@media (orientation: landscape) and (max-height: 520px) {
  .choices { gap: 5px; padding: 8px 4px; }
  .choices a { flex-direction: row; gap: 5px; font-size: 12px; }
  .choices a > span { width: 30px; height: 30px; border-radius: 9px; font-size: 17px; }
}
</style>
