import { levels } from '@headstart/levels';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Levels · HEADstart' };

export default function LevelsPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[960px] flex-col gap-6 px-6 py-10">
      <Link href="/" className="font-ui text-lg font-semibold uppercase">
        <span className="text-brand-hot">HEAD</span>start
      </Link>
      <h1 className="font-ui text-3xl font-semibold uppercase">World 1: Snapshot Village</h1>
      <ol className="grid gap-4 sm:grid-cols-2">
        {levels.map((level) => (
          <li key={level.id}>
            <Link
              href={`/level/${level.id}`}
              className="block rounded-sm bg-bg-100 p-4 transition-shadow hover:shadow-hard-sm"
            >
              <p className="font-mono text-xs text-text-secondary">Level {level.id}</p>
              <p className="font-ui text-lg font-semibold uppercase">{level.title}</p>
              <p className="text-sm text-text-soft">{level.goal}</p>
            </Link>
          </li>
        ))}
      </ol>
      <Link
        href="/play"
        className="font-ui text-sm text-text-secondary uppercase hover:text-text-primary"
      >
        Or play in the sandbox
      </Link>
    </main>
  );
}
