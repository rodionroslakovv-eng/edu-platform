<script setup lang="ts">
const { activity, ready, setGoal, setPlan, lessonsThisWeek } = useFemoActivity()
const { catalog } = useFemoAccess()
const { completed } = useLearningProgress()
const options = [1, 2, 3, 5, 10]
const selected = ref('')
const status = ref('')
const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const dayKey = (d: Date) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
const formatDate = (date: Date) => date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
const today = new Date()
const days = computed(() => weekdays.map((label, index) => {
  const date = new Date(today)
  date.setDate(today.getDate() - (today.getDay() + 6) % 7 + index)
  const key = dayKey(date)
  const done = Object.values(activity.value.completionDates).filter(time => dayKey(new Date(time)) === key).length
  const planned = activity.value.plans.filter(item => item.date === key && !completed.value.includes(item.path) && catalog.value.some(entry => entry.path === item.path)).length
  return { label, date, key, done, planned }
}))
onMounted(() => {
  selected.value = dayKey(today)
})
const remaining = computed(() => Math.max(0, activity.value.weeklyGoal - lessonsThisWeek.value))

const available = computed(() => catalog.value.filter(entry => !completed.value.includes(entry.path)))
const queue = computed(() => {
  const scheduled = new Map<string, string>()
  const last = days.value[6]!.key
  for (const plan of activity.value.plans) {
    if (plan.date >= dayKey(today) && plan.date <= last && plan.date < (scheduled.get(plan.path) ?? '9999-12-31')) {
      scheduled.set(plan.path, plan.date)
    }
  }
  const entries = available.value.map(entry => ({
    ...entry,
    date: scheduled.get(entry.path),
    started: Boolean(activity.value.capsules[entry.path])
  })).sort((a, b) => (a.date ?? 'z').localeCompare(b.date ?? 'z') || Number(b.started) - Number(a.started))
  const plannedCount = entries.filter(entry => entry.date).length
  return entries.slice(0, Math.max(remaining.value, plannedCount))
})
const minutes = computed(() => queue.value.reduce((sum, entry) => sum + entry.lesson.minutes, 0))
function schedule(path: string, title: string, existing?: string) {
  if (!ready.value || !selected.value) return
  setPlan(path, existing ?? selected.value, !existing)
  status.value = existing ? 'Урок убран из расписания.' : `«${title}» добавлен в расписание.`
}

useSeoMeta({ title: 'Моя цель' })
</script>

