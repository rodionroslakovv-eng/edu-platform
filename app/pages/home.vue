<script setup lang="ts">
import { assessmentKey } from '#shared/learning'

useSeoMeta({ title: 'Учебный кабинет' })

const { completed } = useLearningProgress()
const { activity } = useFemoActivity()
const { access, assessments, catalog, courses, refreshAccess } = useFemoAccess()
const working = ref(false)
const interactive = ref(false)
const message = ref('')
const displayName = computed(() => activity.value.name || access.value?.account?.name)
const finishedLessons = computed(() => catalog.value.filter(entry => completed.value.includes(entry.path)).length)
const showDiagnostic = computed(() => {
  const diagnostic = assessments.value.find(entry => entry.id === 'diagnostic')
  return !courses.value.length || Boolean(diagnostic && !activity.value.assessments[assessmentKey(diagnostic)])
})

onMounted(() => {
  interactive.value = true
})

async function preview() {
  working.value = true
  message.value = ''
  try {
    await $fetch('/api/preview', { method: 'POST', body: { sample: true } })
    await refreshAccess()
  } catch {
    message.value = 'Не удалось открыть демо. Попробуй ещё раз.'
  } finally {
    working.value = false
  }
}
</script>

<template>
  <div class="page-container studio-learning-page study-home">
    <header
      class="study-page-heading study-home-heading"
      :class="{ 'study-home-empty': !courses.length }"
    >
      <img
        v-if="!courses.length"
        class="study-home-art"
        src="/images/femo-science-lab-720.webp"
        width="720"
        height="540"
        alt=""
        decoding="async"
      >
      <div class="study-home-heading-content">
        <span
          v-if="access?.account?.preview"
          class="study-preview-label"
        ><UIcon name="i-lucide-eye" /> {{ access.publicDemo ? 'Гостевой доступ' : 'Демо' }}</span>
        <h1>{{ courses.length ? 'Мои предметы' : 'Учебный кабинет' }}</h1>
        <p v-if="courses.length && displayName">
          Привет, {{ displayName }}!
        </p>
        <p v-else-if="!courses.length && access?.account">
          Выбери предметы, чтобы открыть уроки и собрать свой учебный план.
        </p>
        <p v-else-if="!courses.length">
          Создай аккаунт и выбери предметы, которые хочешь изучать.
        </p>
        <dl
          v-if="courses.length"
          class="study-home-overview"
        >
          <div>
            <dt>Предметы с доступом</dt>
            <dd>{{ courses.length }}</dd>
          </div>
          <div>
            <dt>Пройдено капсул</dt>
            <dd>{{ finishedLessons }} <small>из {{ catalog.length }}</small></dd>
          </div>
        </dl>
        <div
          v-if="!access?.account"
          class="study-home-access"
        >
          <NuxtLink
            v-if="!access?.publicDemo"
            to="/register"
            class="study-action study-action-coral"
          >Создать аккаунт <UIcon name="i-lucide-arrow-right" /></NuxtLink>
          <NuxtLink
            v-if="!access?.publicDemo"
            to="/login"
            class="study-action study-action-outline"
          >Войти</NuxtLink>
          <button
            v-if="access?.previewEnabled"
            type="button"
            class="study-action study-action-outline"
            :disabled="!interactive || working"
            @click="preview"
          >
            {{ working ? 'Открываем…' : 'Посмотреть демо' }}
          </button>
        </div>
        <div
          v-else-if="!courses.length"
          class="study-home-access"
        >
          <NuxtLink
            to="/subscribe"
            class="study-action study-action-coral"
          >Выбрать предметы <UIcon name="i-lucide-arrow-right" /></NuxtLink>
        </div>
        <p
          v-if="message"
          class="study-home-message"
          role="status"
        >
          {{ message }}
        </p>
      </div>
    </header>

    <section
      v-if="showDiagnostic || courses.length"
      class="study-home-focus"
      :class="{ 'study-home-focus-single': !showDiagnostic || !courses.length }"
      aria-label="Ближайшие действия"
    >
      <NuxtLink
        v-if="showDiagnostic"
        class="study-home-diagnostic"
        :to="courses.length ? '/diagnostic' : '/start'"
      >
        <span class="study-subject-icon"><UIcon name="i-lucide-scan-search" /></span>
        <div>
          <h2>Диагностика</h2>
          <p>{{ courses.length ? 'Узнай, какие темы стоит разобрать подробнее.' : 'Проверь знания и узнай, с каких предметов стоит начать.' }}</p>
        </div>
        <span class="study-home-diagnostic-action">Пройти диагностику <UIcon name="i-lucide-arrow-up-right" /></span>
      </NuxtLink>
      <NextCapsule v-if="courses.length" />
    </section>

    <SubjectCatalog
      v-if="courses.length"
      owned
    />

    <div
      v-if="courses.length"
      class="study-home-footer"
    >
      <NuxtLink
        class="study-action study-action-outline"
        to="/path"
      >Мой путь <UIcon name="i-lucide-arrow-right" /></NuxtLink>
      <NuxtLink
        class="study-home-add"
        to="/subscribe"
      >
        {{ access?.publicDemo ? 'Изменить предметы' : 'Подключить предмет' }} <UIcon name="i-lucide-plus" />
      </NuxtLink>
    </div>
  </div>
</template>

<style scoped>
.workspace-main .study-home .study-home-heading:not(.study-home-empty) {
  min-height: 0;
  background: none;
  border: 0;
  padding: 0;
  border-radius: 0;
}
.study-home-heading:not(.study-home-empty) .study-home-heading-content { max-width: none; }
@media (min-width: 1060px) {
  .study-home-heading:not(.study-home-empty) .study-home-heading-content { display: grid; grid-template-columns: 1fr auto; align-items: center; }
  .study-home-overview { grid-area: 1 / 2 / span 3; margin: 0; gap: 18px; }
  .study-preview-label { justify-self: start; }
}
</style>
