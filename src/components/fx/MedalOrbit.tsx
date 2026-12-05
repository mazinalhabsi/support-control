import { useEffect, useRef } from 'react';
import { gsap } from '../../motion/core';
import { useReducedMotion } from '../../motion/MotionProvider';
import { Icon3D } from '../Icon3D';
import { cx } from '../../lib/util';

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;

/**
 * The six level medallions circling the Talaqa coin. The objects are the
 * pre-rendered icons, placed on an ellipse every frame: depth sets their
 * scale, light and stacking, so each passes behind the coin and comes round
 * in front of it. The pointer tilts the orbit; scrolling spins it faster.
 * No WebGL, so it costs a few image decodes instead of a 3D engine.
 */
export function MedalOrbit({ className, eager = false }: { className?: string; eager?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const slots = Array.from(el.querySelectorAll<HTMLElement>('.mo-slot'));
    let w = el.clientWidth;
    let h = el.clientHeight;
    // keep the widest swing inside the frame: at the sides a medal is drawn
    // at three-quarter scale, so stop half of that short of each edge
    const medal = () => (slots[0]?.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0;
    const reach = () => Math.min(w * 0.37, w / 2 - medal() * 0.375 - 4);
    let rx = reach();
    let angle = 0.4;
    let tilt = 0;
    let tiltTarget = 0;
    let boost = 0;

    const place = () => {
      slots.forEach((slot, i) => {
        const a = angle + (i / slots.length) * Math.PI * 2;
        const x = Math.sin(a);
        const z = Math.cos(a); // 1 = nearest the viewer
        const d = (z + 1) / 2;
        const px = x * rx;
        const py = (z * 0.14 + tilt * x * 0.06) * h; // the ring seen from a little above
        slot.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(${(0.5 + d * 0.5).toFixed(3)})`;
        slot.style.zIndex = String(z > 0 ? 20 + Math.round(d * 10) : Math.round(d * 10));
        slot.style.opacity = (0.45 + d * 0.55).toFixed(3);
      });
    };

    const ro = new ResizeObserver(() => {
      w = el.clientWidth;
      h = el.clientHeight;
      rx = reach();
      place();
    });
    ro.observe(el);
    place();
    if (reduced) return () => ro.disconnect();

    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const onScroll = () => (boost = Math.min(boost + 0.5, 2.2));
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tiltTarget = ((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    const onLeave = () => (tiltTarget = 0);
    window.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    const tick = (_time: number, dt: number) => {
      if (!visible) return;
      const k = Math.min(dt, 64) / 1000;
      angle -= k * (0.24 + boost);
      boost *= Math.pow(0.05, k);
      tilt += (tiltTarget - tilt) * Math.min(1, k * 4);
      place();
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [reduced]);

  return (
    <div ref={root} className={cx('medal-orbit', className)} aria-hidden="true">
      <div className="mo-ring" />
      <div className="mo-core">
        <Icon3D name="xp" size={320} eager={eager} />
      </div>
      {LEVELS.map((l) => (
        <div key={l} className="mo-slot">
          <Icon3D name={`level-${l}`} size={160} eager={eager} />
        </div>
      ))}
    </div>
  );
}
