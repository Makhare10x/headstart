import type { Lesson } from '@headstart/levels';

/**
 * Where the learner is in a lesson. Plain data and pure functions, so the rules are tested
 * without React. The repository itself lives in a game store; this only tracks the steps.
 * A step's command runs once, by tapping, and only on the step that asks for it; a question
 * shows after its step's command has run.
 */
export interface LessonState {
  step: number;
  /** The current step's command has run. */
  ran: boolean;
  /** The option picked for the current step's question. */
  picked: number | null;
  finished: boolean;
}

export type LessonAction = { type: 'run' } | { type: 'answer'; option: number } | { type: 'next' };

export const initialLesson = (): LessonState => ({
  step: 0,
  ran: false,
  picked: null,
  finished: false,
});

/** The current step's command, while it still waits to be run. */
export function pendingCommand(lesson: Lesson, state: LessonState): string | null {
  const step = lesson.steps[state.step];
  return step?.run && !state.ran && !state.finished ? step.run : null;
}

/** Whether the current step's question can be answered now. */
export function questionOpen(lesson: Lesson, state: LessonState): boolean {
  const step = lesson.steps[state.step];
  return Boolean(step?.question) && (!step?.run || state.ran);
}

/** Whether the current step is done, so the learner may go on. */
export function stepDone(lesson: Lesson, state: LessonState): boolean {
  const step = lesson.steps[state.step];
  if (!step) return true;
  if (step.run && !state.ran) return false;
  return step.question ? state.picked === step.question.answer : true;
}

export function lessonReducer(
  lesson: Lesson,
  state: LessonState,
  action: LessonAction,
): LessonState {
  if (state.finished) return state;
  switch (action.type) {
    case 'run':
      return pendingCommand(lesson, state) ? { ...state, ran: true } : state;
    case 'answer':
      return questionOpen(lesson, state) ? { ...state, picked: action.option } : state;
    case 'next':
      if (!stepDone(lesson, state)) return state;
      if (state.step === lesson.steps.length - 1) return { ...state, finished: true };
      return { step: state.step + 1, ran: false, picked: null, finished: false };
  }
}
