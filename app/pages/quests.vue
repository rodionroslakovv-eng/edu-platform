<script setup lang="ts">
import { assessmentKey } from '#shared/learning'

const { completed } = useLearningProgress()
const { activity, lessonsThisWeek } = useFemoActivity()
const { catalog, assessments } = useFemoAccess()
function assessed(id: string) {
  const assessment = assessments.value.find(entry => entry.id === id)
  return Boolean(assessment && activity.value.assessments[assessmentKey(assessment)])
}
const quests = computed(() => [
  { title: 'Входная диагностика', description: 'Определи, какие темы требуют внимания.', icon: 'i-lucide-scan-search', to: '/diagnostic', done: assessed('diagnostic') },
  { title: 'Первый урок', description: 'Пройди теорию и практику по одной теме.', icon: 'i-lucide-book-open', to: '/path', done: catalog.value.some(entry => completed.value.includes(entry.path)) },
  { title: 'Выполнить недельную цель', description: `Пройдено ${lessonsThisWeek.value} из ${activity.value.weeklyGoal} уроков на этой неделе.`, icon: 'i-lucide-target', to: '/goal', done: lessonsThisWeek.value >= activity.value.weeklyGoal },
  { title: 'Олимпиадный вызов', description: 'Реши подборку задач повышенной сложности.', icon: 'i-lucide-medal', to: '/olympiads', done: assessed('olympiad') }
])
const groups = computed(() => [
  { title: 'В плане', entries: quests.value.filter(quest => !quest.done) },
  { title: 'Выполнено', entries: quests.value.filter(quest => quest.done) }
].filter(group => group.entries.length))

useSeoMeta({ title: 'Учебные задачи' })
</script>

<template>
  <div class="page-container feature-page studio-support">
    <FeatureHeader
      title="Учебные задачи"
      icon="i-lucide-list-checks"
    />
    <section
      v-for="group in groups"
      :key="group.title"
      class="studio-section"
    >
      <div class="studio-section-head">
        <h2>{{ group.title }}</h2>
      </div>
      <ul class="studio-card studio-records">
        <li
          v-for="quest in group.entries"
          :key="quest.to"
        >
          <NuxtLink
            :to="quest.to"
            class="studio-record"
          >
            <span class="studio-badge-icon"><UIcon :name="quest.icon" /></span>
            <span class="studio-record-name"><strong>{{ quest.title }}</strong><span class="studio-meta">{{ quest.description }}</span></span>
            <span
              v-if="quest.done"
              class="studio-status studio-status-success"
            ><UIcon name="i-lucide-circle-check" /> Выполнено</span>
            <span
              v-else
              class="studio-record-arrow"
            ><UIcon name="i-lucide-arrow-right" /></span>
          </NuxtLink>
        </li>
      </ul>
    </section>
  </div>
</template>
