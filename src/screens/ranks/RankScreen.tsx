import { useState } from 'react';
import { AvatarView, Ltr, Screen, Tabs } from '../../components/ui';
import { useAppData } from '../../data/store';
import { BOARD_IDS, rankOf, topN, type BoardId } from '../../data/selectors';
import { useT, type StringKey } from '../../i18n';
import { navigate } from '../../router';

const MEDALS = ['🥇', '🥈', '🥉'];

export function RankScreen({ initialTab }: { initialTab?: string }) {
  const t = useT();
  const data = useAppData();
  const [tab, setTab] = useState<BoardId>(
    BOARD_IDS.includes(initialTab as BoardId) ? (initialTab as BoardId) : 'total',
  );
  const rows = topN(tab, data.users, data.games, 5);
  const me = data.lastSelectedUserId;
  const myRank = me ? rankOf(tab, me, data.users, data.games) : null;
  const showMine = myRank && myRank.position > 5;

  const label = (b: BoardId) => (b === 'total' ? t('board.total') : t(`mode.${b}.short` as StringKey));

  const row = (e: { userId: string; position: number; score: number }, mine = false) => {
    const u = data.users.find((x) => x.id === e.userId)!;
    return (
      <li key={e.userId + (mine ? '-me' : '')}>
        <button
          className={`rank-row pos-${e.position} ${e.userId === me ? 'is-me' : ''}`}
          onClick={() => navigate(`/user/${u.id}`)}
        >
          <span className="rank-pos">
            {e.position <= 3 && <span aria-hidden>{MEDALS[e.position - 1]}</span>}
            <Ltr>{e.position}</Ltr>
          </span>
          <AvatarView avatarId={u.avatarId} face={u.faceImage} size={48} />
          <span className="rank-name">{u.name}</span>
          <span className="rank-score">
            <Ltr>{e.score}</Ltr>
          </span>
        </button>
      </li>
    );
  };

  return (
    <Screen title={t('ranks.title')}>
      <Tabs tabs={BOARD_IDS.map((b) => ({ id: b, label: label(b) }))} value={tab} onChange={setTab} />
      {tab !== 'total' && <p className="muted center-text">{t(`mode.${tab}.name` as StringKey)}</p>}
      {rows.length === 0 ? (
        <p className="empty">🏁 {t('ranks.empty')}</p>
      ) : (
        <ol className="rank-list">{rows.map((e) => row(e))}</ol>
      )}
      {showMine && (
        <>
          <p className="muted center-text">{t('ranks.you')}</p>
          <ol className="rank-list">{row(myRank, true)}</ol>
        </>
      )}
    </Screen>
  );
}
