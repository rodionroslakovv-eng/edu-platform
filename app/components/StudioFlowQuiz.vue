<script setup lang="ts">
defineProps<{
  question: { prompt: string, options: string[] }
  position: number
  total: number
  stepLabel: string
  submitLabel: string
  subject?: { title: string, icon: string, color: string, tint: string }
  disabled?: boolean
}>()

const selected = defineModel<number>()
const emit = defineEmits<{ submit: [] }>()
const questionId = useId()
const heading = useTemplateRef<HTMLHeadingElement>('question-heading')

defineExpose({ focus: () => heading.value?.focus() })
</script>

<template>
  <form
    class="studio-quiz studio-flow-card"
    @submit.prevent="emit('submit')"
  >
    <div class="studio-quiz-progress">
      <span><strong>{{ stepLabel }} {{ position }}</strong> из {{ total }}</span>
      <progress
        class="studio-flow-meter"
        :value="position - 1"
        :max="total"
        aria-label="Выполнено заданий"
      />
    </div>
    <div
      v-if="subject"
      class="studio-quiz-subject"
      :style="{ '--flow-subject': subject.color, '--flow-tint': subject.tint }"
    >
      <UIcon :name="subject.icon" /> {{ subject.title }}
    </div>
    <h2
      :id="questionId"
      ref="question-heading"
      tabindex="-1"
    >
      {{ question.prompt }}
    </h2>
    <fieldset
      class="studio-answer-options"
      :aria-labelledby="questionId"
      :disabled="disabled"
    >
      <label
        v-for="(option, index) in question.options"
        :key="index"
        class="studio-answer"
      >
        <input
          v-model="selected"
          class="studio-answer-radio"
          type="radio"
          :name="questionId"
          :value="index"
        >
        <span
          class="studio-answer-control"
          aria-hidden="true"
        >{{ String.fromCharCode(65 + index) }}</span>
        <span>{{ option }}</span>
        <UIcon
          aria-hidden="true"
          class="studio-answer-check"
          name="i-lucide-check"
        />
      </label>
    </fieldset>
    <div class="studio-quiz-actions">
      <button
        class="studio-flow-button studio-flow-primary"
        type="submit"
        :disabled="disabled || selected === undefined"
      >
        {{ submitLabel }} <UIcon name="i-lucide-arrow-right" />
      </button>
    </div>
  </form>
</template>
