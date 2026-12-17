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
    <div class="landing-first-screen">
      <section
        class="welcome"
        aria-labelledby="hero-title"
      >
        <div class="mascot">
          <img
            src="/images/femo.webp"
            alt="Лисёнок Фемо"
            width="512"
            height="768"
            fetchpriority="high"
          >
        </div>
        <div class="intro">
          <p class="grade">
            7 класс · 5 предметов
          </p>
          <h1 id="hero-title">
            Мир точных <span>и естественных наук</span>
          </h1>
          <p>Ставь опыты, проверяй догадки и решай задачи вместе с FEMO.</p>
          <NuxtLink
            class="begin"
            to="/start"
          >
            Пройти диагностику <UIcon name="i-lucide-arrow-right" />
          </NuxtLink>
          <small>{{ entryQuestions.length }} вопросов бесплатно и без регистрации</small>
        </div>
      </section>
      <SubjectCatalog compact />
    </div>
    <div class="studio-public-container studio-landing-content">
      <section
        id="try"
        class="playground"
        aria-labelledby="playground-title"
        tabindex="-1"
      >
        <h2 id="playground-title">
          Попробуй задачу
        </h2>
        <DiagnosticPreview />
      </section>

      <section
        id="learning"
        class="studio-method"
        aria-labelledby="learning-title"
      >
        <div class="studio-method-copy">
          <h2 id="learning-title">
            Как устроено обучение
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
.landing-first-screen {
  display: grid;
  grid-template-rows: 1fr auto;
  min-block-size: calc(100dvh - var(--public-header-height));
  background: radial-gradient(ellipse at 27% 42%, #dbeaab48, transparent 55%);
}
:global(html.dark .landing-first-screen) {
  background: radial-gradient(ellipse at 27% 42%, #b8d28729, transparent 55%);
}
.welcome {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  gap: clamp(28px, 5vw, 80px);
  color: var(--studio-ink);
  width: min(1100px, 92%);
  margin-inline: auto;
  padding-block: clamp(14px, 4svh, 42px);
}
.mascot {
  position: relative;
  width: min(100%, 74svh);
  margin-inline: auto;
  aspect-ratio: 1.18;
  isolation: isolate;
}
.mascot::before {
  content: '';
  position: absolute;
  inset: 6% 0 0;
  background: url('/images/meadow.webp') 84% 60% / cover;
  border-radius: 59% 41% 46% 54% / 58% 50% 50% 42%;
  z-index: -2;
}
.mascot::after {
  content: '';
  position: absolute;
  inset: 83% 31% 9% 25%;
  border-radius: 50%;
  background: #42612848;
  filter: blur(5px);
  z-index: -1;
}
.mascot img {
  position: absolute;
  height: 123%;
  width: auto;
  max-width: none;
  left: 50%;
  top: -10%;
  transform: translateX(-50%);
}
.intro { text-align: center; display: grid; justify-items: center; }
.intro .grade { font-size: 15px; color: #be481d; font-weight: 800; margin: 0 0 14px; }
.intro h1, .playground h2 {
  font-size: clamp(34px, 3.7vw, 54px);
  line-height: 1.08;
  font-weight: 850;
  letter-spacing: -.04em;
  text-wrap: balance;
}
.intro h1 { font-size: clamp(30px, 3.35vw, 48px); }
.intro h1 span { display: block; color: #265fd9; }
.intro p { margin: 18px 0 28px; max-width: 38ch; text-wrap: balance; font-size: 18px; line-height: 1.5; color: var(--studio-muted); }
.intro a {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  width: min(100%, 350px);
  min-height: 52px;
  font-size: 17px;
  font-weight: 800;
  border-radius: 16px;
  margin-bottom: 16px;
}
.begin { background: #285fe4; color: white; box-shadow: 0 4px #1640ab; }
.intro a:hover { filter: brightness(1.1); transform: translateY(-1px); }
.intro a:active { box-shadow: none; transform: translateY(3px); }
.intro small { color: var(--studio-muted); font-size: 13px; }
.playground {
  color: var(--studio-ink);
  padding-block: clamp(32px, 5vw, 68px);
  scroll-margin-top: 70px;
}
.playground h2 { margin-bottom: clamp(14px, 2vw, 24px); }
.studio-method { margin-top: 0; }
.studio-method h2 { font-size: clamp(30px, 3.3vw, 46px); text-wrap: balance; }
.studio-method-steps h3 { font-size: 17px; }
.studio-method-steps p { font-size: 15px; font-weight: 500; }
:global(html.dark .intro .grade) { color: #ffb37f; }
:global(html.dark .intro h1 span) { color: #83baff; }
@media (max-width: 760px) {
  .welcome {
    grid-template-columns: 1fr;
    align-content: center;
    gap: clamp(12px, 3svh, 24px);
    padding-block: 14px 20px;
  }
  .mascot { width: min(88%, 32svh, 340px); }
  .intro .grade { margin-bottom: 7px; font-size: 13px; }
  .intro h1, .playground h2 { font-size: clamp(25px, 7.6vw, 38px); }
  .intro p { font-size: 16px; margin: 12px auto 18px; }
  .intro a { min-height: 47px; font-size: 16px; }
  .intro small { font-size: 12px; }
}
@media (max-width: 760px) and (max-height: 610px) {
  .welcome { gap: 10px; padding-block: 10px 14px; }
  .mascot { width: min(77%, 28svh, 238px); }
  .intro p { margin-block: 8px 14px; }
  .intro a { margin-bottom: 10px; }
}
@media (orientation: landscape) and (max-height: 520px) {
  .welcome {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
    gap: clamp(10px, 3vw, 28px);
    padding-block: 8px;
  }
  .mascot { width: min(100%, 59svh); }
  .intro .grade { margin-bottom: 6px; font-size: 12px; }
  .intro h1 { font-size: clamp(21px, 3.45vw, 30px); }
  .intro p { font-size: 14px; margin-block: 8px 12px; }
  .intro a { min-height: 42px; margin-bottom: 10px; font-size: 14px; }
}
</style>
