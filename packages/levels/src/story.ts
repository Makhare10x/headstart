import { z } from 'zod';

/**
 * World 0 stops are stories, not terminal levels: Hedi talks the learner through a small picture
 * they tap (no typing), so they see why Git exists before they meet a command. The picture is
 * one of a few fixed scenes drawn by the web app; the files here hold only its words and data.
 *
 * - `copies`: one file is saved again and again under new names. `labels[0]` is the file's
 *   name and each later label is a copy's name; `versions[i]` is the text of `labels[i]`.
 * - `snapshots`: one file, saved as snapshots. `versions[0]` is the text at the start and each
 *   `edit` step shows the next version; each `snapshot` step saves the file as it is now,
 *   with the next message from `labels`.
 * - `travel`: the snapshots already exist (`labels[i]` saved `versions[i]`) and Hedi stands on
 *   the newest. The learner taps snapshots to move Hedi and sees the file change.
 */
export const storyScenes = ['copies', 'snapshots', 'travel'] as const;
export type StoryScene = (typeof storyScenes)[number];

/**
 * What the learner does to finish a step:
 * - `next`: press Next.
 * - `save-copies`: tap "Save a copy" until every copy in `labels` exists (`copies`).
 * - `edit`: tap to change the file to its next version (`snapshots`).
 * - `snapshot`: tap to save a snapshot (`snapshots`).
 * - `travel-first` / `travel-last`: tap the oldest or the newest snapshot (`travel`).
 */
export const storyActions = [
  'next',
  'save-copies',
  'edit',
  'snapshot',
  'travel-first',
  'travel-last',
] as const;
export type StoryAction = (typeof storyActions)[number];

/** A one-question check. Every answer shows `explain`; only `answer` lets the learner go on. */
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
  action: z.enum(storyActions).default('next'),
  question: questionSchema.optional(),
});

const questionTextSchema = z.object({
  prompt: z.string().min(1),
  options: z.array(z.string().min(1)),
  wrong: z.string().min(1),
  right: z.string().min(1),
});

const storyTranslationSchema = z.object({
  title: z.string().min(1),
  goal: z.string().min(1),
  /** The steps' texts, in the same order. */
  steps: z.array(z.object({ say: z.string().min(1), question: questionTextSchema.optional() })),
  /** File texts and labels may be translated too (snapshot messages); file names usually are not. */
  versions: z.array(z.string()).optional(),
  labels: z.array(z.string().min(1)).optional(),
  outro: z.string().min(1),
});

export const storySchema = z
  .object({
    /** "0.2" means world 0, stop 2. */
    id: z.string().regex(/^0\.\d+$/),
    world: z.literal(0),
    title: z.string().min(1),
    /** One sentence for the map: what this stop shows. */
    goal: z.string().min(1),
    scene: z.enum(storyScenes),
    /** The file the scene shows. */
    file: z.string().min(1),
    versions: z.array(z.string()).min(1),
    labels: z.array(z.string().min(1)).min(1),
    steps: z.array(stepSchema).min(1),
    /** Hedi's last line, on the "done" card. */
    outro: z.string().min(1),
    translations: z.record(z.string(), storyTranslationSchema).default({}),
  })
  .superRefine((story, ctx) => {
    const issue = (message: string, path: (string | number)[]) =>
      ctx.addIssue({ code: 'custom', message, path });
    story.steps.forEach((step, i) => {
      if (step.question && step.question.answer >= step.question.options.length) {
        issue('answer is not one of the options', ['steps', i, 'question', 'answer']);
      }
    });
    for (const [lang, t] of Object.entries(story.translations)) {
      const path = ['translations', lang];
      if (t.steps.length !== story.steps.length)
        issue('needs one entry per step', [...path, 'steps']);
      t.steps.forEach((step, i) => {
        const question = story.steps[i]?.question;
        if (Boolean(step.question) !== Boolean(question)) {
          issue('question must match the step', [...path, 'steps', i, 'question']);
        } else if (question && step.question?.options.length !== question.options.length) {
          issue('needs the same options', [...path, 'steps', i, 'question', 'options']);
        }
      });
      if (t.versions && t.versions.length !== story.versions.length) {
        issue('needs one entry per version', [...path, 'versions']);
      }
      if (t.labels && t.labels.length !== story.labels.length) {
        issue('needs one entry per label', [...path, 'labels']);
      }
    }
  });

export type Story = z.infer<typeof storySchema>;
export type StoryStep = Story['steps'][number];

/** The story with its texts in `locale`, or unchanged when there is no translation. */
export function localizeStory(story: Story, locale: string): Story {
  const t = story.translations[locale];
  if (!t) return story;
  return {
    ...story,
    title: t.title,
    goal: t.goal,
    outro: t.outro,
    versions: t.versions ?? story.versions,
    labels: t.labels ?? story.labels,
    steps: story.steps.map((step, i) => {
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
