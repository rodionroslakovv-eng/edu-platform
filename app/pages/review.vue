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
      v-if="topics.length"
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
        <h1 id="review-empty-heading">
          Повторение
        </h1>
        <p>После первого урока здесь появятся пройденные темы. Задачи с ошибками соберём отдельно, чтобы ты мог решить их ещё раз.</p>
        <NuxtLink
          class="review-train"
          to="/trainer"
        >
          Решить задачу с подсказками <UIcon name="i-lucide-arrow-right" />
        </NuxtLink>
      </div>
      <img
        class="review-fox"
        src="/images/femi-thumb.webp"
        width="370"
        height="400"
        alt=""
      >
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
  grid-template-columns: minmax(0, 1fr) 30%;
  align-items: end;
  overflow: hidden;
  padding: 0;
  background: var(--studio-paper);
}
.review-empty-intro { padding: clamp(24px, 4vw, 54px); align-self: center; }
.review-empty-intro h1 {
  font-size: clamp(31px, 4vw, 50px);
  font-weight: 850;
  line-height: 1.08;
  letter-spacing: -.04em;
}
.review-empty-intro p {
  max-width: 47ch;
  margin: 16px 0 24px;
  color: var(--studio-muted);
  font-size: 17px;
  line-height: 1.55;
}
.review-empty .review-train {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 14px 18px;
  border-radius: 14px;
  color: white;
  background: #285fe4;
  box-shadow: 0 4px #1640ab;
  font-weight: 800;
}
.review-empty .review-train:hover { color: white; background: #174ac6; }
.review-fox { width: min(100%, 270px); height: auto; justify-self: center; margin: 22px 16% -8px 0; }
.review-next-steps {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  padding: clamp(16px, 2.4vw, 32px);
  background: var(--studio-paper);
  border-top: 1px solid var(--studio-line);
  position: relative;
}
.review-next-step {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  min-width: 0;
  gap: clamp(7px, 1.5vw, 14px);
  padding: 18px;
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
.review-next-step small { margin-top: 4px; color: #526172; font-size: 13px; font-weight: 600; line-height: 1.4; }

@media (max-width: 670px) {
  .review-empty, .review-next-steps { grid-template-columns: minmax(0, 1fr); }
  .review-empty { position: relative; }
  .review-fox { position: absolute; width: 65px; top: 8px; right: 12px; margin: 0; border-radius: 50%; }
  .review-empty-intro { padding: 34px 18px 24px; }
  .review-empty-intro h1 { font-size: clamp(22px, 7vw, 31px); }
  .review-empty-intro p { margin-top: 40px; font-size: 15px; }
  .review-empty .review-train { font-size: 14px; padding-inline: 12px; }
  .review-next-step { padding: 12px; }
}
</style>
