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
      class="welcome"
      aria-labelledby="hero-title"
    >
      <div class="mascot">
        <img
          src="/images/femi-thumb.webp"
          alt="Лисёнок Феми"
          width="370"
          height="400"
          fetchpriority="high"
        >
        <UIcon name="i-lucide-atom" />
        <UIcon name="i-lucide-flask-conical" />
        <UIcon name="i-lucide-leaf" />
        <UIcon name="i-lucide-sigma" />
      </div>
      <div class="intro">
        <p class="grade">
          7 класс · 5 предметов
        </p>
        <h1 id="hero-title">
          Пойми, как устроен <span>мир вокруг</span>
        </h1>
        <p>Ставь опыты, проверяй догадки и решай задачи вместе с FEMO.</p>
        <NuxtLink
          class="begin"
          to="/start"
        >
          Пройти диагностику <UIcon name="i-lucide-arrow-right" />
        </NuxtLink>
        <a
          class="sample"
          href="#try"
        >Попробовать задачу</a>
        <small>{{ entryQuestions.length }} вопросов бесплатно и без регистрации</small>
      </div>
    </section>
    <SubjectCatalog compact />
    <div class="studio-public-container studio-landing-content">
      <section
        id="try"
        class="playground"
      >
        <div>
          <h2>Какой предмет попробуешь?</h2>
          <p>Выбери задачу и проверь свой ответ. Если застрянешь, появится подсказка.</p>
        </div>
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
.welcome, .playground {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  gap: clamp(28px, 5vw, 80px);
  color: var(--studio-ink);
}
.welcome {
  width: min(1100px, 92%);
  min-height: clamp(510px, 71svh, 740px);
  margin: auto;
  padding-block: 42px;
}
.mascot { width: 100%; max-width: 490px; margin: auto; position: relative; aspect-ratio: 1.14; isolation: isolate; }
.mascot::before, .mascot::after { content: ''; position: absolute; z-index: -1; border-radius: 50%; }
.mascot::before { inset: 11% 11% 0; background: linear-gradient(145deg, #d6f6ff, #93caff); }
.mascot::after { inset: 23% -1% 16%; border: 2px dashed #82b3f6; transform: rotate(-26deg); }
.mascot img { position: absolute; width: 78%; left: 11%; height: 100%; object-fit: contain; object-position: center bottom; clip-path: ellipse(50% 52% at 50% 47%); }
.mascot > span { position: absolute; width: 15%; height: 17%; }
.mascot > span:nth-child(2) { left: 5%; top: 13%; color: #3876ee; transform: rotate(-15deg); }
.mascot > span:nth-child(3) { right: 0; top: 53%; color: #9762ec; transform: rotate(22deg); }
.mascot > span:nth-child(4) { left: 6%; bottom: 5%; color: #27ac77; transform: rotate(14deg); }
.mascot > span:nth-child(5) { right: 1%; top: 3%; color: #ffae1b; transform: rotate(14deg); }
.intro { text-align: center; display: grid; justify-items: center; }
.intro .grade { font-size: 15px; color: #be481d; font-weight: 800; margin: 0 0 14px; }
.intro h1, .playground h2 {
  font-size: clamp(34px, 3.7vw, 54px);
  line-height: 1.08;
  font-weight: 850;
  letter-spacing: -.04em;
  text-wrap: balance;
}
.intro h1 span { display: block; color: #265fd9; }
.intro p, .playground p { margin: 18px 0 28px; max-width: 38ch; text-wrap: balance; font-size: 18px; line-height: 1.5; color: var(--studio-muted); }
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
.sample { color: var(--studio-ink); border: 2px solid var(--studio-line); box-shadow: 0 3px var(--studio-line); }
.intro a:hover { filter: brightness(1.1); transform: translateY(-1px); }
.intro a:active { box-shadow: none; transform: translateY(3px); }
.intro small { color: var(--studio-muted); font-size: 13px; }
.playground { grid-template-columns: .8fr 1.2fr; padding-block: clamp(44px, 7vw, 100px); }
.playground :deep(.try-lesson) { border: 2px solid var(--studio-line); box-shadow: 0 6px var(--studio-line); }
.studio-method { margin-top: 0; }
.studio-method h2 { font-size: clamp(30px, 3.3vw, 46px); text-wrap: balance; }
.studio-method-steps h3 { font-size: 17px; }
.studio-method-steps p { font-size: 15px; font-weight: 500; }
:global(html.dark .intro .grade) { color: #ffb37f; }
:global(html.dark .intro h1 span) { color: #83baff; }
@media (prefers-reduced-motion: no-preference) {
  .mascot > span:nth-child(even) { animation: fly 5s ease-in-out infinite; }
  @keyframes fly { 50% { transform: translateY(-9px) rotate(1.5deg); } }
}
@media (max-width: 760px) {
  .welcome, .playground { grid-template-columns: 1fr; gap: 12px; text-align: center; }
  .welcome { padding-block: 16px 28px; }
  .mascot { width: min(82%, 34svh, 320px); margin: auto; }
  .intro .grade { margin-bottom: 7px; font-size: 13px; }
  .intro h1, .playground h2 { font-size: clamp(27px, 8vw, 38px); }
  .intro p, .playground p { font-size: 16px; margin: 12px auto 18px; }
  .intro a { min-height: 47px; font-size: 16px; }
  .intro small { font-size: 12px; }
}
</style>
