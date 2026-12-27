import { z } from 'zod'

// Mirrors A-Guy-Web's GET /api/teacher/classes and GET /api/teacher/classes/:id/progress.
// Web owns the data and the authorization; Teacher only computes scores for display.

export const teacherClassSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  studentCount: z.number().int().nonnegative(),
})

export const teacherClassesResponseSchema = z.object({
  classes: z.array(teacherClassSchema),
})

export const questionProgressSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['unseen', 'solved', 'unsolved']),
  mistakes: z.number().int().nonnegative(),
  hints: z.number().int().nonnegative(),
  explanations: z.number().int().nonnegative(),
  // The student compared their answer to the solution instead of having it checked.
  // Web leaves such a question's status as 'unseen'; older responses omit the flag.
  selfChecked: z.boolean().optional(),
})

// Same buckets as the student's lesson summary in A-Guy-Web.
export const sectionOutcomeSchema = z.enum(['alone', 'with-help', 'skipped', 'wrong'])

export const lessonProgressSchema = z.object({
  status: z.enum(['not_started', 'in_progress', 'completed']),
  minutes: z.number().nonnegative(),
  questions: z.array(questionProgressSchema),
  // Web's own classification of each lesson section. Older Web responses omit it.
  sections: z.array(z.object({ id: z.string().min(1), outcome: sectionOutcomeSchema })).optional(),
  // Exercises with no answer section left skipped. Older Web responses omit it.
  exercisesDone: z.number().int().nonnegative().optional(),
})

// The tabs of Web's course page. Each tab numbers its own lessons from 1, in course order.
export const LESSON_TYPES = ['learning', 'practice', 'exam'] as const
export const lessonTypeSchema = z.enum(LESSON_TYPES)

export const classChapterSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  // The number the student course page shows; skips chapters that hold no lessons.
  number: z.number().int().positive(),
})

export const classProgressResponseSchema = z.object({
  class: z.object({ id: z.string().min(1), name: z.string().min(1) }),
  // In course-page order: chapter order, then lesson order.
  lessons: z.array(
    z.object({
      id: z.string().min(1),
      title: z.string(),
      questionCount: z.number().int().nonnegative(),
      // Exercises with at least one section to answer. Older Web responses omit it.
      exerciseCount: z.number().int().nonnegative().optional(),
      chapterId: z.string().min(1).nullable().optional(),
      // Older Web responses omit it; like Web, an untyped lesson is a learning lesson.
      type: lessonTypeSchema.optional(),
    }),
  ),
  // Chapters holding `lessons`, in course order. Older Web responses omit it.
  chapters: z.array(classChapterSchema).optional(),
  students: z.array(
    z.object({
      id: z.string().min(1),
      // Web sends '' for users without a name.
      name: z.string(),
      // Lessons the student never opened may be omitted.
      lessons: z.record(z.string(), lessonProgressSchema),
    }),
  ),
  // Lessons the teacher hid from students, limited to ids in `lessons`. Older Web responses omit it.
  hiddenLessonIds: z.array(z.string().min(1)).optional(),
})

export type TeacherClass = z.infer<typeof teacherClassSchema>
export type TeacherClassesResponse = z.infer<typeof teacherClassesResponseSchema>
export type QuestionProgress = z.infer<typeof questionProgressSchema>
export type SectionOutcome = z.infer<typeof sectionOutcomeSchema>
export type LessonProgress = z.infer<typeof lessonProgressSchema>
export type ClassProgressResponse = z.infer<typeof classProgressResponseSchema>
export type ClassChapter = z.infer<typeof classChapterSchema>
export type LessonType = z.infer<typeof lessonTypeSchema>
export type ClassLesson = ClassProgressResponse['lessons'][number]
export type ClassStudent = ClassProgressResponse['students'][number]
