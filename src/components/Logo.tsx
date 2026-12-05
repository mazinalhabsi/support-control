import { useId } from 'react';
import { cx } from '../lib/util';

/*
 * The Talaqa mark: the letter ط, the first of طلاقة. Its bowl is drawn as a
 * speech bubble, the stem is cut at the angle of a qalam nib, and the base
 * stroke ends in a kashida sweep. The counter inside the bubble — the
 * voice — is cut out and filled with the learner's level colour, so the mark
 * changes colour as they climb. On a 64-unit grid; the 3D coin in
 * scripts/render-3d/icons.js extrudes the same paths.
 */
export const MARK_BODY = 'M26 21 L32 15 L32 29 L44 29 A10 10 0 0 1 44 49 L12 49 Q20 48.5 26 43 Z';
export const MARK_VOICE = 'M32 35 L44 35 A4 4 0 0 1 44 43 L32 43 Z';

/** The mark on its black tile. */
export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={cx('logo-mark', className)} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`sheen${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.14" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect className="logo-tile" width="64" height="64" rx="18" />
      <rect width="64" height="64" rx="18" fill={`url(#sheen${id})`} />
      {/* the mark spans x 12–54, y 15–49: centred on the tile at 80 % */}
      <g transform="translate(32 32) scale(0.8) translate(-33 -32)">
        <path className="logo-body" fillRule="evenodd" d={`${MARK_BODY} ${MARK_VOICE}`} />
        <path className="logo-voice" d={MARK_VOICE} />
      </g>
    </svg>
  );
}

/** Mark + wordmark: طلاقة set in Beiruti Black over TALAQA in spaced mono. */
export function Lockup({ size = 36, latin = true }: { size?: number; latin?: boolean }) {
  return (
    <>
      <LogoMark size={size} />
      <span className="brand-type">
        <span className="brand-word">طلاقة</span>
        {latin && <span className="brand-latin en">Talaqa</span>}
      </span>
    </>
  );
}
