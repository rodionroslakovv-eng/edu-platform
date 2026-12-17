<script setup lang="ts">
import { entryQuestions } from '~/data/entry-assessment'

definePageMeta({ layout: 'public' })

useSeoMeta({
  title: 'Уроки для 7 класса',
  description: 'Начни с бесплатной диагностики по пяти предметам и выбери, что изучать дальше.'
})

const learningSteps = [
  { title: 'Узнай, что повторить', description: 'Диагностика покажет результат отдельно по каждому предмету.', icon: 'i-lucide-scan-line', tone: 'coral' },
  { title: 'Разбери тему', description: 'Проверь догадку на модели и разберись в трёх ситуациях шаг за шагом.', icon: 'i-lucide-book-open', tone: 'blue' },
  { title: 'Реши самостоятельно', description: 'Реши десять задач. После каждого ответа ты увидишь объяснение.', icon: 'i-lucide-check-check', tone: 'mint' }
]

const questions = [
  { title: 'Что можно попробовать бесплатно?', answer: 'Входная диагностика открыта без аккаунта. После десяти вопросов ты увидишь, какие темы по каждому предмету стоит повторить.' },
  { title: 'Можно ли выбрать один предмет?', answer: 'Да. В подписку можно добавить от одного до пяти предметов. В кабинете появятся уроки и тесты по выбранным предметам.' },
  { title: 'Можно ли продолжить урок позже?', answer: 'Да. Открой урок в том же браузере. FEMO запоминает, на каком шаге ты остановился, и сохраняет ответы.' }
]
</script>

<template>
  <div class="studio-landing">
    <section
      class="studio-hero science-hero"
      aria-labelledby="hero-title"
    >
      <div class="studio-public-container studio-hero-layout">
        <div class="studio-hero-copy">
          <p class="studio-hero-label">
            <span><UIcon name="i-lucide-scan-line" /></span>
            7 класс · 5 предметов
          </p>
          <h1 id="hero-title">
            Мир точных
            <span>и естественных наук</span>
          </h1>
          <p class="studio-hero-description">
            Исследуй модели, разбирай задачи по шагам и проверяй себя. Начни с вопроса или пройди диагностику, чтобы выбрать первую тему.
          </p>
          <div class="studio-hero-actions">
            <NuxtLink
              class="studio-public-primary"
              to="/start"
            >
              Пройти диагностику <UIcon name="i-lucide-arrow-right" />
            </NuxtLink>
            <a
              class="studio-public-text-link"
              href="#subjects"
            >Все предметы <UIcon name="i-lucide-arrow-down-right" /></a>
          </div>
          <p class="studio-hero-meta">
            <UIcon name="i-lucide-circle-check" /> {{ entryQuestions.length }} вопросов бесплатно и без регистрации
          </p>
        </div>
        <DiagnosticPreview />
      </div>
    </section>

    <div class="studio-public-container studio-landing-content">
      <SubjectCatalog />

      <section
        id="learning"
        class="studio-method"
        aria-labelledby="learning-title"
      >
        <div class="studio-method-copy">
          <h2 id="learning-title">
            Как устроено<br> обучение
          </h2>
          <ol class="studio-method-steps">
            <li
              v-for="step in learningSteps"
              :key="step.title"
            >
              <span
                class="studio-method-icon"
                :class="`studio-method-icon-${step.tone}`"
              ><UIcon :name="step.icon" /></span>
              <div><h3>{{ step.title }}</h3><p>{{ step.description }}</p></div>
            </li>
          </ol>
        </div>
        <figure class="studio-hero-art">
          <img
            class="science-art"
            src="/images/femo-science-lab.webp"
            srcset="/images/femo-science-lab-720.webp 720w, /images/femo-science-lab.webp 1200w"
            sizes="(max-width: 760px) calc(100vw - 32px), (min-width: 1440px) 680px, 50vw"
            width="1200"
            height="900"
            decoding="async"
            alt="Лабораторная колба, орбитальная модель и образец папоротника на светлом стенде"
          >
        </figure>
      </section>

      <section
        id="questions"
        class="studio-questions"
        aria-labelledby="questions-title"
      >
        <div class="studio-questions-heading">
          <h2 id="questions-title">
            Перед началом
          </h2>
          <NuxtLink
            class="studio-public-text-link"
            to="/start"
          >
            К диагностике <UIcon name="i-lucide-arrow-up-right" />
          </NuxtLink>
        </div>
        <div class="studio-questions-list">
          <details
            v-for="item in questions"
            :key="item.title"
          >
            <summary>{{ item.title }} <UIcon name="i-lucide-plus" /></summary>
            <p>{{ item.answer }}</p>
          </details>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.studio-public-site .studio-landing .science-hero {
  color: #fafbff;
  background:
    radial-gradient(ellipse at 78% 96%, #385487, transparent 59%),
    radial-gradient(ellipse at 15% 15%, #25475a, transparent 52%),
    #101d38;
  border: none;
}
.science-hero::before { background: radial-gradient(circle, #b6d9ff4a 1px, transparent 1.2px) 0 0 / 25px 25px; }
.science-hero::after {
  content: '';
  position: absolute;
  z-index: -1;
  pointer-events: none;
  inset: 7% -11% -37% 43%;
  border: 1px solid #b4dcff40;
  border-radius: 50%;
  transform: rotate(-24deg);
  box-shadow: 0 0 0 52px #a9cfff0c, 0 0 0 104px #a9cfff0c;
}
.science-hero .studio-hero-layout { grid-template-columns: minmax(0, .93fr) minmax(0, 1.07fr); gap: clamp(32px, 4vw, 60px); padding-block: clamp(40px, 5vw, 76px); }
.science-hero .studio-hero-copy h1 { color: #fff; font-size: clamp(40px, 13.2cqi, 78px); line-height: 1.025; letter-spacing: -.045em; }
.science-hero .studio-hero-copy h1 span { color: #a8f3d9; }
.science-hero .studio-hero-label { width: fit-content; border: 1px solid #ffffff35; background: #ffffff0f; padding: 6px 14px 6px 8px; border-radius: 24px; color: #fff; }
.science-hero .studio-hero-label > span { background: none; color: #a8f3d9; }
.science-hero .studio-hero-description { color: #dae4f2; max-width: 42ch; }
.science-hero .studio-hero-meta, .science-hero .studio-hero-meta .iconify { color: #bcd1eb; }
.studio-landing .science-hero .studio-public-primary { color: #192946; background: #ffbd88; border-color: #ffbd88; }
.studio-landing .science-hero .studio-public-primary:hover { background: #ffdab8; }
.studio-landing .science-hero .studio-public-text-link { color: white; }
@media (max-width: 850px) {
  .science-hero .studio-hero-layout { grid-template-columns: 1fr; padding-block: 28px; gap: 22px; }
  .science-hero .studio-hero-copy h1 { font-size: clamp(32px, 9.6vw, 56px); }
  .science-hero .studio-hero-description { font-size: 15px; max-width: 50ch; }
}
</style>