<template>
  <div class="page-container feature-page studio-support">
    <FeatureHeader
      title="Моя цель"
      description="Выбери, сколько новых уроков хочешь пройти за неделю."
      icon="i-lucide-target"
    />
    <div class="studio-split">
      <section
        class="studio-card studio-controls"
        aria-labelledby="goal-options"
      >
        <h2 id="goal-options">
          Уроков в неделю
        </h2>
        <div
          class="studio-options"
          role="group"
          aria-labelledby="goal-options"
        >
          <button
            v-for="option in options"
            :key="option"
            type="button"
            :disabled="!ready"
            :aria-pressed="option === activity.weeklyGoal"
            @click="setGoal(option)"
          >
            {{ option }}
          </button>
        </div>
        <NuxtLink
          class="studio-text-link"
          to="/schedule"
        >
          Запланировать урок <UIcon name="i-lucide-calendar-plus" />
        </NuxtLink>
      </section>
      <section
        class="studio-metric studio-metric-primary studio-goal-meter"
        aria-labelledby="goal-result"
      >
        <h2 id="goal-result">
          Текущая неделя
        </h2>
        <p
          class="studio-stat"
          aria-live="polite"
        >
          {{ lessonsThisWeek }} <small>из {{ activity.weeklyGoal }}</small>
        </p>
        <progress
          :value="Math.min(lessonsThisWeek, activity.weeklyGoal)"
          :max="activity.weeklyGoal"
          aria-label="Выполнение недельной цели"
        />
        <p class="studio-meter-note">
          {{ remaining ? `Осталось уроков · ${remaining}` : 'Цель выполнена' }}
        </p>
        <NuxtLink
          class="studio-metric-link"
          to="/path"
        >
          Продолжить путь <UIcon name="i-lucide-arrow-up-right" />
        </NuxtLink>
      </section>
    </div>
    <section class="studio-card week-plan">
      <header>
        <h2>План на неделю</h2>
        <NuxtLink
          class="studio-text-link"
          to="/schedule"
        >
          Всё расписание <UIcon name="i-lucide-arrow-up-right" />
        </NuxtLink>
      </header>
      <ClientOnly>
        <p class="studio-meta">
          {{ formatDate(days[0]!.date) }} — {{ formatDate(days[6]!.date) }}
          <template v-if="minutes">
            · Примерно {{ minutes }} мин на уроки в списке
          </template>
        </p>
        <div
          class="week-days"
          role="group"
          aria-label="Выбери день для занятия"
        >
          <button
            v-for="day in days"
            :key="day.key"
            type="button"
            :disabled="day.key < dayKey(today)"
            :aria-pressed="day.key === selected"
            :aria-current="day.key === dayKey(today) ? 'date' : undefined"
            :aria-label="formatDate(day.date) + ', пройдено ' + day.done + ', в плане ' + day.planned"
            @click="selected = day.key"
          >
            {{ day.label }}
            <strong>{{ day.date.getDate() }}</strong>
            <span v-if="day.done || day.planned">
              <template v-if="day.done"><UIcon name="i-lucide-check" />{{ day.done }}</template>
              <template v-if="day.planned"> · {{ day.planned }}</template>
            </span>
            <span v-else>—</span>
          </button>
        </div>
        <p
          v-if="remaining && queue.length"
          class="studio-meta"
        >
          Выбери день и добавь урок в расписание. В цель засчитывается первое прохождение.
        </p>
        <p v-if="!remaining">
          Цель выполнена! Новую цель можно выбрать выше.
        </p>
        <p v-else-if="remaining > available.length">
          Для этой цели не хватает новых уроков.
          <NuxtLink
            class="studio-text-link"
            to="/subscribe"
          >Выбрать предметы</NuxtLink>
        </p>
        <p
          v-if="status"
          role="status"
        >
          {{ status }}
        </p>
        <div
          v-for="entry in queue"
          :key="entry.path"
          class="goal-row"
        >
          <NuxtLink :to="entry.path">
            <span class="studio-meta">{{ entry.course.title }} · {{ entry.lesson.minutes }} мин {{ entry.started ? '· Начато' : '' }}</span>
            <strong>{{ entry.lesson.title }} <UIcon name="i-lucide-arrow-up-right" /></strong>
          </NuxtLink>
          <button
            type="button"
            :disabled="!ready || !selected"
            @click="schedule(entry.path, entry.lesson.title, entry.date)"
          >
            <UIcon :name="entry.date ? 'i-lucide-calendar-minus' : 'i-lucide-calendar-plus'" />
            {{ entry.date ? 'Убрать' : 'Добавить' }} · {{ formatDate(days.find(day => day.key === (entry.date || selected))?.date ?? today) }}
          </button>
        </div>
      </ClientOnly>
    </section>
  </div>
</template>

<style scoped>
.week-plan { margin-top: 20px; padding: clamp(15px, 2.3vw, 32px); }
.week-plan header, .goal-row { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; justify-content: space-between; }
.week-plan p { margin-block: 10px; }
.week-days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: clamp(3px, 1vw, 12px); margin: 18px 0; }
.week-days button, .goal-row button { background: var(--workspace-tint); color: var(--workspace-accent); border-radius: 12px; font-size: 14px; font-weight: 750; }
.week-days button { display: grid; gap: 4px; justify-items: center; padding: 10px 0; }
.week-days button:disabled { opacity: .66; }
.week-days button[aria-pressed=true] { color: var(--studio-paper); background: var(--studio-ink); }
.week-days strong { font-size: 22px; }
.week-days span { font-size: 12px; }
.goal-row { padding: 15px 0; border-top: 1px solid var(--studio-line); }
.goal-row a { display: grid; gap: 5px; }
.goal-row button { display: inline-flex; align-items: center; gap: 6px; padding: 11px 14px; }
.goal-row a:hover { color: var(--workspace-accent); }
.week-plan button:enabled:hover { box-shadow: inset 0 0 0 1px currentColor; }
@media (max-width: 540px) {
  .week-days button { font-size: 12px; border-radius: 7px; }
  .week-days strong { font-size: 17px; }
}
</style>
