<script setup lang="ts">
import type { NuxtError } from '#app'
import { subjects } from '#shared/learning'

const props = defineProps<{ error: NuxtError<{ subject?: string }> }>()
const blocked = computed(() => props.error.statusCode === 403)
const missing = computed(() => props.error.statusCode === 404)
const subject = computed(() => subjects.find(item => item.slug === props.error.data?.subject))
const checkout = computed(() => subject.value ? `/subscribe?subject=${subject.value.slug}` : '/subscribe')
</script>

<template>
  <main
    class="studio-error page-container"
    :style="{ '--error-accent': subject?.color, '--error-tint': subject?.tint }"
  >
    <section
      class="studio-card studio-error-panel"
      aria-labelledby="error-title"
    >
      <div
        class="studio-error-mark"
        aria-hidden="true"
      >
        <UIcon :name="blocked ? 'i-lucide-lock-keyhole' : 'i-lucide-file-question-mark'" />
      </div>
      <h1 id="error-title">
        {{ blocked ? 'Предмет ещё не открыт' : missing ? 'Страница не найдена' : 'Страница не открылась' }}
      </h1>
      <p v-if="blocked && subject">
        Подключи предмет «{{ subject.title }}», чтобы открыть его уроки и тесты.
      </p>
      <p v-else-if="blocked">
        Подключи этот предмет, чтобы открыть его уроки и тесты.
      </p>
      <p v-else-if="missing">
        Проверь адрес страницы или вернись в учебный кабинет.
      </p>
      <p v-else>
        Вернись в кабинет и попробуй открыть нужный раздел ещё раз.
      </p>
      <div class="feature-actions">
        <a
          v-if="blocked"
          class="button button-dark"
          :href="checkout"
        >
          {{ subject ? 'Подключить предмет' : 'Выбрать предметы' }} <UIcon name="i-lucide-arrow-right" />
        </a>
        <a
          href="/home"
          class="button"
          :class="blocked ? 'button-outline' : 'button-dark'"
        >
          Открыть кабинет
        </a>
      </div>
    </section>
  </main>
</template>
