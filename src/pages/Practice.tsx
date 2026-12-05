import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LESSONS } from '../content';
import { buildMixedSession, type PracticeItem } from '../lib/practice';
import { useT } from '../i18n';
import { useProgress, weakestSkill } from '../store/progress';
import { Session, type SessionStats } from '../components/exercises/Session';
import { EmptyState } from '../components/ui';
import { Icon3D } from '../components/Icon3D';

export function Practice() {
  const { t, num, pct } = useT();
  const lessons = useProgress((s) => s.lessons);
  const mistakes = useProgress((s) => s.mistakes);
  const skills = useProgress((s) => s.skills);
  const [items, setItems] = useState<PracticeItem[] | null>(null);
  const [result, setResult] = useState<SessionStats | null>(null);

  const done = LESSONS.filter((r) => lessons[r.lesson.id]).map((r) => r.lesson);
  const weak = weakestSkill(skills);
  const mistakeKeys = Object.entries(mistakes)
    .sort((a, b) => b[1].count - a[1].count || b[1].lastAt - a[1].lastAt)
    .map(([k]) => k);

  const start = () => {
    setResult(null);
    setItems(buildMixedSession(done, mistakeKeys, weak, 15));
  };

  if (items) {
    return (
      <div className="page">
        <Session
          items={items}
          onQuit={() => setItems(null)}
          onFinish={(s) => {
            setResult(s);
            setItems(null);
          }}
        />
      </div>
    );
  }

  return (
    <div className="page page-narrow">
      <div className="page-head with-object">
        <h1>{t('practiceTitle')}</h1>
        <p>{t('practiceSub')}</p>
        <Icon3D name="practice" size={108} eager />
      </div>

      {result && (
        <div className="card celebrate" style={{ marginBottom: 16 }}>
          <div className="emoji">
            <Icon3D name="xp" size={130} eager />
          </div>
          <h2>{t('sessionComplete')}</h2>
          <div className="result-stats" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div className="result-stat">
              <Icon3D name="accuracy" size={48} />
              <div className="tiny faint">{t('accuracy')}</div>
              <div className="v" style={{ color: 'var(--success)' }}>
                {pct(result.firstTryCorrect / Math.max(1, result.total))}
              </div>
            </div>
            <div className="result-stat">
              <Icon3D name="xp" size={48} />
              <div className="tiny faint">{t('xpEarned')}</div>
              <div className="v" style={{ color: 'var(--accent-text)' }}>
                +{num(result.xp)}
              </div>
            </div>
          </div>
        </div>
      )}

      {done.length === 0 ? (
        <EmptyState icon="lock" title={t('needLessons')}>
          <Link to="/learn" className="btn btn-primary" style={{ marginTop: 10 }}>
            {t('navLearn')}
          </Link>
        </EmptyState>
      ) : (
        <section className="brief">
          <div className="brief-row">
            <div className="brief-item">
              <Icon3D name="ex-fix" size={72} />
              <div>
                <div className="big-number">{num(mistakeKeys.length)}</div>
                <div className="small muted">{t('mistakesToFix')}</div>
              </div>
            </div>
            <div className="brief-item">
              <Icon3D name="accuracy" size={72} />
              <div>
                <div className="bold" style={{ fontSize: '1.2rem' }}>
                  {weak ? t(`skill_${weak}`) : '—'}
                </div>
                <div className="small muted">{t('weakestSkill')}</div>
              </div>
            </div>
          </div>
          <button className="btn btn-primary btn-lg btn-block" onClick={start}>
            {result ? t('practiceAgain') : t('startSession')}
          </button>
        </section>
      )}
    </div>
  );
}
