import type { Story } from '@headstart/levels';

/**
 * Where the learner is in a World 0 story. Plain data and pure functions, so the rules are
 * tested without React. A button only works on the step that asks for it, so a learner can't
 * finish a step early by tapping ahead.
 */
export interface StoryState {
  step: number;
  /** Files in the folder (`copies` scene): the original plus the copies saved so far. */
  copies: number;
  /** Which entry of `versions` the file shows now (`snapshots` scene). */
  version: number;
  /** Snapshots saved so far; snapshot i holds version i. */
  snapshots: number;
  /** The snapshot Hedi (HEAD) stands on, or -1 before the first one. */
  head: number;
  /** The option picked for the current step's question. */
  picked: number | null;
  finished: boolean;
}

export type StoryAction =
  | { type: 'next' }
  | { type: 'save-copy' }
  | { type: 'edit' }
  | { type: 'snapshot' }
  | { type: 'travel'; to: number }
  | { type: 'answer'; option: number };

export function initialStory(story: Story): StoryState {
  const travel = story.scene === 'travel';
  const last = story.versions.length - 1;
  return {
    step: 0,
    copies: 1,
    version: travel ? last : 0,
    snapshots: travel ? story.labels.length : 0,
    head: travel ? last : -1,
    picked: null,
    finished: false,
  };
}

/** The file has changes no snapshot holds yet. */
export const hasChanges = (state: StoryState): boolean => state.version >= state.snapshots;

/** Whether the current step's task is done, so the learner may go on. */
export function stepDone(story: Story, state: StoryState): boolean {
  const step = story.steps[state.step];
  if (!step) return true;
  const question = step.question ? state.picked === step.question.answer : true;
  switch (step.action) {
    case 'next':
      return question;
    case 'save-copies':
      return state.copies === story.labels.length;
    case 'edit':
      return hasChanges(state) && state.snapshots > 0;
    case 'snapshot':
      return !hasChanges(state);
    case 'travel-first':
      return state.head === 0;
    case 'travel-last':
      return state.head === story.labels.length - 1;
  }
}

/** Which buttons in the scene work right now. */
export function canDo(story: Story, state: StoryState) {
  const action = story.steps[state.step]?.action;
  const travel = action === 'travel-first' || action === 'travel-last';
  return {
    saveCopy: action === 'save-copies' && state.copies < story.labels.length,
    edit: action === 'edit' && !hasChanges(state) && state.version < story.versions.length - 1,
    snapshot: action === 'snapshot' && hasChanges(state),
    travel: travel && !stepDone(story, state),
  };
}

/** Tasks (not Next presses or questions) move on by themselves once done. */
const autoAdvances = (story: Story, state: StoryState) => {
  const step = story.steps[state.step];
  return step !== undefined && step.action !== 'next' && !step.question;
};

function advance(story: Story, state: StoryState): StoryState {
  if (state.step >= story.steps.length - 1) return { ...state, finished: true };
  return { ...state, step: state.step + 1, picked: null };
}

export function storyReducer(story: Story, state: StoryState, action: StoryAction): StoryState {
  if (state.finished) return state;
  const can = canDo(story, state);
  let next = state;
  switch (action.type) {
    case 'next':
      return stepDone(story, state) ? advance(story, state) : state;
    case 'answer': {
      const question = story.steps[state.step]?.question;
      if (!question || state.picked === question.answer) return state;
      if (action.option < 0 || action.option >= question.options.length) return state;
      return { ...state, picked: action.option };
    }
    case 'save-copy':
      if (can.saveCopy) next = { ...state, copies: state.copies + 1 };
      break;
    case 'edit':
      if (can.edit) next = { ...state, version: state.version + 1 };
      break;
    case 'snapshot':
      if (can.snapshot) next = { ...state, snapshots: state.snapshots + 1, head: state.snapshots };
      break;
    case 'travel':
      if (can.travel && action.to >= 0 && action.to < state.snapshots) {
        next = { ...state, head: action.to, version: action.to };
      }
      break;
  }
  if (next !== state && autoAdvances(story, next) && stepDone(story, next)) {
    return advance(story, next);
  }
  return next;
}
