import { audio } from '../../audio/audio';
import { Ltr, Screen } from '../../components/ui';
import { MODES, MODE_IDS, type ModeId } from '../../config/modes';
import { useAppData } from '../../data/store';
import { bestScores } from '../../data/selectors';
import { useT, type StringKey } from '../../i18n';
import { navigate } from '../../router';

export function ModeScreen({ userId }: { userId: string }) {
  const t = useT();
  const data = useAppData();
  const user = data.users.find((u) => u.id === userId);
  const best = bestScores(data.games).get(userId);

  const choose = (id: ModeId) => {
    audio.unlock();
    audio.play('click');
    if (user && !user.seenTutorial) navigate(`/howto?next=${encodeURIComponent(`/play/${id}`)}`);
    else navigate(`/play/${id}`);
  };

  return (
    <Screen title={t('modes.title')}>
      <div className="mode-grid">
        {MODE_IDS.map((id) => {
          const m = MODES[id];
          const b = best?.[id]?.score ?? 0;
          return (
            <button key={id} className={`mode-card mode-${id}`} onClick={() => choose(id)}>
              <span className="mode-example">
                <Ltr>{m.example} = ?</Ltr>
              </span>
              <span className="mode-name">{t(`mode.${id}.name` as StringKey)}</span>
              <span className="stars" aria-label={t('modes.difficulty', { n: m.stars })}>
                {'★'.repeat(m.stars)}
                <span className="stars-off">{'★'.repeat(4 - m.stars)}</span>
              </span>
              <span className="mode-meta">
                <span>{t('modes.points', { n: m.multiplier })}</span>
                <span className="mode-best">{b > 0 ? `🏆 ${t('modes.best', { n: b })}` : t('modes.noBest')}</span>
              </span>
            </button>
          );
        })}
      </div>
    </Screen>
  );
}
