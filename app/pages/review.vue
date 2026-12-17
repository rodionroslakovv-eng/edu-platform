<script setup lang="ts">
const { catalog } = useFemoAccess()
const { completed } = useLearningProgress()
const { activity } = useFemoActivity()
const topics = computed(() => [
  {
    title: 'Темы с ошибками',
    attention: true,
    entries: catalog.value.filter(entry => activity.value.review.includes(entry.path))
  },
  {
    title: 'Пройденные темы',
    attention: false,
    entries: catalog.value.filter(entry => completed.value.includes(entry.path) && !activity.value.review.includes(entry.path))
  }
].filter(group => group.entries.length))

useSeoMeta({ title: 'Повторение' })
</script>

<template>
  <div class="page-container feature-page studio-support">
    <FeatureHeader
      title="Повторение"
      description="Закрепи материал и вернись к задачам, в которых ошибался."
      icon="i-lucide-repeat"
    />
    <section
      v-if="!topics.length"
      class="studio-card review-empty"
      aria-labelledby="review-empty-heading"
    >
      <div class="review-empty-intro">
        <h2 id="review-empty-heading">
          Пока нет тем для повторения
        </h2>
        <p>Здесь появятся пройденные темы и задания, к которым стоит вернуться.</p>
      </div>
      <div class="review-next-steps">
        <NuxtLink
          class="review-next-step review-next-step-primary"
          to="/diagnostic"
        >
          <UIcon
            name="i-lucide-scan-search"
            aria-hidden="true"
          />
          <span>
            <strong>Открыть диагностику</strong>
            <small>Проверь, какие темы стоит закрепить.</small>
          </span>
          <UIcon
            name="i-lucide-arrow-up-right"
            aria-hidden="true"
          />
        </NuxtLink>
        <NuxtLink
          class="review-next-step"
          to="/path"
        >
          <UIcon
            name="i-lucide-route"
            aria-hidden="true"
          />
          <span>
            <strong>Мой путь</strong>
            <small>Продолжи с текущей капсулы.</small>
          </span>
          <UIcon
            name="i-lucide-arrow-up-right"
            aria-hidden="true"
          />
        </NuxtLink>
      </div>
    </section>
    <template v-else>
      <section
        v-for="group in topics"
        :key="group.title"
        class="studio-section"
      >
        <div class="studio-section-head">
          <h2>{{ group.title }}</h2>
          <span class="studio-meta">{{ group.entries.length }}</span>
        </div>
        <ul class="studio-card studio-records">
          <li
            v-for="entry in group.entries"
            :key="entry.path"
          >
            <NuxtLink
              :to="`${entry.path}#practice`"
              class="studio-record"
            >
              <span
                class="subject-icon"
                :style="{ color: entry.course.color, background: entry.course.tint }"
              ><UIcon :name="entry.course.icon" /></span>
              <span class="studio-record-name">
                <span class="studio-meta">{{ entry.course.title }}</span>
                <strong>{{ entry.lesson.title }}</strong>
              </span>
              <span
                v-if="group.attention"
                class="studio-status studio-status-attention"
              >
                <UIcon name="i-lucide-alert-circle" /> Повторить
              </span>
              <UIcon
                name="i-lucide-arrow-up-right"
                class="studio-record-arrow"
              />
            </NuxtLink>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<style scoped>
.review-empty {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
  align-items: center;
  gap: clamp(15px, 3vw, 39px);
  padding: clamp(15px, 3.4vw, 41px);
  background: #fffbf5;
}

.review-empty-intro h2 {
  max-width: 15ch;
  font-size: clamp(21px, 3.2vw, 40px);
  font-weight: 850;
  line-height: 1.08;
  letter-spacing: -.049em;
  text-wrap: balance;
}

.review-empty-intro p {
  max-width: 32ch;
  margin-top: 9px;
  color: #526172;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.55;
}

.review-next-steps { display: grid; gap: 7px; }

.review-next-step {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  min-width: 0;
  gap: clamp(7px, 1.5vw, 14px);
  padding: 11px;
  border: 1px solid #e4dbd2;
  border-radius: 12px;
  background: #fffdf9;
  color: #192f43;
}

.review-next-step-primary { border-color: #e7cbb8; background: #f6e4d5; }
.review-next-step:hover { border-color: #a68d7c; }
.review-next-step > .iconify:first-child { width: 1.28em; height: 1.28em; color: #985337; }
.review-next-step strong, .review-next-step small { display: block; }
.review-next-step strong { font-size: 14px; font-weight: 850; line-height: 1.2; }
.review-next-step small { margin-top: 3px; color: #526172; font-size: 11px; font-weight: 650; line-height: 1.35; }

@media (max-width: 670px) {
  .review-empty { grid-template-columns: minmax(0, 1fr); }
  .review-empty-intro h2 { max-width: none; }
}
</style>
