import type { CSSProperties } from 'react';
import { cx } from '../lib/util';

// Rendered offline from the models in scripts/render-3d (see its README):
// a 512 px image for large uses and a 160 px one for icons up to 80 px.
const byName = (files: Record<string, string>) =>
  Object.fromEntries(Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -'.webp'.length), url]));
const URLS: Record<string, string> = byName(
  import.meta.glob('../assets/3d/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>,
);
const SMALL: Record<string, string> = byName(
  import.meta.glob('../assets/3d/small/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>,
);

export type IconName =
  | `level-${'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'}`
  | 'today'
  | 'learn'
  | 'review'
  | 'practice'
  | 'pronunciation'
  | 'library'
  | 'grammar'
  | 'vocabulary'
  | 'profile'
  | 'placement'
  | 'studio'
  | 'roleplay'
  | 'shadowing'
  | 'listening'
  | 'sprint'
  | 'spelling'
  | 'streak'
  | 'xp'
  | 'goal'
  | 'accuracy'
  | 'trophy'
  | 'lock'
  | 'goal-general'
  | 'goal-travel'
  | 'goal-work'
  | 'goal-study'
  | 'goal-exam'
  | 'audio'
  | 'slow'
  | 'listen'
  | 'tip'
  | 'warning'
  | 'correct'
  | 'wrong'
  | 'retry'
  | 'question'
  | 'star'
  | `ex-${'choice' | 'gap' | 'order' | 'match' | 'fix' | 'truefalse' | 'translate'}`
  | 'keycap'
  | 'bell'
  | 'theme'
  | 'backup'
  | 'reset'
  | `cameo-${0 | 1 | 2 | 3 | 4 | 5}`;

export function iconUrl(name: IconName): string {
  return URLS[name];
}

/** One of Talaqa's rendered 3D objects. Decorative unless `alt` is given. */
export function Icon3D({
  name,
  size = 48,
  className,
  alt = '',
  eager,
  style,
}: {
  name: IconName;
  size?: number;
  className?: string;
  alt?: string;
  eager?: boolean;
  style?: CSSProperties;
}) {
  return (
    <img
      className={cx('ico3d', className)}
      src={size <= 80 ? SMALL[name] : URLS[name]}
      width={size}
      height={size}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      style={style}
    />
  );
}
