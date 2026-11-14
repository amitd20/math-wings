import { useEffect } from 'react';
import { ACHIEVEMENT_BY_ID } from '../../achievements/definitions';
import { audio } from '../../audio/audio';
import { AvatarView, Badge, Ltr } from '../../components/ui';
import { useAppData } from '../../data/store';
import { rankOf } from '../../data/selectors';
import { useT, type StringKey } from '../../i18n';
import { goBack, navigate } from '../../router';
import { getLastResult } from '../../session';

export function ResultsScreen() {
  const t = useT();
  const data = useAppData();
  const res = getLastResult();

  useEffect(() => {
    if (!res) navigate('/', { replace: true });
    else if (res.newRewards.length > 0) setTimeout(() => audio.play('reward'), 400);
  }, [res]);
  if (!res) return null;

  const user = data.users.find((u) => u.id === res.record.userId);
  const modeRank = rankOf(res.mode, res.record.userId, data.users, data.games);
  const totalRank = rankOf('total', res.record.userId, data.users, data.games);
  const modeName = t(`mode.${res.mode}.name` as StringKey);

  return (
    <div className="screen results-screen">
      <main className="screen-body center">
        <h1 className="results-title">{t('results.title')}</h1>
        {user && <AvatarView avatarId={user.avatarId} face={user.faceImage} size={110} alt={user.name} />}
        <p className="muted">{modeName}</p>
        <div className="big-score">
          <Ltr>{res.record.score}</Ltr>
          {res.newBest && <span className="new-best">🎉 {t('results.newBest')}</span>}
        </div>
        <div className="stat-grid">
          <div className="stat">
            <span>{t('results.correct')}</span>
            <strong><Ltr>{res.record.correct}</Ltr></strong>
          </div>
          <div className="stat">
            <span>{t('results.streak')}</span>
            <strong><Ltr>{res.record.bestStreak}</Ltr></strong>
          </div>
          <div className="stat">
            <span>{t('results.rankMode', { mode: t(`mode.${res.mode}.short` as StringKey) })}</span>
            <strong>{modeRank ? <Ltr>#{modeRank.position}</Ltr> : '–'}</strong>
          </div>
          <div className="stat">
            <span>{t('results.rankTotal')}</span>
            <strong>{totalRank ? <Ltr>#{totalRank.position}</Ltr> : '–'}</strong>
          </div>
        </div>

        {res.newRewards.length > 0 && (
          <section className="new-rewards">
            <h2>{t('results.newRewards')}</h2>
            <div className="badge-list">
              {res.newRewards.map((id, i) => (
                <Badge
                  key={id}
                  icon={ACHIEVEMENT_BY_ID.get(id)?.icon ?? '⭐'}
                  name={t(`ach.${id}.name` as StringKey)}
                  desc={t(`ach.${id}.desc` as StringKey)}
                  locked={false}
                  reveal={i}
                />
              ))}
            </div>
          </section>
        )}

        <div className="button-row">
          <button className="btn primary big" onClick={() => navigate(`/play/${res.mode}`, { replace: true })}>
            ↻ {t('results.playAgain')}
          </button>
          <button className="btn" onClick={() => goBack('/modes')}>
            {t('results.changeMode')}
          </button>
          <button className="btn ghost" onClick={() => navigate('/', { replace: true })}>
            🏠 {t('results.home')}
          </button>
        </div>
      </main>
    </div>
  );
}
