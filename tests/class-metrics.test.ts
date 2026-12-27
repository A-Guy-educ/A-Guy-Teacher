import { describe, expect, it } from 'vitest'

import {
  activeLessons,
  band,
  completedCount,
  lessonsOfType,
  lessonStat,
  meanOf,
  questionKind,
  questionOutcome,
  questionScore,
} from '../src/lib/class-metrics'
import {
  classProgressResponseSchema,
  type ClassProgressResponse,
  type LessonType,
} from '../src/types/class-progress'

const q = (
  status: 'unseen' | 'solved' | 'unsolved',
  mistakes = 0,
  hints = 0,
  explanations = 0,
) => ({
  id: `q-${status}-${mistakes}-${hints}-${explanations}`,
  status,
  mistakes,
  hints,
  explanations,
})

describe('class metrics', () => {
  it('scores a question from mistakes, hints and explanations', () => {
    expect(questionScore(q('solved'))).toBe(100)
    expect(questionScore(q('solved', 2))).toBe(70)
    expect(questionScore(q('solved', 1, 1))).toBe(60)
    expect(questionScore(q('solved', 0, 0, 1))).toBe(75)
    expect(questionScore(q('solved', 5, 2))).toBe(0)
    expect(questionScore(q('unsolved'))).toBe(0)
  })

  it('classifies how a question was solved', () => {
    expect(questionKind(q('solved'))).toBe('alone')
    expect(questionKind(q('solved', 1))).toBe('afterMistakes')
    expect(questionKind(q('solved', 1, 1))).toBe('withHelp')
    expect(questionKind(q('solved', 0, 0, 1))).toBe('withHelp')
    expect(questionKind(q('unsolved', 2))).toBe('unsolved')
    expect(questionKind(q('unseen'))).toBe('unseen')
  })

  it("follows Web's lesson summary: a mistake counts as help", () => {
    expect(questionOutcome(q('solved'))).toBe('alone')
    expect(questionOutcome(q('solved', 1))).toBe('with-help')
    expect(questionOutcome(q('solved', 0, 1))).toBe('with-help')
    expect(questionOutcome(q('solved', 0, 0, 1))).toBe('with-help')
    expect(questionOutcome(q('unsolved', 2))).toBe('wrong')
    expect(questionOutcome(q('unseen'))).toBe('skipped')
  })

  const questions = [q('solved'), q('solved', 2), q('unsolved', 1), q('solved', 0, 1), q('unseen')]

  it('scores every question, unanswered as 0, and counts independence over every section', () => {
    const stat = lessonStat({ status: 'completed', minutes: 12.4, questions })

    expect(stat).toMatchObject({
      score: 49, // (100 + 70 + 0 + 75 + 0) / 5
      independence: 20, // 1 alone of 5 sections, skipped ones included
      minutes: 12,
      sections: { alone: 1, 'with-help': 2, wrong: 1, skipped: 1, total: 5 },
      inProgress: false,
      completed: true,
    })
  })

  it('builds the score up over the lesson instead of averaging only answered questions', () => {
    // The reported case: one question answered right out of ten used to score 100.
    const lesson = [q('solved'), ...Array.from({ length: 9 }, () => q('unseen'))]
    expect(lessonStat({ status: 'in_progress', minutes: 1, questions: lesson })?.score).toBe(10)

    const done = [q('solved'), q('solved', 1), q('solved', 0, 1), q('unsolved', 2)]
    // Graded penalties still apply: (100 + 85 + 75 + 0) / 4
    expect(lessonStat({ status: 'completed', minutes: 1, questions: done })?.score).toBe(65)
  })

  it('reports exercises done out of the lesson, or nothing when Web sends no counts', () => {
    const lesson = { status: 'in_progress' as const, minutes: 1, questions, exercisesDone: 2 }

    expect(lessonStat(lesson, 5)).toMatchObject({
      inProgress: true,
      completed: false,
      exercises: { done: 2, total: 5 },
    })
    expect(lessonStat(lesson)?.exercises).toBeNull()
    expect(lessonStat(lesson, 0)?.exercises).toBeNull()
    const olderWeb = { status: 'in_progress' as const, minutes: 1, questions }
    expect(lessonStat(olderWeb, 5)?.exercises).toBeNull()
    expect(lessonStat({ ...lesson, exercisesDone: 9 }, 5)?.exercises).toEqual({ done: 5, total: 5 })
  })

  it('counts skipped sections even when the lesson is marked in progress', () => {
    // The reported case: 4 correct alone, 2 wrong, 34 skipped -> Web's summary says 10%.
    const lesson = [
      ...Array.from({ length: 4 }, () => q('solved')),
      q('unsolved', 1),
      q('unsolved', 1),
      ...Array.from({ length: 34 }, () => q('unseen')),
    ]
    const stat = lessonStat({ status: 'in_progress', minutes: 2, questions: lesson })
    expect(stat?.independence).toBe(10)
  })

  it("uses Web's section outcomes when they are sent", () => {
    const stat = lessonStat({
      status: 'completed',
      minutes: 3,
      questions,
      sections: [
        { id: 's1', outcome: 'alone' },
        { id: 's2', outcome: 'alone' },
        { id: 's3', outcome: 'with-help' },
        { id: 's4', outcome: 'skipped' },
      ],
    })
    expect(stat?.independence).toBe(50)
    expect(stat?.sections).toEqual({ alone: 2, 'with-help': 1, wrong: 0, skipped: 1, total: 4 })
    expect(stat?.score).toBe(49) // the score still comes from the questions
  })

  it('treats a missing or unstarted lesson as not started', () => {
    expect(lessonStat(undefined)).toBeNull()
    expect(lessonStat({ status: 'not_started', minutes: 0, questions: [] })).toBeNull()
    expect(meanOf([null, null], 'score')).toBeNull()
  })

  it('counts a self-checked question as answered with help', () => {
    // Web reports self-checked answers as 'unseen'.
    const selfChecked = { ...q('unseen'), selfChecked: true }
    expect(questionKind(selfChecked)).toBe('withHelp')
    expect(questionOutcome(selfChecked)).toBe('with-help')
    expect(questionScore(selfChecked)).toBe(75)

    const stat = lessonStat({
      status: 'in_progress',
      minutes: 5,
      questions: [selfChecked, selfChecked, q('unseen')],
    })
    expect(stat).toMatchObject({ score: 50, independence: 0 }) // (75 + 75 + 0) / 3
  })

  it('has no score for a started lesson with nothing answered', () => {
    const stat = lessonStat({ status: 'in_progress', minutes: 4, questions: [q('unseen')] })
    expect(stat?.score).toBeNull()
    expect(meanOf([stat, null], 'score')).toBeNull()
    expect(
      meanOf(
        [stat, lessonStat({ status: 'completed', minutes: 1, questions: [q('solved')] })],
        'score',
      ),
    ).toBe(100)
  })

  it('bands scores at 80 and 60', () => {
    expect([band(80), band(79), band(60), band(59)]).toEqual(['good', 'mid', 'mid', 'bad'])
  })

  it('rejects progress responses with unknown question states', () => {
    expect(() =>
      classProgressResponseSchema.parse({
        class: { id: 'c1', name: 'Class' },
        lessons: [{ id: 'l1', title: 'Lesson', questionCount: 1 }],
        students: [
          {
            id: 's1',
            name: 'Dana',
            lessons: {
              l1: {
                status: 'completed',
                minutes: 3,
                questions: [{ ...q('solved'), status: 'skipped' }],
              },
            },
          },
        ],
      }),
    ).toThrow()
  })

  const lesson = (status: 'not_started' | 'in_progress' | 'completed') => ({
    status,
    minutes: 1,
    questions: [],
  })
  const progress: ClassProgressResponse = {
    class: { id: 'c', name: 'C' },
    lessons: ['a', 'b', 'c', 'd'].map((id) => ({ id, title: id, questionCount: 1 })),
    students: [
      { id: 's1', name: 'One', lessons: { a: lesson('not_started'), c: lesson('in_progress') } },
      { id: 's2', name: 'Two', lessons: { c: lesson('completed'), d: lesson('completed') } },
    ],
  }

  // Untyped, so every lesson is a learning lesson.
  const learning = lessonsOfType(progress.lessons, 'learning')

  it('numbers each course page tab from 1 in course order, untyped lessons as learning', () => {
    const lessons = [
      { id: 'a', title: 'A', questionCount: 1 },
      { id: 'b', title: 'B', questionCount: 1, type: 'practice' as const },
      { id: 'c', title: 'C', questionCount: 1, type: 'learning' as const },
      { id: 'd', title: 'D', questionCount: 1, type: 'exam' as const },
      { id: 'e', title: 'E', questionCount: 1, type: 'practice' as const },
    ]
    const tab = (type: LessonType) => lessonsOfType(lessons, type).map((l) => [l.id, l.number])
    expect(tab('learning')).toEqual([
      ['a', 1],
      ['c', 2],
    ])
    expect(tab('practice')).toEqual([
      ['b', 1],
      ['e', 2],
    ])
    expect(tab('exam')).toEqual([['d', 1]])
  })

  it('keeps only lessons some student started, with their tab number', () => {
    expect(activeLessons(learning, progress).map((l) => [l.id, l.number])).toEqual([
      ['c', 3],
      ['d', 4],
    ])
  })

  it('leaves out lessons the class hides, even ones students have progress in', () => {
    expect(
      activeLessons(learning, progress, (id) => id !== 'c').map((l) => [l.id, l.number]),
    ).toEqual([['d', 4]])
  })

  it('counts the lessons a student completed among the given ones', () => {
    const [one, two] = progress.students
    expect(completedCount(one, ['a', 'b', 'c', 'd'])).toBe(0)
    expect(completedCount(two, ['a', 'b', 'c', 'd'])).toBe(2)
    expect(completedCount(two, ['a', 'b', 'd'])).toBe(1)
  })

  it('parses the exercise, chapter and type fields, and responses without them', () => {
    const parsed = classProgressResponseSchema.parse({
      ...progress,
      lessons: [
        {
          id: 'a',
          title: 'A',
          questionCount: 2,
          exerciseCount: 1,
          chapterId: 'ch1',
          type: 'exam',
        },
      ],
      chapters: [{ id: 'ch1', title: 'Roots', number: 3 }],
      students: [
        {
          id: 's1',
          name: 'One',
          lessons: { a: { ...lesson('completed'), exercisesDone: 1 } },
        },
      ],
    })
    expect(parsed.lessons[0]).toMatchObject({ exerciseCount: 1, chapterId: 'ch1', type: 'exam' })
    expect(parsed.chapters).toEqual([{ id: 'ch1', title: 'Roots', number: 3 }])
    expect(parsed.students[0].lessons.a.exercisesDone).toBe(1)

    const older = classProgressResponseSchema.parse(progress)
    expect(older.chapters).toBeUndefined()
    expect(older.lessons[0].exerciseCount).toBeUndefined()
    expect(older.lessons[0].type).toBeUndefined()
    expect(
      classProgressResponseSchema.parse({
        ...progress,
        lessons: [{ id: 'a', title: 'A', questionCount: 2, chapterId: null }],
      }).lessons[0].chapterId,
    ).toBeNull()
  })
})
