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
      class="studio-hero"
      aria-labelledby="hero-title"
    >
      <div class="studio-public-container studio-hero-layout">
        <div class="studio-hero-copy">
          <p class="studio-hero-label">
            <span><UIcon name="i-lucide-scan-line" /></span>
            5 предметов · 7 класс
          </p>
          <h1 id="hero-title">
            Мир точных
            <span>и естественных наук</span>
          </h1>
          <p class="studio-hero-description">
            От движения тел до устройства клетки. В капсулах FEMO можно увидеть, как работает правило, проверить догадку на модели и применить новое в задаче.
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
        <figure class="studio-hero-art">
          <img
            class="science-art"
            src="/images/femo-science-lab.webp"
            srcset="/images/femo-science-lab-720.webp 720w, /images/femo-science-lab.webp 1200w"
            sizes="(max-width: 760px) calc(100vw - 32px), (min-width: 1440px) 680px, 50vw"
            width="1200"
            height="900"
            fetchpriority="high"
            alt="Лабораторная колба, орбитальная модель и образец папоротника на светлом стенде"
          >
        </figure>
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
        <DiagnosticPreview />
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
