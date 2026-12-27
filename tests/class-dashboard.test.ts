// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { createElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ClassDashboard } from '../src/components/class-dashboard'
import type { ClassProgressResponse } from '../src/types/class-progress'

const solved = (id: string) => ({
  id,
  status: 'solved' as const,
  mistakes: 0,
  hints: 0,
  explanations: 0,
})
const unseen = (id: string) => ({ ...solved(id), status: 'unseen' as const })

const progress: ClassProgressResponse = {
  class: { id: 'c1', name: 'Class A' },
  lessons: [
    {
      id: 'l1',
      title: 'Roots',
      questionCount: 2,
      exerciseCount: 2,
      chapterId: 'ch1',
      type: 'learning',
    },
    { id: 'l2', title: 'Powers', questionCount: 3, exerciseCount: 3, chapterId: 'ch1' },
    {
      id: 'p1',
      title: 'Roots practice',
      questionCount: 1,
      exerciseCount: 1,
      chapterId: 'ch1',
      type: 'practice',
    },
    { id: 'l3', title: 'Lines', questionCount: 1, exerciseCount: 1, chapterId: 'ch3' },
    {
      id: 'e1',
      title: 'Final exam',
      questionCount: 1,
      exerciseCount: 1,
      chapterId: 'ch3',
      type: 'exam',
    },
  ],
  chapters: [
    { id: 'ch1', title: 'Algebra', number: 1 },
    { id: 'ch3', title: 'Graphs', number: 3 },
  ],
  students: [
    {
      id: 's1',
      name: 'Dana',
      lessons: {
        l1: {
          status: 'completed',
          minutes: 4,
          questions: [solved('a'), solved('b')],
          exercisesDone: 2,
        },
        l2: {
          status: 'in_progress',
          minutes: 2,
          questions: [solved('a'), unseen('b'), unseen('c')],
          exercisesDone: 1,
        },
        // Progress from another class that doesn't hide this lesson.
        l3: { status: 'completed', minutes: 1, questions: [solved('a')], exercisesDone: 1 },
        p1: { status: 'completed', minutes: 3, questions: [solved('a')], exercisesDone: 1 },
      },
    },
  ],
  hiddenLessonIds: ['l3'],
}

const renderDashboard = () =>
  render(createElement(ClassDashboard, { classes: [], demo: false, locale: 'en', progress }))

const lessonHeaders = (name = 'Lesson') =>
  screen.queryAllByRole('columnheader').flatMap((th) => {
    const match = th.textContent?.match(new RegExp(`^${name} (\\d+)`))
    return match ? [Number(match[1])] : []
  })

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 204 })),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('ClassDashboard', () => {
  it('leaves hidden lessons out of the table and counts lessons done of open ones', () => {
    renderDashboard()

    expect(lessonHeaders()).toEqual([1, 2])
    const row = screen.getByRole('row', { name: /Dana/ })
    // l1 and l2 are open; l3 is hidden even though Dana completed it.
    expect(within(row).getByText('1/2')).toBeTruthy()
  })

  it('badges a completed lesson with ✓ and an unfinished one with exercises done', () => {
    renderDashboard()

    const done = screen.getByRole('button', { name: /Lesson 1: Completed/ })
    expect(done.dataset.badge).toBe('✓')
    expect(done.className).toContain('cd-cell--done')

    const partial = screen.getByRole('button', { name: /Lesson 2: 1 of 3 exercises done/ })
    expect(partial.dataset.badge).toBe('1/3')
    expect(partial.className).toContain('cd-cell--partial')
    // Cumulative score: one of three questions answered right.
    expect(partial.textContent).toContain('33')
  })

  it('opens on learning lessons and numbers each tab from 1, like the course page', () => {
    renderDashboard()

    const learning = screen.getByRole('button', { name: 'Learning lessons' })
    expect(learning.getAttribute('aria-pressed')).toBe('true')
    // The practice lesson between Powers and Lines takes no learning number.
    expect(lessonHeaders()).toEqual([1, 2])

    fireEvent.click(screen.getByRole('button', { name: 'Practice lessons' }))
    expect(lessonHeaders('Practice')).toEqual([1])
    // Lessons done counts this tab only.
    expect(within(screen.getByRole('row', { name: /Dana/ })).getByText('1/1')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Exams' }))
    expect(screen.getByText('No student in this class has started a lesson yet.')).toBeTruthy()
  })

  it("lists only the tab's lessons in the Lessons view, under their chapters", () => {
    renderDashboard()

    fireEvent.click(screen.getByRole('button', { name: 'Lessons' }))
    fireEvent.click(screen.getByRole('button', { name: 'Exams' }))

    expect(screen.getByText('1 of 1 exams shown')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: /Algebra/ })).toBeNull()
    expect(screen.getByRole('heading', { name: /Chapter 3\s*Graphs/ })).toBeTruthy()
    const exam = screen.getByRole('switch', { name: 'Show Final exam to students' }).closest('li')!
    expect(within(exam).getByText('1')).toBeTruthy()
    expect(screen.queryByRole('switch', { name: 'Show Lines to students' })).toBeNull()
  })

  it('keeps a toggle from the Lessons view after switching back to progress', () => {
    renderDashboard()

    fireEvent.click(screen.getByRole('button', { name: 'Lessons' }))
    // Grouped under chapters, numbered like the course page.
    expect(screen.getByRole('heading', { name: /Chapter 1\s*Algebra/ })).toBeTruthy()
    expect(screen.getByRole('heading', { name: /Chapter 3\s*Graphs/ })).toBeTruthy()

    fireEvent.click(screen.getByRole('switch', { name: 'Show Powers to students' }))
    fireEvent.click(screen.getByRole('switch', { name: 'Show Lines to students' }))
    fireEvent.click(screen.getByRole('button', { name: 'Class progress' }))

    expect(lessonHeaders()).toEqual([1, 3])
    expect(within(screen.getByRole('row', { name: /Dana/ })).getByText('2/2')).toBeTruthy()
  })
})
