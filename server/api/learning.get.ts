import type { LearningAccess } from '../../shared/learning'
import { additionalExamples } from '../data/additional-examples'
import { courseTests, diagnostic, olympiad } from '../data/assessments'
import { courses } from '../data/curriculum'
import { lessonGuides } from '../data/lesson-guides'
import { lessonExperiments } from '../data/lesson-experiments'
import { lessonExplanations } from '../data/lesson-explanations'
import { physicsFormulaLabs } from '../data/physics-formulas'
import { allowPreview, checkoutSettings, getPreviewPrice, readLearner, readSubscriptions } from '../utils/billing'
import { getAuth, isPublicDemo } from '../utils/auth'

export default defineEventHandler(async (event): Promise<LearningAccess> => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const account = await readLearner(event)
  const subscriptions = await readSubscriptions(event, account)
  const ownedCourses = courses.filter(course => subscriptions[course.slug])
  const canRead = (path: string) => ownedCourses.some(course => path.startsWith(`/subjects/${course.slug}/`))
  const assessments = [diagnostic, olympiad, ...courseTests]
    .map(assessment => ({ ...assessment, questions: assessment.questions.filter(question => canRead(question.path)) }))
    .filter(assessment => assessment.questions.length > 0)
  const checkout = checkoutSettings()
  const publicDemo = isPublicDemo()
  const previewEnabled = publicDemo || allowPreview(event)
  const pricePerSubject = account?.preview || (previewEnabled && !checkout.pricePerSubject) ? getPreviewPrice() : checkout.pricePerSubject

  return {
    account,
    subscriptions,
    courses: ownedCourses,
    guides: Object.fromEntries(Object.entries(lessonGuides)
      .filter(([path]) => canRead(path))
      .map(([path, guide]) => [path, {
        ...guide,
        explanation: lessonExplanations[path],
        additionalExamples: additionalExamples[path.slice(path.lastIndexOf('/') + 1)],
        experiment: lessonExperiments[path],
        formulaLab: physicsFormulaLabs[path]
      }])),
    assessments,
    accountEnabled: Boolean(getAuth()),
    publicDemo,
    previewEnabled,
    billingEnabled: !publicDemo && Boolean(account?.preview || (checkout.paymentUrl && checkout.pricePerSubject && getAuth())),
    pricePerSubject: publicDemo ? null : pricePerSubject
  }
})
