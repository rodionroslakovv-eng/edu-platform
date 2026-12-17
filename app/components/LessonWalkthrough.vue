<script setup lang="ts">
import type { Lesson } from '#shared/learning'

defineProps<{ example: Lesson['example'], revealed: number }>()
</script>

<template>
  <div class="capsule-example">
    <p class="capsule-example-prompt">
      {{ example.prompt }}
    </p>
    <ol
      class="capsule-example-steps"
      aria-live="polite"
      :start="revealed"
    >
      <li v-if="example.steps[revealed - 1]">
        <span aria-hidden="true">{{ revealed }}</span>
        <div>
          <strong>Шаг {{ revealed }} из {{ example.steps.length }}</strong>
          <p>{{ example.steps[revealed - 1] }}</p>
        </div>
      </li>
    </ol>
  </div>
</template>
