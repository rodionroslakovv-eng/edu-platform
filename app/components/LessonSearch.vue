<script setup lang="ts">
import { lessonPath } from '#shared/learning'

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const input = useTemplateRef<HTMLInputElement>('input')
const trigger = shallowRef<HTMLElement>()
const query = ref('')
const { catalog } = useFemoAccess()
const normalizedQuery = computed(() => query.value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е'))
const results = computed(() => {
  if (!normalizedQuery.value) return catalog.value.slice(0, 5)
  const words = normalizedQuery.value.split(/\s+/)
  return catalog.value.filter(({ course, lesson }) => {
    const searchable = `${course.title} ${lesson.title} ${lesson.topic} ${lesson.description}`.toLocaleLowerCase('ru').replaceAll('ё', 'е')
    return words.every(word => searchable.includes(word))
  })
})

function close() {
  dialog.value?.close()
}

function open() {
  if (!dialog.value || dialog.value.open) return
  trigger.value = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
  query.value = ''
  dialog.value.showModal()
  input.value?.focus()
}

function restoreFocus() {
  trigger.value?.focus()
}

defineExpose({ open })
</script>

<template>
  <dialog
    ref="dialog"
    class="lesson-search study-search"
    aria-labelledby="search-title"
    @close="restoreFocus"
  >
    <div class="search-heading">
      <h2 id="search-title">
        Найти урок
      </h2>
      <button
        class="icon-button"
        type="button"
        aria-label="Закрыть поиск"
        @click="close"
      >
        <UIcon name="i-lucide-x" />
      </button>
    </div>
    <label class="search-field">
      <UIcon name="i-lucide-search" />
      <input
        ref="input"
        v-model="query"
        type="search"
        placeholder="Предмет или тема"
        aria-label="Предмет или тема"
      >
    </label>
    <p
      class="search-caption"
      aria-live="polite"
    >
      {{ normalizedQuery ? `Найдено: ${results.length}` : 'Уроки по твоей подписке' }}
    </p>
    <ul
      v-if="results.length"
      class="search-results"
    >
      <li
        v-for="{ course, lesson } in results"
        :key="lessonPath(course, lesson)"
      >
        <NuxtLink
          :to="lessonPath(course, lesson)"
          class="search-item"
          @click="close"
        >
          <span
            class="subject-icon"
            :style="{ color: course.color, background: course.tint }"
          >
            <UIcon :name="course.icon" />
          </span>
          <span><strong>{{ lesson.title }}</strong><small>{{ course.title }}</small></span>
          <UIcon name="i-lucide-arrow-up-right" />
        </NuxtLink>
      </li>
    </ul>
    <p
      v-else
      class="empty-search"
    >
      Попробуй другое название темы или предмета.
    </p>
  </dialog>
</template>
