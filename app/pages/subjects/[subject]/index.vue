<script setup lang="ts">
import { lessonPath } from '#shared/learning'
import type { SubjectRouteLesson } from '~/utils/subject-route'
import SubjectRouteMap from '~/components/SubjectRouteMap.vue'
import { previewRoute } from '~/data/preview-route'

definePageMeta({ key: route => route.path })
const route = useRoute()
const { access, courses } = useFemoAccess()
const course = courses.value.find(entry => entry.slug === route.params.subject)
if (!course) throw createError({ statusCode: 404, statusMessage: 'Предмет не найден', fatal: true })

const { completed } = useLearningProgress()
const { activity } = useFemoActivity()
const lessons = computed(() => course.lessons.map((lesson, index) => {
  const path = lessonPath(course, lesson)
  return {
    path,
    number: index + 1,
    title: lesson.title,
    topic: lesson.topic,
    minutes: lesson.minutes,
    demo: false,
    done: completed.value.includes(path),
    review: activity.value.review.includes(path)
  }
}))
const previews = computed(() => {
  if (!access.value?.previewEnabled || !access.value.account?.preview) return []
  return previewRoute(course).map((capsule, index) => ({
    path: `/subjects/${course.slug}/preview/${capsule.slug}`,
    number: course.lessons.length + index + 1,
    title: capsule.title,
    topic: capsule.topic,
    minutes: 0,
    demo: true,
    done: false,
    review: false
  }))
})
const entries = computed(() => [...lessons.value, ...previews.value])
const done = computed(() => lessons.value.filter(entry => entry.done).length)
const resume = computed(() => lessons.value.find(entry => !entry.done))
const percent = computed(() => lessons.value.length ? Math.round(done.value / lessons.value.length * 100) : 0)
const sections = computed(() => {
  const groups: { topic: string, entries: typeof entries.value, done: number, lessonCount: number }[] = []
  for (const entry of entries.value) {
    const latest = groups.at(-1)
    if (latest?.topic === entry.topic) {
      latest.entries.push(entry)
      latest.done += Number(entry.done)
      latest.lessonCount += Number(!entry.demo)
    } else {
      groups.push({ topic: entry.topic, entries: [entry], done: Number(entry.done), lessonCount: Number(!entry.demo) })
    }
  }
  return groups
})

const capsulesPerPage = 8
const chosenSection = ref<number | null>(null)
const chosenPage = ref<number | null>(null)
const activeSectionIndex = computed(() => chosenSection.value ?? Math.max(0,
  sections.value.findIndex(section => section.entries.some(entry => entry.path === resume.value?.path))))
const activeSection = computed(() => sections.value[activeSectionIndex.value])
const pageCount = computed(() => Math.ceil((activeSection.value?.entries.length ?? 0) / capsulesPerPage))
const sectionPages = computed(() => Array.from({ length: pageCount.value }, (_, page) => {
  const block = activeSection.value?.entries.slice(page * capsulesPerPage, (page + 1) * capsulesPerPage) ?? []
  return { block, first: block[0]?.number, last: block.at(-1)?.number }
}))
const activePage = computed(() => chosenPage.value ?? Math.max(0,
  sectionPages.value.findIndex(page => page.block.some(entry => entry.path === resume.value?.path))))
const visibleCapsules = computed(() => sectionPages.value[activePage.value]?.block ?? [])
const visiblePaths = computed(() => visibleCapsules.value.map(entry => entry.path))
const resumePosition = computed(() => visibleCapsules.value.findIndex(entry => entry.path === resume.value?.path))
const hasNextPage = computed(() => activePage.value + 1 < pageCount.value)
const previousSection = computed(() => sections.value[activeSectionIndex.value - 1])
const nextSection = computed(() => sections.value[activeSectionIndex.value + 1])
const routeHeading = useTemplateRef<HTMLElement>('route-heading')
const subjectHeading = useTemplateRef<HTMLElement>('subject-heading')
const chapter = useTemplateRef<HTMLElement>('chapter')
const mapTrigger = useTemplateRef<HTMLButtonElement>('map-trigger')
const routeMap = useTemplateRef<InstanceType<typeof SubjectRouteMap>>('route-map')
const navigationReady = ref(false)
onMounted(() => {
  navigationReady.value = true
})
const mapExpanded = ref(false)
let headingMotion: Animation | undefined
let chapterMotion: Animation | undefined
const mapEntries = computed(() => entries.value.map<SubjectRouteLesson>(({ path, number, title, topic, minutes, demo, done, review }) => {
  const state = demo ? 'placeholder' : path === resume.value?.path ? 'current' : review ? 'review' : done ? 'done' : 'upcoming'
  return { path, number, title, topic, minutes, state }
}))

