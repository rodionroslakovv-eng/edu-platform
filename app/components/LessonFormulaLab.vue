<script setup lang="ts">
import type { PhysicsFormulaLab } from '#shared/learning'

const props = defineProps<{ lab: PhysicsFormulaLab, solved: boolean }>()
const emit = defineEmits<{ solved: [] }>()
const prefix = useId()
const form = useTemplateRef<HTMLFormElement>('formula-form')
const hintPanel = useTemplateRef<HTMLElement>('hint')
const solution = useTemplateRef<HTMLElement>('solution')

const selected = ref('')
const formulaChecked = ref(false)
const formulaAccepted = ref(false)
const values = ref<string[]>([])
const calculationChecked = ref(false)
const solvedHere = ref(false)
const hintOpen = ref(false)

const exercise = computed(() => props.lab.exercise)
const options = computed(() => exercise.value.choices.flatMap(id => props.lab.formulas.filter(formula => formula.id === id)))
const correctFormula = computed(() => options.value.find(formula => formula.id === exercise.value.correct))
const entries = computed(() => [...exercise.value.fields, exercise.value.result])
const complete = computed(() => props.solved || solvedHere.value)

function checkValue(input: string | undefined, answer: number) {
  const number = input?.trim().replace(/[−–—]/g, '-').replace(',', '.')
  if (!number) return 'Введи число.'
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(number)) return 'Введи только число. Единица уже указана.'
  if (Math.abs(Number(number) - answer) < 1e-9) return null
  return answer < 0 ? 'Проверь число и его знак.' : 'Проверь число.'
}

const errors = computed(() => entries.value.map((entry, index) => checkValue(values.value[index], entry.answer)))
const firstError = computed(() => errors.value.findIndex(Boolean))
const showErrors = computed(() => calculationChecked.value && firstError.value >= 0)
const hint = computed(() => {
  if (!formulaAccepted.value && formulaChecked.value) return { title: 'Как выбрать формулу', text: exercise.value.formulaHint }
  const field = showErrors.value ? entries.value[firstError.value] : undefined
  return field ? { title: field.label, text: field.hint } : undefined
})

watch(hint, (value) => {
  if (!value) hintOpen.value = false
})

watch(() => props.lab, () => {
  selected.value = ''
  formulaChecked.value = false
  formulaAccepted.value = false
  values.value = []
  calculationChecked.value = false
  solvedHere.value = false
  hintOpen.value = false
})

function clearFormulaFeedback() {
  formulaChecked.value = false
  hintOpen.value = false
}

async function toggleHint() {
  hintOpen.value = !hintOpen.value
  if (!hintOpen.value) return
  await nextTick()
  hintPanel.value?.scrollIntoView({ block: 'nearest' })
}

async function checkFormula() {
  formulaChecked.value = true
  if (selected.value !== exercise.value.correct) return
  formulaAccepted.value = true
  hintOpen.value = false
  await nextTick()
  form.value?.querySelector('input')?.focus()
}

async function checkCalculation() {
  calculationChecked.value = true
  const index = firstError.value
  if (index >= 0) {
    await nextTick()
    form.value?.querySelectorAll('input')[index]?.focus()
    return
  }
  solvedHere.value = true
  emit('solved')
  await nextTick()
  solution.value?.focus()
}
</script>

<template>
  <div class="formula-lab">
    <p class="formula-prompt">
      {{ exercise.prompt }}
    </p>

    <div
      v-if="complete"
      ref="solution"
      class="lesson-lab-feedback formula-solution"
      data-correct="true"
      tabindex="-1"
    >
      <strong>Верно. {{ exercise.result.label }} {{ exercise.result.answer.toLocaleString('ru-RU').replace('-', '−') }} {{ exercise.result.unit }}.</strong>
      <p>{{ exercise.explanation }}</p>
    </div>

    <form
      v-else
      ref="formula-form"
      class="formula-form"
      @submit.prevent="formulaAccepted ? checkCalculation() : checkFormula()"
    >
      <template v-if="!formulaAccepted">
        <fieldset class="formula-options">
          <legend>Выбери формулу</legend>
          <label
            v-for="formula in options"
            :key="formula.id"
            class="formula-option"
          >
            <input
              v-model="selected"
              type="radio"
              :name="prefix"
              :value="formula.id"
              @change="clearFormulaFeedback"
            >
            <span>{{ formula.equation }}</span>
          </label>
        </fieldset>
        <p
          v-if="formulaChecked"
          class="lesson-lab-feedback"
          role="status"
        >
          {{ selected ? 'Формула не подходит для этой величины.' : 'Сначала выбери формулу.' }}
        </p>
      </template>
      <template v-else>
        <p class="formula-confirmation">
          <UIcon name="i-lucide-circle-check" /> Формула верна. <strong>{{ correctFormula?.equation }}</strong>
        </p>
        <fieldset
          class="formula-fields"
          :class="{ 'formula-fields-with-errors': showErrors }"
        >
          <legend>Подставь данные и вычисли ответ</legend>
          <div
            v-for="(entry, index) in entries"
            :key="entry.label"
            class="formula-field"
          >
            <label :for="`${prefix}-${index}`">{{ entry.label }}</label>
            <div class="formula-input">
              <input
                :id="`${prefix}-${index}`"
                v-model="values[index]"
                :inputmode="entry.answer < 0 ? 'text' : 'decimal'"
                autocomplete="off"
                maxlength="24"
                :aria-invalid="Boolean(calculationChecked && errors[index])"
                :aria-describedby="`${prefix}-unit-${index}${calculationChecked && errors[index] ? ` ${prefix}-error-${index}` : ''}`"
              >
              <span :id="`${prefix}-unit-${index}`">{{ entry.unit }}</span>
            </div>
            <small
              v-if="calculationChecked && errors[index]"
              :id="`${prefix}-error-${index}`"
              class="formula-error"
            >{{ errors[index] }}</small>
          </div>
        </fieldset>
        <p
          v-if="showErrors"
          class="sr-only"
          role="status"
        >
          Проверь отмеченные поля. Можно открыть подсказку.
        </p>
      </template>
      <div class="formula-actions">
        <button
          type="submit"
          class="lesson-lab-button"
        >
          <UIcon name="i-lucide-check" /> {{ formulaAccepted ? 'Проверить расчёт' : 'Проверить формулу' }}
        </button>
        <button
          v-if="hint"
          type="button"
          class="formula-hint-toggle"
          :aria-expanded="hintOpen"
          :aria-controls="`${prefix}-hint`"
          :aria-label="hintOpen ? 'Скрыть подсказку' : 'Показать подсказку'"
          @click="toggleHint"
        >
          <UIcon name="i-lucide-lightbulb" /> {{ hintOpen ? 'Скрыть' : 'Подсказка' }}
        </button>
      </div>
      <div
        v-show="hint && hintOpen"
        :id="`${prefix}-hint`"
        ref="hint"
        class="formula-hint"
        aria-live="polite"
      >
        <strong>{{ hint?.title }}</strong>
        <p>{{ hint?.text }}</p>
      </div>
    </form>
  </div>
