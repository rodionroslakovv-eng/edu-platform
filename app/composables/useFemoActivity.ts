import { z } from 'zod'

const practiceSchema = z.object({
  index: z.number().int().nonnegative(),
  selection: z.number().int().nonnegative().nullable(),
  checked: z.boolean(),
  needsReview: z.boolean()
})

export type CapsulePractice = z.infer<typeof practiceSchema>

const capsuleSchema = z.object({
  stage: z.string(),
  prediction: z.number().int().nonnegative().optional(),
  formulaSolved: z.boolean().optional(),
  solvedExamples: z.record(z.string(), z.number().int().nonnegative()).optional(),
  solvedSteps: z.number().int().nonnegative().optional(),
  practice: practiceSchema.optional()
})

const activitySchema = z.object({
  name: z.string().default(''),
  weeklyGoal: z.number().int().min(1).max(10).default(3),
  completionDates: z.record(z.string(), z.number()).default({}),
  review: z.array(z.string()).default([]),
  plans: z.array(z.object({ path: z.string(), date: z.iso.date() })).default([]),
  capsules: z.record(z.string(), capsuleSchema).default({}),
  assessments: z.record(z.string(), z.object({
    answers: z.array(z.number().int().nonnegative()),
    bestScore: z.number().int().nonnegative().default(0),
    completedAt: z.number()
  })).default({})
})

type Activity = z.infer<typeof activitySchema>

function readActivity(key: string | null) {
  try {
    const stored = activitySchema.safeParse(JSON.parse((key && localStorage.getItem(key)) || '{}'))
    return stored.success ? stored.data : undefined
  } catch {
    return undefined
  }
}

export function useFemoActivity() {
  const activity = useState<Activity>('femo-activity', () => activitySchema.parse({}))
  const ready = useState('femo-activity-ready', () => false)
  const { access } = useFemoAccess()
  const activityKey = computed(() => access.value?.account ? `femo7-activity:${access.value.account.id}` : null)

  function update(change: (draft: Activity) => void) {
    const draft = readActivity(activityKey.value) ?? activitySchema.parse(activity.value)
    change(draft)
    activity.value = draft
    try {
      if (activityKey.value) localStorage.setItem(activityKey.value, JSON.stringify(draft))
    } catch {
      // Keep the current session usable when browser storage is unavailable.
    }
  }

  function restore() {
    activity.value = readActivity(activityKey.value) ?? activitySchema.parse({})
    ready.value = true
  }

  function recordLesson(path: string, needsReview: boolean) {
    update((draft) => {
      draft.capsules = Object.fromEntries(Object.entries(draft.capsules).filter(([key]) => key !== path))
      draft.completionDates[path] ??= Date.now()
      draft.review = draft.review.filter(entry => entry !== path)
      if (needsReview) draft.review.push(path)
    })
  }

  function saveCapsuleStage(path: string, stage: string) {
    update((draft) => {
      draft.capsules[path] = { ...draft.capsules[path], stage }
    })
  }

  function saveCapsulePractice(path: string, practice: CapsulePractice) {
    update((draft) => {
      draft.capsules[path] = { ...draft.capsules[path], stage: 'practice', practice }
    })
  }

  function saveCapsulePrediction(path: string, prediction: number) {
    update((draft) => {
      draft.capsules[path] = { ...draft.capsules[path], stage: 'forecast', prediction }
    })
  }

  function saveWalkthroughStep(path: string, stage: string, step: number) {
    update((draft) => {
      const previous = draft.capsules[path]
      draft.capsules[path] = {
        ...previous,
        stage,
        solvedExamples: { ...previous?.solvedExamples, [stage]: step }
      }
    })
  }

  function solveCapsuleFormula(path: string) {
    update((draft) => {
      draft.capsules[path] = { ...draft.capsules[path], stage: 'formula', formulaSolved: true }
    })
  }

  function recordAssessment(id: string, answers: number[], score: number, review: string[]) {
    update((draft) => {
      const bestScore = Math.max(draft.assessments[id]?.bestScore ?? 0, score)
      draft.assessments[id] = { answers: [...answers], bestScore, completedAt: Date.now() }
      draft.review = [...new Set([...draft.review, ...review])]
    })
  }

  function setGoal(value: number) {
    update((draft) => {
      draft.weeklyGoal = value
    })
  }

  function setName(value: string) {
    update((draft) => {
      draft.name = value.trim().slice(0, 50)
    })
  }

  function setPlan(path: string, date: string, scheduled: boolean) {
    update((draft) => {
      draft.plans = draft.plans.filter(plan => plan.path !== path || plan.date !== date)
      if (scheduled) draft.plans.push({ path, date })
    })
  }

  const lessonsThisWeek = computed(() => {
    if (!Object.keys(activity.value.completionDates).length) return 0
    const monday = new Date()
    monday.setHours(0, 0, 0, 0)
    monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7)
    return Object.values(activity.value.completionDates).filter(date => date >= monday.getTime()).length
  })

  return { activity, ready, restore, activityKey, recordLesson, saveCapsuleStage, saveCapsulePractice, saveCapsulePrediction, saveWalkthroughStep, solveCapsuleFormula, recordAssessment, setGoal, setName, setPlan, lessonsThisWeek }
}
