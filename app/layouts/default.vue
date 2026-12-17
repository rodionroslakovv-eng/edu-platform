<script setup lang="ts">
import { lessonPath } from '#shared/learning'
import { learnNavigation, navigation, personalNavigation } from '~/data/navigation'

const route = useRoute()
const { courses, totalLessons, access } = useFemoAccess()
const { completed } = useLearningProgress()
const searchReady = ref(false)
const search = useTemplateRef<{ open: () => void }>('search')
const searchButton = useTemplateRef<HTMLButtonElement>('search-button')
const mobileMenu = useTemplateRef<HTMLDetailsElement>('mobile-menu')
const currentCourse = computed(() => courses.value.find(course => course.slug === route.params.subject))
const currentLesson = computed(() => currentCourse.value?.lessons.find(lesson => lesson.slug === route.params.lesson))
const displayCount = computed(() => courses.value.reduce((count, course) =>
  count + course.lessons.filter(lesson => completed.value.includes(lessonPath(course, lesson))).length, 0))
const activeNavigation = computed(() => navigation.find(item => route.path === item.to || route.path.startsWith(`${item.to}/`)))
const currentPage = computed(() => activeNavigation.value?.title ?? 'Учебный кабинет')
const workspacePalette = computed(() => {
  const course = currentCourse.value
  if (course) return { '--workspace-accent': course.color, '--workspace-tint': course.tint }
  if (route.path === '/diagnostic' || route.path === '/olympiads') {
    return { '--workspace-accent': '#914437', '--workspace-tint': '#f8e9e1' }
  }
  if (personalNavigation.some(item => item.to === activeNavigation.value?.to) || route.path === '/parent') {
    return { '--workspace-accent': '#346651', '--workspace-tint': '#e7efe8' }
  }
  return { '--workspace-accent': '#534576', '--workspace-tint': '#eeebf7' }
})
const diagnosticsPath = computed(() => courses.value.length ? '/diagnostic' : '/start')
const studyNavigation = learnNavigation.filter(entry => entry.to !== '/diagnostic')
const accountNavigation = computed(() => courses.value.length
  ? personalNavigation
  : personalNavigation.filter(item => ['/profile', '/progress'].includes(item.to)))

watch(() => route.fullPath, () => {
  const menu = mobileMenu.value
  if (menu) menu.open = false
})

function shortcut(event: KeyboardEvent) {
  if (courses.value.length && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    searchButton.value?.focus()
    search.value?.open()
  }
}

onMounted(() => {
  searchReady.value = true
  window.addEventListener('keydown', shortcut)
})
onUnmounted(() => window.removeEventListener('keydown', shortcut))
</script>

