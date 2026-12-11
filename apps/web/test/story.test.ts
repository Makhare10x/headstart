import { type Story, stories } from '@headstart/levels';
import { describe, expect, it } from 'vitest';
import {
  canDo,
  initialStory,
  type StoryAction,
  type StoryState,
  stepDone,
  storyReducer,
} from '@/lib/story';

const byId = (id: string) => stories.find((s) => s.id === id) as Story;

/** Does what each step asks, the way a learner would, until the story is finished. */
function playThrough(story: Story): StoryState {
  let state = initialStory(story);
  const act = (action: StoryAction) => {
    state = storyReducer(story, state, action);
  };
  for (let guard = 0; guard < 100 && !state.finished; guard++) {
    const step = story.steps[state.step]!;
    if (step.question && state.picked !== step.question.answer) {
      act({ type: 'answer', option: step.question.answer });
      continue;
    }
    if (stepDone(story, state)) {
      act({ type: 'next' });
      continue;
    }
    const can = canDo(story, state);
    if (can.saveCopy) act({ type: 'save-copy' });
    else if (can.edit) act({ type: 'edit' });
    else if (can.snapshot) act({ type: 'snapshot' });
    else if (step.action === 'travel-first') act({ type: 'travel', to: 0 });
    else if (step.action === 'travel-last') act({ type: 'travel', to: state.snapshots - 1 });
    else throw new Error(`stuck on step ${state.step} of ${story.id}`);
  }
  return state;
}

describe('story state', () => {
  it.each(stories.map((s) => [s.id, s] as const))(
    'story %s can be played to the end',
    (_id, story) => {
      expect(playThrough(story).finished).toBe(true);
    },
  );

  it('saves copies only on the step that asks for it', () => {
    const story = byId('0.1');
    let state = initialStory(story);
    state = storyReducer(story, state, { type: 'save-copy' });
    expect(state.copies).toBe(1);
    state = storyReducer(story, state, { type: 'next' });
    for (let i = 1; i < story.labels.length; i++) {
      state = storyReducer(story, state, { type: 'save-copy' });
    }
    expect(state.copies).toBe(story.labels.length);
    // The step was done, so the story moved on by itself.
    expect(state.step).toBe(2);
  });

  it('needs the right answer before going on, and keeps it once given', () => {
    const story = byId('0.1');
    let state = { ...initialStory(story), step: 2, copies: story.labels.length };
    const answer = story.steps[2]!.question!.answer;
    const wrong = (answer + 1) % story.steps[2]!.question!.options.length;
    state = storyReducer(story, state, { type: 'answer', option: wrong });
    expect(state.picked).toBe(wrong);
    expect(storyReducer(story, state, { type: 'next' }).step).toBe(2);
    state = storyReducer(story, state, { type: 'answer', option: answer });
    state = storyReducer(story, state, { type: 'answer', option: wrong });
    expect(state.picked).toBe(answer);
    expect(storyReducer(story, state, { type: 'next' }).step).toBe(3);
  });

  it('takes a snapshot only when the file has changed', () => {
    const story = byId('0.2');
    let state = storyReducer(story, initialStory(story), { type: 'snapshot' });
    expect(state).toMatchObject({ snapshots: 1, head: 0, step: 1 });
    expect(canDo(story, state).snapshot).toBe(false);
    state = storyReducer(story, state, { type: 'edit' });
    expect(state).toMatchObject({ version: 1, step: 2 });
    state = storyReducer(story, state, { type: 'snapshot' });
    expect(state).toMatchObject({ snapshots: 2, head: 1, step: 3 });
  });

  it('moves HEAD without losing snapshots when travelling', () => {
    const story = byId('0.3');
    let state = storyReducer(story, initialStory(story), { type: 'travel', to: 0 });
    expect(state.head).toBe(2);
    state = storyReducer(story, state, { type: 'next' });
    state = storyReducer(story, state, { type: 'travel', to: 0 });
    expect(state).toMatchObject({ head: 0, version: 0, snapshots: 3, step: 2 });
  });
});
