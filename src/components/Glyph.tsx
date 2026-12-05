import type { CSSProperties } from 'react';
import { cx } from '../lib/util';

/*
 * Talaqa's own small glyphs, for controls too small for a 3D object:
 * direction, close, media transport, visibility. Drawn on a 24-unit grid
 * with a 1.75 stroke; the tick and the transport shapes are filled.
 */
const PATHS = {
  'arrow-right': { stroke: ['M4 12h14.5', 'M13 6.5l5.5 5.5-5.5 5.5'] },
  'arrow-left': { stroke: ['M20 12H5.5', 'M11 6.5 5.5 12l5.5 5.5'] },
  'chevron-down': { stroke: ['M6 9.5l6 6 6-6'] },
  close: { stroke: ['M6.5 6.5l11 11', 'M17.5 6.5l-11 11'] },
  check: {
    fill: ['M3.6 12.6c.5-.5 1.3-.5 1.8 0l3.7 3.6 9.5-10.4c.5-.5 1.2-.6 1.8-.1.5.5.6 1.3.1 1.8L9.9 18.9c-.5.6-1.4.6-1.9 0l-4.4-4.4c-.5-.5-.5-1.4 0-1.9z'],
  },
  play: { fill: ['M8 5.6v12.8c0 .8.9 1.3 1.6.9l10-6.4c.6-.4.6-1.3 0-1.7l-10-6.4C8.9 4.3 8 4.8 8 5.6z'] },
  pause: {
    fill: [
      'M7.9 5h1.8c.8 0 1.4.6 1.4 1.4v11.2c0 .8-.6 1.4-1.4 1.4H7.9c-.8 0-1.4-.6-1.4-1.4V6.4C6.5 5.6 7.1 5 7.9 5z',
      'M14.3 5h1.8c.8 0 1.4.6 1.4 1.4v11.2c0 .8-.6 1.4-1.4 1.4h-1.8c-.8 0-1.4-.6-1.4-1.4V6.4c0-.8.6-1.4 1.4-1.4z',
    ],
  },
  stop: { fill: ['M8.5 6h7C16.9 6 18 7.1 18 8.5v7c0 1.4-1.1 2.5-2.5 2.5h-7C7.1 18 6 16.9 6 15.5v-7C6 7.1 7.1 6 8.5 6z'] },
  skip: {
    fill: [
      'M5 6.2v11.6c0 .8.9 1.3 1.6.8L15 13c.6-.4.6-1.3 0-1.7L6.6 5.4C5.9 4.9 5 5.4 5 6.2z',
      'M18.2 5.5c.7 0 1.2.5 1.2 1.2v10.6c0 .7-.5 1.2-1.2 1.2s-1.2-.5-1.2-1.2V6.7c0-.7.5-1.2 1.2-1.2z',
    ],
  },
  eye: { stroke: ['M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z'], dot: true },
  'eye-off': { stroke: ['M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z', 'M4 4l16 16'], dot: true },
} satisfies Record<string, { stroke?: string[]; fill?: string[]; dot?: boolean }>;

export type GlyphName = keyof typeof PATHS;

export function Glyph({ name, size = 18, className, style }: { name: GlyphName; size?: number; className?: string; style?: CSSProperties }) {
  const p: { stroke?: string[]; fill?: string[]; dot?: boolean } = PATHS[name];
  return (
    <svg className={cx('glyph', className)} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={style}>
      {p.stroke?.map((d) => (
        <path key={d} d={d} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {p.fill?.map((d) => (
        <path key={d} d={d} fill="currentColor" />
      ))}
      {p.dot && <circle cx="12" cy="12" r="3" fill="currentColor" />}
    </svg>
  );
}

/** The arrow that points the way forward in the current reading direction. */
export function Forward({ rtl, size = 18 }: { rtl: boolean; size?: number }) {
  return <Glyph name={rtl ? 'arrow-left' : 'arrow-right'} size={size} />;
}
