import 'server-only'

import type {
  ClassProgressResponse,
  LessonProgress,
  LessonType,
  TeacherClassesResponse,
} from '../types/class-progress'

// Fake classes for showing the dashboard before Web ships the class endpoints.
// Enabled only by TEACHER_DEMO_DATA=1; the numbers come from a seeded RNG, like the design mockup.

// A plain title is a learning lesson.
const practice = (title: string) => ({ title, type: 'practice' as const })
const exam = (title: string) => ({ title, type: 'exam' as const })

const CLASSES = [
  {
    id: 'demo-10-3',
    name: "י'3 מתקדם",
    seed: 11,
    skill: 0.78,
    chapters: [
      { title: 'הזזות', lessons: ['הזזה אנכית', 'הזזה אופקית', practice('תרגול הזזות')] },
      { title: 'מתיחה ושיקוף', lessons: ['מתיחה וכיווץ', 'שיקוף'] },
      { title: 'סיכום', lessons: [practice('תרגול מסכם'), exam('בחינה על טרנספורמציות')] },
    ],
    names: [
      'דנה',
      'אורי',
      'נועם',
      'מאיה',
      'יואב',
      'שירה',
      'אלון',
      'עדי',
      'רון',
      'תמר',
      'איתי',
      'נוי',
      'עומר',
      'ליה',
      'גיא',
      'הילה',
      'יהונתן',
      'מיכל',
      'אריאל',
      'רוני',
      'עידו',
      'שקד',
      'אביב',
      'טל',
    ],
  },
  {
    id: 'demo-10-5',
    name: "י'5 מתקדם",
    seed: 47,
    skill: 0.84,
    chapters: [
      { title: 'הפרבולה', lessons: ['פרבולה בסיסית', 'סימטריה', 'קודקוד'] },
      { title: 'חקירת פרבולה', lessons: ['נקודות חיתוך', 'תחומי עלייה וירידה', 'תחומי חיוביות'] },
      // Empty, like a chapter whose lessons aren't published: it still takes a number.
      { title: 'שאלות מילוליות', lessons: [] },
      { title: 'אי-שוויונות', lessons: ['אי-שוויון ריבועי'] },
    ],
    names: [
      'ליאור',
      'אלה',
      'דור',
      'יעל',
      'בן',
      'ענבר',
      'אופק',
      'שני',
      'עמית',
      'נטע',
      'איל',
      'רז',
      'מעיין',
      'יובל',
      'הדר',
      'אגם',
      'ניר',
      'ספיר',
      'עידן',
      'רותם',
    ],
  },
  {
    id: 'demo-10-2',
    name: "י'2 רגיל",
    seed: 83,
    skill: 0.64,
    chapters: [
      { title: 'הישר', lessons: ['מערכת צירים', 'גרף של ישר', 'שיפוע', 'משוואת ישר'] },
      { title: 'ישרים במישור', lessons: ['ישרים מקבילים', 'ישרים מאונכים', exam('בחינה על הישר')] },
    ],
    names: [
      'אורי',
      'חן',
      'מאור',
      'נויה',
      'אליה',
      'שחר',
      'דניאל',
      'לירון',
      'איתמר',
      'עדן',
      'יונתן',
      'שירן',
      'רפאל',
      'אביטל',
      'תום',
      'אוראל',
      'הלל',
      'ליאם',
      'זיו',
      'אנאל',
      'מורן',
      'יאיר',
    ],
  },
]

const QUESTION_COUNTS = [10, 8, 12, 10, 9, 11, 10]
// Each exercise holds a run of consecutive questions.
const EXERCISE_COUNTS = [4, 3, 5, 4, 3, 4, 4]

export function isDemoDataEnabled(): boolean {
  return process.env.TEACHER_DEMO_DATA === '1'
}

export function demoClasses(): TeacherClassesResponse {
  return {
    classes: CLASSES.map((c) => ({ id: c.id, name: c.name, studentCount: c.names.length })),
  }
}

export function demoClassProgress(classId: string): ClassProgressResponse | null {
  const c = CLASSES.find((entry) => entry.id === classId)
  if (!c) return null

  let seed = c.seed
  const random = () => (seed = (seed * 9301 + 49297) % 233280) / 233280
  const last = QUESTION_COUNTS.length - 1
  const chapters = c.chapters.map((chapter, k) => ({
    id: `${c.id}-c${k + 1}`,
    title: chapter.title,
    number: k + 1,
    lessons: chapter.lessons,
  }))
  const lessons = chapters
    .flatMap((chapter) =>
      chapter.lessons.map((lesson) => ({
        ...(typeof lesson === 'string'
          ? { title: lesson, type: 'learning' as LessonType }
          : lesson),
        chapterId: chapter.id,
      })),
    )
    .map((lesson, j) => ({
      id: `${c.id}-l${j + 1}`,
      title: lesson.title,
      questionCount: QUESTION_COUNTS[j],
      exerciseCount: EXERCISE_COUNTS[j],
      chapterId: lesson.chapterId,
      type: lesson.type,
    }))

  const students = c.names.map((name, i) => {
    const ability = Math.max(0.2, Math.min(0.97, c.skill + (random() * 0.5 - 0.25)))
    const drift = random() * 0.16 - 0.08
    const idle = random() < 0.08
    const progress: Record<string, LessonProgress> = {}

    QUESTION_COUNTS.forEach((n, j) => {
      if (j === last && (idle || random() < 0.18)) return
      const partial = j === last && random() < 0.22
      const reach = partial ? Math.round(n * (0.3 + random() * 0.4)) : n
      const a = Math.max(0.15, Math.min(0.98, ability + (drift * (j - last / 2)) / 2))
      let minutes = (i * 7 + j * 13) % 6

      const questions = Array.from({ length: n }, (_, q) => {
        const id = `q${q + 1}`
        if (q >= reach)
          return { id, status: 'unseen' as const, mistakes: 0, hints: 0, explanations: 0 }
        const x = random()
        let mistakes = 0
        let hints = 0
        let explanations = 0
        let solved = true
        if (x < a * 0.7) mistakes = random() < 0.15 ? 1 : 0
        else if (x < a) mistakes = 1 + Math.floor(random() * 2)
        else if (x < a + (1 - a) * 0.65) {
          hints = 1 + Math.floor(random() * 2)
          mistakes = Math.floor(random() * 2)
          explanations = random() < 0.2 ? 1 : 0
        } else {
          solved = false
          mistakes = 1 + Math.floor(random() * 2)
          hints = random() < 0.5 ? 1 : 0
        }
        minutes += 1.6 + mistakes * 0.7 + (hints + explanations) * 1.1
        return {
          id,
          status: solved ? ('solved' as const) : ('unsolved' as const),
          mistakes,
          hints,
          explanations,
        }
      })

      // An exercise is done once the student reached all of its questions.
      const exercises = EXERCISE_COUNTS[j]
      const exercisesDone = Array.from({ length: exercises }).filter(
        (_, e) => Math.ceil(((e + 1) * n) / exercises) <= reach,
      ).length

      progress[lessons[j].id] = {
        status: exercisesDone === exercises ? 'completed' : 'in_progress',
        minutes: Math.round(minutes),
        questions,
        exercisesDone,
      }
    })

    return { id: `${c.id}-s${i + 1}`, name, lessons: progress }
  })

  return {
    class: { id: c.id, name: c.name },
    lessons,
    // Like Web, only chapters that hold lessons, keeping their course-wide number.
    chapters: chapters
      .filter((chapter) => chapter.lessons.length > 0)
      .map(({ id, title, number }) => ({ id, title, number })),
    students,
  }
}
