import { z } from 'zod';

/**
 * Lessons are watch-and-tap stops before the levels of a new topic, like the World 0 stories
 * but with real Git: Hedi explains a step, and when a step has a command, the learner taps Run
 * and the real engine runs it, so the graph, the files and the terminal change exactly as they
 * would in a level. Nothing is typed. Short questions check the idea before the learner moves on.
 */

/** A one-question check. Every answer shows a reply; only `answer` lets the learner go on. */
const questionSchema = z.object({
  prompt: z.string().min(1),
  options: z.array(z.string().min(1)).min(2).max(4),
  /** Index of the right option. */
  answer: z.number().int().min(0),
  /** Said after a wrong pick, as a nudge. */
  wrong: z.string().min(1),
  /** Said after the right pick. */
  right: z.string().min(1),
});

const stepSchema = z.object({
  /** Hedi's line for this step. */
  say: z.string().min(1),
  /**
   * A command the learner runs by tapping, exactly as a terminal would run it. It must succeed,
   * or stop on a conflict (a merge, cherry-pick, revert, rebase or stash pop), which a lesson
   * may want to show.
   */
  run: z.string().min(1).optional(),
  /** The command is meant to fail, to show a real error message (like `git status` before `git init`). */
  fails: z.boolean().optional(),
  question: questionSchema.optional(),
});

const questionTextSchema = z.object({
  prompt: z.string().min(1),
  options: z.array(z.string().min(1)),
  wrong: z.string().min(1),
  right: z.string().min(1),
});

const lessonTranslationSchema = z.object({
  title: z.string().min(1),
  goal: z.string().min(1),
  /** The steps' texts, in the same order. Commands stay as they are. */
  steps: z.array(z.object({ say: z.string().min(1), question: questionTextSchema.optional() })),
  outro: z.string().min(1),
});

export const lessonSchema = z
  .object({
    /** "1.a" means world 1, lesson a. Letters keep lessons apart from numbered levels. */
    id: z.string().regex(/^[1-9]\.[a-z]$/),
    world: z.number().int().min(1).max(6),
    /** The level this lesson leads into: it comes right before it on the road. */
    before: z.string().regex(/^\d+\.\d+$/),
    title: z.string().min(1),
    /** One sentence for the map: what this lesson explains. */
    goal: z.string().min(1),
    start: z.object({
      files: z.record(z.string(), z.string()).default({}),
      /** Commands run before the lesson starts, out of sight, to build the starting repository. */
      setup: z.array(z.string()).default([]),
    }),
    steps: z.array(stepSchema).min(1),
    /** Hedi's last line, on the "done" card. */
    outro: z.string().min(1),
    translations: z.record(z.string(), lessonTranslationSchema).default({}),
  })
  .superRefine((lesson, ctx) => {
    const issue = (message: string, path: (string | number)[]) =>
      ctx.addIssue({ code: 'custom', message, path });
    if (!lesson.id.startsWith(`${lesson.world}.`)) issue('id must start with the world', ['id']);
    lesson.steps.forEach((step, i) => {
      if (step.fails && !step.run) issue('only a command can fail', ['steps', i, 'fails']);
      if (step.question && step.question.answer >= step.question.options.length) {
        issue('answer is not one of the options', ['steps', i, 'question', 'answer']);
      }
    });
    for (const [lang, t] of Object.entries(lesson.translations)) {
      const path = ['translations', lang];
      if (t.steps.length !== lesson.steps.length) {
        issue('needs one entry per step', [...path, 'steps']);
      }
      t.steps.forEach((step, i) => {
        const question = lesson.steps[i]?.question;
        if (Boolean(step.question) !== Boolean(question)) {
          issue('question must match the step', [...path, 'steps', i, 'question']);
        } else if (question && step.question?.options.length !== question.options.length) {
          issue('needs the same options', [...path, 'steps', i, 'question', 'options']);
        }
      });
    }
  });

export type Lesson = z.infer<typeof lessonSchema>;
export type LessonStep = Lesson['steps'][number];

/** The lesson with its texts in `locale`, or unchanged when there is no translation. */
export function localizeLesson(lesson: Lesson, locale: string): Lesson {
  const t = lesson.translations[locale];
  if (!t) return lesson;
  return {
    ...lesson,
    title: t.title,
    goal: t.goal,
    outro: t.outro,
    steps: lesson.steps.map((step, i) => {
      const text = t.steps[i];
      if (!text) return step;
      return {
        ...step,
        say: text.say,
        question:
          step.question && text.question
            ? { ...step.question, ...text.question, answer: step.question.answer }
            : step.question,
      };
    }),
  };
}
