import Link from 'next/link';

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[960px] flex-col justify-center gap-8 px-6 py-16">
      <p className="font-mono text-sm text-text-secondary">git init your future</p>
      <h1 className="font-ui text-5xl leading-none font-semibold tracking-tight uppercase sm:text-7xl">
        <span className="text-brand-hot">HEAD</span>start
      </h1>
      <p className="max-w-xl text-lg text-text-soft">
        Learn Git by playing. Type real commands, watch your repository move, and level up from your
        first commit to rescuing a broken project.
      </p>
      <div className="flex flex-wrap gap-6">
        <Link
          href="/levels"
          className="inline-block rounded-sm bg-brand-red px-10 py-4 font-ui text-lg font-semibold tracking-tight uppercase shadow-hard transition-transform hover:-translate-y-0.5"
        >
          Start playing
        </Link>
        <Link
          href="/play"
          className="inline-block rounded-sm bg-bg-200 px-10 py-4 font-ui text-lg font-semibold tracking-tight uppercase transition-shadow hover:shadow-hard-sm"
        >
          Sandbox
        </Link>
      </div>
    </main>
  );
}
