import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, m } from 'motion/react';
import { useT } from '../i18n';
import type { StringKey } from '../i18n/strings';
import { activeStreak, useCurrentLevel, useProgress } from '../store/progress';
import { isDue } from '../lib/srs/fsrs';
import { dateKey, cx } from '../lib/util';
import { achievementById } from '../lib/achievements';
import { gsap, haptic } from '../motion/core';
import { scrollToTop, useReducedMotion } from '../motion/MotionProvider';
import { sparkAt } from './fx/Celebrate';
import { CountUp } from './fx/CountUp';
import { Dial, LevelTag, RouteLoading } from './ui';
import { Icon3D, type IconName } from './Icon3D';

interface NavItem {
  to: string;
  key: StringKey;
  icon: IconName;
}

const NAV: NavItem[] = [
  { to: '/', key: 'navHome', icon: 'today' },
  { to: '/learn', key: 'navLearn', icon: 'learn' },
  { to: '/review', key: 'navReview', icon: 'review' },
  { to: '/studio', key: 'navStudio', icon: 'studio' },
  { to: '/practice', key: 'navPractice', icon: 'practice' },
  { to: '/pronunciation', key: 'navPronunciation', icon: 'pronunciation' },
  { to: '/library', key: 'navLibrary', icon: 'library' },
  { to: '/grammar', key: 'navGrammar', icon: 'grammar' },
  { to: '/vocabulary', key: 'navVocabulary', icon: 'vocabulary' },
];
/** Where the rail splits: daily loop | reference shelves. */
const DOCK_SPLIT = 5;
const MOBILE_MAIN = ['/', '/learn', '/review', '/studio'];

export function useDueCount(): number {
  const srs = useProgress((s) => s.srs);
  // Recomputed when the deck changes; due-ness shifts slowly enough for that.
  return useMemo(() => {
    const now = Date.now();
    return Object.values(srs).filter((c) => isDue(c, now)).length;
  }, [srs]);
}

