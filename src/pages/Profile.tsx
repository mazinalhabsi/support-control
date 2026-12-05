import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon3D, type IconName } from '../components/Icon3D';
import { ACHIEVEMENTS } from '../lib/achievements';
import { isMastered } from '../lib/srs/fsrs';
import { englishVoices } from '../lib/speech';
import { useSpeak } from '../hooks/useSpeech';
import { useT } from '../i18n';
import { currentLevel, exportData, useProgress, type MotionPref, type Theme } from '../store/progress';
import { COURSE_STATS, LEVELS } from '../content';
import type { CEFR } from '../content/types';
import type { StringKey } from '../i18n/strings';
import { LogoMark } from '../components/Logo';
import { useReducedMotion } from '../motion/MotionProvider';
import { ConfirmButton, LevelTag, Segmented, Switch } from '../components/ui';
import { cx } from '../lib/util';

function useVoices() {
  const [voices, setVoices] = useState(() => englishVoices());
  useEffect(() => {
    if (typeof speechSynthesis === 'undefined') return;
    const update = () => setVoices(englishVoices());
    speechSynthesis.addEventListener?.('voiceschanged', update);
    const id = setTimeout(update, 500);
    return () => {
      speechSynthesis.removeEventListener?.('voiceschanged', update);
      clearTimeout(id);
    };
  }, []);
  return voices;
}

