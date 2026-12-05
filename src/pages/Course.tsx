import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LEVELS, getLevel, lessonsOfLevel, nextLesson } from '../content';
import { CEFR_LEVELS, type CEFR } from '../content/types';
import { useT } from '../i18n';
import { useProgress } from '../store/progress';
import { LevelTag, ProgressBar, Stars } from '../components/ui';
import { Icon3D } from '../components/Icon3D';
import { cx } from '../lib/util';
import { useStaggerIn } from '../motion/hooks';
import { Glyph } from '../components/Glyph';

export function Course() {
  const { t, rich, num } = useT();
  const [params, setParams] = useSearchParams();
  const lessons = useProgress((s) => s.lessons);
  const startLevel = useProgress((s) => s.profile?.startLevel ?? 'A1');
  const next = nextLesson(lessons, startLevel);
  const param = params.get('level') as CEFR | null;
  const levelId: CEFR = param && CEFR_LEVELS.includes(param) ? param : (next?.level.id ?? startLevel);
  const level = getLevel(levelId);
  let n = 0;
  const levelAll = lessonsOfLevel(level.id).length;
  const levelDone = lessonsOfLevel(level.id).filter((r) => lessons[r.lesson.id]).length;
  const root = useRef<HTMLDivElement>(null);
  useStaggerIn(root, '.unit-head, .lesson-row', [levelId], { stagger: 0.03 });

  return (
    <div className="page" ref={root}>
      <div className="page-head with-object">
        <h1>{t('courseTitle')}</h1>
        <p>{t('courseSub')}</p>
        <Icon3D name="learn" size={108} eager />
      </div>

      <div className="level-tabs" role="tablist">
        {LEVELS.map((l) => {
          const all = lessonsOfLevel(l.id);
          const done = all.filter((r) => lessons[r.lesson.id]).length;
          return (
            <button
              key={l.id}
              role="tab"
              aria-selected={l.id === levelId}
              className={cx('level-tab', l.id === levelId && 'active')}
              style={{ color: `var(--lvl-${l.id})` }}
              onClick={() => setParams({ level: l.id })}
            >
              <Icon3D name={`level-${l.id}`} size={64} eager className={done || l.id === levelId ? undefined : 'muted3d'} />
              <span className="code">{l.id}</span>
              <span className="name">{rich(l.title)}</span>
              <span className="level-tab-meter" aria-hidden="true">
                <span style={{ width: `${all.length ? (done / all.length) * 100 : 0}%` }} />
              </span>
            </button>
          );
        })}
      </div>

      <section className="card-hero level-room" style={{ ['--tint' as string]: `var(--lvl-${level.id})` }}>
        <div className="level-room-copy">
          <LevelTag level={level.id} />
          <h2>{rich(level.title)}</h2>
          <p className="muted">{rich(level.description)}</p>
          <div className="level-room-facts">
            <span>
              <b className="num">
                {num(levelDone)}
                <small>/{num(levelAll)}</small>
              </b>
              {t('lessonsWord')}
            </span>
            <span>
              <b className="num">{num(level.units.length)}</b>
              {t('unitsWord')}
            </span>
            <span>
              <b className="num">{num(level.hours)}</b>
              {t('hoursWord')}
            </span>
          </div>
        </div>
        <Icon3D name={`level-${level.id}`} size={260} eager className="level-room-gem" />
      </section>

      {level.units.map((unit, ui) => {
        const done = unit.lessons.filter((l) => lessons[l.id]).length;
        return (
          <section key={unit.id} className="unit-block">
            <div className="unit-head" style={{ ['--unit-color' as string]: `var(--lvl-${level.id})` }}>
              <span className="unit-num">{String(ui + 1).padStart(2, '0')}</span>
              <div className="grow">
                <div className="tiny faint">{t('unit')}</div>
                <h3 className="unit-title">{rich(unit.title)}</h3>
              </div>
              <div style={{ width: 96 }}>
                <ProgressBar value={done / unit.lessons.length} thin />
                <div className="tiny faint" style={{ textAlign: 'end', marginTop: 4 }}>
                  {num(done)}/{num(unit.lessons.length)}
                </div>
              </div>
            </div>
            {unit.lessons.map((lesson) => {
              n += 1;
              const rec = lessons[lesson.id];
              const isNext = next?.lesson.id === lesson.id;
              return (
                <Link key={lesson.id} to={`/lesson/${lesson.id}`} className={cx('lesson-row', isNext && 'next glow-border')}>
                  <div className={cx('lesson-icon', rec && 'done', isNext && 'next')}>{rec ? <Glyph name="check" size={20} /> : num(n)}</div>
                  <div className="grow">
                    <div className="bold">{rich(lesson.title)}</div>
                    <div className="small faint">
                      {lesson.vocab.length} {t('words')}
                      {lesson.grammar && <> · {rich(lesson.grammar.title)}</>}
                    </div>
                  </div>
                  {rec ? <Stars score={rec.bestScore} /> : isNext ? <span className="chip active">{t('recommended')}</span> : null}
                </Link>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
