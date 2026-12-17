<script setup lang="ts">
import { authClient } from '~/utils/auth-client'

const { activity, ready, setName } = useFemoActivity()
const { access, courses, catalog, refreshAccess } = useFemoAccess()
const mode = useColorMode()
const themeReady = ref(false)
onMounted(() => {
  themeReady.value = true
})
const themes = [
  { id: 'light', title: 'Светлая', icon: 'i-lucide-sun' },
  { id: 'dark', title: 'Тёмная', icon: 'i-lucide-moon' },
  { id: 'system', title: 'Системная', icon: 'i-lucide-monitor' }
]
const { completed } = useLearningProgress()
const pending = computed(() => catalog.value.filter(entry => !completed.value.includes(entry.path)))
const nextLesson = computed(() => pending.value.find(entry => activity.value.capsules[entry.path]) ?? pending.value[0])
const name = ref('')
const saved = ref(false)
const exiting = ref(false)
const exitError = ref(false)
const profileName = computed(() => activity.value.name || access.value?.account?.name || '')
const displayName = computed(() => profileName.value || 'Ученик FEMO')
const initials = computed(() => Array.from(displayName.value)[0]?.toLocaleUpperCase('ru-RU'))

watch(profileName, (value) => {
  name.value = value
}, { immediate: true })

function save() {
  setName(name.value)
  saved.value = true
}

async function exit() {
  exiting.value = true
  exitError.value = false
  try {
    if (access.value?.account?.preview) {
      await $fetch('/api/preview', { method: 'DELETE' })
    } else {
      const { error } = await authClient.signOut()
      if (error) throw error
    }
    await refreshAccess()
    await navigateTo('/')
  } catch {
    exitError.value = true
  } finally {
    exiting.value = false
  }
}

useSeoMeta({ title: 'Профиль' })
</script>

<template>
  <div class="page-container feature-page studio-support">
    <FeatureHeader
      title="Профиль"
      description="Настрой оформление и выбери предметы для занятий."
      icon="i-lucide-circle-user-round"
    />
    <section
      class="studio-card profile-theme"
      aria-labelledby="theme-label"
    >
      <div>
        <h2 id="theme-label">
          Тема оформления
        </h2>
        <p class="studio-meta">
          Системная тема следует настройкам устройства.
        </p>
      </div>
      <div
        class="theme-switch"
        role="group"
        aria-labelledby="theme-label"
      >
        <button
          v-for="option in themes"
          :key="option.id"
          type="button"
          :aria-pressed="themeReady && mode.preference === option.id"
          @click="mode.preference = option.id"
        >
          <UIcon :name="option.icon" /> {{ option.title }}
        </button>
      </div>
    </section>
    <div class="studio-split studio-profile">
      <form
        class="studio-card studio-controls feature-form"
        @submit.prevent="save"
      >
        <div class="studio-profile-name">
          <span
            class="studio-avatar"
            aria-hidden="true"
          >{{ initials }}</span>
          <div><h2>{{ displayName }}</h2><span class="studio-meta">7 класс</span></div>
        </div>
        <label class="feature-field">
          Имя в кабинете
          <input
            v-model="name"
            type="text"
            :disabled="!ready"
            maxlength="50"
            placeholder="Как тебя зовут?"
            @input="saved = false"
          >
        </label>
        <button
          type="submit"
          class="button button-dark"
          :disabled="!ready"
        >
          Сохранить
        </button>
        <p
          v-if="saved"
          class="studio-save-note"
          role="status"
        >
          <UIcon name="i-lucide-circle-check" /> Профиль сохранён
        </p>
      </form>
      <aside class="studio-card studio-controls">
        <h2>Аккаунт</h2>
        <div
          v-if="courses.length"
          class="profile-subjects"
        >
          <NuxtLink
            v-for="course in courses"
            :key="course.slug"
            :to="'/subjects/' + course.slug"
            :style="{ '--course': course.color, '--course-tint': course.tint }"
          >
            <UIcon :name="course.icon" /> {{ course.title }}
          </NuxtLink>
        </div>
        <NuxtLink
          class="studio-setting"
          to="/subscribe"
        >
          <UIcon name="i-lucide-layers" /> {{ access?.publicDemo ? 'Изменить предметы' : 'Управлять подпиской' }} <UIcon name="i-lucide-arrow-up-right" />
        </NuxtLink>
        <button
          class="studio-setting studio-setting-exit"
          type="button"
          :disabled="exiting"
          @click="exit"
        >
          <UIcon name="i-lucide-log-out" /> {{ access?.publicDemo ? 'Завершить просмотр' : access?.account?.preview ? 'Завершить демо' : 'Выйти из аккаунта' }}
        </button>
        <p
          v-if="exitError"
          class="studio-meta"
          role="alert"
        >
          Не удалось завершить сеанс. Попробуй ещё раз.
        </p>
      </aside>
    </div>
    <section
      v-if="catalog.length"
      class="studio-card profile-theme profile-progress"
    >
      <div>
        <h2>Мой прогресс</h2>
        <p class="studio-meta">
          Пройдено уроков · {{ catalog.length - pending.length }} из {{ catalog.length }}
        </p>
      </div>
      <NuxtLink
        class="studio-text-link"
        :to="nextLesson?.path ?? '/progress'"
      >
        {{ nextLesson ? 'Продолжить · ' + nextLesson.lesson.title : 'Посмотреть результаты' }}
        <UIcon name="i-lucide-arrow-right" />
      </NuxtLink>
    </section>
  </div>
</template>

<style scoped>
.profile-theme { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; margin-bottom: 18px; padding: clamp(16px, 2vw, 26px); }
.profile-theme h2 { margin: 0 0 6px; font-size: 21px; }
.profile-progress { margin: 18px 0 0; }
.theme-switch { display: flex; gap: 4px; padding: 4px; border-radius: 15px; background: var(--workspace-tint); }
.theme-switch button { display: flex; flex: 1; align-items: center; justify-content: center; gap: 7px; padding: 10px 15px; border-radius: 11px; color: var(--studio-muted); font-size: 14px; font-weight: 750; }
.theme-switch .iconify { font-size: 19px; }
.theme-switch button[aria-pressed=true] { background: var(--studio-ink); color: var(--studio-paper); box-shadow: 0 2px 6px #0002; }
@media (max-width: 560px) {
  .theme-switch { width: 100%; }
  .theme-switch button { padding: 8px 2px; flex-direction: column; font-size: 12px; }
}
.profile-subjects { display: flex; flex-wrap: wrap; gap: 7px; margin-block: 14px; }
.profile-subjects a { display: inline-flex; gap: 6px; align-items: center; padding: 9px 12px; border-radius: 10px; font-size: 14px; font-weight: 750; }
.profile-subjects a { color: var(--course); background: var(--course-tint); }
.profile-subjects a:hover { box-shadow: inset 0 0 0 1px currentColor; }
</style>
