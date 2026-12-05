import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Icon3D, type IconName } from '../components/Icon3D';
import { Forward, Glyph } from '../components/Glyph';
import { LESSONS, getLesson } from '../content';
import { buildLessonSession } from '../lib/practice';
import { wordCount, cx } from '../lib/util';
import { useT } from '../i18n';
import { useProgress } from '../store/progress';
import { Session, type SessionStats } from '../components/exercises/Session';
import { SpeakPractice } from '../components/exercises/Exercises';
import { Dialogue, GrammarCard, VocabCard } from '../components/LessonParts';
import { En, LevelTag, NotFound } from '../components/ui';
import { LogoMark } from '../components/Logo';
import { CountUp } from '../components/fx/CountUp';
import { confetti } from '../components/fx/Celebrate';
import { scrollToElement, scrollToTop } from '../motion/MotionProvider';
import { useStaggerIn } from '../motion/hooks';

type Step = 'learn' | 'practice' | 'produce' | 'done';
const STEPS: Step[] = ['learn', 'practice', 'produce', 'done'];

export function LessonPage() {
  const { id = '' } = useParams();
  const ref = getLesson(id);
  if (!ref) return <NotFound />;
  // Remount on lesson change so all state resets.
  return <LessonFlow key={id} lessonId={id} />;
}