function openSection(index: number) {
  chosenSection.value = index
  chosenPage.value = null
}

async function focusRoute() {
  await nextTick()
  routeHeading.value?.focus({ preventScroll: true })
}

async function returnToCurrent() {
  chosenSection.value = null
  chosenPage.value = null
  await nextTick()
  routeMap.value?.alignCurrent(true)
}

function moveAlongRoute(direction: -1 | 1) {
  const page = activePage.value + direction
  if (page >= 0 && page < pageCount.value) {
    chosenPage.value = page
  } else {
    const section = activeSectionIndex.value + direction
    if (!sections.value[section]) return
    chosenSection.value = section
    chosenPage.value = direction === 1 ? 0 : pageCount.value - 1
  }
  void focusRoute()
}

function toggleMap() {
  if (mapExpanded.value) routeMap.value?.close()
  else routeMap.value?.open(mapTrigger.value ?? undefined)
}

async function setMapExpanded(expanded: boolean) {
  const heading = subjectHeading.value
  const panel = chapter.value
  const fromHeading = heading?.getBoundingClientRect()
  headingMotion?.cancel()
  chapterMotion?.cancel()
  const fromMap = panel?.querySelector('#subject-route-map')?.getBoundingClientRect()
  mapExpanded.value = expanded
  if (!heading || !panel || !fromHeading || !fromMap || matchMedia('(prefers-reduced-motion: reduce)').matches) return

  await nextTick()
  if (mapExpanded.value !== expanded || !panel.isConnected) return
  const toHeading = heading.getBoundingClientRect()
  const timing = { duration: 420, easing: 'cubic-bezier(0.2, 0.82, 0.2, 1)' }
  headingMotion = heading.animate([
    { transform: `translate(${fromHeading.left - toHeading.left}px, ${fromHeading.top - toHeading.top}px) scale(${fromHeading.height / toHeading.height})` },
    { transform: 'none' }
  ], timing)

  if (expanded) {
    const toPanel = panel.getBoundingClientRect()
    const inset = [fromMap.top - toPanel.top, toPanel.right - fromMap.right, toPanel.bottom - fromMap.bottom, fromMap.left - toPanel.left]
    chapterMotion = panel.animate([
      { clipPath: `inset(${inset.map(value => `${value}px`).join(' ')} round 18px)` },
      { clipPath: 'inset(0 round 18px)' }
    ], timing)
  }
}

onBeforeUnmount(() => {
  headingMotion?.cancel()
  chapterMotion?.cancel()
})

useSeoMeta({ title: course.title, description: course.description })
</script>

