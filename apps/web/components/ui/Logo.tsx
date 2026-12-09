import Link from 'next/link';

/** The HEADstart wordmark: "HEAD" on a brand-red tag, like the label on a commit graph. */
export function Logo({ href, size = 'md' }: { href: string; size?: 'md' | 'lg' }) {
  const big = size === 'lg';
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-1 font-ui font-semibold tracking-tight uppercase ${big ? 'text-5xl sm:text-7xl' : 'text-lg'}`}
    >
      <span
        className={`rounded-md border-2 border-ink bg-brand text-white ${big ? 'px-3 py-1 shadow-pop-lg' : 'px-1.5 shadow-pop-sm'}`}
      >
        HEAD
      </span>
      <span>start</span>
    </Link>
  );
}
