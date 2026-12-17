<script setup lang="ts">
const { activity, ready, setGoal, lessonsThisWeek } = useFemoActivity()
const options = [1, 2, 3, 5, 10]
const remaining = computed(() => Math.max(0, activity.value.weeklyGoal - lessonsThisWeek.value))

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
  </div>
</template>
