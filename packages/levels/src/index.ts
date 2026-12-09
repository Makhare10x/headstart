import level11 from '../levels/1.1-hello-repo.json';
import level12 from '../levels/1.2-stage-it.json';
import level13 from '../levels/1.3-first-commit.json';
import { levelSchema, type Level } from './schema';

export * from './schema';
export * from './check';

/** Every level, validated when this module loads. */
export const levels: Level[] = [level11, level12, level13].map((raw) => levelSchema.parse(raw));
