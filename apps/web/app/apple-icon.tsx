import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

/** The home-screen icon: the same red HEAD arrow as icon.svg, on the game's ink. */
export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#1b1a1f',
      }}
    >
      <svg width="130" height="130" viewBox="0 0 32 32" aria-hidden>
        <path d="M16 26 7 12h6V6h6v6h6z" fill="#ff2257" />
      </svg>
    </div>,
    size,
  );
}
