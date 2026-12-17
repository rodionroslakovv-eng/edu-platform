<script setup lang="ts">
import type { Question } from '#shared/learning'
import type { CapsulePractice } from '~/composables/useFemoActivity'

const props = defineProps<{ questions: Question[], state?: CapsulePractice, ready: boolean }>()
const emit = defineEmits<{ change: [value: CapsulePractice], complete: [needsReview: boolean], back: [] }>()
const heading = useTemplateRef<HTMLElement>('question-heading')
const feedback = useTemplateRef<HTMLElement>('answer-feedback')
const index = computed(() => Math.min(props.state?.index ?? 0, props.questions.length - 1))
const question = computed(() => props.questions[index.value]!)
const selected = computed(() => {
  const selection = props.state?.selection
  return selection == null || selection >= question.value.options.length ? null : selection
})
const checked = computed(() => Boolean(props.state?.checked && selected.value !== null))
const correct = computed(() => selected.value === question.value.answer)
const isLast = computed(() => index.value === props.questions.length - 1)
const action = computed(() => {
  if (!checked.value) return 'Проверить'
  if (!correct.value) return 'Повторить задачу'
  return isLast.value ? 'Завершить капсулу' : 'Следующая задача'
})

function choose(selection: number) {
  emit('change', { index: index.value, selection, checked: false, needsReview: Boolean(props.state?.needsReview) })
}

async function advance() {
  if (!props.ready || selected.value === null) return
  const needsReview = Boolean(props.state?.needsReview || !correct.value)
  if (!checked.value) {
    emit('change', { index: index.value, selection: selected.value, checked: true, needsReview })
    await nextTick()
    feedback.value?.scrollIntoView({ block: 'nearest' })
    feedback.value?.focus({ preventScroll: true })
    return
  }

  if (correct.value && isLast.value) {
    emit('complete', needsReview)
    return
  }

  emit('change', { index: index.value + Number(correct.value), selection: null, checked: false, needsReview })
  await nextTick()
  heading.value?.focus()
}
</script>

<template>
  <form
    id="practice"
    class="capsule-exercise"
    @submit.prevent="advance"
  >
    <section
      class="capsule-sheet capsule-question"
      aria-labelledby="capsule-question-heading"
    >
      <p class="capsule-stage-label">
        <UIcon name="i-lucide-pencil-line" />
        Задача {{ index + 1 }} из {{ questions.length }}
      </p>
      <h1
        id="capsule-question-heading"
        ref="question-heading"
        tabindex="-1"
      >
        {{ question.prompt }}
      </h1>
      <fieldset
        class="study-practice-options"
        aria-labelledby="capsule-question-heading"
        :disabled="!ready || checked"
      >
        <label
          v-for="(option, optionIndex) in question.options"
          :key="optionIndex"
          class="study-practice-option"
          :class="{ 'study-practice-checked': checked && selected === optionIndex, 'study-practice-correct': checked && selected === optionIndex && correct }"
        >
          <input
            type="radio"
            name="practice-answer"
            :checked="selected === optionIndex"
            @change="choose(optionIndex)"
          >
          <span>{{ option }}</span>
        </label>
      </fieldset>
      <div
        v-if="checked"
        ref="answer-feedback"
        class="study-practice-feedback"
        :class="{ 'study-practice-feedback-correct': correct }"
        tabindex="-1"
      >
        <UIcon :name="correct ? 'i-lucide-circle-check' : 'i-lucide-info'" />
        <span><strong>{{ correct ? 'Верно.' : 'Разберём ответ.' }}</strong> {{ question.explanation }}</span>
      </div>
    </section>

    <div class="capsule-actions">
      <button
        type="button"
        class="capsule-secondary"
        :disabled="!ready"
        @click="emit('back')"
      >
        <UIcon name="i-lucide-arrow-left" /> Назад
      </button>
      <button
        class="capsule-primary"
        type="submit"
        :disabled="!ready || selected === null"
      >
        {{ action }} <UIcon name="i-lucide-arrow-right" />
      </button>
    </div>
  </form>
</template>
