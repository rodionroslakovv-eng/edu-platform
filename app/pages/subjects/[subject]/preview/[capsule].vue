<script setup lang="ts">
import { previewRoute } from '~/data/preview-route'

definePageMeta({ layout: 'capsule', key: route => route.path })

const route = useRoute()
const { access, courses } = useFemoAccess()
const course = courses.value.find(item => item.slug === route.params.subject)
const learner = access.value

if (!course || !learner?.previewEnabled || !learner.account?.preview || !learner.subscriptions[course.slug]) {
  throw createError({ statusCode: 404, statusMessage: 'Капсула не найдена', fatal: true })
}

const capsule = previewRoute(course).find(item => item.slug === route.params.capsule)
if (!capsule) {
  throw createError({ statusCode: 404, statusMessage: 'Капсула не найдена', fatal: true })
}

useSeoMeta({ title: capsule.title, robots: 'noindex' })
</script>

<template>
  <div
    class="capsule"
    :style="{ '--capsule-accent': course.color, '--capsule-tint': course.tint, '--subject': course.color }"
  >
    <StudyBackdrop :subject="course.slug" />
    <header class="capsule-top">
      <div class="capsule-top-inner">
        <AppLogo />
        <NuxtLink
          class="capsule-exit"
          :to="`/subjects/${course.slug}`"
        >
          <UIcon
            name="i-lucide-x"
            aria-hidden="true"
          />
          К программе
        </NuxtLink>
      </div>
    </header>
    <main
      id="capsule-main"
      class="capsule-main"
    >
      <section
        class="capsule-sheet"
        aria-labelledby="preview-capsule-title"
      >
        <p class="capsule-stage-label">
          {{ course.title }} · Капсула {{ capsule.slug }}
        </p>
        <h1 id="preview-capsule-title">
          {{ capsule.title }}
        </h1>
        <p class="capsule-lead">
          {{ capsule.description }}
        </p>
      </section>
    </main>
  </div>
</template>
