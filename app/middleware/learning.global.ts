import { subjectSlugs } from '#shared/learning'
import type { SubjectSlug } from '#shared/learning'

const accountPages = new Set(['/home', '/login', '/register', '/subscribe'])
const learningPages = new Set(['/path', '/progress', '/diagnostic', '/olympiads', '/trainer', '/review', '/goal', '/schedule', '/quests', '/achievements', '/profile', '/parent'])
const accessibleWithoutCourses = new Set(['/path', '/profile', '/progress'])

export default defineNuxtRouteMiddleware(async (to) => {
  const courseSlug = to.params.subject || to.params.test
  const subjectPage = to.path.startsWith('/subjects/') || Boolean(to.params.test)
  const learningPage = subjectPage || learningPages.has(to.path) || to.path === '/tests'
  if (!accountPages.has(to.path) && !learningPage) return

  if (subjectPage && !subjectSlugs.includes(courseSlug as SubjectSlug)) {
    return abortNavigation(createError({ statusCode: 404, fatal: true }))
  }

  const { access, refreshAccess } = useFemoAccess()
  const app = useNuxtApp()
  const learner = import.meta.client && app.isHydrating && access.value ? access.value : await refreshAccess()

  if (learner.publicDemo && (['/login', '/register'].includes(to.path) || (!learner.account && (learningPage || to.path === '/home')))) {
    return navigateTo('/subscribe')
  }
  if (learningPage && !learner.account && !subjectPage) return navigateTo('/home')
  if (subjectPage && !learner.subscriptions[courseSlug as SubjectSlug]) {
    return abortNavigation(createError({
      statusCode: 403,
      statusMessage: 'Subject subscription required',
      data: { subject: courseSlug },
      fatal: true
    }))
  }
  if (learningPage && !subjectPage && !learner.courses.length && !accessibleWithoutCourses.has(to.path)) {
    return navigateTo('/home')
  }
})
