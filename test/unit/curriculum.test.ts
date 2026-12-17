import { describe, expect, it } from 'vitest'
import { walkthroughQuestions } from '../../app/data/walkthrough-questions'
import { courseTests, diagnostic, olympiad } from '../../server/data/assessments'
import { additionalExamples } from '../../server/data/additional-examples'
import { lessonExplanations } from '../../server/data/lesson-explanations'
import { courses } from '../../server/data/curriculum'
import { lessonPath, scoreAssessment } from '../../shared/learning'

describe('lesson catalog', () => {
  it('has unique lesson URLs and a valid solution for each question', () => {
    const paths = courses.flatMap(course => course.lessons.map(lesson => lessonPath(course, lesson)))
    expect(new Set(paths).size).toBe(paths.length)

    for (const course of courses) {
      expect(course.lessons.length).toBeGreaterThan(0)
      for (const lesson of course.lessons) {
        expect(lessonExplanations[lessonPath(course, lesson)]!.steps.length).toBeGreaterThanOrEqual(5)
        expect(lesson.questions.length).toBeGreaterThanOrEqual(10)
        expect(new Set(lesson.questions.map(q => q.prompt)).size).toBe(lesson.questions.length)
        const additional = additionalExamples[lesson.slug]!
        expect(additional).toHaveLength(2)
        expect(new Set([lesson.example, ...additional].map(item => item.prompt)).size).toBe(3)
        for (const example of additional) {
          expect(example.title).toBeTruthy()
          expect(example.questions).toHaveLength(3)
          expect(example.steps).toHaveLength(example.questions.length)
          expect(example.steps.every(step => step.trim())).toBe(true)
        }
        const guided = walkthroughQuestions[lesson.slug]!
        expect(guided).toHaveLength(lesson.example.steps.length)
        for (const step of [...guided, ...additional.flatMap(example => example.questions)]) {
          expect(step.options[step.answer]).toBeTruthy()
          expect(new Set(step.options).size).toBe(step.options.length)
          expect(step.hint).toBeTruthy()
        }
        for (const question of lesson.questions) {
          expect(question.explanation.trim()).toBeTruthy()
          expect(question.options.length).toBeGreaterThan(1)
          expect(new Set(question.options).size).toBe(question.options.length)
          expect(question.options[question.answer]).toBeTruthy()
        }
      }
    }
  })

  it('links assessment answers to published topics for follow-up', () => {
    const paths = new Set(courses.flatMap(course => course.lessons.map(lesson => lessonPath(course, lesson))))
    for (const assessment of [diagnostic, olympiad, ...courseTests]) {
      for (const question of assessment.questions) {
        expect(paths.has(question.path)).toBe(true)
        expect(question.options[question.answer]).toBeTruthy()
      }
      expect(scoreAssessment(assessment, assessment.questions.map(question => question.answer))).toBe(assessment.questions.length)
    }
  })
})
