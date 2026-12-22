import { lessons } from '@headstart/levels';
import { describe, expect, it } from 'vitest';
import {
  initialLesson,
  type LessonState,
  lessonReducer,
  pendingCommand,
  questionOpen,
  stepDone,
} from '../lib/lesson';
import { isUnlocked, recordResult } from '../lib/progress';

const lesson = lessons.find((l) => l.id === '1.b')!;
const play = (actions: Parameters<typeof lessonReducer>[2][]) =>
  actions.reduce<LessonState>((s, a) => lessonReducer(lesson, s, a), initialLesson());

describe('lesson rules', () => {
  it('waits for the step command before going on', () => {
    const start = initialLesson();
    expect(pendingCommand(lesson, start)).toBe('git status');
    expect(stepDone(lesson, start)).toBe(false);
    expect(lessonReducer(lesson, start, { type: 'next' })).toEqual(start);
    const ran = lessonReducer(lesson, start, { type: 'run' });
    expect(pendingCommand(lesson, ran)).toBeNull();
    expect(stepDone(lesson, ran)).toBe(true);
    expect(lessonReducer(lesson, ran, { type: 'next' }).step).toBe(1);
  });

  it('runs a command only once per step', () => {
    const ran = play([{ type: 'run' }]);
    expect(lessonReducer(lesson, ran, { type: 'run' })).toBe(ran);
  });

  it('needs the right answer to a question', () => {
    // Steps 0 to 2 run commands; step 3 asks a question.
    const atQuestion = play([
      { type: 'run' },
      { type: 'next' },
      { type: 'run' },
      { type: 'next' },
      { type: 'run' },
      { type: 'next' },
    ]);
    expect(atQuestion.step).toBe(3);
    expect(questionOpen(lesson, atQuestion)).toBe(true);
    const wrong = lessonReducer(lesson, atQuestion, { type: 'answer', option: 2 });
    expect(stepDone(lesson, wrong)).toBe(false);
    const right = lessonReducer(lesson, wrong, { type: 'answer', option: 0 });
    expect(stepDone(lesson, right)).toBe(true);
  });

  it('can be played to the end with the commands and right answers', () => {
    for (const l of lessons) {
      let state = initialLesson();
      for (const step of l.steps) {
        if (step.run) state = lessonReducer(l, state, { type: 'run' });
        if (step.question) {
          state = lessonReducer(l, state, { type: 'answer', option: step.question.answer });
        }
        state = lessonReducer(l, state, { type: 'next' });
      }
      expect(state.finished, l.id).toBe(true);
    }
  });
});

describe('a stop added before finished levels', () => {
  it('is open when a later stop is already done', () => {
    const ids = ['1.a', '1.1', '1.b', '1.2', '1.3'];
    const progress = recordResult(
      recordResult({ levels: {} }, '1.1', { stars: 3, best: 1 }),
      '1.2',
      { stars: 3, best: 2 },
    );
    expect(isUnlocked(progress, ids, '1.b')).toBe(true);
    expect(isUnlocked(progress, ids, '1.3')).toBe(true);
    expect(isUnlocked({ levels: {} }, ids, '1.b')).toBe(false);
  });
});