<template>
  <div
    class="app-shell study-shell"
    :style="workspacePalette"
  >
    <a
      class="skip-link"
      href="#main-content"
    >К содержанию</a>
    <NuxtLink
      to="/home"
      class="brand study-brand"
      aria-label="FEMO, кабинет"
    >
      <AppLogo />
    </NuxtLink>
    <header class="topbar">
      <nav
        class="breadcrumbs"
        aria-label="Путь к странице"
      >
        <template v-if="currentCourse">
          <NuxtLink to="/home#subjects">
            Предметы
          </NuxtLink>
          <UIcon name="i-lucide-chevron-right" />
          <NuxtLink
            v-if="currentLesson"
            :to="`/subjects/${currentCourse.slug}`"
          >
            {{ currentCourse.title }}
          </NuxtLink>
          <span
            v-else
            aria-current="page"
          >{{ currentCourse.title }}</span>
          <template v-if="currentLesson">
            <UIcon name="i-lucide-chevron-right" />
            <span aria-current="page">{{ currentLesson.title }}</span>
          </template>
        </template>
        <span
          v-else
          class="workspace-current-page"
          aria-current="page"
        >
          <UIcon
            v-if="activeNavigation"
            :name="activeNavigation.icon"
            aria-hidden="true"
          />
          {{ currentPage }}
        </span>
      </nav>
      <div class="top-actions">
        <button
          v-if="courses.length"
          ref="search-button"
          class="search-trigger"
          type="button"
          :disabled="!searchReady"
          aria-label="Найти урок"
          aria-haspopup="dialog"
          @click="search?.open()"
        >
          <UIcon name="i-lucide-search" />
          <span>Найти урок</span>
          <kbd>Ctrl K</kbd>
        </button>
        <NuxtLink
          v-if="access?.account"
          to="/progress"
          class="mobile-progress"
          aria-label="Мой прогресс"
        >
          <UIcon name="i-lucide-chart-no-axes-column-increasing" />
        </NuxtLink>
        <span class="grade-tag">7 класс</span>
        <NuxtLink
          v-if="access?.account"
          to="/profile"
          class="study-profile-link"
          aria-label="Профиль"
        >
          <UIcon name="i-lucide-user-round" />
        </NuxtLink>
        <details
          ref="mobile-menu"
          class="mobile-menu"
        >
          <summary aria-label="Разделы FEMO">
            <UIcon name="i-lucide-menu" />
          </summary>
          <nav aria-label="Разделы FEMO">
            <NuxtLink
              :to="diagnosticsPath"
              class="studio-rail-diagnostic"
              exact-active-class="nav-active"
            >
              <UIcon name="i-lucide-scan-search" /> Диагностика
            </NuxtLink>
            <template v-if="courses.length">
              <p class="side-label">
                Обучение
              </p>
              <NuxtLink
                v-for="item in studyNavigation"
                :key="item.to"
                :to="item.to"
                exact-active-class="nav-active"
                :class="{ 'nav-active': item.to === '/tests' && currentPage === item.title }"
              >
                <UIcon :name="item.icon" /> {{ item.title }}
              </NuxtLink>
            </template>
            <p
              v-if="access?.account"
              class="side-label"
            >
              Кабинет
            </p>
            <NuxtLink
              v-for="item in (access?.account ? accountNavigation : [])"
              :key="item.to"
              :to="item.to"
              exact-active-class="nav-active"
            >
              <UIcon :name="item.icon" /> {{ item.title }}
            </NuxtLink>
          </nav>
        </details>
      </div>
    </header>
    <aside class="sidebar">
      <nav
        class="side-nav"
        aria-label="Основная навигация"
      >
        <NuxtLink
          :to="diagnosticsPath"
          class="studio-rail-diagnostic"
          exact-active-class="nav-active"
        >
          <UIcon name="i-lucide-scan-search" /> Диагностика
        </NuxtLink>
        <template v-if="courses.length">
          <p class="side-label">
            Обучение
          </p>
          <NuxtLink
            v-for="item in studyNavigation"
            :key="item.to"
            :to="item.to"
            exact-active-class="nav-active"
            :class="{ 'nav-active': item.to === '/tests' && currentPage === item.title }"
          >
            <UIcon :name="item.icon" /> {{ item.title }}
          </NuxtLink>
        </template>
        <template v-if="access?.account">
          <p class="side-label">
            Кабинет
          </p>
          <NuxtLink
            v-for="item in accountNavigation"
            :key="item.to"
            :to="item.to"
            exact-active-class="nav-active"
          >
            <UIcon :name="item.icon" /> {{ item.title }}
          </NuxtLink>
        </template>
      </nav>
      <NuxtLink
        v-if="totalLessons"
        to="/progress"
        class="side-progress"
      >
        <span class="side-progress-title">Уроки <strong>{{ displayCount }} / {{ totalLessons }}</strong></span>
        <progress
          :value="displayCount"
          :max="totalLessons"
          aria-label="Пройдено уроков"
        />
      </NuxtLink>
    </aside>
    <main
      id="main-content"
      class="main-content workspace-main"
    >
      <StudyBackdrop :subject="currentCourse?.slug ?? courses.find(course => course.slug === route.params.test)?.slug" />
      <slot />
    </main>
    <LessonSearch ref="search" />
  </div>
</template>
