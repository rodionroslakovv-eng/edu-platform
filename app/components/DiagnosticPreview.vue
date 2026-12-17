<script setup lang="ts">
const samples = [
  { id: 'physics', name: 'Физика', icon: 'i-lucide-bike', question: 'Велосипедист проехал 120 м за 20 секунд. Найди его среднюю скорость.', choices: ['4 м/с', '6 м/с', '8 м/с'], answer: 1, hint: 'Раздели пройденный путь на время движения.', solution: 'Скорость равна 120 ÷ 20 = 6 м/с.' },
  { id: 'algebra', name: 'Алгебра', icon: 'i-lucide-sigma', question: 'На каждом шаге число точек удваивается. Сначала была одна. Сколько их после пяти шагов?', choices: ['10', '16', '32'], answer: 2, hint: 'Умножь единицу на два пять раз.', solution: 'Получаем 2⁵ = 32 точки.' },
  { id: 'geometry', name: 'Геометрия', icon: 'i-lucide-triangle', question: 'Два смежных угла образуют развёрнутый угол. Один равен 60°. Чему равен второй?', choices: ['120°', '90°', '30°'], answer: 0, hint: 'Вместе эти углы дают 180°.', solution: 'Второй угол равен 180° − 60° = 120°.' },
  { id: 'chemistry', name: 'Химия', icon: 'i-lucide-flask-conical', question: 'Сколько атомов водорода в трёх молекулах воды?', choices: ['3', '6', '9'], answer: 1, hint: 'В каждой молекуле H₂O два атома водорода.', solution: 'В трёх молекулах 3 × 2 = 6 атомов водорода.' },
  { id: 'biology', name: 'Биология', icon: 'i-lucide-leaf', question: 'Кузнечик ест траву, а лягушка ловит кузнечиков. Кто в этой цепи сам создаёт органические вещества из неорганических?', choices: ['Трава', 'Кузнечик', 'Лягушка'], answer: 0, hint: 'Кто использует энергию солнечного света для фотосинтеза?', solution: 'Трава образует органические вещества при фотосинтезе.' }
]
const ready = ref(false)
onMounted(() => {
  ready.value = true
})
const active = ref(0)
const answers = ref<number[]>([])
const sample = computed(() => samples[active.value]!)
const selected = computed(() => answers.value[active.value])
const correct = computed(() => selected.value === sample.value.answer)
</script>

<template>
  <section
    class="try-lesson"
    aria-label="Попробуй урок"
  >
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
    <div
      :key="sample.id"
      class="try-scene"
      :class="sample.id"
      aria-hidden="true"
    >
      <template v-if="active === 0">
        <svg
          viewBox="0 0 560 164"
          preserveAspectRatio="xMidYMax slice"
          width="100%"
          height="100%"
        >
          <rect
            width="560"
            height="164"
            fill="#bce7f3"
          />
          <circle
            cx="430"
            cy="44"
            r="33"
            fill="#fff2bc"
          />
          <path
            d="M0 88 95 31 194 91 318 13 459 101 530 48 560 69V164H0Z"
            fill="#86bdc3"
          />
          <path
            d="M265 46 318 13 367 44 333 35 315 46 302 35Z"
            fill="#f2fbff"
          />
          <path
            d="M0 88Q90 63 206 103T403 86T560 77V164H0Z"
            fill="#5eab95"
          />
          <path
            d="M0 98Q100 138 254 105T560 103V164H0Z"
            fill="#9bd696"
          />
          <path
            d="M0 128H560V164H0Z"
            fill="#385074"
          />
          <path
            d="M0 148H560"
            stroke="white"
            stroke-width="2"
            stroke-dasharray="22 23"
          />
          <g fill="#286b61">
            <path
              v-for="x in [36, 62, 475, 500, 540]"
              :key="x"
              :transform="'translate(' + x + ' 125)'"
              d="M-3 0V-13H-19L-9-30H-15L0-63 15-30H9L19-13H3V0Z"
            />
          </g>
        </svg>
        <span class="ride"><UIcon name="i-lucide-bike" /></span>
        <strong>120 м · 20 с</strong>
      </template>
      <div
        v-else-if="active === 1"
        class="powers"
      >
        <span
          v-for="n in [1, 2, 4, 8, 16]"
          :key="n"
        >
          <i
            v-for="dot in n"
            :key="dot"
          />
        </span>
        <b>?</b>
      </div>
      <svg
        v-else-if="active === 2"
        viewBox="0 0 340 135"
        width="100%"
        height="100%"
      >
        <path
          d="M92 110A78 78 0 0 1 209 42.45L170 110Z"
          fill="#ffc587"
        />
        <path
          d="M209 42.45A78 78 0 0 1 248 110H170Z"
          fill="#88e1cf"
        />
        <path
          d="M25 110H315M170 110 227 11"
          stroke="#213b59"
          stroke-width="4"
          stroke-linecap="round"
        />
        <g
          fill="#213b59"
          font-size="21"
          font-weight="800"
        ><text
          x="137"
          y="80"
        >?</text><text
          x="202"
          y="94"
        >60°</text></g>
      </svg>
      <div
        v-else-if="active === 3"
        class="water"
      >
        <span
          v-for="n in 3"
          :key="n"
        >O<i>H</i><i>H</i></span>
      </div>
      <div
        v-else
        class="food"
      >
        <UIcon name="i-lucide-sprout" /> → <UIcon name="i-lucide-bug" /> → <span>Лягушка</span>
      </div>
    </div>
    <h2>{{ sample.question }}</h2>
    <div class="try-options">
      <button
        v-for="(answer, i) in sample.choices"
        :key="answer"
        :disabled="!ready"
        type="button"
        :aria-pressed="selected === i"
        :class="{ correct: correct && selected === i }"
        @click="answers[active] = i"
      >
        {{ answer }}
      </button>
    </div>
    <div
      class="try-result"
      aria-live="polite"
    >
      <p>{{ selected === undefined ? 'Выбери ответ, чтобы проверить себя.' : correct ? 'Верно. ' + sample.solution : sample.hint }}</p>
      <button
        v-if="correct"
        type="button"
        @click="active = (active + 1) % samples.length"
      >
        Дальше <UIcon name="i-lucide-arrow-right" />
      </button>
    </div>
  </section>
