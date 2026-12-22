import { createRepoState, execute, type RepoState } from '@headstart/engine';
import { describe, expect, it } from 'vitest';
import { lessonSchema, lessons, levels, localizeLesson, stopIds, stopKind } from '../src/index';

/** A lesson command worked: it exited 0, or it stopped on a conflict that waits for the learner. */
const worked = (exitCode: number, state: RepoState) =>
  exitCode === 0 || state.git?.merge !== undefined;

describe('lessons on the road', () => {
  it('have unique ids, each right before the level it leads into', () => {
    const ids = lessons.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const lesson of lessons) {
      const level = levels.find((l) => l.id === lesson.before);
      expect(level, `${lesson.id} leads into a missing level`).toBeDefined();
      expect(level!.world, lesson.id).toBe(lesson.world);
      const at = stopIds.indexOf(lesson.id);
      const following = stopIds.slice(at + 1).find((id) => stopKind(id) !== 'lesson');
      expect(following, lesson.id).toBe(lesson.before);
    }
  });

  it('make the level after them a guided first try', () => {
    for (const lesson of lessons) {
      expect(levels.find((l) => l.id === lesson.before)!.guided, lesson.id).toBe(true);
    }
  });

  it('cover every world that has levels', () => {
    const worlds = new Set(levels.map((l) => l.world));
    for (const world of worlds) {
      expect(
        lessons.some((l) => l.world === world),
        `world ${world}`,
      ).toBe(true);
    }
  });

  it('reject a translation with a missing step', () => {
    const lesson = lessons[0]!;
    const broken = {
      ...lesson,
      translations: { ka: { ...lesson.translations.ka!, steps: [] } },
    };
    expect(lessonSchema.safeParse(broken).success).toBe(false);
  });

  describe.each(lessons.map((l) => [l.id, l] as const))('lesson %s', (_id, lesson) => {
    it('runs every command it asks the learner to tap', () => {
      let state = createRepoState({ files: lesson.start.files });
      for (const line of lesson.start.setup) {
        const r = execute(state, line);
        expect(r.exitCode, `setup "${line}"`).toBe(0);
        state = r.state;
      }
      expect(
        lesson.steps.some((s) => s.run),
        'a lesson runs at least one command',
      ).toBe(true);
      for (const step of lesson.steps) {
        if (!step.run) continue;
        const r = execute(state, step.run);
        if (step.fails) expect(r.exitCode, `"${step.run}" should fail`).not.toBe(0);
        else expect(worked(r.exitCode, r.state), `"${step.run}" failed`).toBe(true);
        state = r.state;
      }
    });

    it('asks at least one question', () => {
      expect(lesson.steps.some((s) => s.question)).toBe(true);
    });

    it('has a complete Georgian translation', () => {
      const ka = lesson.translations.ka;
      expect(ka, 'missing translations.ka').toBeDefined();
      const localized = localizeLesson(lesson, 'ka');
      expect(localized.title).toBe(ka!.title);
      expect(localized.steps.map((s) => s.say)).toEqual(ka!.steps.map((s) => s.say));
      expect(localized.steps.map((s) => s.run)).toEqual(lesson.steps.map((s) => s.run));
      expect(localizeLesson(lesson, 'fr')).toBe(lesson);
    });

    it('uses Georgian quotes and no long dashes', () => {
      const texts = [
        lesson.translations.ka?.title ?? '',
        lesson.translations.ka?.goal ?? '',
        lesson.translations.ka?.outro ?? '',
        ...(lesson.translations.ka?.steps ?? []).flatMap((s) => [
          s.say,
          s.question?.prompt ?? '',
          ...(s.question?.options ?? []),
          s.question?.wrong ?? '',
          s.question?.right ?? '',
        ]),
      ];
      for (const text of texts) {
        expect(text).not.toMatch(/[—–]/);
        // Straight quotes are only for commands, like git commit -m "Add title".
        expect(text).not.toMatch(/"[^"]*[ა-ჿ][^"]*"/);
      }
    });
  });
});
