'use client'

import { useEffect, useMemo, useState } from 'react'

import {
  activeLessons,
  band,
  completedCount,
  lessonsOfType,
  lessonStat,
  meanOf,
  PENALTY,
  questionKind,
  questionScore,
  type LessonStat,
  type NumberedLesson,
} from '../lib/class-metrics'
import { useLessonVisibility } from '../lib/lesson-visibility'
import { LessonsView } from './lessons-view'
import {
  LESSON_TYPES,
  type ClassProgressResponse,
  type ClassStudent,
  type LessonType,
  type TeacherClass,
} from '../types/class-progress'

type Locale = 'en' | 'he'
type SortKey = 'name' | 'high' | 'low' | 'independence' | 'last'
type View = 'progress' | 'lessons'

const WINDOW = 4

const COPY = {
  en: {
    title: 'Class snapshot',
    demo: 'Demo data',
    view: 'View',
    views: { progress: 'Class progress', lessons: 'Lessons' },
    lessonType: 'Lesson type',
    lessonTypes: { learning: 'Learning lessons', practice: 'Practice lessons', exam: 'Exams' },
    sortBy: 'Sort by',
    sort: {
      name: 'Name',
      high: 'Score, highest first',
      low: 'Score, lowest first',
      independence: 'Independence, lowest first',
      last: 'Last lesson, highest first',
    },
    classes: 'Classes',
    student: 'Student',
    score: 'Score',
    independence: 'Independence',
    average: 'average',
    lessonsDone: 'Lessons done',
    ofOpen: 'of open lessons',
    lessonNames: { learning: 'Lesson', practice: 'Practice', exam: 'Exam' },
    prev: 'Previous lesson',
    next: 'Next lesson',
    minutes: 'min',
    soFar: 'so far',
    notStarted: 'Not started',
    inProgress: 'In progress',
    completed: 'Completed',
    progress: 'Progress',
    exercisesDone: (done: number, total: number) => `${done} of ${total} exercises done`,
    classAverage: 'Class average',
    started: 'started',
    time: 'Time',
    alone: 'Alone, first try',
    afterMistakes: 'Alone after a mistake',
    withHelp: 'With hint or explanation',
    unsolved: 'Not solved',
    unseen: 'Not reached yet',
    sectionAlone: 'Correct, no help',
    sectionWithHelp: 'Correct after help or a mistake',
    sectionWrong: 'Ended wrong',
    sectionSkipped: 'Skipped',
    totalSections: 'Total sections',
    question: 'Question',
    mistakes: 'mistakes',
    hints: 'hints',
    explanations: 'explanations',
    pickCell: 'Click a lesson cell to see each question',
    notStartedLesson: 'Has not started this lesson yet',
    allLessons: 'All lessons',
    close: 'Close',
    scoreNote: `The small number is the question's score: 100, minus ${PENALTY.mistake} per mistake and ${PENALTY.hint} per hint, explanation or self-check. The lesson score averages every question, and a question not answered yet counts 0`,
    legendCell: 'Cell colour:',
    legendGood: '80 and up',
    legendMid: '60 to 79',
    legendBad: 'Below 60',
    legendPartial: 'In progress: exercises done out of all (2/5)',
    unnamed: 'No name',
    noLessons: {
      learning: 'This class has no published lessons yet.',
      practice: 'This class has no published practice lessons yet.',
      exam: 'This class has no published exams yet.',
    },
    noActivity: 'No student in this class has started a lesson yet.',
    allHidden:
      'Every lesson students have started is hidden from this class. Show lessons in the Lessons view to see their progress here.',
  },
  he: {
    title: 'תמונת הכיתה',
    demo: 'נתוני הדגמה',
    view: 'תצוגה',
    views: { progress: 'התקדמות הכיתה', lessons: 'שיעורים' },
    lessonType: 'סוג השיעור',
    lessonTypes: { learning: 'שיעורי לימוד', practice: 'שיעורי תרגול', exam: 'בחינות' },
    sortBy: 'מיון לפי',
    sort: {
      name: 'שם',
      high: 'ציון, מהגבוה',
      low: 'ציון, מהנמוך',
      independence: 'מדד עצמאות, מהנמוך',
      last: 'השיעור האחרון, מהגבוה',
    },
    classes: 'כיתות',
    student: 'תלמיד',
    score: 'ציון',
    independence: 'עצמאות',
    average: 'ממוצע',
    lessonsDone: 'שיעורים שהושלמו',
    ofOpen: 'מתוך הפתוחים',
    lessonNames: { learning: 'שיעור', practice: 'תרגול', exam: 'בחינה' },
    prev: 'שיעור קודם',
    next: 'שיעור הבא',
    minutes: "דק'",
    soFar: 'עד עכשיו',
    notStarted: 'לא התחיל',
    inProgress: 'באמצע',
    completed: 'הושלם',
    progress: 'התקדמות',
    exercisesDone: (done: number, total: number) => `${done} מתוך ${total} תרגילים`,
    classAverage: 'ממוצע הכיתה',
    started: 'התחילו',
    time: 'זמן',
    alone: 'לבד בניסיון ראשון',
    afterMistakes: 'לבד אחרי טעות',
    withHelp: 'עם רמז או הסבר',
    unsolved: 'לא נפתרו',
    unseen: 'עוד לא הגיע',
    sectionAlone: 'נכון ללא עזרה',
    sectionWithHelp: 'נכון אחרי עזרה או טעות',
    sectionWrong: 'הסתיים בטעות',
    sectionSkipped: 'דילג',
    totalSections: 'סה"כ סעיפים',
    question: 'שאלה',
    mistakes: 'טעויות',
    hints: 'רמזים',
    explanations: 'הסברים',
    pickCell: 'לחצו על משבצת של שיעור כדי לראות כל שאלה',
    notStartedLesson: 'עוד לא התחיל את השיעור',
    allLessons: 'כל השיעורים',
    close: 'סגירה',
    scoreNote: `המספר הקטן הוא הניקוד של השאלה: 100, פחות ${PENALTY.mistake} על כל טעות ו-${PENALTY.hint} על כל רמז, הסבר או בדיקה עצמית. ציון השיעור הוא ממוצע כל השאלות, ושאלה שעוד לא נענתה נחשבת 0`,
    legendCell: 'צבע המשבצת:',
    legendGood: '80 ומעלה',
    legendMid: '60 עד 79',
    legendBad: 'מתחת ל-60',
    legendPartial: 'באמצע: כמה תרגילים מתוך כמה (2/5)',
    unnamed: 'ללא שם',
    noLessons: {
      learning: 'לכיתה הזו עוד אין שיעורים שפורסמו.',
      practice: 'לכיתה הזו עוד אין שיעורי תרגול שפורסמו.',
      exam: 'לכיתה הזו עוד אין בחינות שפורסמו.',
    },
    noActivity: 'אף תלמיד בכיתה עוד לא התחיל שיעור.',
    allHidden:
      'כל השיעורים שתלמידים התחילו מוסתרים מהכיתה. אפשר להציג אותם בתצוגת השיעורים כדי לראות כאן את ההתקדמות.',
  },
} as const