</template>

<style scoped>
.try-lesson { background: var(--studio-paper); color: var(--studio-ink); border: 1px solid #ffffff40; border-radius: 26px; box-shadow: 0 24px 56px #040e2247; padding: clamp(14px, 2.1vw, 28px); min-width: 0; }
.try-tabs, .try-options { display: grid; gap: 6px; grid-template-columns: repeat(5, minmax(0,1fr)); }
.try-tabs button { display: grid; justify-items: center; gap: 5px; font-size: clamp(10px, 1vw, 13px); padding-block: 9px; font-weight: 750; border-radius: 12px; color: var(--studio-muted); }
.try-tabs button:hover, .try-options button:hover { background: var(--studio-lilac); }
.try-tabs button[aria-pressed=true] { background: #cdf6e8; color: #165242; }
.try-tabs .iconify { font-size: 20px; }
.try-scene { position: relative; display: grid; place-items: center; margin: 16px 0; height: clamp(114px, 12vw, 172px); border-radius: 16px; background: #e4effc; overflow: hidden; color: #213b59; }
.try-scene svg { position: absolute; inset: 0; }
.try-scene strong { position: absolute; top: 10%; left: 4%; border-radius: 8px; padding: 6px 10px; background: #172b47; color: #fff; font-size: 14px; }
.ride { position: absolute; bottom: 14%; left: 56%; display: flex; font-size: clamp(56px, 5vw, 74px); color: #192e48; }
@media (prefers-reduced-motion: no-preference) {
  .ride { animation: arrive 2.1s ease-out; }
  @keyframes arrive { from { left: 8%; } }
}
.algebra { background: #ece8ff; }
.chemistry { background: #f8e2ea; }
.biology { background: #daefce; }
.powers, .water, .food { display: flex; align-items: center; justify-content: center; gap: clamp(13px, 2.2vw, 34px); font-size: 24px; font-weight: 800; }
.powers span { display: grid; grid-template-columns: repeat(2,1fr); gap: 3px; }
.powers span:nth-child(n+4) { grid-template-columns: repeat(4,1fr); }
.powers i { background: #6551ae; border-radius: 50%; width: clamp(8px, 1vw, 15px); aspect-ratio: 1; }
.water { gap: clamp(44px, 5vw, 72px); }
.water span, .water i { position: relative; display: grid; place-items: center; width: clamp(38px, 4vw, 56px); aspect-ratio: 1; background: #c4455c; color: white; border-radius: 50%; }
.water i { position: absolute; top: 66%; left: -35%; width: 64%; font-size: 14px; font-style: normal; background: #fff; color: #23405d; }
.water i + i { left: 71%; }
.food { color: #255949; font-size: 17px; }
.food .iconify { font-size: 38px; }
.try-lesson h2 { font-size: clamp(17px, 1.6vw, 23px); line-height: 1.32; font-weight: 800; letter-spacing: -.02em; }
.try-options { grid-template-columns: repeat(3,minmax(0,1fr)); margin-top: 18px; }
.try-options button { border: 1px solid var(--studio-line); border-radius: 12px; padding: 12px 0; font-size: clamp(13px, 1.25vw, 16px); font-weight: 800; }
.try-options [aria-pressed=true] { background: #ffe4ce; color: #79360c; }
.try-options .correct { background: #b6eed6; color: #104c38; }
.try-result { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 13px; min-height: 32px; color: var(--studio-muted); font-size: 14px; font-weight: 650; }
.try-result button { display: flex; align-items: center; gap: 5px; font-weight: 800; min-height: 40px; }
@media (max-width: 540px) {
  .try-tabs { gap: 0; }
  .try-tabs button { font-size: clamp(8px, 2.53vw, 12px); }
  .try-lesson { padding: 11px; border-radius: 18px; }
}
</style>