export function Profile() {
  const { t, pick, num, lang } = useT();
  const s = useProgress();
  const { speak } = useSpeak();
  const voices = useVoices();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const profile = s.profile!;

  const mastered = Object.values(s.srs).filter(isMastered).length;
  const reviews = Object.values(s.reviewsByDay).reduce((a, b) => a + b, 0);
  const accentVoices = voices.filter((v) => v.lang.replace('_', '-').toLowerCase() === s.settings.accent.toLowerCase());

  const download = () => {
    const blob = new Blob([JSON.stringify(exportData(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `talaqa-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const upload = async (file: File) => {
    try {
      const ok = s.importData(JSON.parse(await file.text()));
      setMsg(ok ? t('importOk') : t('importFail'));
    } catch {
      setMsg(t('importFail'));
    }
  };

  const stats: { label: string; v: number; of?: number; icon: IconName }[] = [
    { label: t('totalXp'), v: s.totalXp, icon: 'xp' },
    { label: t('longestStreak'), v: s.streak.longest, icon: 'streak' },
    { label: t('lessonsDone'), v: Object.keys(s.lessons).length, of: COURSE_STATS.lessons, icon: 'learn' },
    { label: t('wordsLearned'), v: Object.keys(s.srs).length, icon: 'vocabulary' },
    { label: t('wordsMastered'), v: mastered, icon: 'trophy' },
    { label: t('totalReviews'), v: reviews, icon: 'review' },
  ];

  const level = currentLevel(profile.startLevel, Object.keys(s.lessons));
  const levelInfo = LEVELS.find((l) => l.id === level);
  const issued = new Date(profile.createdAt).toLocaleDateString(lang === 'ar' ? 'ar' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="page">
      <section className="profile-hero" style={{ ['--tint' as string]: `var(--lvl-${level})` }}>
        <Passport
          name={profile.name}
          level={level}
          levelTitle={levelInfo ? pick(levelInfo.title) : ''}
          goal={t(`goal_${profile.goal}` as StringKey)}
          issued={issued}
          xp={s.totalXp}
          streak={s.streak.longest}
          lessons={Object.keys(s.lessons).length}
          createdAt={profile.createdAt}
        />
        <div className="profile-stats">
          {stats.map((x) => (
            <div key={x.label} className="profile-stat">
              <Icon3D name={x.icon} size={40} />
              <span className="big-number">
                {num(x.v)}
                {x.of ? <span className="faint small"> / {num(x.of)}</span> : null}
              </span>
              <span className="faint small">{x.label}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="vitrine">
        <div className="vitrine-head">
          <div>
            <h2>
              {t('achievements')}{' '}
              <span className="vitrine-count num">
                {num(Object.keys(s.achievements).length)}/{num(ACHIEVEMENTS.length)}
              </span>
            </h2>
            <p className="vitrine-sub">{t('vitrineSub')}</p>
          </div>
          <Icon3D name="trophy" size={84} />
        </div>
        <div className="ach-grid">
          {ACHIEVEMENTS.map((a) => {
            const got = s.achievements[a.id];
            return (
              <div key={a.id} className={cx('ach', !got && 'locked')} title={pick(a.description)}>
                <div className="medal">
                  <Icon3D name={a.icon} size={62} />
                </div>
                <div className="bold small">{pick(a.title)}</div>
                <div className="tiny faint">{pick(a.description)}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-2" style={{ marginTop: 16 }}>
        <div className="card" style={{ marginTop: 0 }}>
          <div className="card-title">
            <Icon3D name="today" size={34} /> {t('settings')}
          </div>
          <div className="field" style={{ marginBottom: 12 }}>
            <label>{t('editName')}</label>
            <input className="input" value={profile.name} onChange={(e) => s.updateProfile({ name: e.target.value })} />
          </div>
          <div className="toggle-row">
            <span className="setting-label">
              <Icon3D name="ex-translate" size={34} />
              {t('interfaceLanguage')}
            </span>
            <Segmented
              value={s.settings.uiLang}
              onChange={(v) => s.setSettings({ uiLang: v })}
              options={[
                { value: 'ar' as const, label: 'العربية' },
                { value: 'en' as const, label: 'English' },
              ]}
            />
          </div>
          <div className="toggle-row">
            <span className="setting-label">
              <Icon3D name="goal" size={34} />
              {t('dailyGoal')}
            </span>
            <Segmented
              value={String(profile.dailyGoal)}
              onChange={(v) => s.updateProfile({ dailyGoal: Number(v) })}
              options={['20', '40', '80', '120'].map((v) => ({ value: v, label: num(Number(v)) }))}
            />
          </div>
          <div className="toggle-row">
            <span className="setting-label">
              <Icon3D name="theme" size={34} />
              {t('theme')}
            </span>
            <Segmented<Theme>
              value={s.settings.theme}
              onChange={(v) => s.setSettings({ theme: v })}
              options={[
                { value: 'system', label: t('themeSystem') },
                { value: 'light', label: t('themeLight') },
                { value: 'dark', label: t('themeDark') },
              ]}
            />
          </div>
          <div className="toggle-row">
            <span className="setting-label">
              <Icon3D name="practice" size={34} />
              {t('motion')}
            </span>
            <Segmented<MotionPref>
              value={s.settings.motion}
              onChange={(v) => s.setSettings({ motion: v })}
              options={[
                { value: 'system', label: t('motionSystem') },
                { value: 'reduced', label: t('motionReduced') },
                { value: 'full', label: t('motionFull') },
              ]}
            />
          </div>
          <div className="toggle-row">
            <span className="setting-label">
              <Icon3D name="listen" size={34} />
              {t('showIPA')}
            </span>
            <Switch checked={s.settings.showIPA} onChange={(v) => s.setSettings({ showIPA: v })} label={t('showIPA')} />
          </div>
          <div className="toggle-row">
            <span className="setting-label">
              <Icon3D name="roleplay" size={34} />
              {t('showTranslations')}
            </span>
            <Switch checked={s.settings.showTranslations} onChange={(v) => s.setSettings({ showTranslations: v })} label={t('showTranslations')} />
          </div>
          <div className="toggle-row">
            <span className="setting-label">
              <Icon3D name="bell" size={34} />
              {t('soundEffects')}
            </span>
            <Switch checked={s.settings.sounds} onChange={(v) => s.setSettings({ sounds: v })} label={t('soundEffects')} />
          </div>
        </div>

        <div className="card" style={{ marginTop: 0 }}>
          <div className="card-title">
            <Icon3D name="audio" size={34} /> {t('voice')}
          </div>
          <div className="toggle-row">
            <span className="setting-label">
              <Icon3D name="pronunciation" size={34} />
              {t('accent')}
            </span>
            <Segmented
              value={s.settings.accent}
              onChange={(v) => s.setSettings({ accent: v, voiceURI: undefined })}
              options={[
                { value: 'en-GB' as const, label: t('accentGB') },
                { value: 'en-US' as const, label: t('accentUS') },
              ]}
            />
          </div>
          <div className="field" style={{ margin: '12px 0' }}>
            <label>{t('voice')}</label>
            <select className="select" value={s.settings.voiceURI ?? ''} onChange={(e) => s.setSettings({ voiceURI: e.target.value || undefined })}>
              <option value="">{t('autoVoice')}</option>
              {(accentVoices.length ? accentVoices : voices).map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>
              {t('speechRate')}: <span className="en">{s.settings.rate.toFixed(2)}×</span>
            </label>
            <input type="range" min={0.6} max={1.3} step={0.05} value={s.settings.rate} onChange={(e) => s.setSettings({ rate: Number(e.target.value) })} />
          </div>
          <button className="btn btn-soft btn-sm" style={{ marginTop: 12 }} onClick={() => speak('Hello! Welcome to Talaqa. Practice makes perfect.')}>
            <Icon3D name="audio" size={24} /> {t('testVoice')}
          </button>

          <hr className="divider" />
          <div className="card-title">
            <Icon3D name="backup" size={34} /> {t('data')}
          </div>
          <p className="small muted">{t('dataNote')}</p>
          <div className="row row-wrap">
            <button className="btn btn-sm" onClick={download}>
              <Icon3D name="backup" size={24} /> {t('exportData')}
            </button>
            <button className="btn btn-sm" onClick={() => fileRef.current?.click()}>
              <Icon3D name="backup" size={24} /> {t('importData')}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void upload(f);
                e.target.value = '';
              }}
            />
            <Link to="/placement" className="btn btn-sm">
              <Icon3D name="placement" size={24} /> {t('retakePlacement')}
            </Link>
          </div>
          {msg && (
            <p className="small" style={{ marginTop: 8 }}>
              {msg}
            </p>
          )}
          <div style={{ marginTop: 14 }}>
            <ConfirmButton className="btn btn-danger btn-sm" onConfirm={s.resetAll} confirmLabel={<>{t('resetConfirm')}</>}>
              <Icon3D name="reset" size={24} /> {t('resetData')}
            </ConfirmButton>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-title">
          <Icon3D name="library" size={34} /> {t('about')}
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          {t('aboutText')} · {num(COURSE_STATS.lessons)} {t('lessons')} · {num(COURSE_STATS.words)} {t('words')}
        </p>
        <Link to="/start" className="btn btn-soft btn-sm" style={{ marginTop: 12 }}>
          {t('aboutPage')}
        </Link>
      </div>
    </div>
  );
}

/** A short, stable document number from the learner's start date. */
function docNumber(createdAt: number): string {
  return `TQ-${(createdAt % 1e7).toString(36).toUpperCase().padStart(5, '0').slice(-5)}`;
}

/** Machine-readable zone, the two lines at the foot of a real passport. */
function mrz(name: string, level: CEFR, xp: number, streak: number, lessons: number): [string, string] {
  const latin =
    name
      .toUpperCase()
      .replace(/[^A-Z]+/g, '<')
      .replace(/^<+|<+$/g, '') || 'LEARNER';
  const fit = (line: string) => (line + '<'.repeat(40)).slice(0, 40);
  return [
    fit(`P<TLQ${latin}<<${level}`),
    fit(`${String(xp).padStart(6, '0')}XP<${String(streak).padStart(3, '0')}D<${String(lessons).padStart(3, '0')}L<<ENG`),
  ];
}

/**
 * The profile as a document: a fluency passport. The level medallion is the
 * portrait, the fields are the learner's own, and the machine-readable zone
 * at the foot spells out their record. It tilts towards the pointer and a
 * holographic band slides across it.
 */
function Passport(props: {
  name: string;
  level: CEFR;
  levelTitle: string;
  goal: string;
  issued: string;
  xp: number;
  streak: number;
  lessons: number;
  createdAt: number;
}) {
  const { t } = useT();
  const reduced = useReducedMotion();
  const [l1, l2] = mrz(props.name, props.level, props.xp, props.streak, props.lessons);
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    e.currentTarget.style.setProperty('--rx', `${(x - 0.5) * 10}deg`);
    e.currentTarget.style.setProperty('--ry', `${(0.5 - y) * 8}deg`);
    e.currentTarget.style.setProperty('--holo', `${x * 100}%`);
  };
  const leave = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty('--rx', '0deg');
    e.currentTarget.style.setProperty('--ry', '0deg');
  };
  return (
    <div className="passport" onPointerMove={move} onPointerLeave={leave}>
      <div className="pp-top">
        <span className="pp-issuer">
          <LogoMark size={30} />
          <span>{t('passportTitle')}</span>
        </span>
        <span className="pp-no num">{docNumber(props.createdAt)}</span>
      </div>
      <div className="pp-main">
        <div className="pp-portrait">
          <Icon3D name={`level-${props.level}`} size={150} eager />
        </div>
        <dl className="pp-fields">
          <div className="pp-wide">
            <dt>{t('passportHolder')}</dt>
            <dd className="pp-name">{props.name}</dd>
          </div>
          <div>
            <dt>{t('passportLevel')}</dt>
            <dd>
              <LevelTag level={props.level} /> {props.levelTitle}
            </dd>
          </div>
          <div>
            <dt>{t('passportGoal')}</dt>
            <dd>{props.goal}</dd>
          </div>
          <div>
            <dt>{t('passportIssued')}</dt>
            <dd>{props.issued}</dd>
          </div>
        </dl>
      </div>
      <div className="pp-mrz en" aria-hidden="true">
        <span>{l1}</span>
        <span>{l2}</span>
      </div>
    </div>
  );
}
