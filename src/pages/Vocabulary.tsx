import { useMemo, useState } from 'react';
import { VOCAB } from '../content';
import { CEFR_LEVELS, type CEFR } from '../content/types';
import { isMastered, type SrsCard } from '../lib/srs/fsrs';
import { useT } from '../i18n';
import { useProgress } from '../store/progress';
import { AudioButton, En, LevelTag, SearchField, Segmented } from '../components/ui';
import { cx } from '../lib/util';
import type { StringKey } from '../i18n/strings';
import { Icon3D, type IconName } from '../components/Icon3D';

type Status = 'all' | 'notInDeck' | 'learning' | 'mastered';
const PAGE = 60;

function statusOf(card: SrsCard | undefined): Exclude<Status, 'all'> {
  if (!card) return 'notInDeck';
  return isMastered(card) ? 'mastered' : 'learning';
}

const STATUS_LABEL: Record<Exclude<Status, 'all'>, StringKey> = {
  notInDeck: 'notInDeck',
  learning: 'stateLearning',
  mastered: 'stateMastered',
};
const STATUS_COLOR: Record<Exclude<Status, 'all'>, string> = {
  notInDeck: 'var(--text-3)',
  learning: 'var(--accent-text)',
  mastered: 'var(--success)',
};
const STATUS_ICON: Record<Exclude<Status, 'all'>, IconName> = {
  notInDeck: 'vocabulary',
  learning: 'review',
  mastered: 'trophy',
};

export function Vocabulary() {
  const { t, num } = useT();
  const srs = useProgress((s) => s.srs);
  const addCards = useProgress((s) => s.addCards);
  const showIPA = useProgress((s) => s.settings.showIPA);
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState<CEFR | 'all'>('all');
  const [status, setStatus] = useState<Status>('all');
  const [limit, setLimit] = useState(PAGE);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VOCAB.filter((v) => {
      if (level !== 'all' && v.level !== level) return false;
      if (status !== 'all' && statusOf(srs[v.item.id]) !== status) return false;
      if (q && !v.item.word.toLowerCase().includes(q) && !v.item.ar.includes(q)) return false;
      return true;
    });
  }, [query, level, status, srs]);
  const counts = useMemo(() => {
    const c = { notInDeck: 0, learning: 0, mastered: 0 };
    for (const v of VOCAB) c[statusOf(srs[v.item.id])]++;
    return c;
  }, [srs]);

  return (
    <div className="page">
      <div className="page-head with-object">
        <h1>{t('vocabTitle')}</h1>
        <p>{t('vocabSub', { count: num(VOCAB.length) })}</p>
        <Icon3D name="vocabulary" size={108} eager />
      </div>
      <div className="deck-strip">
        {(['notInDeck', 'learning', 'mastered'] as const).map((k) => (
          <button key={k} className={cx('deck-tab', status === k && 'active')} onClick={() => setStatus(status === k ? 'all' : k)} aria-pressed={status === k}>
            <Icon3D name={STATUS_ICON[k]} size={56} />
            <span>
              <b className="num">{num(counts[k])}</b>
              <span className="small muted">{t(STATUS_LABEL[k])}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="stack" style={{ marginBottom: 18 }}>
        <SearchField id="vocab-search" placeholder={t('search')} value={query} onChange={setQuery} />
        <div className="row row-wrap spread">
          <Segmented
            value={level}
            onChange={setLevel}
            options={[{ value: 'all' as const, label: t('all') }, ...CEFR_LEVELS.map((l) => ({ value: l, label: <span className="en">{l}</span> }))]}
          />
          <span className="faint small">
            {num(rows.length)} {t('words')}
          </span>
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {rows.length === 0 && (
          <p className="muted center" style={{ padding: 20 }}>
            {t('noResults')}
          </p>
        )}
        {rows.slice(0, limit).map(({ item, level: lvl }) => {
          const st = statusOf(srs[item.id]);
          return (
            <div key={item.id} className="lexicon-row">
              <AudioButton text={item.word} size="sm" />
              <div className="grow lexicon-word">
                <div className="row row-wrap" style={{ gap: 10, alignItems: 'baseline' }}>
                  <En className="lexicon-head">{item.word}</En>
                  {showIPA && item.ipa && <span className="ipa">{item.ipa}</span>}
                  <span className="lexicon-pos en">{item.pos}</span>
                </div>
                <div className="small muted" dir="rtl" style={{ textAlign: 'start' }}>
                  {item.ar}
                </div>
              </div>
              <LevelTag level={lvl} />
              {st === 'notInDeck' ? (
                <button className="btn btn-soft btn-sm" onClick={() => addCards([item.id])}>
                  + {t('addToDeck')}
                </button>
              ) : (
                <span className="chip" style={{ color: STATUS_COLOR[st] }}>
                  {t(STATUS_LABEL[st])}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {rows.length > limit && (
        <div className="center" style={{ marginTop: 14 }}>
          <button className="btn" onClick={() => setLimit((l) => l + PAGE)}>
            {t('more')} ({num(rows.length - limit)})
          </button>
        </div>
      )}
    </div>
  );
}