</template>

<style scoped>
.formula-lab, .formula-form {
  display: grid;
  min-width: 0;
  gap: 12px;
}
.formula-prompt {
  padding: 10px 12px;
  border: 1px solid var(--lesson-border, #cadae8);
  border-left: 3px solid var(--capsule-accent, #35664a);
  border-radius: 9px;
  background: color-mix(in srgb, var(--capsule-tint, #e8f0e8) 72%, #fff);
  color: #344762;
  font-size: clamp(15px, 1.3vw, 18px);
  font-weight: 650;
  line-height: 1.5;
}
.formula-options, .formula-fields {
  display: grid;
  min-width: 0;
  gap: 7px;
}
.formula-options legend, .formula-fields legend {
  margin-bottom: 6px;
  color: #344762;
  font-size: 14px;
  font-weight: 780;
}
.formula-option {
  display: flex;
  min-height: 44px;
  align-items: center;
  gap: 10px;
  padding: 6px 12px;
  border: 1px solid var(--lesson-border, #cadae8);
  border-radius: 9px;
  background: #fff;
  color: #344762;
  cursor: pointer;
  font-size: clamp(16px, 1.5vw, 20px);
  font-weight: 740;
}
.formula-option:hover { border-color: var(--capsule-accent, #35664a); }
.formula-option:has(input:focus-visible) { outline: 2px solid var(--capsule-accent, #35664a); outline-offset: 2px; }
.formula-option:has(input:checked) {
  border-color: var(--capsule-accent, #35664a);
  background: var(--capsule-tint, #e8f0e8);
}
.formula-option input { flex: none; accent-color: var(--capsule-accent, #35664a); }
.formula-option span { min-width: 0; overflow-wrap: anywhere; }
.formula-actions { display: flex; flex-wrap: wrap; gap: 6px; }
.formula-actions button { min-height: 44px; padding-inline: 9px; }
.formula-hint-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid #dcbe85;
  border-radius: 9px;
  background: #fff5df;
  color: #62401b;
  font-size: 13px;
  font-weight: 800;
}
.formula-hint-toggle:hover, .formula-hint-toggle[aria-expanded="true"] { background: #ffebc1; }
.formula-hint {
  scroll-margin-block: 12px;
  padding: 10px 12px;
  border-left: 3px solid #be8d42;
  border-radius: 0 9px 9px 0;
  background: #fff5df;
  color: #533817;
  font-size: 14px;
  line-height: 1.45;
}
.formula-hint p { margin-top: 3px; }
.formula-confirmation {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 8px 11px;
  border-radius: 9px;
  background: var(--capsule-tint);
  color: var(--capsule-accent);
  font-size: 14px;
}
.formula-fields {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 12px;
}
.formula-field {
  display: grid;
  min-width: 0;
  grid-row: span 2;
  grid-template-rows: subgrid;
  row-gap: 4px;
}
.formula-fields-with-errors .formula-field { grid-row: span 3; }
.formula-field:last-child { grid-column: 1 / -1; }
.formula-field label { align-self: end; color: #344762; font-size: 13px; font-weight: 780; line-height: 1.35; }
.formula-input {
  display: flex;
  min-height: 44px;
  align-items: center;
  gap: 7px;
  padding-inline: 8px;
  border: 1px solid var(--lesson-border, #cadae8);
  border-radius: 8px;
  background: #fff;
}
.formula-input:has(input[aria-invalid="true"]) { border-color: #a83720; }
.formula-input:focus-within { outline: 2px solid var(--capsule-accent, #35664a); outline-offset: 1px; }
.formula-input input { width: 100%; min-width: 0; padding-block: 6px; outline: 0; }
.formula-input span { flex: none; color: #44546b; font-size: 13px; }
.formula-error { align-self: start; color: #a83720; font-size: 12px; }
.formula-solution p { margin-top: 4px; }

@media (max-width: 360px) {
  .formula-prompt { padding: 8px 9px; }
  .formula-actions button { padding-inline: 7px; }
}
</style>