function LessonFlow({ lessonId }: { lessonId: string }) {
  const { t, rich, num, lang } = useT();
  const navigate = useNavigate();
  const ref = getLesson(lessonId)!;
  const { lesson, unit, level } = ref;
  const completeLesson = useProgress((s) => s.completeLesson);
  const addXp = useProgress((s) => s.addXp);
  const recordAnswer = useProgress((s) => s.recordAnswer);
  const srs = useProgress((s) => s.srs);
  const learner = useProgress((s) => s.profile?.name);

  const [step, setStep] = useState<Step>('learn');
  const [stats, setStats] = useState<SessionStats | null>(null);
  const [sessionSeed, setSessionSeed] = useState(() => Date.now());
  const items = useMemo(() => buildLessonSession(lesson, sessionSeed), [lesson, sessionSeed]);
  const [writing, setWriting] = useState('');
  const [showModel, setShowModel] = useState(false);
  const [bonus, setBonus] = useState(0);
  const newWords = useRef(0);

  const rtl = lang === 'ar';
  const nextRef = LESSONS[ref.index + 1];
  const score = stats && stats.total ? stats.firstTryCorrect / stats.total : 0;

  const finishLesson = () => {
    newWords.current = lesson.vocab.filter((v) => !srs[v.id]).length;
    let b = 20;
    if (score >= 0.999) b += 10;
    if (lesson.writing && wordCount(writing) >= lesson.writing.minWords) b += 15;
    setBonus(b);
    addXp(b);
    completeLesson(
      lesson.id,
      score,
      lesson.vocab.map((v) => v.id),
    );
    setStep('done');
    scrollToTop();
    setTimeout(() => confetti(undefined, score >= 0.7 ? 90 : 40), 300);
  };

  const pageRef = useRef<HTMLDivElement>(null);
  useStaggerIn(pageRef, '.lesson-hero, .page-head, .card, .feedback', [step]);

  const stepIdx = STEPS.indexOf(step);
  const stepLabels = [t('stepLearn'), t('stepPractice'), t('stepProduce'), t('stepDone')];

  if (step === 'practice') {
    return (
      <div className="page">
        <Session
          items={items}
          onQuit={() => setStep('learn')}
          onFinish={(s) => {
            setStats(s);
            setStep('produce');
            scrollToTop();
          }}
        />
      </div>
    );
  }

  return (
    <div className="page page-narrow" ref={pageRef}>
      <div className="stepper" aria-label="progress">
        {STEPS.map((s, i) => (
          <div key={s} className={cx('step', i < stepIdx && 'done', i === stepIdx && 'current')}>
            <div className="bar" />
            {stepLabels[i]}
          </div>
        ))}
      </div>

      {step === 'learn' && (
        <>
          <section className="lesson-hero" style={{ ['--tint' as string]: `var(--lvl-${level.id})` }}>
            <div className="lesson-hero-copy">
              <div className="showcase-meta">
                <LevelTag level={level.id} />
                <span className="muted">
                  {t('unit')} · {rich(unit.title)}
                </span>
              </div>
              <h1>{rich(lesson.title)}</h1>
              {lang === 'ar' && <En className="lesson-hero-en">{lesson.title.en}</En>}
              <div className="lesson-cando">
                <div className="eyebrow">{t('objectives')}</div>
                <ul>
                  {lesson.objectives.map((o, i) => (
                    <li key={i}>
                      <Glyph name="check" size={16} />
                      <span>{rich(o)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <Icon3D name={`level-${level.id}`} size={150} eager className="lesson-hero-gem" />
          </section>

          <nav className="lesson-index" aria-label={t('stepLearn')}>
            {(
              [
                lesson.dialogue && { id: 'sec-dialogue', icon: 'roleplay', label: t('dialogue') },
                { id: 'sec-vocab', icon: 'vocabulary', label: `${t('vocabulary')} · ${num(lesson.vocab.length)}` },
                lesson.grammar && { id: 'sec-grammar', icon: 'grammar', label: t('grammar') },
                { id: 'sec-start', icon: 'practice', label: t('exercisesCount', { count: num(items.length) }) },
              ].filter(Boolean) as { id: string; icon: IconName; label: string }[]
            ).map((x) => (
              <button key={x.id} className="lesson-index-item" onClick={() => scrollToElement(document.getElementById(x.id), -90)}>
                <Icon3D name={x.icon} size={34} />
                <span>{x.label}</span>
              </button>
            ))}
          </nav>

          {lesson.dialogue && (
            <div className="card" id="sec-dialogue">
              <div className="card-title">
                <Icon3D name="roleplay" size={34} /> {t('dialogue')}
              </div>
              <Dialogue lines={lesson.dialogue} />
            </div>
          )}

          <div className="card" id="sec-vocab">
            <div className="card-title">
              <Icon3D name="vocabulary" size={34} /> {t('vocabulary')} <span className="badge neutral">{num(lesson.vocab.length)}</span>
            </div>
            <div className="vocab-grid">
              {lesson.vocab.map((v) => (
                <VocabCard key={v.id} item={v} />
              ))}
            </div>
          </div>

          {lesson.grammar && (
            <div className="card" id="sec-grammar">
              <div className="card-title">
                <Icon3D name="grammar" size={34} /> {t('grammar')}
              </div>
              <GrammarCard grammar={lesson.grammar} />
            </div>
          )}

          <div className="feedback start-bar" id="sec-start">
            <div className="row spread">
              <span className="row" style={{ gap: 8 }}>
                <Icon3D name="practice" size={36} />
                <span className="muted small">{t('exercisesCount', { count: num(items.length) })}</span>
              </span>
              <button
                className="btn btn-primary btn-lg"
                onClick={() => {
                  setSessionSeed(Date.now());
                  setStep('practice');
                  scrollToTop();
                }}
              >
                {t('startPractice')} <Forward rtl={rtl} />
              </button>
            </div>
          </div>
        </>
      )}

      {step === 'produce' && (
        <>
          <div className="page-head with-object">
            <span className="eyebrow">{t('stepProduce')}</span>
            <h1>{rich(lesson.title)}</h1>
            <p>{t('speakingHint')}</p>
            <Icon3D name="pronunciation" size={108} eager />
          </div>
          <div className="card">
            <div className="card-title">
              <Icon3D name="pronunciation" size={34} /> {t('speakingTitle')}
            </div>
            <div className="stack" style={{ gap: 18 }}>
              {lesson.speaking.map((s, i) => (
                <div key={i} style={{ borderBottom: '1px dashed var(--border)', paddingBottom: 12 }}>
                  <SpeakPractice
                    text={s}
                    compact
                    onDone={(r) => {
                      if (r.skipped || r.selfReported) return;
                      recordAnswer(`${lesson.id}#speak${i}`, 'speaking', r.correct);
                      if (r.correct) addXp(5);
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {lesson.writing && (
            <div className="card">
              <div className="card-title">
                <Icon3D name="spelling" size={34} /> {t('writingTitle')}
              </div>
              <p className="bold">{rich(lesson.writing.prompt)}</p>
              <textarea
                className="textarea en"
                dir="ltr"
                placeholder={t('writingPlaceholder')}
                value={writing}
                onChange={(e) => setWriting(e.target.value)}
                spellCheck
              />
              <div className="row spread small" style={{ marginTop: 6 }}>
                <span style={{ color: wordCount(writing) >= lesson.writing.minWords ? 'var(--success)' : 'var(--text-3)' }}>
                  {t('wordCount', { count: num(wordCount(writing)), min: num(lesson.writing.minWords) })}
                </span>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowModel((v) => !v)}>
                  <Glyph name={showModel ? 'eye-off' : 'eye'} size={16} /> {showModel ? t('hideModel') : t('showModel')}
                </button>
              </div>
              <div className="bold small" style={{ marginTop: 12 }}>
                {t('selfCheck')}
              </div>
              <ul className="rule-list small">
                {lesson.writing.checklist.map((c, i) => (
                  <li key={i}>{rich(c)}</li>
                ))}
              </ul>
              {showModel && (
                <div className="note info" style={{ marginTop: 10 }}>
                  <En as="div">
                    <div style={{ whiteSpace: 'pre-line' }}>{lesson.writing.model}</div>
                  </En>
                </div>
              )}
              <p className="faint tiny" style={{ marginTop: 10 }}>
                {t('writingNote')}
              </p>
            </div>
          )}

          <div className="ex-actions">
            <button className="btn btn-primary btn-lg" onClick={finishLesson}>
              {t('finishLesson')} <Glyph name="check" size={18} />
            </button>
          </div>
        </>
      )}

      {step === 'done' && stats && (
        <div className={cx('card celebrate certificate', score >= 0.999 && 'is-perfect')} style={{ ['--tint' as string]: `var(--lvl-${level.id})` }}>
          <div className="cert-top">
            <span className="cert-issuer">
              <LogoMark size={28} /> {t('certKicker')}
            </span>
            <span className="cert-no num">
              <span dir="ltr">{lesson.id.toUpperCase()}</span> ·{' '}
              {new Date().toLocaleDateString(lang === 'ar' ? 'ar' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
          <div className="emoji cert-seal">
            <Icon3D name={score >= 0.7 ? `level-${level.id}` : 'practice'} size={150} eager />
          </div>
          <h1>{t('lessonComplete')}</h1>
          <div className="cert-title display">{rich(lesson.title)}</div>
          {learner && (
            <div className="cert-awarded">
              <span>{t('certAwarded')}</span> <b>{learner}</b>
            </div>
          )}
          <div className="result-stats">
            <div className="result-stat">
              <Icon3D name="accuracy" size={48} />
              <div className="tiny faint">{t('accuracy')}</div>
              <div className="v" style={{ color: 'var(--success)' }}>
                <CountUp to={Math.round(score * 100)} trigger="mount" suffix={lang === 'ar' ? '٪' : '%'} />
              </div>
            </div>
            <div className="result-stat">
              <Icon3D name="xp" size={48} />
              <div className="tiny faint">{t('xpEarned')}</div>
              <div className="v" style={{ color: 'var(--accent-text)' }}>
                <CountUp to={stats.xp + bonus} trigger="mount" prefix="+" />
              </div>
            </div>
            <div className="result-stat">
              <Icon3D name="vocabulary" size={48} />
              <div className="tiny faint">{t('wordsAdded')}</div>
              <div className="v" style={{ color: 'var(--primary)' }}>
                <CountUp to={newWords.current} trigger="mount" />
              </div>
            </div>
          </div>
          {score >= 0.999 && (
            <p className="bold" style={{ color: 'var(--success)' }}>
              {t('perfectLesson')}
            </p>
          )}
          <div className="row row-wrap" style={{ justifyContent: 'center' }}>
            <Link to={`/learn?level=${level.id}`} className="btn">
              {t('backToCourse')}
            </Link>
            {nextRef && (
              <button className="btn btn-primary btn-lg" onClick={() => navigate(`/lesson/${nextRef.lesson.id}`)}>
                {t('nextLesson')} <Forward rtl={rtl} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
