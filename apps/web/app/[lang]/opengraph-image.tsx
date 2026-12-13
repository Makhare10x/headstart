import { ImageResponse } from 'next/og';
import { getTranslations } from 'next-intl/server';
import { isLocale, LOCALES } from '@/i18n/config';
import { ogFonts } from '@/lib/og-fonts';

export const alt = 'HEADstart';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** One image per language, made once at build time. */
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

const INK = '#1b1a1f';
const BRAND = '#ce2a4c';

/** The picture shown when a HEADstart link is shared: logo, tagline and a small commit graph. */
export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const t = await getTranslations({ locale: isLocale(lang) ? lang : 'ka', namespace: 'meta' });
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 36,
        padding: '0 90px',
        background: '#fff7ec',
        color: INK,
        fontFamily: 'Space Grotesk, Noto Sans Georgian',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          fontFamily: 'Tektur',
          fontSize: 110,
        }}
      >
        <div
          style={{
            display: 'flex',
            background: BRAND,
            color: '#fff',
            border: `6px solid ${INK}`,
            borderRadius: 16,
            padding: '0 22px',
            boxShadow: `10px 10px 0 ${INK}`,
          }}
        >
          HEAD
        </div>
        <div style={{ display: 'flex' }}>START</div>
      </div>
      <div style={{ display: 'flex', fontSize: 40, maxWidth: 820, lineHeight: 1.3 }}>
        {t('description')}
      </div>
      <svg width="760" height="130" viewBox="0 0 760 130" aria-hidden>
        <path d="M24 100 H716" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        <path
          d="M244 100 C300 100 300 30 380 30 H620"
          stroke="#1f9d7c"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
        />
        {[24, 244, 464, 716].map((x) => (
          <circle key={x} cx={x} cy={100} r="22" fill="#3d8ef0" stroke={INK} strokeWidth="5" />
        ))}
        {[380, 620].map((x) => (
          <circle key={x} cx={x} cy={30} r="22" fill="#1f9d7c" stroke={INK} strokeWidth="5" />
        ))}
      </svg>
    </div>,
    { ...size, fonts: await ogFonts() },
  );
}
