<script setup lang="ts">
const { catalog } = useFemoAccess()
const { activity } = useFemoActivity()
const { completed } = useLearningProgress()
const entry = computed(() => catalog.value.find(item => activity.value.review.includes(item.path))
  ?? catalog.value.find(item => activity.value.capsules[item.path])
  ?? catalog.value.find(item => !completed.value.includes(item.path)))
const review = computed(() => entry.value && activity.value.review.includes(entry.value.path))
const started = computed(() => entry.value && activity.value.capsules[entry.value.path])
</script>

<template>
  <section class="next-capsule">
    <SubjectSketch
      class="next-art"
      :name="entry?.course.slug ?? 'physics'"
    />
    <div>
      <p class="next-label">
        <UIcon :name="entry?.course.icon ?? 'i-lucide-trophy'" />
        {{ entry ? entry.course.title + ' · ' + entry.lesson.minutes + ' мин' : 'Все уроки пройдены' }}
      </p>
      <h2>{{ entry?.lesson.title ?? 'Проверь свои знания' }}</h2>
      <p class="next-copy">
        {{ entry?.lesson.description ?? 'Пройди тест по предмету и разбери ответы.' }}
      </p>
      <NuxtLink :to="entry?.path ?? '/tests'">
        {{ !entry ? 'Открыть тесты' : review ? 'Повторить урок' : started ? 'Продолжить урок' : 'Открыть урок' }}
        <UIcon name="i-lucide-arrow-right" />
      </NuxtLink>
    </div>
  </section>
</template>

<style scoped>
.next-capsule {
  position: relative;
  display: grid;
  align-items: center;
  overflow: hidden;
  isolation: isolate;
  padding: clamp(21px, 2.3vw, 34px);
  border-radius: 22px;
  color: white;
  background: radial-gradient(ellipse at 88% 0%, #355775, transparent 70%), #142441;
}
.next-capsule::before {
  position: absolute;
  inset: 0;
  z-index: -1;
  content: '';
  background: radial-gradient(#bde6ff55 1px, transparent 1.1px) center / 19px 19px;
  mask-image: linear-gradient(90deg, transparent 30%, black);
}
.next-art { position: absolute; z-index: -1; width: 31%; max-height: 87%; right: 3%; color: #8de8d3; opacity: .9; }
.next-capsule > div { width: 68%; }
.next-label, .next-capsule a { display: inline-flex; gap: 9px; align-items: center; font-size: 14px; font-weight: 800; }
.next-label { color: #9ce7da; }
.next-capsule h2 { margin: 10px 0; color: white; font-size: clamp(24px, 2.5vw, 35px); letter-spacing: -.035em; line-height: 1.15; font-weight: 800; }
.next-copy { color: #d7e3f6; font-size: 15px; line-height: 1.5; max-width: 50ch; }
.next-capsule a { margin-top: 20px; background: #acf2dc; color: #112d38; padding: 12px 17px; border-radius: 12px; }
.next-capsule a:hover { background: #dbfff4; }
@media (max-width: 640px) {
  .next-capsule > div { width: 100%; }
  .next-art { opacity: .2; width: 48%; right: -4%; }
}
</style>