<template>
  <div
    class="page-container studio-learning-page learning-path learning-program"
    :class="{ 'learning-program-expanded': mapExpanded }"
    :style="{ '--path-accent': course.color, '--path-tint': course.tint }"
  >
    <div class="learning-program-overview">
      <NuxtLink
        class="learning-program-back"
        to="/path"
      >
        <UIcon name="i-lucide-arrow-left" /> Мой путь
      </NuxtLink>
      <header class="learning-program-header">
        <div class="learning-program-identity">
          <span
            class="learning-path-icon"
            aria-hidden="true"
          ><UIcon :name="course.icon" /></span>
          <h1 ref="subject-heading">
            {{ course.title }}
          </h1>
        </div>
        <div class="learning-program-progress">
          <div class="learning-program-progress-label">
            <span>{{ done }} из {{ lessons.length }} пройдено</span>
            <strong>{{ percent }}%</strong>
          </div>
          <progress
            :value="percent"
            :max="100"
            :aria-label="`Прогресс по предмету ${course.title}`"
          />
        </div>
      </header>
      <button
        v-if="activeSection"
        ref="map-trigger"
        type="button"
        class="learning-program-expand"
        aria-controls="subject-route-map"
        :aria-expanded="mapExpanded"
        :aria-label="mapExpanded ? 'Свернуть карту' : 'Развернуть карту'"
        @click="toggleMap"
      >
        <UIcon :name="mapExpanded ? 'i-lucide-minimize-2' : 'i-lucide-maximize-2'" />
        <span class="learning-program-expand-label">{{ mapExpanded ? 'Свернуть карту' : 'Развернуть карту' }}</span>
      </button>
    </div>

    <section
      v-if="activeSection"
      id="lessons"
      class="learning-program-body"
      :aria-labelledby="mapExpanded ? undefined : 'lessons-heading'"
    >
      <div
        v-if="!mapExpanded"
        class="learning-program-toolbar"
      >
        <h2
          id="lessons-heading"
          ref="route-heading"
          tabindex="-1"
        >
          Маршрут
        </h2>
        <div
          v-if="sections.length > 1 || (resume && resumePosition !== 0)"
          class="learning-program-tools"
        >
          <button
            v-if="resume && resumePosition !== 0"
            type="button"
            class="learning-program-jump"
            aria-label="К текущей капсуле"
            @click="returnToCurrent"
          >
            <UIcon name="i-lucide-locate-fixed" />
            <span class="learning-program-jump-label">К текущей капсуле</span>
          </button>
          <label
            v-if="sections.length > 1"
            class="learning-program-picker"
          >
            <span>Раздел программы</span>
            <select
              :value="activeSectionIndex"
              @change="openSection(Number(($event.target as HTMLSelectElement).value))"
            >
              <option
                v-for="(section, index) in sections"
                :key="section.entries[0]?.path"
                :value="index"
              >
                {{ section.topic }} · {{ section.lessonCount ? `${section.done}/${section.lessonCount}` : 'демо' }}
              </option>
            </select>
          </label>
        </div>
      </div>

      <section
        ref="chapter"
        class="learning-program-chapter"
        :aria-labelledby="mapExpanded ? undefined : 'chapter-heading'"
      >
        <header
          v-if="!mapExpanded"
          class="learning-program-chapter-header"
        >
          <div class="learning-program-chapter-title">
            <span
              class="learning-program-chapter-icon"
              aria-hidden="true"
            ><UIcon name="i-lucide-map" /></span>
            <div>
              <h3 id="chapter-heading">
                {{ activeSection.topic }}
              </h3>
              <p v-if="activeSection.lessonCount">
                {{ activeSection.done }} из {{ activeSection.lessonCount }} пройдено в разделе
                <template v-if="activeSection.lessonCount < activeSection.entries.length">
                  · В разработке {{ activeSection.entries.length - activeSection.lessonCount }}
                </template>
              </p>
              <p v-else>
                В разработке · {{ activeSection.entries.length }}
              </p>
            </div>
          </div>
          <div
            v-if="pageCount > 1"
            class="learning-program-pagination"
          >
            <button
              type="button"
              aria-label="Предыдущие капсулы"
              :disabled="activePage === 0"
              @click="chosenPage = activePage - 1"
            >
              <UIcon name="i-lucide-chevron-left" />
            </button>
            <select
              :value="activePage"
              aria-label="Диапазон капсул"
              @change="chosenPage = Number(($event.target as HTMLSelectElement).value)"
            >
              <option
                v-for="(block, index) in sectionPages"
                :key="index"
                :value="index"
              >
                Капсулы {{ block.first }}{{ block.last !== block.first ? `–${block.last}` : '' }}
              </option>
            </select>
            <button
              type="button"
              aria-label="Следующие капсулы"
              :disabled="!hasNextPage"
              @click="chosenPage = activePage + 1"
            >
              <UIcon name="i-lucide-chevron-right" />
            </button>
          </div>
        </header>

        <SubjectRouteMap
          ref="route-map"
          :subject="course.slug"
          :accent="course.color"
          :tint="course.tint"
          :entries="mapEntries"
          :visible-paths="visiblePaths"
          @expanded="setMapExpanded"
        />
        <footer
          v-if="!mapExpanded && (activePage > 0 || previousSection || hasNextPage || nextSection)"
          class="learning-program-continuation"
        >
          <button
            v-if="activePage > 0 || previousSection"
            type="button"
            class="route-back"
            :disabled="!navigationReady"
            @click="moveAlongRoute(-1)"
          >
            <UIcon name="i-lucide-arrow-left" />
            <span class="route-destination">{{ activePage > 0 ? 'Назад по маршруту' : previousSection?.topic }}</span>
            <span class="route-direction">Назад</span>
          </button>
          <button
            v-if="hasNextPage || nextSection"
            type="button"
            class="route-forward"
            :disabled="!navigationReady"
            @click="moveAlongRoute(1)"
          >
            <span class="route-destination">{{ hasNextPage ? 'Дальше по маршруту' : nextSection?.topic }}</span>
            <span class="route-direction">Дальше</span>
            <UIcon name="i-lucide-arrow-right" />
          </button>
        </footer>
      </section>
    </section>
    <p
      v-else
      class="learning-program-empty"
    >
      Капсулы появятся здесь, когда программа будет готова.
    </p>
  </div>
</template>
