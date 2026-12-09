import type { Metadata } from 'next';
import Link from 'next/link';
import { Playground } from '@/components/playground';

export const metadata: Metadata = { title: 'Playground · HEADstart' };

export default function PlayPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[960px] flex-col gap-4 px-4 py-6 sm:px-6">
      <header className="flex items-baseline justify-between">
        <h1 className="font-ui text-2xl font-semibold uppercase">
          <span className="text-brand-hot">HEAD</span>start playground
        </h1>
        <Link
          href="/"
          className="font-ui text-sm text-text-secondary uppercase hover:text-text-primary"
        >
          Home
        </Link>
      </header>
      <p className="text-text-soft">
        A free sandbox for the Git engine. The 3D view and the levels arrive in the next milestones.
      </p>
      <Playground />
    </main>
  );
}
