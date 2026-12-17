<script setup lang="ts">
import type { LessonExperiment } from '#shared/learning'

const props = defineProps<{ task: LessonExperiment['transfer'] }>()
const emit = defineEmits<{ solved: [value: boolean] }>()
const fieldPrefix = useId()
const number = ref('')
const order = ref<number[]>([])
const groups = ref<Record<number, number>>({})
const checked = ref(false)
const task = computed(() => props.task)
const enteredNumber = computed(() => number.value.trim().replace(',', '.').replaceAll('−', '-'))

const ready = computed(() => {
  if (task.value.kind === 'number') return enteredNumber.value.length > 0
  if (task.value.kind === 'sequence') return order.value.length === task.value.items.length
  return Object.keys(groups.value).length === task.value.items.length
})

const correct = computed(() => {
  const exercise = task.value
  if (exercise.kind === 'number') {
    return /^-?\d+(?:\.\d+)?$/.test(enteredNumber.value) && Number(enteredNumber.value) === exercise.answer
  }
  if (exercise.kind === 'sequence') return exercise.answer.every((item, index) => order.value[index] === item)
  return exercise.items.every((item, index) => groups.value[index] === item.group)
})

watch(() => checked.value && correct.value, value => emit('solved', value))

watch([number, order, groups], () => {
  checked.value = false
}, { deep: true })
</script>

<template>
  <form
    class="lesson-transfer"
    @submit.prevent="checked = ready"
  >
    <p class="capsule-reading">
      {{ task.prompt }}
    </p>
    <label
      v-if="task.kind === 'number'"
      class="lesson-transfer-number"
    >
      <span>Твой ответ</span>
      <span>
        <input
          v-model="number"
          :inputmode="task.answer < 0 ? 'text' : 'decimal'"
          autocomplete="off"
          maxlength="16"
        >
        <span v-if="task.unit">{{ task.unit }}</span>
      </span>
    </label>
    <div
      v-else-if="task.kind === 'sequence'"
      class="lesson-transfer-order"
    >
      <ol
        v-if="order.length"
        aria-label="Твой порядок"
      >
        <li
          v-for="item in order"
          :key="item"
        >
          {{ task.items[item] }}
        </li>
      </ol>
      <div
        class="lesson-transfer-options"
        role="group"
        aria-label="Звенья цепи"
      >
        <button
          v-for="(item, index) in task.items"
          :key="item"
          type="button"
          :disabled="order.includes(index)"
          @click="order.push(index)"
        >
          {{ item }}
        </button>
        <button
          v-if="order.length"
          type="button"
          @click="order.pop()"
        >
          <UIcon name="i-lucide-undo-2" /> Убрать последнее
        </button>
      </div>
    </div>
    <div
      v-else
      class="lesson-transfer-classes"
    >
      <div
        v-for="(item, index) in task.items"
        :key="item.text"
      >
        <label :for="`${fieldPrefix}-${index}`">{{ item.text }}</label>
        <select
          :id="`${fieldPrefix}-${index}`"
          v-model.number="groups[index]"
        >
          <option
            :value="undefined"
            disabled
          >
            Выбери группу
          </option>
          <option
            v-for="(group, groupIndex) in task.groups"
            :key="group"
            :value="groupIndex"
          >
            {{ group }}
          </option>
        </select>
      </div>
    </div>

    <button
      type="submit"
      class="lesson-lab-button"
      :disabled="!ready"
    >
      <UIcon name="i-lucide-check" /> Проверить себя
    </button>
    <div
      v-if="checked"
      class="lesson-lab-feedback"
      :data-correct="correct"
      role="status"
    >
      <strong>{{ correct ? 'Верно.' : 'Попробуй ещё раз.' }}</strong>
      {{ correct ? task.explanation : task.hint }}
    </div>
  </form>
</template>
