<script setup lang="ts">
const { catalog } = useFemoAccess()
const path = ref(catalog.value[0]!.path)
const step = ref(0)
const ready = ref(false)
const entry = computed(() => catalog.value.find(item => item.path === path.value) ?? catalog.value[0]!)
const hints = computed(() => entry.value.lesson.example.steps)
watch(path, () => {
  step.value = 0
})
onMounted(() => {
  ready.value = true
})

useSeoMeta({ title: 'Тренер с подсказками' })
</script>

<template>
  <div class="page-container studio-learning-page study-trainer">
    <FeatureHeader
      title="Тренер с подсказками"
      description="Попробуй решить задачу. Если застрянешь, открой следующий шаг."
      icon="i-lucide-lightbulb"
    />
    <div
      class="study-trainer-layout"
      :style="{ '--subject': entry.course.color, '--tint': entry.course.tint }"
    >
      <section
        class="study-trainer-problem"
        aria-labelledby="trainer-problem-title"
      >
        <label class="study-trainer-field">
          <span>Тема</span>
          <select
            v-model="path"
            :disabled="!ready"
          >
            <option
              v-for="item in catalog"
              :key="item.path"
              :value="item.path"
            >
              {{ item.course.title }} · {{ item.lesson.title }}
            </option>
          </select>
        </label>
        <p class="study-trainer-topic">
          <UIcon :name="entry.course.icon" /> {{ entry.course.title }} · {{ entry.lesson.topic }}
        </p>
        <h2 id="trainer-problem-title">
          {{ entry.lesson.example.prompt }}
        </h2>
        <ol
          v-if="step"
          class="study-trainer-steps"
          aria-live="polite"
        >
          <li
            v-for="hint in hints.slice(0, step)"
            :key="hint"
          >
            {{ hint }}
          </li>
        </ol>
        <div class="study-trainer-actions">
          <button
            v-if="step < hints.length"
            type="button"
            class="study-action"
            :disabled="!ready"
            @click="step += 1"
          >
            <UIcon name="i-lucide-lightbulb" /> {{ step ? 'Следующая подсказка' : 'Показать подсказку' }}
          </button>
          <NuxtLink
            :to="`${entry.path}#practice`"
            class="study-action study-action-outline"
          >Перейти к практике <UIcon name="i-lucide-arrow-right" /></NuxtLink>
        </div>
      </section>
      <aside
        class="study-trainer-summary"
        aria-label="Прогресс решения"
      >
        <h2>Шаги решения</h2>
        <p>
          <strong>{{ step }} из {{ hints.length }}</strong> открыто
        </p>
        <progress
          :value="step"
          :max="Math.max(hints.length, 1)"
          aria-label="Открыто подсказок"
        />
        <ol
          class="study-trainer-checkpoints"
          aria-label="Подсказки по порядку"
        >
          <li
            v-for="number in hints.length"
            :key="number"
            :aria-current="number === step + 1 ? 'step' : undefined"
            :data-visible="number <= step"
          >
            <UIcon
              :name="number <= step ? 'i-lucide-circle-check' : number === step + 1 ? 'i-lucide-lightbulb' : 'i-lucide-circle'"
              aria-hidden="true"
            />
            Подсказка {{ number }}
            <span
              v-if="number <= step"
              class="sr-only"
            >открыта</span>
          </li>
        </ol>
        <NuxtLink :to="entry.path">
          Открыть урок <UIcon name="i-lucide-arrow-up-right" />
        </NuxtLink>
      </aside>
    </div>
  </div>
</template>
