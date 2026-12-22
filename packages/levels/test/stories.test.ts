import { describe, expect, it } from 'vitest';
import { localizeStory, type Story, stopIds, stories, storySchema } from '../src/index';

const count = (story: Story, action: string) =>
  story.steps.filter((s) => s.action === action).length;

describe('World 0 stories', () => {
  it('come first on the road, in order, with unique ids', () => {
    expect(stories.map((s) => s.id)).toEqual(['0.1', '0.2', '0.3']);
    expect(stopIds.slice(0, 6)).toEqual(['0.1', '0.2', '0.3', '1.a', '1.b', '1.1']);
    expect(new Set(stopIds).size).toBe(stopIds.length);
  });

  it('reject a question whose answer is not an option', () => {
    const raw = JSON.parse(JSON.stringify(stories[0])) as Story;
    const step = raw.steps.find((s) => s.question);
    step!.question!.answer = 9;
    expect(storySchema.safeParse(raw).success).toBe(false);
  });

  it('reject a translation with a missing step', () => {
    const raw = JSON.parse(JSON.stringify(stories[0])) as Story;
    raw.translations.ka!.steps.pop();
    expect(storySchema.safeParse(raw).success).toBe(false);
  });

  describe.each(stories.map((s) => [s.id, s] as const))('story %s', (_id, story) => {
    it('has a version for every label', () => {
      expect(story.versions).toHaveLength(story.labels.length);
    });

    it('only asks for actions its scene can do', () => {
      const allowed: Record<Story['scene'], string[]> = {
        copies: ['next', 'save-copies'],
        snapshots: ['next', 'edit', 'snapshot'],
        travel: ['next', 'travel-first', 'travel-last'],
      };
      for (const step of story.steps) expect(allowed[story.scene]).toContain(step.action);
    });

    it('can be played to the end', () => {
      if (story.scene === 'copies') expect(count(story, 'save-copies')).toBe(1);
      if (story.scene === 'snapshots') {
        // One snapshot per message; an edit before every snapshot but the first.
        expect(count(story, 'snapshot')).toBe(story.labels.length);
        expect(count(story, 'edit')).toBe(story.versions.length - 1);
        let edits = 0;
        let snaps = 0;
        for (const step of story.steps) {
          if (step.action === 'edit') {
            expect(edits, 'edit twice without a snapshot').toBe(snaps - 1);
            edits++;
          }
          if (step.action === 'snapshot') {
            expect(snaps, 'snapshot with nothing changed').toBe(edits);
            snaps++;
          }
        }
      }
      if (story.scene === 'travel') {
        const actions = story.steps.map((s) => s.action);
        expect(actions.indexOf('travel-first')).toBeGreaterThanOrEqual(0);
        expect(actions.indexOf('travel-last')).toBeGreaterThan(actions.indexOf('travel-first'));
      }
    });

    it('has a complete Georgian translation', () => {
      const ka = story.translations.ka;
      expect(ka, 'missing translations.ka').toBeDefined();
      const localized = localizeStory(story, 'ka');
      expect(localized.title).toBe(ka!.title);
      expect(localized.steps.map((s) => s.say)).toEqual(ka!.steps.map((s) => s.say));
      expect(localized.steps.map((s) => s.question?.answer)).toEqual(
        story.steps.map((s) => s.question?.answer),
      );
      expect(localizeStory(story, 'fr')).toBe(story);
    });

    it('uses Georgian quotes and no long dashes', () => {
      const text = JSON.stringify(story.translations.ka);
      expect(text).not.toMatch(/[—–]/);
      expect(text).not.toMatch(/\\"/);
    });
  });
});