function isActive(pathname: string, to: string): boolean {
  return to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`);
}

function Brand() {
  const { t } = useT();
  return (
    <Link to="/" className="brand" aria-label={t('appName')}>
      <span className="brand-mark" aria-hidden="true">
        ط
      </span>
      <span className="brand-word">طلاقة</span>
      <span className="brand-latin en">Talaqa</span>
    </Link>
  );
}

/**
 * Achievement announcement that grows out of a pill — the "island"
 * pattern: compact first, then it unfolds to tell you what you earned.
 */
function AchievementIsland() {
  const { pick, t } = useT();
  const pending = useProgress((s) => s.newAchievements);
  const dismiss = useProgress((s) => s.dismissAchievements);
  const current = pending[0] ? achievementById(pending[0]) : undefined;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!current) return;
    setOpen(false);
    const unfold = setTimeout(() => {
      setOpen(true);
      if (!reduced) sparkAt(ref.current?.querySelector('.ico3d'), { count: 12 });
      haptic([8, 40, 12]);
    }, 450);
    const close = setTimeout(dismiss, 4600);
    return () => {
      clearTimeout(unfold);
      clearTimeout(close);
    };
  }, [current, dismiss, reduced]);
  return (
    <div className="island-wrap">
      <AnimatePresence>
        {current && (
          <m.button
            key={current.id}
            ref={ref}
            layout
            className={cx('island', open && 'open')}
            onClick={dismiss}
            initial={{ opacity: 0, y: -24, scale: 0.7 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.85 }}
            style={{ borderRadius: 999 }}
          >
            <m.span layout="position" className="island-medal">
              <Icon3D name={current.icon} size={open ? 54 : 30} eager />
            </m.span>
            <m.span layout="position" className="island-text">
              <span className="island-kicker">{t('newAchievement')}</span>
              {open && (
                <m.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.12 }} className="island-body">
                  <b>{pick(current.title)}</b>
                  <span>{pick(current.description)}</span>
                </m.span>
              )}
            </m.span>
          </m.button>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Fades each page in and resets the scroll position on navigation. */
function PageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    scrollToTop();
    if (reduced || !ref.current) return;
    const tween = gsap.fromTo(
      ref.current,
      { opacity: 0, y: 18, filter: 'blur(6px)' },
      { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.55, ease: 'expo.out', clearProps: 'transform,opacity,filter' },
    );
    return () => {
      tween.kill();
    };
  }, [pathname, reduced]);
  return (
    <div ref={ref} className="page-transition">
      {children}
    </div>
  );
}

/** XP counter that ticks up and shows a small "+N" whenever XP is earned. */
function XpChip({ value, title, className = 'hstat' }: { value: number; title: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const initial = useRef(value);
  const prev = useRef(value);
  const reduced = useReducedMotion();
  useEffect(() => {
    const diff = value - prev.current;
    prev.current = value;
    if (diff <= 0 || reduced || !ref.current) return;
    const float = document.createElement('span');
    float.className = 'xp-float';
    float.textContent = `+${diff}`;
    ref.current.appendChild(float);
    gsap.fromTo(float, { xPercent: -50, y: 0, opacity: 1 }, { y: 30, opacity: 0, duration: 1.1, ease: 'power2.out', onComplete: () => float.remove() });
    gsap.fromTo(ref.current.querySelector('.ico3d'), { rotate: -25, scale: 1.35 }, { rotate: 0, scale: 1, duration: 0.8, ease: 'elastic.out(1, 0.45)' });
  }, [value, reduced]);
  return (
    <span ref={ref} className={className} title={title}>
      <Icon3D name="xp" size={26} eager />
      <CountUp to={value} from={initial.current} trigger="mount" duration={0.8} className="num" />
    </span>
  );
}

/* ------------------------------------------------------------------ rail */

function RailItem({ item, active, badge }: { item: NavItem; active: boolean; badge?: number }) {
  const { t, num } = useT();
  return (
    <NavLink to={item.to} end={item.to === '/'} className={cx('rail-item', active && 'active')}>
      {active && <m.span layoutId="rail-pill" className="rail-pill" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
      <span className="rail-ico">
        <Icon3D name={item.icon} size={64} eager />
      </span>
      <span className="rail-label">{t(item.key)}</span>
      {badge ? <span className="badge rail-badge">{num(badge)}</span> : null}
    </NavLink>
  );
}

/** Desktop navigation: every object is labelled, grouped into the daily loop and the reference shelves. */
function Rail({ due, streakNow, todayXp, dailyGoal, totalXp }: { due: number; streakNow: number; todayXp: number; dailyGoal: number; totalXp: number }) {
  const { t, num, lang } = useT();
  const { pathname } = useLocation();
  const name = useProgress((s) => s.profile?.name ?? '');
  const level = useCurrentLevel();
  const setSettings = useProgress((s) => s.setSettings);
  const goalPct = Math.min(1, todayXp / dailyGoal);
  return (
    <aside className="rail">
      <Brand />
      <nav className="rail-nav" aria-label={t('appName')}>
        <span className="rail-group">{t('railDaily')}</span>
        {NAV.slice(0, DOCK_SPLIT).map((n) => (
          <RailItem key={n.to} item={n} active={isActive(pathname, n.to)} badge={n.to === '/review' ? due : 0} />
        ))}
        <span className="rail-group">{t('railShelves')}</span>
        {NAV.slice(DOCK_SPLIT).map((n) => (
          <RailItem key={n.to} item={n} active={isActive(pathname, n.to)} />
        ))}
      </nav>
      <div className="rail-foot">
        <div className="rail-stats">
          <span className={cx('rail-stat', goalPct >= 1 && streakNow > 0 && 'lit')} title={t('dayStreak')}>
            <Icon3D name="streak" size={28} eager className={streakNow ? undefined : 'muted3d'} />
            <b className="num">{num(streakNow)}</b>
          </span>
          <span className="rail-stat" title={t('dailyGoal')}>
            <Dial value={goalPct} size={24} stroke={3.5} />
            <b className="num">
              {num(todayXp)}
              <small>/{num(dailyGoal)}</small>
            </b>
          </span>
          <XpChip value={totalXp} title={t('totalXp')} className="rail-stat" />
        </div>
        <div className="rail-me">
          <NavLink to="/profile" className="rail-me-link">
            <Icon3D name="profile" size={40} eager />
            <span className="rail-me-text">
              <b>{name}</b>
              <span>{t('navProfile')}</span>
            </span>
            <LevelTag level={level} />
          </NavLink>
          <button
            className="icon-btn sm rail-lang"
            title={t('interfaceLanguage')}
            aria-label={t('interfaceLanguage')}
            onClick={() => setSettings({ uiLang: lang === 'ar' ? 'en' : 'ar' })}
          >
            <span className="en">{lang === 'ar' ? 'EN' : 'ع'}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}

/* ------------------------------------------------------------------ phone */

function TabBar({ due, onMore, moreOpen }: { due: number; onMore: () => void; moreOpen: boolean }) {
  const { t, num } = useT();
  const { pathname } = useLocation();
  const inMore = !NAV.filter((n) => MOBILE_MAIN.includes(n.to)).some((n) => isActive(pathname, n.to));
  return (
    <nav className="tabbar">
      {NAV.filter((n) => MOBILE_MAIN.includes(n.to)).map((n) => {
        const active = isActive(pathname, n.to);
        return (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} className={cx('tab', active && 'active')}>
            {active && <m.span layoutId="tab-pill" className="tab-pill" />}
            <m.span className="tab-ico" animate={{ y: active ? -3 : 0, scale: active ? 1.12 : 1 }}>
              <Icon3D name={n.icon} size={34} eager />
            </m.span>
            <span className="tab-label">{t(n.key)}</span>
            {n.to === '/review' && due > 0 && <span className="badge tab-badge">{num(due)}</span>}
          </NavLink>
        );
      })}
      <button className={cx('tab', (moreOpen || inMore) && 'active')} onClick={onMore} aria-expanded={moreOpen}>
        {inMore && !moreOpen && <m.span layoutId="tab-pill" className="tab-pill" />}
        <span className="tab-ico more-dots" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="tab-label">{t('more')}</span>
      </button>
    </nav>
  );
}

/** Bottom sheet with the remaining shelves; drag down or tap outside to close. */
function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT();
  const items: NavItem[] = [
    ...NAV.filter((n) => !MOBILE_MAIN.includes(n.to)),
    { to: '/placement', key: 'takePlacement', icon: 'placement' },
    { to: '/profile', key: 'navProfile', icon: 'profile' },
  ];
  return (
    <AnimatePresence>
      {open && (
        <>
          <m.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <m.div
            className="sheet"
            role="dialog"
            aria-label={t('more')}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 500) onClose();
            }}
          >
            <span className="sheet-grip" aria-hidden="true" />
            <div className="sheet-grid">
              {items.map((n, i) => (
                <m.div
                  key={n.to}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.04 * i, type: 'spring', stiffness: 400, damping: 30 }}
                >
                  <NavLink to={n.to} className="sheet-item" onClick={onClose}>
                    <Icon3D name={n.icon} size={64} eager />
                    <span>{t(n.key)}</span>
                  </NavLink>
                </m.div>
              ))}
            </div>
          </m.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ shell */

export function Layout() {
  const { t, num } = useT();
  const location = useLocation();
  const due = useDueCount();
  const streak = useProgress((s) => s.streak);
  const totalXp = useProgress((s) => s.totalXp);
  const todayXp = useProgress((s) => s.xpByDay[dateKey()] ?? 0);
  const dailyGoal = useProgress((s) => s.profile?.dailyGoal ?? 30);
  const [moreOpen, setMoreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setMoreOpen(false), [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const streakNow = activeStreak(streak);
  const goalPct = Math.min(1, todayXp / dailyGoal);

  return (
    <div className="shell">
      <Rail due={due} streakNow={streakNow} todayXp={todayXp} dailyGoal={dailyGoal} totalXp={totalXp} />
      <header className={cx('topbar', scrolled && 'scrolled')}>
        <Brand />
        <div className="topbar-stats">
          <div className="capsule">
            <span className={cx('hstat', goalPct >= 1 && streakNow > 0 && 'lit')} title={t('dayStreak')}>
              <Icon3D name="streak" size={24} eager className={streakNow ? undefined : 'muted3d'} />
              <span className="num">{num(streakNow)}</span>
            </span>
            <span className="hstat goal" title={t('dailyGoal')}>
              <Dial value={goalPct} size={22} stroke={3} />
              <span className="num">
                {num(todayXp)}
                <span className="faint">/{num(dailyGoal)}</span>
              </span>
            </span>
            <XpChip value={totalXp} title={t('totalXp')} />
          </div>
          <NavLink to="/profile" className="seal-link" aria-label={t('navProfile')} title={t('navProfile')}>
            <Icon3D name="profile" size={40} eager />
          </NavLink>
        </div>
      </header>

      <AchievementIsland />
      <main className="main">
        <Suspense fallback={<RouteLoading />}>
          <PageTransition>
            <Outlet />
          </PageTransition>
        </Suspense>
      </main>

      <TabBar due={due} moreOpen={moreOpen} onMore={() => setMoreOpen((v) => !v)} />
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
    </div>
  );
}
