<script setup lang="ts">
import type { AdditionalExample } from '#shared/learning'

const props = defineProps<{ example: AdditionalExample, revealed: number, solved: number, subject: string }>()
const completed = computed(() => Math.min(props.solved, props.revealed))
</script>

<template>
  <div class="case-notes">
    <SubjectSketch
      class="case-sketch"
      :name="subject"
    />
    <h2><UIcon name="i-lucide-notebook-pen" /> Условие</h2>
    <p>{{ example.prompt }}</p>
    <ol aria-label="Ход решения">
      <li
        v-for="(step, i) in example.steps"
        :key="i"
        :class="{ recorded: i < completed, writing: i === completed }"
      >
        <span>
          <UIcon
            v-if="i < completed"
            name="i-lucide-check"
          />
          <template v-else>
            {{ i + 1 }}
          </template>
        </span>
        <p v-if="i < completed">
          {{ step }}
        </p>
        <div
          v-else
          class="note-line"
        />
      </li>
    </ol>
  </div>
</template>

<style scoped>
.case-notes {
  position: relative;
  isolation: isolate;
  margin-block: auto;
  padding: clamp(10px, 2.8dvh, 32px);
  color: var(--study-ink);
}
.case-sketch {
  position: absolute;
  z-index: -1;
  top: 0;
  right: 2%;
  width: min(30%, 155px);
  color: var(--capsule-accent);
  opacity: .12;
}
.case-notes h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--capsule-accent);
  font-size: 16px;
}
.case-notes > p {
  margin-block: 10px 22px;
  font-size: clamp(18px, 2.7dvh, 26px);
  line-height: 1.36;
  font-weight: 740;
}
ol { display: grid; gap: 8px; }
li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 12px;
  font-size: clamp(15px, 1.9dvh, 18px);
  line-height: 1.4;
  border-radius: 12px;
}
li span {
  display: grid;
  flex: none;
  place-items: center;
  width: 30px;
  height: 30px;
  color: var(--capsule-accent);
  font-weight: 800;
  background: var(--capsule-tint);
  border-radius: 50%;
}
.recorded { background: #ffffffda; }
.recorded span { background: var(--capsule-accent); color: white; }
.writing { outline: 1px dashed var(--capsule-accent); }
.recorded .iconify { color: white; font-size: 18px; }
.note-line { flex: 1; border-bottom: 1px solid var(--lesson-border); }
@media (max-height: 740px), (max-width: 760px) {
  .case-notes { padding: 6px; }
  .case-notes > p { margin-block: 5px 10px; font-size: 17px; }
  li { padding: 5px 8px; font-size: 14px; }
}
@media (max-width: 760px) {
  .case-notes { margin: 0; }
  li:not(.recorded) { display: none; }
  .case-notes > p { font-size: 15px; margin-bottom: 5px; }
}
</style>
