<script setup lang="ts">
import type { Question } from '#shared/learning'

const props = defineProps<{ question: Question, selection: number }>()
const correct = computed(() => props.selection === props.question.answer)
</script>

<template>
  <div
    class="forecast-feedback"
    :data-correct="correct"
    role="status"
    aria-atomic="true"
  >
    <UIcon
      :name="correct ? 'i-lucide-circle-check' : 'i-lucide-circle-alert'"
      class="forecast-feedback-icon"
      aria-hidden="true"
    />
    <div class="forecast-feedback-content">
      <strong class="forecast-feedback-title">{{ correct ? 'Верно' : 'Прогноз не совпал' }}</strong>
      <p
        v-if="!correct"
        class="forecast-feedback-answer"
      >
        Правильный ответ — <strong>«{{ question.options[question.answer] }}»</strong>.
      </p>
      <p>{{ question.explanation }}</p>
    </div>
  </div>
</template>

<style scoped>
.forecast-feedback {
  --feedback-ink: #684218;
  --feedback-line: #ead3b4;
  --feedback-bg: #fff4e4;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: 9px;
  padding: 11px 13px;
  border: 1px solid var(--feedback-line);
  border-radius: 12px;
  background: var(--feedback-bg);
  color: var(--feedback-ink);
  font-size: 14px;
  line-height: 1.45;
}

.forecast-feedback[data-correct="true"] {
  --feedback-ink: #25543b;
  --feedback-line: #c7dfcc;
  --feedback-bg: #eaf5ec;
}

.forecast-feedback .forecast-feedback-icon {
  margin-top: 2px;
  color: var(--feedback-ink);
  font-size: 17px;
}

.forecast-feedback-content {
  display: grid;
  min-width: 0;
  gap: 3px;
  overflow-wrap: anywhere;
}

.forecast-feedback-title { font-weight: 850; }
.forecast-feedback-answer strong { font-weight: 800; }
</style>
