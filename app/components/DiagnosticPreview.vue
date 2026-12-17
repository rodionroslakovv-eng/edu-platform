<script setup lang="ts">
const samples = [
  {
    id: 'physics', name: 'Физика', icon: 'i-lucide-bike', title: 'Скорость на велотреке',
    question: 'Велосипедист проехал 120 м за 20 секунд. Найди его среднюю скорость.',
    choices: ['4 м/с', '6 м/с', '8 м/с'], answer: 1,
    hint: 'Раздели пройденный путь на время движения.', solution: 'Скорость равна 120 ÷ 20 = 6 м/с.'
  },
  {
    id: 'algebra', name: 'Алгебра', icon: 'i-lucide-sigma', title: 'Рост в два раза',
    question: 'Сначала была одна точка. На каждом шаге число точек удваивается. Сколько их станет после пяти шагов?',
    choices: ['10', '16', '32'], answer: 2,
    hint: 'Умножь единицу на два пять раз.', solution: 'Получаем 2⁵ = 32 точки.'
  },
  {
    id: 'geometry', name: 'Геометрия', icon: 'i-lucide-triangle', title: 'Углы на прямой',
    question: 'Один из смежных углов равен 60°. Чему равен второй?',
    choices: ['120°', '90°', '30°'], answer: 0,
    hint: 'Вместе эти углы дают 180°.', solution: 'Второй угол равен 180° − 60° = 120°.'
  },
  {
    id: 'chemistry', name: 'Химия', icon: 'i-lucide-flask-conical', title: 'Из чего состоит вода',
    question: 'Сколько атомов водорода в трёх молекулах воды?',
    choices: ['3', '6', '9'], answer: 1,
    hint: 'В каждой молекуле H₂O два атома водорода.', solution: 'В трёх молекулах 3 × 2 = 6 атомов водорода.'
  },
  {
    id: 'biology', name: 'Биология', icon: 'i-lucide-leaf', title: 'Пищевая цепь у пруда',
    question: 'Кто в этой пищевой цепи сам образует органические вещества с помощью света?',
    choices: ['Трава', 'Кузнечик', 'Лягушка'], answer: 0,
    hint: 'Вспомни, кто использует солнечный свет для фотосинтеза.',
    solution: 'Трава образует органические вещества при фотосинтезе. Кузнечик и лягушка получают их с пищей.'
  }
]

const ready = ref(false)
onMounted(() => {
  ready.value = true
})

const active = ref(0)
const answers = ref<number[]>([])
const hints = ref<boolean[]>([])
const attempt = ref(0)
const sample = computed(() => samples[active.value]!)
const selected = computed(() => answers.value[active.value])
const correct = computed(() => selected.value === sample.value.answer)
const solvedCount = computed(() => samples.filter((item, index) => answers.value[index] === item.answer).length)
const allSolved = computed(() => solvedCount.value === samples.length)
const selectedNext = computed(() => {
  for (let offset = 1; offset < samples.length; offset++) {
    const index = (active.value + offset) % samples.length
    if (answers.value[index] !== samples[index]!.answer) return index
  }
  return active.value
})

const time = ref(0)
const playing = ref(false)
const speed = computed(() => [4, 6, 8][answers.value[0] ?? 1] ?? 6)
const distance = computed(() => Math.round(time.value * speed.value))
const growthStep = ref(0)
const dotCountText = computed(() => {
  const count = 2 ** growthStep.value
  return count + ' ' + (count === 1 ? 'точка' : count < 5 ? 'точки' : 'точек')
})
const showStraight = ref(false)
const angleGuess = computed(() => selected.value === undefined ? undefined : [120, 90, 30][selected.value])
const angleSum = computed(() => angleGuess.value === undefined ? 180 : 60 + angleGuess.value)
const markedHydrogen = ref<number[]>([])
const pondMessage = computed(() => [
  'Кузнечик получает энергию с травой, а лягушка с добычей. Для травы источник энергии — свет.',
  'Кузнечик получает органические вещества из травы.',
  'Лягушка получает органические вещества из добычи.'
][selected.value ?? -1] ?? 'Нажми на траву, кузнечика или лягушку')
let frame = 0

