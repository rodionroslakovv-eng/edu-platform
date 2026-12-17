import { describe, expect, it } from 'vitest'
import { courseTests, diagnostic, olympiad } from '../../server/data/assessments'
import { courses } from '../../server/data/curriculum'
import { lessonPath, scoreAssessment } from '../../shared/learning'

describe('lesson catalog', () => {
  it('has unique lesson URLs and a valid solution for each question', () => {
    const paths = courses.flatMap(course => course.lessons.map(lesson => lessonPath(course, lesson)))
    expect(new Set(paths).size).toBe(paths.length)

    for (const course of courses) {
      expect(course.lessons.length).toBeGreaterThan(0)
      for (const lesson of course.lessons) {
        expect(lesson.questions.length).toBeGreaterThan(0)
        for (const question of lesson.questions) {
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
