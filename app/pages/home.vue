<script setup lang="ts">
import { assessmentKey } from '#shared/learning'

useSeoMeta({ title: 'Учебный кабинет' })

const { completed } = useLearningProgress()
const { activity } = useFemoActivity()
const { access, assessments, catalog, courses, refreshAccess } = useFemoAccess()
const working = ref(false)
const interactive = ref(false)
const message = ref('')
const recommended = computed(() =>
  catalog.value.find(entry => activity.value.review.includes(entry.path))
  ?? catalog.value.find(entry => !completed.value.includes(entry.path)))
const returningToReview = computed(() => recommended.value && activity.value.review.includes(recommended.value.path))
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
          Когда подписка будет оплачена, здесь появятся выбранные предметы и твой учебный план.
        </p>
        <p v-else-if="!courses.length && access?.publicDemo">
          Открой уроки физики и алгебры без регистрации.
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
            {{ working ? 'Открываем…' : access.publicDemo ? 'Открыть уроки' : 'Посмотреть демо' }}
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
      v-if="showDiagnostic || recommended"
      class="study-home-focus"
      :class="{ 'study-home-focus-single': !showDiagnostic || !recommended }"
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
      <div
        v-if="recommended"
        class="study-next"
      >
        <div class="study-next-content">
          <p class="study-next-kicker">
            <UIcon :name="recommended.course.icon" />
            <span>{{ recommended.course.title }} · {{ returningToReview ? 'Рекомендация к повторению' : 'Продолжить обучение' }}</span>
          </p>
          <h2>{{ recommended.lesson.title }}</h2>
          <p class="study-next-description">
            {{ recommended.lesson.description }}
          </p>
          <div class="study-next-actions">
            <NuxtLink
              :to="recommended.path"
              class="study-action study-action-light"
            >{{ returningToReview ? 'Повторить урок' : 'Открыть урок' }} <UIcon name="i-lucide-arrow-right" /></NuxtLink>
            <span><UIcon name="i-lucide-clock-3" /> {{ recommended.lesson.minutes }} мин</span>
          </div>
        </div>
        <span
          class="study-next-mark"
          aria-hidden="true"
        >{{ recommended.course.mark }}</span>
      </div>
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
        v-if="!access?.publicDemo"
        class="study-home-add"
        to="/subscribe"
      >
        Подключить предмет <UIcon name="i-lucide-plus" />
      </NuxtLink>
    </div>
  </div>
</template>
