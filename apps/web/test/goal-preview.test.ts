import { levels } from '@headstart/levels';
import { describe, expect, it } from 'vitest';
import { goalPreview } from '../lib/goal-preview';

const level = (id: string) => levels.find((l) => l.id === id)!;

describe('goal preview', () => {
  it('skips levels whose graph does not change', () => {
    for (const id of ['1.2', '1.4', '1.5', '1.6']) expect(goalPreview(level(id)), id).toBeNull();
  });

  it('shows the commits still to be made as pending', () => {
    const preview = goalPreview(level('1.3'))!;
    expect(preview.scene.commits).toHaveLength(1);
    expect([...preview.pending]).toEqual([preview.scene.commits[0]!.hash]);
  });

  it('shows where HEAD goes when no commit is needed', () => {
    const preview = goalPreview(level('2.3'))!;
    expect(preview.pending.size).toBe(0);
    expect(preview.scene.head.branch).toBe('dinner');
  });

  it('shows a merge commit to make, and a waiting merge that goes away', () => {
    const merge = goalPreview(level('3.2'))!;
    const made = merge.scene.commits.filter((c) => merge.pending.has(c.hash));
    expect(made).toHaveLength(1);
    expect(made[0]!.parents).toHaveLength(2);

    const abort = goalPreview(level('3.4'))!;
    expect(abort.scene.merge).toBeNull();
    expect(abort.pending.size).toBe(0);
  });

  it('gives every level that changes the graph a preview', () => {
    const shown = levels.filter((l) => goalPreview(l) !== null).map((l) => l.id);
    expect(shown).toEqual([
      '1.1',
      '1.3',
      '2.1',
      '2.2',
      '2.3',
      '2.4',
      '2.5',
      '3.1',
      '3.2',
      '3.3',
      '3.4',
      '4.1',
      '4.2',
      '4.3',
      '4.4',
      '4.5',
      '4.6',
    ]);
  });
});
