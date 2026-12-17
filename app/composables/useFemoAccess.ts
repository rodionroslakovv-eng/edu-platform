import type { LearningAccess } from '#shared/learning'
import { lessonPath } from '#shared/learning'

export function useFemoAccess() {
  const access = useState<LearningAccess | null>('femo-access', () => null)
  const request = useRequestFetch()
  const courses = computed(() => access.value?.courses ?? [])
  const catalog = computed(() => courses.value.flatMap(course => course.lessons.map(lesson => ({
    course,
    lesson,
    path: lessonPath(course, lesson)
  }))))
  const assessments = computed(() => access.value?.assessments ?? [])
  const totalLessons = computed(() => catalog.value.length)

  async function refreshAccess() {
    access.value = await request<LearningAccess>('/api/learning')
    return access.value
  }

  return { access, courses, catalog, assessments, totalLessons, refreshAccess }
}
