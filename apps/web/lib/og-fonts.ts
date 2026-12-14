import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const file = (pkg: string, name: string) =>
  readFile(join(process.cwd(), 'node_modules/@fontsource', pkg, 'files', name));

/** The game's fonts for generated images (Satori reads .woff, not .woff2). */
export async function ogFonts() {
  const [tektur, grotesk, georgian] = await Promise.all([
    file('tektur', 'tektur-latin-600-normal.woff'),
    file('space-grotesk', 'space-grotesk-latin-400-normal.woff'),
    file('noto-sans-georgian', 'noto-sans-georgian-georgian-400-normal.woff'),
  ]);
  return [
    { name: 'Tektur', data: tektur, weight: 600 as const, style: 'normal' as const },
    { name: 'Space Grotesk', data: grotesk, weight: 400 as const, style: 'normal' as const },
    { name: 'Noto Sans Georgian', data: georgian, weight: 400 as const, style: 'normal' as const },
  ];
}
