<script setup lang="ts">
import { lessonPath } from '#shared/learning'
import RouteTopicBackdrop from '~/components/RouteTopicBackdrop.vue'

useSeoMeta({ title: 'Мой путь' })

const route = useRoute()
const { courses } = useFemoAccess()
const { completed } = useLearningProgress()
const { activity } = useFemoActivity()
const subjectProgress = computed(() => {
  const finished = new Set(completed.value)
  return courses.value.map((course) => {
    const unfinished = course.lessons.flatMap((lesson) => {
      const path = lessonPath(course, lesson)
      return finished.has(path) ? [] : [{ lesson, path, started: Boolean(activity.value.capsules[path]) }]
    })
    const total = course.lessons.length
    const done = total - unfinished.length
    return {
      course,
      total,
      done,
      percent: total ? Math.round(done / total * 100) : 0,
      next: unfinished.find(lesson => lesson.started) ?? unfinished[0]
    }
  })
})
const overall = computed(() => {
  const done = subjectProgress.value.reduce((sum, course) => sum + course.done, 0)
  const total = subjectProgress.value.reduce((sum, course) => sum + course.total, 0)
  return { done, total, percent: total ? Math.round(done / total * 100) : 0 }
})
const resume = computed(() => {
  const track = subjectProgress.value.find(entry => entry.next?.started)
    ?? subjectProgress.value.find(entry => entry.next)
  return track?.next ? { course: track.course, ...track.next } : undefined
})

const linkedCourse = courses.value.find(course => course.slug === route.query.subject)
if (linkedCourse) await navigateTo(`/subjects/${linkedCourse.slug}`, { replace: true })
</script>

<template>
  <div class="page-container studio-learning-page path-atlas">
    <header class="atlas-heading">
      <div>
        <h1>Мой путь</h1>
        <p>Маршруты и прогресс по твоим предметам.</p>
      </div>
      <div
        v-if="overall.total"
        class="atlas-overall"
      >
        <div class="atlas-overall-caption">
          <span>Общий прогресс</span>
          <strong>{{ overall.percent }}%</strong>
        </div>
        <progress
          :value="overall.percent"
          :max="100"
          aria-label="Общий прогресс"
        />
        <p>{{ overall.done }} из {{ overall.total }} капсул пройдено</p>
      </div>
    </header>

    <section
      v-if="resume"
      class="atlas-resume"
      aria-labelledby="atlas-resume-title"
      :style="{ '--path-accent': resume.course.color, '--path-tint': resume.course.tint }"
    >
      <div
        class="atlas-resume-art"
        aria-hidden="true"
      >
        <RouteTopicBackdrop
          :subject="resume.course.slug"
          :topic="resume.lesson.topic"
        />
      </div>
      <div class="atlas-resume-content">
        <p class="atlas-resume-tag">
          <UIcon
            :name="resume.course.icon"
            aria-hidden="true"
          />
          <span>{{ resume.course.title }}</span>
          <span class="atlas-resume-topic">{{ resume.lesson.topic }}</span>
        </p>
        <h2 id="atlas-resume-title">
          {{ resume.lesson.title }}
        </h2>
        <p class="atlas-resume-description">
          {{ resume.lesson.description }}
        </p>
        <div class="atlas-resume-bottom">
          <NuxtLink
            :to="resume.path"
            class="atlas-button"
          >
            {{ resume.started ? 'Продолжить капсулу' : 'Открыть капсулу' }} <UIcon name="i-lucide-arrow-right" />
          </NuxtLink>
          <span class="atlas-resume-duration"><UIcon
            name="i-lucide-clock-3"
            aria-hidden="true"
          /> {{ resume.lesson.minutes }} мин</span>
        </div>
      </div>
    </section>

    <section
      v-else-if="overall.total"
      class="atlas-completed"
      aria-labelledby="atlas-completed-title"
    >
      <span
        class="atlas-completed-icon"
        aria-hidden="true"
      ><UIcon name="i-lucide-circle-check" /></span>
      <h2 id="atlas-completed-title">
        Все капсулы пройдены
      </h2>
      <NuxtLink to="/review">К повторению <UIcon name="i-lucide-arrow-right" /></NuxtLink>
    </section>

    <section
      v-if="subjectProgress.length"
      class="atlas-subjects"
      aria-labelledby="atlas-subjects-title"
    >
      <h2 id="atlas-subjects-title">
        Твои предметы
      </h2>
      <ul
        class="atlas-collection"
        :data-count="subjectProgress.length"
        aria-label="Подключённые предметы"
      >
        <li
          v-for="{ course, total, done, percent, next } in subjectProgress"
          :key="course.slug"
          class="atlas-subject"
          :style="{ '--atlas-accent': course.color, '--atlas-tint': course.tint }"
        >
          <NuxtLink
            :to="`/subjects/${course.slug}`"
            class="atlas-subject-link"
            :aria-labelledby="`atlas-subject-${course.slug} atlas-action-${course.slug}`"
          >
            <div
              class="atlas-subject-figure"
              aria-hidden="true"
            >
              <span class="atlas-subject-icon"><UIcon :name="course.icon" /></span>
              <span class="atlas-subject-mark">{{ course.mark }}</span>
            </div>
            <div class="atlas-subject-main">
              <div class="atlas-subject-title">
                <h3 :id="`atlas-subject-${course.slug}`">{{ course.title }}</h3>
                <strong>{{ percent }}%</strong>
              </div>
              <progress
                :value="percent"
                :max="100"
                :aria-label="`Прогресс по предмету ${course.title}`"
              />
              <p class="atlas-subject-count">{{ done }} из {{ total }} пройдено</p>
            </div>
            <div class="atlas-subject-footer">
              <div
                v-if="next"
                class="atlas-subject-next"
              >
                <span>{{ next.started ? 'В работе' : 'Далее' }}</span>
                <strong>{{ next.lesson.title }}</strong>
              </div>
              <span
                v-else
                class="atlas-subject-next"
              >{{ total ? 'Маршрут пройден' : 'Капсулы готовятся' }}</span>
              <span class="atlas-subject-arrow">
                <span
                  :id="`atlas-action-${course.slug}`"
                  class="sr-only"
                >Открыть маршрут</span>
                <UIcon
                  name="i-lucide-arrow-up-right"
                  aria-hidden="true"
                />
              </span>
            </div>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <section
      v-else
      class="atlas-empty"
      aria-labelledby="atlas-empty-title"
    >
      <span
        class="atlas-empty-icon"
        aria-hidden="true"
      ><UIcon name="i-lucide-route" /></span>
      <h2 id="atlas-empty-title">
        Начни с выбора предмета
      </h2>
      <p>После подключения здесь появятся его программа, капсулы и твой прогресс.</p>
      <NuxtLink
        class="atlas-button"
        to="/subscribe"
      >
        Выбрать предметы <UIcon name="i-lucide-arrow-right" />
      </NuxtLink>
    </section>
  </div>
