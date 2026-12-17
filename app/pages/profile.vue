<script setup lang="ts">
import { authClient } from '~/utils/auth-client'

const { activity, ready, setName } = useFemoActivity()
const { access, courses, refreshAccess } = useFemoAccess()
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
      description="Здесь можно изменить имя и выбрать предметы для занятий."
      icon="i-lucide-circle-user-round"
    />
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
            :style="{ color: course.color, background: course.tint }"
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
  </div>
</template>

<style scoped>
.profile-subjects { display: flex; flex-wrap: wrap; gap: 7px; margin-block: 14px; }
.profile-subjects a { display: inline-flex; gap: 6px; align-items: center; padding: 9px 12px; border-radius: 10px; font-size: 14px; font-weight: 750; }
.profile-subjects a:hover { box-shadow: inset 0 0 0 1px currentColor; }
</style>
