<script setup lang="ts">
import type { Lesson, WalkthroughQuestion } from '#shared/learning'
import { walkthroughQuestions } from '~/data/walkthrough-questions'

const props = defineProps<{ example: Lesson['example'], questions?: WalkthroughQuestion[], revealed: number, solvedSteps?: number }>()
const emit = defineEmits<{ answered: [solved: boolean] }>()
const route = useRoute()
const steps = props.questions ?? walkthroughQuestions[String(route.params.lesson)]
const current = computed(() => steps?.[props.revealed - 1])
const solved = ref(new Set<number>())
const mistake = ref<number>()
const showHint = ref(false)
const feedback = useTemplateRef<HTMLElement>('feedback')
const answered = computed(() => !current.value || props.revealed <= (props.solvedSteps ?? 0) || solved.value.has(props.revealed))

watch(() => props.revealed, () => {
  mistake.value = undefined
  showHint.value = false
})
watch([() => props.revealed, answered], () => emit('answered', answered.value), { immediate: true })

async function choose(index: number) {
  if (answered.value || !current.value) return
  if (index === current.value.answer) {
    mistake.value = undefined
    solved.value.add(props.revealed)
  } else {
    mistake.value = index
  }
  await nextTick()
  feedback.value?.scrollIntoView({ block: 'nearest' })
}
</script>

<template>
  <div class="capsule-example">
    <p
      v-if="!questions"
      class="capsule-example-prompt"
    >
      {{ example.prompt }}
    </p>
    <div class="walkthrough-progress">
      <span>Шаг {{ revealed }} из {{ example.steps.length }}</span>
      <span
        v-for="step in example.steps.length"
        :key="step"
        aria-hidden="true"
        class="walkthrough-mark"
        :class="{ active: step <= revealed }"
      />
    </div>
    <div
      v-if="current"
      :key="revealed"
      class="walkthrough-question"
      role="group"
      aria-labelledby="walkthrough-question"
    >
      <h2 id="walkthrough-question">
        {{ current.question }}
      </h2>
      <div class="walkthrough-choices">
        <button
          v-for="(option, index) in current.options"
          :key="option"
          type="button"
          :aria-pressed="answered ? index === current.answer : mistake === index"
          :disabled="answered"
          @click="choose(index)"
        >
          <span
            class="option-letter"
            aria-hidden="true"
          >{{ 'АБВ'[index] }}</span>
          {{ option }}
        </button>
      </div>
    </div>
    <button
      v-if="current && !answered && mistake === undefined"
      type="button"
      class="walkthrough-hint"
      :aria-expanded="showHint"
      @click="showHint = !showHint"
    >
      <UIcon name="i-lucide-lightbulb" />
      {{ showHint ? 'Скрыть подсказку' : 'Показать подсказку' }}
    </button>
    <div
      ref="feedback"
      role="status"
    >
      <p
        v-if="answered || mistake !== undefined || showHint"
        class="walkthrough-feedback"
        :class="{ success: answered }"
      >
        <UIcon :name="answered ? 'i-lucide-circle-check' : 'i-lucide-lightbulb'" />
        <span>
          <strong v-if="current">{{ answered ? 'Верно!' : mistake !== undefined ? 'Попробуй ещё.' : 'Подсказка' }}</strong>
          {{ answered ? example.steps[revealed - 1] : current?.hint }}
        </span>
      </p>
    </div>
  </div>
</template>

<style scoped>
.capsule-example {
  display: grid;
  min-width: 0;
  gap: clamp(8px, 1.4dvh, 14px);
  color: var(--study-ink);
}
.capsule-example-prompt {
  margin: 0;
  padding: 10px 13px;
  font-size: clamp(15px, 2dvh, 18px);
  line-height: 1.4;
}
.walkthrough-progress {
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--capsule-accent);
  font-size: 13px;
  font-weight: 800;
}
.walkthrough-progress > :first-child { margin-right: 5px; }
.walkthrough-mark {
  width: 20px;
  height: 5px;
  border-radius: 8px;
  background: var(--capsule-tint);
}
.walkthrough-mark.active { background: currentColor; }
.walkthrough-question h2 {
  margin: 0 0 9px;
  font-size: clamp(16px, 2.3dvh, 21px);
  line-height: 1.3;
  font-weight: 800;
}
.walkthrough-choices {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
}
.walkthrough-choices button {
  min-height: 44px;
  padding: 7px;
  border: 1px solid var(--lesson-border);
  border-radius: 12px;
  font-weight: 760;
  line-height: 1.25;
  font-size: clamp(14px, 1.8dvh, 16px);
  overflow-wrap: anywhere;
  background: #fff;
  box-shadow: 0 2px 0 var(--lesson-border);
}
.walkthrough-choices button:enabled { cursor: pointer; }
.walkthrough-choices button:enabled:hover {
  background: var(--capsule-tint);
  border-color: var(--capsule-accent);
}
.walkthrough-choices button[aria-pressed="true"] {
  background: #fff3e2;
  border-color: #c87424;
  color: #7d410f;
  box-shadow: none;
}
.walkthrough-choices button[aria-pressed="true"]:disabled {
  background: #216545;
  border-color: #216545;
  color: white;
}
.walkthrough-feedback {
  display: flex;
  align-items: start;
  gap: 8px;
  padding: 9px 12px;
  border-radius: 12px;
  background: #fff3e2;
  color: #713b0d;
  font-size: clamp(14px, 1.9dvh, 17px);
  line-height: 1.4;
}
.walkthrough-feedback.success { background: #e7f5ed; color: #1c553c; }
.walkthrough-feedback .iconify { flex: none; margin-top: 2px; font-size: 18px; }
.walkthrough-hint {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  justify-self: start;
  color: var(--capsule-accent);
  font-size: 14px;
  font-weight: 800;
  cursor: pointer;
}
.walkthrough-hint:hover { text-decoration: underline; }
.option-letter { display: none; }
@media (min-width: 761px) and (min-height: 830px) {
  .walkthrough-choices { grid-template-columns: 1fr; gap: 10px; }
  .walkthrough-choices button {
    display: flex;
    align-items: center;
    gap: 13px;
    min-height: clamp(50px, 6dvh, 66px);
    padding: 8px 14px;
    font-size: 17px;
    text-align: left;
  }
  .option-letter {
    display: grid;
    place-items: center;
    flex: none;
    width: 32px;
    height: 32px;
    border-radius: 9px;
    background: var(--capsule-tint);
    color: var(--capsule-accent);
  }
  .walkthrough-hint { min-height: 32px; }
  .capsule-example-prompt { padding: 15px 17px; }
}
@media (max-width: 520px) {
  .capsule-example { gap: 6px; }
  .walkthrough-choices { display: flex; flex-wrap: wrap; }
  .walkthrough-choices button { flex: 1 1 auto; }
  .walkthrough-choices button:disabled[aria-pressed="false"] { display: none; }
  .walkthrough-choices button:disabled[aria-pressed="true"] { min-height: 30px; }
  .walkthrough-question h2 { font-size: 15px; margin-bottom: 6px; }
  .capsule-example-prompt, .walkthrough-feedback { padding: 8px 10px; font-size: 14px; }
}
</style>