</template>

<style scoped>
.path-atlas {
  width: min(100%, 1360px);
  padding-top: clamp(26px, 4vw, 56px);
}

.atlas-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px 28px;
  margin-bottom: clamp(16px, 3vw, 27px);
}

.atlas-heading h1 {
  color: #172641;
  font-size: clamp(38px, 5.6vw, 73px);
  font-weight: 850;
  letter-spacing: -.07em;
  line-height: 1.02;
}

.atlas-heading > div > p {
  margin-top: 8px;
  color: #58657a;
  font-size: clamp(14px, 1.4vw, 17px);
  font-weight: 650;
  line-height: 1.5;
}

.atlas-overall { width: min(100%, 265px); color: #172641; }
.atlas-overall-caption { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 7px; }
.atlas-overall-caption span { font-size: 13px; font-weight: 800; }
.atlas-overall-caption strong { color: #35664a; font-size: 25px; font-weight: 850; letter-spacing: -.065em; line-height: 1; font-variant-numeric: tabular-nums; }
.atlas-heading .atlas-overall p { margin-top: 5px; font-size: 12px; }

.path-atlas progress { height: 6px; background: var(--meter-track, #e6eee6); }
.path-atlas progress::-webkit-progress-bar { background: var(--meter-track, #e6eee6); }
.path-atlas progress::-webkit-progress-value { background: var(--meter-fill, #35664a); }
.path-atlas progress::-moz-progress-bar { background: var(--meter-fill, #35664a); }

.atlas-resume {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  min-height: 228px;
  padding: clamp(20px, 4vw, 46px);
  border: 1px solid #1a2a42;
  border-radius: 25px;
  background: radial-gradient(ellipse at 92% 8%, color-mix(in srgb, var(--path-accent) 55%, #162844), transparent 67%), #162540;
  color: #fffefa;
}

.atlas-resume-art {
  position: absolute;
  z-index: -1;
  inset: 0 0 0 41%;
  overflow: hidden;
  background: repeating-linear-gradient(0deg, #ffffff12 0 1px, transparent 1px 24px),
    repeating-linear-gradient(90deg, #ffffff12 0 1px, transparent 1px 24px);
  mask-image: linear-gradient(90deg, transparent, #000 48%);
  pointer-events: none;
}

.atlas-resume-art :deep(.route-topic-backdrop) { opacity: .55; }
.atlas-resume-art :deep(.route-topic-object-3) { bottom: 15%; left: 22%; }
.atlas-resume-art :deep(.route-topic-mark) { bottom: 14%; left: 66%; }
.atlas-resume-content { max-width: 620px; }

.atlas-resume-tag {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px 9px;
  margin-bottom: 11px;
  color: #f0f5f7;
  font-size: 13px;
  font-weight: 850;
}

.atlas-resume-tag .iconify { color: #a9cbc3; font-size: 16px; }
.atlas-resume-topic { padding-inline-start: 9px; border-inline-start: 1px solid #ffffff56; color: #d5e1e8; font-weight: 700; }

.atlas-resume h2 {
  font-size: clamp(25px, 4vw, 52px);
  font-weight: 850;
  letter-spacing: -.057em;
  line-height: 1.06;
  text-wrap: balance;
}

.atlas-resume-description {
  max-width: 47ch;
  margin-top: 10px;
  color: #e0e9f3;
  font-size: clamp(13px, 1.5vw, 16px);
  font-weight: 650;
  line-height: 1.5;
}

.atlas-resume-bottom { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; margin-top: 17px; }
.atlas-button {
  display: inline-flex;
  min-height: 46px;
  align-items: center;
  justify-content: center;
  gap: 9px;
  padding: 8px 14px;
  border-radius: 11px;
  background: #fffaf1;
  color: #172641;
  font-size: 14px;
  font-weight: 850;
}

.atlas-button:hover { background: #eeeee6; }
.atlas-resume .atlas-button:focus-visible { outline-color: #f6e8d7; }
.atlas-resume-duration { display: inline-flex; align-items: center; gap: 5px; color: #deeaf0; font-size: 12px; font-weight: 750; white-space: nowrap; }

.atlas-subjects { margin-top: clamp(25px, 4vw, 42px); }
.atlas-subjects > h2, .atlas-empty h2, .atlas-completed h2 {
  margin-bottom: 13px;
  color: #172641;
  font-size: clamp(25px, 3.5vw, 40px);
  font-weight: 850;
  letter-spacing: -.052em;
  line-height: 1.12;
}

.atlas-collection {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 13px;
  list-style: none;
}

.atlas-subject {
  min-width: 0;
  grid-column: span 3;
}

.atlas-collection[data-count="1"] > .atlas-subject { grid-column: 1 / -1; }
.atlas-collection[data-count="5"] > .atlas-subject:last-child { grid-column: 1 / -1; }

.atlas-subject-link {
  display: grid;
  height: 100%;
  grid-template-rows: auto auto 1fr;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--atlas-accent) 20%, #efebe6);
  border-radius: 20px;
  background: #fffdfa;
  transition: border-color .16s ease, box-shadow .16s ease, translate .16s ease;
}

.atlas-subject-link:hover {
  translate: 0 -2px;
  border-color: color-mix(in srgb, var(--atlas-accent) 47%, #efebe6);
  box-shadow: 0 8px 21px #20243a13;
}

.atlas-subject-link:focus-visible { outline-color: var(--atlas-accent); outline-offset: 3px; }

.atlas-subject-figure {
  display: flex;
  min-height: 68px;
  overflow: hidden;
  align-items: center;
  justify-content: space-between;
  gap: 13px;
  padding: 11px 16px;
  background: radial-gradient(ellipse at 92% 56%, color-mix(in srgb, var(--atlas-accent) 13%, transparent), transparent 69%), var(--atlas-tint);
  color: var(--atlas-accent);
}

.atlas-subject-icon {
  display: grid;
  width: 43px;
  aspect-ratio: 1;
  flex: none;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--atlas-accent) 14%, #fffdfa);
  border-radius: 12px;
  background: #fffdfa;
  font-size: 22px;
}

.atlas-subject-mark {
  color: color-mix(in srgb, var(--atlas-accent) 58%, var(--atlas-tint));
  font: 700 clamp(21px, 3vw, 35px)/1 ui-monospace, monospace;
  letter-spacing: -.045em;
  white-space: nowrap;
}

.atlas-subject-main { padding: 15px 16px 12px; }
.atlas-subject-title { display: flex; align-items: baseline; justify-content: space-between; gap: 7px; margin-bottom: 8px; }
.atlas-subject-title h3 { color: #172641; font-size: clamp(20px, 2.2vw, 30px); font-weight: 850; letter-spacing: -.052em; line-height: 1.13; overflow-wrap: anywhere; }
.atlas-subject-title > strong { color: var(--atlas-accent); font-size: 18px; font-weight: 850; font-variant-numeric: tabular-nums; white-space: nowrap; }
.atlas-subject-main progress { --meter-track: var(--atlas-tint); --meter-fill: var(--atlas-accent); }
.atlas-subject-count { margin-top: 5px; color: #59667a; font-size: 12px; font-weight: 700; }

.atlas-subject-footer {
  display: flex;
  min-height: 58px;
  align-items: center;
  justify-content: space-between;
  gap: 9px;
  padding: 9px 16px;
  border-top: 1px solid #efeae4;
}

.atlas-subject-next { min-width: 0; color: #59667a; font-size: 12px; font-weight: 750; }
.atlas-subject-next span { display: block; color: var(--atlas-accent); font-size: 10px; font-weight: 850; }
.atlas-subject-next strong { display: block; margin-top: 2px; color: #172641; font-size: 13px; font-weight: 850; line-height: 1.28; overflow-wrap: anywhere; }
.atlas-subject-arrow { display: grid; width: 32px; aspect-ratio: 1; flex: none; place-items: center; border-radius: 9px; background: var(--atlas-tint); color: var(--atlas-accent); font-size: 16px; }

.atlas-empty, .atlas-completed { border: 1px solid #e1e3d8; border-radius: 22px; background: #f3f5ee; }
.atlas-empty { display: grid; gap: 8px; justify-items: start; padding: clamp(20px, 4vw, 48px); }
.atlas-empty h2, .atlas-completed h2 { margin-bottom: 0; font-size: clamp(23px, 3.25vw, 37px); }
.atlas-empty p { max-width: 41ch; color: #58657a; font-size: 14px; line-height: 1.5; }
.atlas-empty .atlas-button { margin-top: 6px; background: #172641; color: #fffdfa; }
.atlas-empty .atlas-button:hover { background: #283c5a; }
.atlas-empty-icon, .atlas-completed-icon { display: grid; width: 41px; aspect-ratio: 1; flex: none; place-items: center; border-radius: 11px; background: #dcebdc; color: #35664a; font-size: 22px; }
.atlas-completed { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 15px; }
.atlas-completed a { display: inline-flex; min-height: 44px; align-items: center; gap: 7px; margin-left: auto; color: #35664a; font-size: 13px; font-weight: 850; }
.atlas-completed a:hover { text-decoration: underline; }

@media (min-width: 1170px) {
  .atlas-collection[data-count="3"] > .atlas-subject,
  .atlas-collection[data-count="5"] > .atlas-subject:nth-child(-n+3) { grid-column: span 2; }
  .atlas-collection[data-count="5"] > .atlas-subject:last-child { grid-column: span 3; }
}

@media (min-width: 700px) {
  .atlas-collection[data-count="1"] .atlas-subject-link { grid-template-columns: minmax(180px, 1fr) minmax(155px, 1fr) minmax(160px, 1fr); grid-template-rows: auto; }
  .atlas-collection[data-count="1"] .atlas-subject-footer { border-top: 0; border-left: 1px solid #efeae4; }
}

@media (700px <= width < 1170px) {
  .atlas-collection[data-count="3"] > .atlas-subject:last-child { grid-column: 1 / -1; }
}

@media (max-width: 699px) {
  .atlas-collection { grid-template-columns: minmax(0, 1fr); }
  .atlas-collection > .atlas-subject { grid-column: auto; }
  .atlas-resume { min-height: 0; border-radius: 19px; }
  .atlas-resume-art { inset-inline-start: 50%; opacity: .46; }
  .atlas-subject-figure { min-height: 60px; }
}

@media (prefers-reduced-motion: reduce) {
  .atlas-subject-link { transition: none; }
  .atlas-subject-link:hover { translate: none; }
}
</style>