function stopRide() {
  cancelAnimationFrame(frame)
  playing.value = false
}

function playRide() {
  if (playing.value) {
    stopRide()
    return
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    time.value = 20
    return
  }
  if (time.value >= 20) time.value = 0
  const initialTime = time.value
  const start = performance.now()
  playing.value = true
  function advance(now: number) {
    time.value = Math.min(20, initialTime + (now - start) / 200)
    if (time.value < 20) frame = requestAnimationFrame(advance)
    else stopRide()
  }
  frame = requestAnimationFrame(advance)
}

function toggleHydrogen(index: number) {
  if (markedHydrogen.value.includes(index)) {
    markedHydrogen.value = markedHydrogen.value.filter(atom => atom !== index)
  } else {
    markedHydrogen.value.push(index)
  }
}

function selectAnswer(index: number) {
  answers.value[active.value] = index
  attempt.value++
  switch (sample.value.id) {
    case 'physics':
      stopRide()
      time.value = 0
      playRide()
      break
    case 'algebra':
      growthStep.value = correct.value ? 5 : 4
      break
    case 'geometry':
      showStraight.value = false
      break
    case 'chemistry':
      markedHydrogen.value = correct.value ? [1, 2, 3, 4, 5, 6] : [1, 2]
      break
  }
}

watch(active, stopRide)
onBeforeUnmount(() => {
  if (playing.value) stopRide()
})
</script>

