<template>
  <div class="public-site studio-public-site">
    <a
      class="skip-link"
      href="#main-content"
    >К содержанию</a>
    <header class="public-header">
      <div class="public-header-content studio-public-container">
        <NuxtLink
          to="/"
          class="public-brand studio-public-brand"
          aria-label="FEMO, главная"
        >
          <AppLogo />
        </NuxtLink>
        <nav aria-label="Навигация по сайту">
          <NuxtLink to="/#subjects">Предметы</NuxtLink>
          <NuxtLink to="/#learning">Обучение</NuxtLink>
          <NuxtLink to="/#questions">Вопросы</NuxtLink>
        </nav>
        <div class="public-header-actions">
          <NuxtLink
            class="studio-public-cabinet"
            to="/home"
          >
            <UIcon name="i-lucide-user-round" /> Кабинет
          </NuxtLink>
        </div>
      </div>
    </header>
    <main id="main-content">
      <slot />
    </main>
  </div>
</template>