/** One tab's copy: its lessons are called by their type ("Exam 2") and so is its empty state. */
function copyFor(locale: Locale, type: LessonType) {
  const { lessonNames, noLessons, ...copy } = COPY[locale]
  return { ...copy, lesson: lessonNames[type], noLessons: noLessons[type] }
}

type Copy = ReturnType<typeof copyFor>

interface Tip {
  student: ClassStudent
  lessonIndex: number
  left: number
  top: number
}

const Chevron = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M15 6l-6 6 6 6" />
  </svg>
)

/** The cell's corner badge: ✓ once completed, otherwise exercises done out of the lesson's. */
function badgeOf(x: LessonStat, copy: Copy) {
  if (x.completed) return '✓'
  return x.exercises ? `${x.exercises.done}/${x.exercises.total}` : copy.inProgress
}

/** The badge in words, for the tooltip and screen readers. */
function progressText(x: LessonStat, copy: Copy) {
  if (x.completed) return copy.completed
  return x.exercises ? copy.exercisesDone(x.exercises.done, x.exercises.total) : copy.inProgress
}

export function ClassDashboard({
  classes,
  demo,
  locale,
  progress,
}: {
  classes: TeacherClass[]
  demo: boolean
  locale: Locale
  progress: ClassProgressResponse
}) {
  // Both views show one tab of the course page at a time, opening on learning lessons like Web.
  const [type, setType] = useState<LessonType>('learning')
  const copy = copyFor(locale, type)
  const tabLessons = useMemo(() => lessonsOfType(progress.lessons, type), [progress.lessons, type])
  const lessonIds = useMemo(() => tabLessons.map((l) => l.id), [tabLessons])
  // Shared by both views: LessonsView unmounts on a view switch, and the table must
  // follow the teacher's latest toggles, not the hidden ids the page loaded with.
  const visibility = useLessonVisibility(progress.class.id, lessonIds, progress.hiddenLessonIds)
  const { isShown } = visibility
  // Every lesson of the tab students of this class can see, started or not.
  const openIds = useMemo(() => lessonIds.filter(isShown), [lessonIds, isShown])
  // Lessons nobody in the class has opened, and lessons the class hides, stay out of the table.
  const lessons = useMemo(
    () => activeLessons(tabLessons, progress, isShown),
    [tabLessons, progress, isShown],
  )
  const students = useMemo(
    () => progress.students.map((s) => (s.name ? s : { ...s, name: copy.unnamed })),
    [progress.students, copy.unnamed],
  )
  const lastStart = Math.max(0, lessons.length - WINDOW)

  const [view, setView] = useState<View>('progress')
  const [sort, setSort] = useState<SortKey>('name')
  const [offset, setOffset] = useState(lastStart)
  // By lesson id, so hiding a lesson doesn't move the selection onto its neighbour.
  const [selected, setSelected] = useState<{ studentId: string; lessonId: string | null }>()
  const [tip, setTip] = useState<Tip>()
  // Hiding lessons can shorten the table below the page the teacher was on.
  const start = Math.min(offset, lastStart)

  useEffect(() => {
    const hideTip = () => setTip(undefined)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      hideTip()
      setSelected(undefined)
    }
    window.addEventListener('scroll', hideTip, true)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('scroll', hideTip, true)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const shown = lessons.slice(start, start + WINDOW).map((_, i) => start + i)
  const lastShown = shown[shown.length - 1]

  // stats[studentId][lessonIndex]
  const stats = useMemo(
    () =>
      new Map(
        students.map((s) => [
          s.id,
          lessons.map((l) => lessonStat(s.lessons[l.id], l.exerciseCount)),
        ]),
      ),
    [students, lessons],
  )
  // Averages cover every lesson in the table, not just the ones paged into view.
  const avgOf = (s: ClassStudent) => meanOf(stats.get(s.id)!, 'score')
  const indOf = (s: ClassStudent) => meanOf(stats.get(s.id)!, 'independence')
  const doneOf = (s: ClassStudent) => completedCount(s, openIds)
  // Older Web sends no exercise counts; the legend then keeps the plain "in progress" text.
  const hasExercises = lessons.some((l) => l.exerciseCount)

  const sorted = [...students].sort((a, b) => {
    const last = (s: ClassStudent) => stats.get(s.id)![lastShown]?.score
    switch (sort) {
      case 'high':
        return (avgOf(b) ?? -1) - (avgOf(a) ?? -1)
      case 'low':
        return (avgOf(a) ?? 999) - (avgOf(b) ?? 999)
      case 'independence':
        return (indOf(a) ?? 999) - (indOf(b) ?? 999)
      case 'last':
        return (last(b) ?? -1) - (last(a) ?? -1)
      default:
        return a.name.localeCompare(b.name, locale)
    }
  })

  const selectedStudent = students.find((s) => s.id === selected?.studentId)
  const selectedIndex = lessons.findIndex((l) => l.id === selected?.lessonId)

  function showTip(student: ClassStudent, lessonIndex: number, el: HTMLElement) {
    const rect = el.getBoundingClientRect()
    const half = 123
    setTip({
      student,
      lessonIndex,
      left: Math.max(half, Math.min(rect.left + rect.width / 2, window.innerWidth - half)),
      top: rect.bottom + 8,
    })
  }

  const top = (
    <>
      <header className="cd-header">
        <h1>{progress.class.name}</h1>
        <p>
          {copy.title}
          {demo ? <span className="cd-demo">{copy.demo}</span> : null}
        </p>
      </header>

      <div className="cd-bar">
        <div aria-label={copy.view} className="cd-views" role="group">
          {(Object.keys(copy.views) as View[]).map((key) => (
            <button
              aria-pressed={view === key}
              className="cd-view"
              key={key}
              onClick={() => {
                setTip(undefined)
                setView(key)
              }}
              type="button"
            >
              {copy.views[key]}
            </button>
          ))}
        </div>
        {view === 'progress' ? (
          <label className="cd-sort">
            <span>{copy.sortBy}</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              {(Object.keys(copy.sort) as SortKey[]).map((key) => (
                <option key={key} value={key}>
                  {copy.sort[key]}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <nav className="cd-tabs" aria-label={copy.classes}>
          {classes.map((c) => (
            <a
              aria-current={c.id === progress.class.id ? 'page' : undefined}
              className="cd-tab"
              href={`?class=${encodeURIComponent(c.id)}`}
              key={c.id}
            >
              {c.name}
            </a>
          ))}
        </nav>
      </div>

      <div aria-label={copy.lessonType} className="cd-types" role="group">
        {LESSON_TYPES.map((key) => (
          <button
            aria-pressed={type === key}
            className="cd-type"
            key={key}
            onClick={() => {
              setTip(undefined)
              setType(key)
              // Each tab opens on its latest lessons, as the table does on load.
              setOffset(Infinity)
            }}
            type="button"
          >
            {copy.lessonTypes[key]}
          </button>
        ))}
      </div>
    </>
  )

  if (view === 'lessons') {
    return (
      <div className="cd-page">
        {top}
        <LessonsView
          lessons={tabLessons}
          locale={locale}
          progress={progress}
          type={type}
          visibility={visibility}
        />
      </div>
    )
  }

  if (lessons.length === 0) {
    return (
      <div className="cd-page">
        {top}
        <p className="cd-hint">
          {tabLessons.length === 0
            ? copy.noLessons
            : activeLessons(tabLessons, progress).length === 0
              ? copy.noActivity
              : copy.allHidden}
        </p>
      </div>
    )
  }

  return (
    <div className="cd-page">
      {top}

      <div className={selectedStudent ? 'cd-layout cd-layout--open' : 'cd-layout'}>
        <div className="cd-tablebox">
          {/* Fixed layout: lesson columns share the width equally, so paging to a lesson
              with a longer title never moves the arrow buttons. */}
          <table className="cd-table">
            <colgroup>
              <col className="cd-col-student" />
              <col className="cd-col-avg" />
              <col className="cd-col-avg" />
              <col className="cd-col-done" />
              {shown.map((j) => (
                <col key={lessons[j].id} />
              ))}
            </colgroup>
            <thead>
              <tr>
                <th scope="col">{copy.student}</th>
                <th scope="col">
                  <b>{copy.score}</b>
                  {copy.average}
                </th>
                <th scope="col">
                  <b>{copy.independence}</b>
                  {copy.average}
                </th>
                <th scope="col">
                  <b>{copy.lessonsDone}</b>
                  {copy.ofOpen}
                </th>
                {shown.map((j, idx) => (
                  <th scope="col" key={lessons[j].id}>
                    <div className="cd-lh">
                      {idx === 0 ? (
                        <button
                          aria-label={copy.prev}
                          className="cd-nav"
                          disabled={start === 0}
                          onClick={() => setOffset(Math.max(0, start - 1))}
                          title={copy.prev}
                          type="button"
                        >
                          <Chevron />
                        </button>
                      ) : null}
                      <span className="cd-lh-title" title={lessons[j].title}>
                        <b>
                          {copy.lesson} {lessons[j].number}
                        </b>
                        <span className="cd-lh-name">{lessons[j].title}</span>
                      </span>
                      {idx === shown.length - 1 ? (
                        <button
                          aria-label={copy.next}
                          className="cd-nav cd-nav--next"
                          disabled={start >= lastStart}
                          onClick={() => setOffset(Math.min(lastStart, start + 1))}
                          title={copy.next}
                          type="button"
                        >
                          <Chevron />
                        </button>
                      ) : null}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((s) => {
                const avg = avgOf(s)
                const ind = indOf(s)
                return (
                  <tr className={selected?.studentId === s.id ? 'cd-sel' : undefined} key={s.id}>
                    <td>
                      <button
                        className="cd-name"
                        onClick={() =>
                          setSelected(
                            selected?.studentId === s.id && selected.lessonId === null
                              ? undefined
                              : { studentId: s.id, lessonId: null },
                          )
                        }
                        type="button"
                      >
                        <span className="cd-avatar">{s.name[0]}</span>
                        <span className="cd-name-text">{s.name}</span>
                      </button>
                    </td>
                    <td>
                      <span className={avg === null ? 'cd-avg' : `cd-avg cd-ink--${band(avg)}`}>
                        {avg ?? '-'}
                      </span>
                    </td>
                    <td>
                      <span className="cd-avg cd-avg--ind">{ind === null ? '-' : `${ind}%`}</span>
                    </td>
                    <td>
                      <span className="cd-avg cd-avg--ind">
                        {doneOf(s)}/{openIds.length}
                      </span>
                    </td>
                    {shown.map((j) => {
                      const x = stats.get(s.id)![j]
                      const on =
                        selected?.studentId === s.id && selected.lessonId === lessons[j].id
                          ? ' cd-cell--on'
                          : ''
                      return (
                        <td key={lessons[j].id}>
                          <button
                            aria-label={
                              x
                                ? `${s.name}, ${copy.lesson} ${lessons[j].number}: ${progressText(x, copy)}, ${copy.score} ${x.score ?? '-'}, ${copy.independence} ${x.independence}%, ${x.minutes} ${copy.minutes}`
                                : `${s.name}, ${copy.lesson} ${lessons[j].number}: ${copy.notStarted}`
                            }
                            className={
                              x
                                ? `cd-cell${x.score === null ? '' : ` cd-cell--${band(x.score)}`}${x.completed ? ' cd-cell--done' : ' cd-cell--partial'}${on}`
                                : `cd-cell cd-cell--none${on}`
                            }
                            data-badge={x ? badgeOf(x, copy) : undefined}
                            onBlur={() => setTip(undefined)}
                            onClick={() => {
                              setTip(undefined)
                              setSelected({ studentId: s.id, lessonId: lessons[j].id })
                            }}
                            onFocus={(e) => showTip(s, j, e.currentTarget)}
                            onMouseEnter={(e) => showTip(s, j, e.currentTarget)}
                            onMouseLeave={() => setTip(undefined)}
                            type="button"
                          >
                            {x ? (
                              <>
                                <span className="cd-score">{x.score ?? '-'}</span>
                                <span className="cd-cap">
                                  {copy.independence} <b>{x.independence}%</b>
                                </span>
                                <span className="cd-cap">
                                  <b>{x.minutes}</b> {copy.minutes}
                                  {x.inProgress ? ` ${copy.soFar}` : ''}
                                </span>
                              </>
                            ) : (
                              copy.notStarted
                            )}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <ClassFooter
                avgOf={avgOf}
                copy={copy}
                doneOf={doneOf}
                indOf={indOf}
                open={openIds.length}
                shown={shown}
                stats={stats}
                students={students}
              />
            </tfoot>
          </table>
        </div>

        {selectedStudent ? (
          <StudentPanel
            copy={copy}
            lessonIndex={selectedIndex < 0 ? null : selectedIndex}
            lessons={lessons}
            onClose={() => setSelected(undefined)}
            progress={progress}
            stats={stats.get(selectedStudent.id)!}
            student={selectedStudent}
          />
        ) : null}
      </div>

      <div className="cd-legend">
        <span>{copy.legendCell}</span>
        <span>
          <i className="cd-swatch cd-swatch--good" />
          {copy.legendGood}
        </span>
        <span>
          <i className="cd-swatch cd-swatch--mid" />
          {copy.legendMid}
        </span>
        <span>
          <i className="cd-swatch cd-swatch--bad" />
          {copy.legendBad}
        </span>
        <span>
          <i className="cd-swatch cd-swatch--partial" />
          {hasExercises ? copy.legendPartial : copy.inProgress}
        </span>
        <span>
          <i aria-hidden="true" className="cd-swatch cd-swatch--done">
            ✓
          </i>
          {copy.completed}
        </span>
        <span>
          <i className="cd-swatch cd-swatch--none" />
          {copy.notStarted}
        </span>
      </div>

      {tip ? <CellTip copy={copy} lessons={lessons} stats={stats} tip={tip} /> : null}
    </div>
  )
}

function ClassFooter({
  avgOf,
  copy,
  doneOf,
  indOf,
  open,
  shown,
  stats,
  students,
}: {
  avgOf: (s: ClassStudent) => number | null
  copy: Copy
  doneOf: (s: ClassStudent) => number
  indOf: (s: ClassStudent) => number | null
  open: number
  shown: number[]
  stats: Map<string, (LessonStat | null)[]>
  students: ClassStudent[]
}) {
  const avgs = students.map(avgOf).filter((v) => v !== null)
  const inds = students.map(indOf).filter((v) => v !== null)
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
  const mean = (values: number[]) => (values.length ? Math.round(sum(values) / values.length) : 0)
  const classAvg = mean(avgs)
  // One decimal: with a handful of lessons, rounding to whole lessons hides most differences.
  const dones = students.map(doneOf)
  const meanDone = dones.length ? Math.round((sum(dones) / dones.length) * 10) / 10 : 0

  return (
    <tr>
      <td>
        <span className="cd-foot-label">{copy.classAverage}</span>
        <small>{copy.allLessons}</small>
      </td>
      <td>
        <b className={`cd-ink--${band(classAvg)}`}>{classAvg}</b>
      </td>
      <td>
        <b>{mean(inds)}%</b>
      </td>
      <td>
        <b>
          {meanDone}/{open}
        </b>
      </td>
      {shown.map((j) => {
        const column = students.map((s) => stats.get(s.id)![j])
        const score = meanOf(column, 'score') ?? 0
        return (
          <td key={j}>
            <b className={`cd-ink--${band(score)}`}>{score}</b>
            <span>
              {copy.independence} {meanOf(column, 'independence') ?? 0}% ·{' '}
              {meanOf(column, 'minutes') ?? 0} {copy.minutes}
            </span>
            <span>
              {column.filter(Boolean).length}/{students.length} {copy.started}
            </span>
          </td>
        )
      })}
    </tr>
  )
}

function CellTip({
  copy,
  lessons,
  stats,
  tip,
}: {
  copy: Copy
  lessons: NumberedLesson[]
  stats: Map<string, (LessonStat | null)[]>
  tip: Tip
}) {
  const x = stats.get(tip.student.id)![tip.lessonIndex]
  const row = (label: string, value: string | number, swatch?: string) => (
    <div className="cd-tip-row">
      <span>
        {swatch ? <i className={`cd-q-swatch cd-q-swatch--${swatch}`} /> : null}
        {label}
      </span>
      <b>{value}</b>
    </div>
  )

  return (
    <div className="cd-tip" role="tooltip" style={{ left: tip.left, top: tip.top }}>
      <strong>
        {tip.student.name} · {copy.lesson} {lessons[tip.lessonIndex].number}
      </strong>
      {x ? (
        <>
          {lessons[tip.lessonIndex]?.title ? (
            <div className="cd-tip-sub">{lessons[tip.lessonIndex].title}</div>
          ) : null}
          {row(copy.progress, x.completed ? `✓ ${copy.completed}` : progressText(x, copy))}
          {row(copy.score, x.score ?? '-')}
          {row(copy.independence, `${x.independence}%`)}
          {row(copy.time, `${x.minutes} ${copy.minutes}`)}
          {row(copy.sectionAlone, x.sections.alone, 'alone')}
          {row(copy.sectionWithHelp, x.sections['with-help'], 'withHelp')}
          {row(copy.sectionWrong, x.sections.wrong, 'unsolved')}
          {row(x.inProgress ? copy.unseen : copy.sectionSkipped, x.sections.skipped, 'unseen')}
          <div className="cd-tip-total">{row(copy.totalSections, x.sections.total)}</div>
        </>
      ) : (
        copy.notStartedLesson
      )}
    </div>
  )
}

function StudentPanel({
  copy,
  lessonIndex,
  lessons,
  onClose,
  progress,
  stats,
  student,
}: {
  copy: Copy
  lessonIndex: number | null
  lessons: NumberedLesson[]
  onClose: () => void
  progress: ClassProgressResponse
  stats: (LessonStat | null)[]
  student: ClassStudent
}) {
  const avg = meanOf(stats, 'score')
  const ind = meanOf(stats, 'independence')
  const lesson = lessonIndex === null ? null : lessons[lessonIndex]
  const x = lessonIndex === null ? null : stats[lessonIndex]
  const questions = lesson ? (student.lessons[lesson.id]?.questions ?? []) : []
  const kindLabel = {
    alone: copy.alone,
    afterMistakes: copy.afterMistakes,
    withHelp: copy.withHelp,
    unsolved: copy.unsolved,
    unseen: copy.unseen,
  }

  return (
    <aside className="cd-panel">
      <div className="cd-panel-head">
        <div>
          <span className="cd-avatar cd-avatar--lg">{student.name[0]}</span>
          <div>
            <h2>{student.name}</h2>
            <p>
              {progress.class.name} · {copy.score} {avg ?? '-'} · {copy.independence}{' '}
              {ind === null ? '-' : `${ind}%`}
            </p>
          </div>
        </div>
        <button aria-label={copy.close} className="cd-close" onClick={onClose} type="button">
          ×
        </button>
      </div>

      {lesson ? (
        <div className="cd-box">
          <h3>
            {copy.lesson} {lesson.number}: {lesson.title}
            {x && x.score !== null ? (
              <span className={`cd-big cd-ink--${band(x.score)}`}>{x.score}</span>
            ) : null}
          </h3>
          {x ? (
            <>
              <p className="cd-hint">
                {copy.independence} {x.independence}% · {x.minutes} {copy.minutes}
              </p>
              <div className="cd-questions">
                {questions.map((q, i) => {
                  const kind = questionKind(q)
                  return (
                    <div
                      className={`cd-q cd-q--${kind}`}
                      key={q.id}
                      title={`${copy.question} ${i + 1}: ${kindLabel[kind]}${
                        kind === 'unseen'
                          ? ''
                          : ` · ${q.mistakes} ${copy.mistakes} · ${q.hints} ${copy.hints} · ${q.explanations} ${copy.explanations}`
                      }`}
                    >
                      {i + 1}
                      <small>{kind === 'unseen' ? '' : questionScore(q)}</small>
                    </div>
                  )
                })}
              </div>
              <p className="cd-hint">{copy.scoreNote}</p>
            </>
          ) : (
            <p className="cd-hint">{copy.notStartedLesson}</p>
          )}
        </div>
      ) : (
        <p className="cd-hint">{copy.pickCell}</p>
      )}

      <div className="cd-box">
        <h3>{copy.allLessons}</h3>
        <div className="cd-rows">
          {stats.map((s, j) => (
            <div className="cd-row" key={lessons[j].id}>
              <span>
                {copy.lesson} {lessons[j].number}
              </span>
              <span className="cd-track">
                {s && s.score !== null ? (
                  <i className={`cd-fill--${band(s.score)}`} style={{ width: `${s.score}%` }} />
                ) : null}
              </span>
              <b>{s?.score ?? '-'}</b>
            </div>
          ))}
        </div>
      </div>
    </aside>
  )
}