<template>
  <section
    class="try-lesson"
    :data-subject="sample.id"
    aria-label="Попробуй урок"
  >
    <div class="try-toolbar">
      <div
        class="try-tabs"
        role="group"
        aria-label="Предмет примера"
      >
        <button
          v-for="(item, i) in samples"
          :key="item.id"
          :disabled="!ready"
          :aria-pressed="i === active"
          type="button"
          @click="active = i"
        >
          <UIcon :name="item.icon" />
          {{ item.name }}
        </button>
      </div>
      <div class="try-progress">
        <progress
          :value="solvedCount"
          :max="samples.length"
          aria-label="Решённые задачи"
        />
        <span>{{ solvedCount }} / {{ samples.length }} решено</span>
      </div>
    </div>

    <div class="try-layout">
      <div class="try-intro">
        <h3>{{ sample.title }}</h3>
        <p class="try-prompt">
          {{ sample.question }}
        </p>
      </div>

      <div class="try-model">
        <div
          v-if="sample.id === 'physics'"
          class="try-scene landscape"
        >
          <img
            src="/images/try-physics.webp"
            alt="Велодорожка у подножия гор"
            width="1000"
            height="667"
            loading="lazy"
            decoding="async"
          >
          <div
            class="track"
            :style="{ '--covered': (distance / 160 * 100) + '%' }"
          >
            <span class="track-start">0 м</span>
            <span class="track-goal">120 м</span>
          </div>
          <span
            class="ride"
            :style="{ left: (10 + distance / 2) + '%' }"
            aria-hidden="true"
          ><UIcon name="i-lucide-bike" /></span>
          <button
            type="button"
            class="scene-hit"
            :disabled="!ready"
            :aria-label="playing ? 'Поставить поездку на паузу' : 'Запустить поездку на сцене'"
            @click="playRide"
          >
            <span
              v-if="!playing && time === 0"
              class="scene-control"
            ><UIcon name="i-lucide-play" /> Запустить поездку</span>
          </button>
          <span
            v-if="time > 0 || playing"
            class="scene-caption ride-caption"
          >
            {{ distance }} м / 120 м
          </span>
        </div>

        <div
          v-else-if="sample.id === 'algebra'"
          class="try-scene dot-scene"
        >
          <div class="growth-board">
            <span>Шаг {{ growthStep }} из 5</span>
            <div
              class="dots"
              :style="{ '--columns': Math.min(8, 2 ** growthStep) }"
              :aria-label="dotCountText"
              role="img"
            >
              <i
                v-for="dot in 2 ** growthStep"
                :key="dot"
                :style="{ '--dot-delay': ((dot - 1) % 8) * 28 + 'ms' }"
              />
            </div>
          </div>
          <button
            type="button"
            class="scene-hit scene-hit-bottom"
            :disabled="!ready"
            :aria-label="growthStep < 5 ? 'Удвоить точки на сцене' : 'Сбросить точки на сцене'"
            @click="growthStep = (growthStep + 1) % 6"
          >
            <span class="scene-control"><UIcon :name="growthStep < 5 ? 'i-lucide-plus' : 'i-lucide-rotate-ccw'" /> {{ growthStep < 5 ? 'Удвоить' : 'Сначала' }}</span>
          </button>
        </div>

        <div
          v-else-if="sample.id === 'geometry'"
          class="try-scene angle-scene"
        >
          <div
            class="angle-diagram"
            :class="{ 'show-straight': showStraight }"
            role="img"
            :aria-label="showStraight ? 'Сумма углов 180°' : 'Два смежных угла, угол справа 60°'"
          >
            <div class="angle-sector" />
            <div
              v-if="angleGuess !== undefined && !showStraight"
              :key="attempt"
              class="angle-trial"
              :style="{ '--trial-rotation': -angleSum + 'deg' }"
            />
            <div class="angle-baseline" />
            <div class="angle-ray" />
            <b class="angle-unknown">{{ correct ? '120°' : '?' }}</b>
            <b class="angle-known">60°</b>
            <strong v-if="showStraight">180°</strong>
            <strong v-else-if="angleGuess !== undefined">60° + {{ angleGuess }}° = {{ angleSum }}°</strong>
          </div>
          <button
            type="button"
            class="scene-hit scene-hit-corner"
            :disabled="!ready"
            :aria-label="showStraight ? 'Скрыть сумму на сцене' : 'Измерить весь угол на сцене'"
            :aria-pressed="showStraight"
            @click="showStraight = !showStraight"
          >
            <span class="scene-control"><UIcon name="i-lucide-ruler" /> {{ showStraight ? 'Скрыть сумму' : 'Измерить' }}</span>
          </button>
        </div>

        <div
          v-else-if="sample.id === 'chemistry'"
          class="try-scene molecule-scene"
        >
          <span
            class="scene-caption molecule-caption"
            aria-live="polite"
          >{{ markedHydrogen.length ? 'Атомов H отмечено: ' + markedHydrogen.length : 'Нажми на атом H' }}</span>
          <div
            v-for="molecule in 3"
            :key="molecule"
            class="molecule"
            role="group"
            :aria-label="'Молекула воды ' + molecule"
          >
            <span class="oxygen">O</span>
            <div class="hydrogen-pair">
              <button
                v-for="atom in [molecule * 2 - 1, molecule * 2]"
                :key="atom"
                :disabled="!ready"
                :aria-label="'Атом водорода ' + atom"
                :aria-pressed="markedHydrogen.includes(atom)"
                type="button"
                @click="toggleHydrogen(atom)"
              >
                H
                <span
                  v-if="markedHydrogen.includes(atom)"
                  :key="attempt"
                  class="atom-pulse"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>

        <div
          v-else
          class="try-scene pond"
          :data-pick="selected"
        >
          <img
            src="/images/try-biology.webp"
            alt="Трава, кузнечик и лягушка на берегу пруда"
            width="1000"
            height="645"
            loading="lazy"
            decoding="async"
          >
          <div
            v-if="selected !== undefined"
            :key="attempt"
            class="pond-energy"
            aria-hidden="true"
          >
            <span
              v-if="correct"
              class="sunlight"
            />
            <span class="energy-path" />
            <span class="energy-focus" />
            <span class="energy-packet" />
            <span class="energy-packet" />
            <span class="energy-packet" />
          </div>
          <span
            v-if="selected !== undefined"
            class="scene-caption pond-caption"
          >{{ correct ? 'Свет → трава → кузнечик → лягушка' : selected === 1 ? 'Трава → кузнечик' : 'Кузнечик → лягушка' }}</span>
          <div class="pond-targets">
            <button
              v-for="(choice, i) in sample.choices"
              :key="choice"
              :disabled="!ready"
              :aria-label="'Выбрать на сцене: ' + choice"
              :aria-pressed="selected === i"
              :data-result="selected === i ? (correct ? 'correct' : 'retry') : undefined"
              type="button"
              @click="selectAnswer(i)"
            >
              <span class="target-label">
                <UIcon :name="selected === i && correct ? 'i-lucide-check' : 'i-lucide-crosshair'" />
                {{ choice }}
              </span>
            </button>
          </div>
        </div>

        <div
          v-if="sample.id === 'physics'"
          class="model-controls"
        >
          <button
            class="model-action"
            :disabled="!ready"
            type="button"
            @click="playRide"
          >
            <UIcon :name="playing ? 'i-lucide-pause' : 'i-lucide-play'" />
            {{ playing ? 'Пауза' : time >= 20 ? 'Повторить' : 'Запустить' }}
          </button>
          <input
            v-model.number="time"
            type="range"
            min="0"
            max="20"
            step="0.1"
            aria-label="Время поездки в секундах"
            @input="stopRide"
          >
          <output>{{ Math.round(time) }} с · {{ distance }} м</output>
        </div>

        <div
          v-else-if="sample.id === 'algebra'"
          class="model-controls"
        >
          <button
            class="model-action"
            :disabled="!ready"
            type="button"
            @click="growthStep = (growthStep + 1) % 6"
          >
            <UIcon :name="growthStep < 5 ? 'i-lucide-plus' : 'i-lucide-rotate-ccw'" />
            {{ growthStep < 5 ? 'Удвоить точки' : 'Сначала' }}
          </button>
          <output>{{ dotCountText }}</output>
        </div>

        <div
          v-else-if="sample.id === 'geometry'"
          class="model-controls"
        >
          <button
            class="model-action"
            :disabled="!ready"
            :aria-pressed="showStraight"
            type="button"
            @click="showStraight = !showStraight"
          >
            <UIcon name="i-lucide-ruler" />
            {{ showStraight ? 'Скрыть сумму' : 'Измерить весь угол' }}
          </button>
        </div>

        <div
          v-else-if="sample.id === 'chemistry'"
          class="model-controls"
        >
          <span>Отметь атомы H</span>
          <output aria-live="polite">Посчитано: {{ markedHydrogen.length }}</output>
        </div>

        <div
          v-else
          class="model-controls"
          aria-live="polite"
        >
          <UIcon :name="correct ? 'i-lucide-sun' : 'i-lucide-mouse-pointer-2'" />
          <span>{{ pondMessage }}</span>
        </div>
      </div>

      <div class="try-question">
        <div class="try-options">
          <button
            v-for="(answer, i) in sample.choices"
            :key="answer"
            :disabled="!ready"
            type="button"
            :aria-pressed="selected === i"
            :data-result="selected === i ? (correct ? 'correct' : 'retry') : undefined"
            @click="selectAnswer(i)"
          >
            {{ answer }}
            <UIcon :name="selected === i && correct ? 'i-lucide-circle-check' : 'i-lucide-circle'" />
          </button>
        </div>

        <div class="feedback-area">
          <div
            class="try-result"
            aria-live="polite"
          >
            <p
              v-if="correct"
              class="try-success"
            >
              {{ 'Верно. ' + sample.solution }}
            </p>
            <p
              v-else-if="selected !== undefined || hints[active]"
              class="try-hint"
            >
              {{ sample.hint }}
            </p>
          </div>
          <NuxtLink
            v-if="allSolved"
            class="model-action"
            to="/start"
          >
            Пройти диагностику <UIcon name="i-lucide-arrow-right" />
          </NuxtLink>
          <button
            v-else-if="correct"
            class="model-action"
            type="button"
            @click="active = selectedNext"
          >
            Следующая задача <UIcon name="i-lucide-arrow-right" />
          </button>
          <button
            v-else-if="selected === undefined && !hints[active]"
            class="hint-action"
            :disabled="!ready"
            type="button"
            @click="hints[active] = true"
          >
            <UIcon name="i-lucide-lightbulb" /> Подсказка
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped src="./diagnostic-preview.css"></style>
