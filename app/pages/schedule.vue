<script setup lang="ts">
const { catalog, courses } = useFemoAccess()
const { activity, ready, setPlan } = useFemoActivity()
const { completed } = useLearningProgress()
const day = ref('')
const path = ref('')
const feedback = ref('')
const scheduled = computed(() => activity.value.plans
  .flatMap((plan) => {
    const entry = catalog.value.find(lesson => lesson.path === plan.path)
    return entry ? [{ ...plan, entry }] : []
  })
  .sort((a, b) => a.date.localeCompare(b.date)))
const formatter = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' })

function schedule() {
  const entry = catalog.value.find(lesson => lesson.path === path.value)
  if (!entry || !day.value) return
  setPlan(entry.path, day.value, true)
  feedback.value = `«${entry.lesson.title}» добавлен в расписание.`
  path.value = ''
}

useSeoMeta({ title: 'Расписание' })
</script>

<template>
  <div class="page-container feature-page studio-support">
    <FeatureHeader
      title="Расписание"
      description="Запланируй уроки на удобные дни и открывай их из своего списка."
      icon="i-lucide-calendar-days"
    />
    <div class="studio-split studio-schedule">
      <form
        class="studio-card studio-controls feature-form"
        @submit.prevent="schedule"
      >
        <h2>Добавить урок</h2>
        <label class="feature-field">
          День
          <input
            v-model="day"
            type="date"
            :disabled="!ready"
            required
          >
        </label>
        <div class="feature-field">
          <label for="scheduled-lesson">Урок</label>
          <select
            id="scheduled-lesson"
            v-model="path"
            :disabled="!ready"
            required
          >
            <option
              value=""
              disabled
            >
              Выбери урок
            </option>
            <optgroup
              v-for="course in courses"
              :key="course.slug"
              :label="course.title"
            >
              <option
                v-for="entry in catalog.filter(item => item.course.slug === course.slug)"
                :key="entry.path"
                :value="entry.path"
              >
                {{ entry.lesson.title }}
              </option>
            </optgroup>
          </select>
        </div>
        <button
          type="submit"
          class="button button-dark"
          :disabled="!ready"
        >
          <UIcon name="i-lucide-calendar-plus" /> Запланировать
        </button>
        <p
          v-if="feedback"
          class="studio-save-note"
          role="status"
        >
          {{ feedback }}
        </p>
      </form>
      <section
        class="studio-card studio-agenda"
        aria-labelledby="planned-lessons"
      >
        <div class="studio-section-head">
          <h2 id="planned-lessons">
            Мой план
          </h2>
          <span
            v-if="scheduled.length"
            class="studio-meta"
          >{{ scheduled.length }}</span>
        </div>
        <div
          v-if="!scheduled.length"
          class="studio-agenda-empty"
        >
          <span
            class="studio-empty-icon"
            aria-hidden="true"
          ><UIcon name="i-lucide-calendar-days" /></span>
          <p>В расписании пока нет уроков.</p>
          <span class="studio-meta">Выбери день и тему, чтобы запланировать первый.</span>
        </div>
        <ul
          v-else
          class="studio-records"
        >
          <li
            v-for="plan in scheduled"
            :key="`${plan.date}:${plan.path}`"
            class="studio-record"
          >
            <NuxtLink
              :to="plan.path"
              class="studio-record-name"
            >
              <span class="row-category">{{ formatter.format(new Date(plan.date)) }} · {{ plan.entry.course.title }}</span>
              <strong>{{ plan.entry.lesson.title }}</strong>
            </NuxtLink>
            <span
              v-if="completed.includes(plan.path)"
              class="studio-status studio-status-success"
            ><UIcon name="i-lucide-circle-check" /> Пройден</span>
            <button
              type="button"
              class="icon-button"
              :aria-label="`Убрать из расписания: ${plan.entry.lesson.title}`"
              @click="setPlan(plan.path, plan.date, false)"
            >
              <UIcon name="i-lucide-x" />
            </button>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
