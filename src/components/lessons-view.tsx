'use client'

import { useState, type ReactNode } from 'react'

import {
  filterLessons,
  groupByChapter,
  type LessonVisibility,
  type VisibilityFilter,
} from '../lib/lesson-visibility'
import type { NumberedLesson } from '../lib/class-metrics'
import type { ClassProgressResponse, LessonType } from '../types/class-progress'

type Locale = 'en' | 'he'

const COPY = {
  en: {
    intro: (name: ReactNode) => <>Choose which lessons students in {name} can see</>,
    counter: {
      learning: (shown: number, total: number) => `${shown} of ${total} lessons shown`,
      practice: (shown: number, total: number) => `${shown} of ${total} practice lessons shown`,
      exam: (shown: number, total: number) => `${shown} of ${total} exams shown`,
    },
    filterLabel: 'Show',
    filter: { all: 'All', shown: 'Shown', hidden: 'Hidden' },
    search: 'Search lessons',
    lesson: { learning: 'Lesson', practice: 'Practice', exam: 'Exam' },
    chapter: 'Chapter',
    questions: (n: number) => (n === 1 ? '1 question' : `${n} questions`),
    shown: 'Shown to students',
    hidden: 'Hidden',
    toggle: (title: string) => `Show ${title} to students`,
    empty: 'No lessons match your search or filter.',
    noLessons: {
      learning: 'This class has no published lessons yet.',
      practice: 'This class has no published practice lessons yet.',
      exam: 'This class has no published exams yet.',
    },
    saveFailed: (title: ReactNode) => (
      <>The change to {title} wasn&apos;t saved. Please try again.</>
    ),
  },
  he: {
    intro: (name: ReactNode) => <>בחרו אילו שיעורים יוצגו לתלמידי {name}</>,
    counter: {
      learning: (shown: number, total: number) => `${shown} מתוך ${total} שיעורים מוצגים`,
      practice: (shown: number, total: number) => `${shown} מתוך ${total} שיעורי תרגול מוצגים`,
      exam: (shown: number, total: number) => `${shown} מתוך ${total} בחינות מוצגות`,
    },
    filterLabel: 'הצגה',
    filter: { all: 'הכל', shown: 'מוצגים', hidden: 'מוסתרים' },
    search: 'חיפוש שיעור',
    lesson: { learning: 'שיעור', practice: 'תרגול', exam: 'בחינה' },
    chapter: 'פרק',
    questions: (n: number) => (n === 1 ? 'שאלה אחת' : `${n} שאלות`),
    shown: 'מוצג לתלמידים',
    hidden: 'מוסתר',
    toggle: (title: string) => `הצגת ${title} לתלמידים`,
    empty: 'אין שיעורים שמתאימים לחיפוש או לסינון.',
    noLessons: {
      learning: 'לכיתה הזו עוד אין שיעורים שפורסמו.',
      practice: 'לכיתה הזו עוד אין שיעורי תרגול שפורסמו.',
      exam: 'לכיתה הזו עוד אין בחינות שפורסמו.',
    },
    saveFailed: (title: ReactNode) => <>השינוי בשיעור {title} לא נשמר. נסו שוב.</>,
  },
} as const

export function LessonsView({
  lessons,
  locale,
  progress,
  type,
  visibility,
}: {
  // The lessons of the `type` tab, numbered like that tab of the course page.
  lessons: NumberedLesson[]
  locale: Locale
  progress: ClassProgressResponse
  type: LessonType
  // Owned by ClassDashboard so the progress view sees toggles made here.
  visibility: LessonVisibility
}) {
  const copy = COPY[locale]
  const { isShown, toggle, shownCount, failedLessonId } = visibility
  const titleOf = (l: NumberedLesson) => l.title || `${copy.lesson[type]} ${l.number}`
  const failed = lessons.find((l) => l.id === failedLessonId)

  const [filter, setFilter] = useState<VisibilityFilter>('all')
  const [query, setQuery] = useState('')
  const groups = groupByChapter(lessons, progress.chapters)
    .map((g) => ({ ...g, lessons: filterLessons(g.lessons, { filter, query }, isShown) }))
    .filter((g) => g.lessons.length > 0)
  // Lesson titles sit under chapter headings when there are any.
  const Title = progress.chapters?.length ? 'h3' : 'h2'

  return (
    <section className="cd-lv">
      <div className="cd-lv-head">
        {/* bdi keeps a Hebrew class name in the right order inside English text. */}
        <p>{copy.intro(<bdi>{progress.class.name}</bdi>)}</p>
        <span aria-live="polite" className="cd-lv-count">
          {copy.counter[type](shownCount, lessons.length)}
        </span>
      </div>

      <div className="cd-lv-panel">
        <div className="cd-lv-toolbar">
          <div aria-label={copy.filterLabel} className="cd-lv-filters" role="group">
            {(Object.keys(copy.filter) as VisibilityFilter[]).map((key) => (
              <button
                aria-pressed={filter === key}
                className="cd-lv-filter"
                key={key}
                onClick={() => setFilter(key)}
                type="button"
              >
                {copy.filter[key]}
              </button>
            ))}
          </div>
          <input
            aria-label={copy.search}
            className="cd-lv-search"
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.search}
            type="search"
            value={query}
          />
        </div>

        {failed ? (
          <p className="cd-lv-error" role="alert">
            {copy.saveFailed(<bdi>{titleOf(failed)}</bdi>)}
          </p>
        ) : null}

        {lessons.length === 0 ? (
          <p className="cd-lv-empty">{copy.noLessons[type]}</p>
        ) : groups.length === 0 ? (
          <p className="cd-lv-empty">{copy.empty}</p>
        ) : (
          groups.map((g) => (
            <section className="cd-lv-group" key={g.chapter?.id ?? ''}>
              {g.chapter ? (
                <h2 className="cd-lv-chapter">
                  <span>
                    {copy.chapter} {g.chapter.number}
                  </span>
                  {g.chapter.title}
                </h2>
              ) : null}
              <ul className="cd-lv-list">
                {g.lessons.map((l) => {
                  const on = isShown(l.id)
                  const title = titleOf(l)
                  return (
                    <li className="cd-lv-row" key={l.id}>
                      <span className="cd-lv-num">{l.number}</span>
                      <div className="cd-lv-main">
                        <Title>{title}</Title>
                        <span>{copy.questions(l.questionCount)}</span>
                      </div>
                      <div className="cd-lv-control">
                        <span className={on ? 'cd-lv-status cd-lv-status--on' : 'cd-lv-status'}>
                          {on ? copy.shown : copy.hidden}
                        </span>
                        <button
                          aria-checked={on}
                          aria-label={copy.toggle(title)}
                          className="cd-switch"
                          onClick={() => toggle(l.id)}
                          role="switch"
                          type="button"
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))
        )}
      </div>
    </section>
  )
}
