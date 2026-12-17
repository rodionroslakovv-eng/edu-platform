<script setup lang="ts">
const selected = ref<number>()
const choices = ['4 м/с', '6 м/с', '8 м/с']
const ready = ref(false)

onMounted(() => {
  ready.value = true
})
</script>

<template>
  <section
    class="studio-preview"
    aria-labelledby="preview-title"
  >
    <div class="studio-preview-top">
      <p id="preview-title">
        <UIcon name="i-lucide-scan-line" /> Пример диагностики
      </p>
      <span>Физика · Скорость</span>
    </div>
    <div class="studio-preview-body">
      <div class="studio-preview-question">
        <h3>Велосипедист проехал 120 м за 20 секунд. Найди его среднюю скорость.</h3>
        <div
          class="preview-graph"
          aria-hidden="true"
        >
          <span class="axis-y">Путь, м</span>
          <span class="axis-x">Время, с</span>
          <span class="tick-y">120</span>
          <span class="tick-x">20</span>
          <span class="graph-grid">
            <span class="graph-line" />
            <span class="graph-point" />
          </span>
        </div>
      </div>
      <div
        class="studio-preview-answers"
        role="group"
        aria-label="Варианты ответа"
      >
        <button
          v-for="(answer, index) in choices"
          :key="answer"
          type="button"
          :aria-pressed="selected === index"
          :disabled="!ready"
          @click="selected = index"
        >
          {{ answer }}
        </button>
      </div>
      <p
        class="studio-preview-response"
        :class="{ 'studio-preview-correct': selected === 1 }"
        aria-live="polite"
      >
        {{ selected === undefined ? 'Выбери ответ, чтобы проверить себя.' : selected === 1 ? 'Верно. Скорость равна 120 ÷ 20 = 6 м/с.' : 'Раздели пройденный путь на время движения.' }}
      </p>
    </div>
  </section>
</template>
