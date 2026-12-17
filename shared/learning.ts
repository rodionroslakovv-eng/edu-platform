export const subjectSlugs = ['physics', 'algebra', 'geometry', 'chemistry', 'biology'] as const
export type SubjectSlug = typeof subjectSlugs[number]

export interface Subject {
  slug: SubjectSlug
  title: string
  description: string
  icon: string
  mark: string
  color: string
  tint: string
}

export const subjects: Subject[] = [
  { slug: 'physics', title: 'Физика', description: 'Движение, силы и законы природы.', icon: 'i-lucide-orbit', mark: 'v = s / t', color: '#35664a', tint: '#e8f0e8' },
  { slug: 'algebra', title: 'Алгебра', description: 'Выражения, степени и закономерности.', icon: 'i-lucide-sigma', mark: 'aᵐ · aⁿ', color: '#5f4c82', tint: '#eee9f6' },
  { slug: 'geometry', title: 'Геометрия', description: 'Углы, фигуры и доказательства.', icon: 'i-lucide-triangle-right', mark: '∠ AOB', color: '#925b36', tint: '#f6eade' },
  { slug: 'chemistry', title: 'Химия', description: 'Вещества, частицы и их превращения.', icon: 'i-lucide-flask-conical', mark: 'H₂O', color: '#8b4c63', tint: '#f6e7ed' },
  { slug: 'biology', title: 'Биология', description: 'Живые организмы и связи в природе.', icon: 'i-lucide-leaf', mark: 'CO₂ + H₂O', color: '#587335', tint: '#ebf0df' }
]

export interface Question {
  prompt: string
  options: string[]
  answer: number
  explanation: string
}

export interface Lesson {
  slug: string
  title: string
  topic: string
  description: string
  minutes: number
  concept: string
  rule: string
  sections: { title: string, text: string }[]
  example: { prompt: string, steps: string[] }
  questions: Question[]
}

export interface WalkthroughQuestion {
  question: string
  options: [string, string, string]
  answer: 0 | 1 | 2
  hint: string
}

export type AdditionalExample = Lesson['example'] & {
  title: string
  questions: WalkthroughQuestion[]
}

export interface LessonGuide {
  additionalExamples?: AdditionalExample[]
  trap: string
  correction: string
  prompt: string
  criteria: string[]
  experiment?: LessonExperiment
  explanation?: LessonExplanation
  formulaLab?: PhysicsFormulaLab
  exampleViews?: { angle: number, variant: number, labels?: boolean }[]
  illustration?: {
    title: string
    variants: {
      label: string
      terms: { value: string, label?: string, icon?: string }[]
      connector?: string
      angle?: number
      explanation: string
    }[]
  }
}

export interface LessonExplanation {
  context: string
  steps: { title: string, text: string }[]
  conclusion: string
}

interface PhysicsFormulaEntry {
  label: string
  unit: string
  answer: number
  hint: string
}

export interface PhysicsFormulaLab {
  formulas: { id: string, equation: string, meaning: string }[]
  exercise: {
    prompt: string
    choices: string[]
    correct: string
    formulaHint: string
    fields: PhysicsFormulaEntry[]
    result: PhysicsFormulaEntry
    explanation: string
  }
}

export interface LessonExperiment {
  prediction: Question
  instruction: string
  insight: string
  transfer: {
    prompt: string
    hint: string
    explanation: string
  } & (
    | { kind: 'number', answer: number, unit?: string }
    | { kind: 'sequence', items: string[], answer: number[] }
    | { kind: 'classify', groups: string[], items: { text: string, group: number }[] }
  )
}

export interface Course extends Subject {
  lessons: Lesson[]
}

export interface Assessment {
  id: string
  title: string
  description: string
  icon: string
  questions: (Question & { path: string })[]
}

export interface LearningAccess {
  account: { id: string, name: string, preview: boolean } | null
  accountEnabled: boolean
  publicDemo: boolean
  previewEnabled: boolean
  billingEnabled: boolean
  pricePerSubject: number | null
  subscriptions: Partial<Record<SubjectSlug, string>>
  courses: Course[]
  guides: Record<string, LessonGuide>
  assessments: Assessment[]
}

export interface SubscriptionOrder {
  id: string
  subjects: SubjectSlug[]
  amount: number
  status: 'pending' | 'paid'
  paymentUrl: string | null
}

export const subscriptionDays = 30
export const formatKzt = (amount: number) => `${new Intl.NumberFormat('ru-KZ').format(amount)} ₸`

export function lessonPath(course: Subject, lesson: Lesson) {
  return `/subjects/${course.slug}/${lesson.slug}`
}

export function lessonCountLabel(count: number) {
  const lastTwoDigits = count % 100
  const lastDigit = count % 10
  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return `${count} уроков`
  if (lastDigit === 1) return `${count} урок`
  return `${count} ${lastDigit >= 2 && lastDigit <= 4 ? 'урока' : 'уроков'}`
}

export function scoreAssessment(assessment: Assessment, answers: number[]) {
  return assessment.questions.reduce((score, question, index) => score + Number(answers[index] === question.answer), 0)
}

export function assessmentKey(assessment: Assessment) {
  return `${assessment.id}:${assessment.questions.map(question => question.path).join('|')}`
}
