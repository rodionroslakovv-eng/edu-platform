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
      <header class="practice-prompt">
        <div class="practice-meta">
          <p class="capsule-stage-label">
            <UIcon name="i-lucide-pencil-line" />
            Задача {{ index + 1 }} из {{ questions.length }}
          </p>
          <div
            class="practice-steps"
            aria-hidden="true"
          >
            <span
              v-for="(_, step) in questions"
              :key="step"
              :class="{ current: step === index, solved: step < index || (step === index && checked && correct) }"
            />
          </div>
        </div>
        <h1
          id="capsule-question-heading"
          ref="question-heading"
          tabindex="-1"
        >
          {{ question.prompt }}
        </h1>
      </header>
      <div class="practice-response">
        <p class="practice-instruction">
          Выбери один ответ
        </p>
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
            <span
              class="practice-letter"
              aria-hidden="true"
            >
              <UIcon
                v-if="checked && selected === optionIndex"
                :name="correct ? 'i-lucide-check' : 'i-lucide-x'"
              />
              <template v-else>{{ 'АБВГДЕЖЗ'[optionIndex] ?? optionIndex + 1 }}</template>
            </span>
            <span>{{ option }}</span>
          </label>
        </fieldset>
        <div
          v-if="checked"
          ref="answer-feedback"
          class="study-practice-feedback"
          role="status"
          :class="{ 'study-practice-feedback-correct': correct }"
          tabindex="-1"
        >
          <UIcon :name="correct ? 'i-lucide-circle-check' : 'i-lucide-lightbulb'" />
          <div>
            <strong>{{ correct ? 'Верно!' : 'Пока неверно. Попробуй ещё раз.' }}</strong>
            <p>{{ question.explanation }}</p>
          </div>
        </div>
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
        {{ action }} <UIcon :name="!checked ? 'i-lucide-check' : !correct ? 'i-lucide-rotate-ccw' : isLast ? 'i-lucide-flag' : 'i-lucide-arrow-right'" />
      </button>
    </div>
  </form>
</template>

<style scoped>
.capsule-question {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-content: stretch;
  padding: 0;
  border-radius: 16px;
}
.practice-prompt, .practice-response {
  display: grid;
  align-content: center;
  gap: clamp(12px, 2.2dvh, 20px);
  padding: clamp(16px, 3vw, 44px);
}
.practice-prompt {
  border: 1px solid var(--lesson-border);
  border-radius: 16px;
  background:
    radial-gradient(circle, color-mix(in srgb, var(--capsule-accent) 12%, transparent) 1px, transparent 1.1px) center / 18px 18px,
    linear-gradient(145deg, #fff, var(--capsule-tint));
}
.practice-prompt h1 {
  max-width: 100%;
  font-size: clamp(25px, min(3vw, 4.8dvh), 41px);
  line-height: 1.19;
}
@media (min-width: 761px) {
  .practice-response { grid-template-rows: auto auto minmax(90px, auto); align-items: start; }
}
.practice-meta, .practice-steps { display: flex; align-items: center; gap: 8px; }
.practice-meta { flex-wrap: wrap; justify-content: space-between; }
.practice-steps span {
  width: 9px;
  height: 9px;
  border-radius: 9px;
  background: var(--lesson-border);
}
.practice-steps .current { width: 24px; background: var(--capsule-accent); }
.practice-steps .solved { background: #26815b; }
.practice-instruction { font-weight: 800; font-size: 17px; }
.capsule-question .study-practice-options { margin: 0; gap: 10px; }
.capsule-question .study-practice-option {
  --mark: var(--capsule-accent);
  position: relative;
  min-height: clamp(52px, 8dvh, 74px);
  padding: 9px 13px;
  gap: 14px;
  font-size: clamp(16px, 1.4vw, 20px);
  line-height: 1.35;
  border-radius: 14px;
  color: var(--study-ink);
  overflow-wrap: anywhere;
  box-shadow: 0 2px 2px #16264407;
}
.study-practice-option input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: inherit; }
.practice-letter {
  display: grid;
  flex: none;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 10px;
  background: #f1f3f7;
  color: #526079;
  font-weight: 850;
  font-size: 15px;
}
.study-practice-options:enabled .study-practice-option:hover { border-color: var(--mark); }
.study-practice-option:has(input:checked) {
  background: var(--capsule-tint);
  border-color: var(--mark);
  box-shadow: inset 0 0 0 1px var(--mark);
}
.study-practice-option:has(input:checked) .practice-letter { color: white; background: var(--mark); }
.study-practice-option.study-practice-checked:has(input:checked) { --mark: #995115; background: #fff6e9; }
.study-practice-option.study-practice-correct:has(input:checked) { --mark: #24764d; background: #ecf8ef; }
.capsule-question .study-practice-feedback { padding: 12px; border-radius: 13px; line-height: 1.42; }
.study-practice-feedback strong { display: block; margin-bottom: 3px; font-weight: 850; }
@media (max-height: 740px) {
  .practice-prompt, .practice-response { padding-block: 12px; gap: 10px; }
  .capsule-question .study-practice-options { gap: 7px; }
}
@media (max-width: 760px) {
  .capsule-question { grid-template-columns: minmax(0, 1fr); align-content: safe center; }
  .practice-prompt { padding: 15px; gap: 11px; }
  .practice-prompt h1 { font-size: clamp(20px, 5.5vw, 26px); }
  .practice-response { padding: 0 4px 4px; gap: 9px; }
  .practice-instruction { font-size: 15px; }
  .capsule-question .study-practice-option { padding: 8px 10px; gap: 10px; min-height: 48px; }
  .practice-letter { width: 30px; height: 30px; }
  .capsule-question .study-practice-feedback { font-size: 14px; }
}
</style>
