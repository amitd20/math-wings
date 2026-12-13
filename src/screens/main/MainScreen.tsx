import { audio } from '../../audio/audio';
import { AvatarView } from '../../components/ui';
import { MAX_USERS } from '../../data/schema';
import { gamesPlayedForUser } from '../../data/selectors';
import { actions, useAppData } from '../../data/store';
import { useT } from '../../i18n';
import { navigate } from '../../router';

export function MainScreen() {
  const t = useT();
  const data = useAppData();
  const selected = data.users.find((u) => u.id === data.lastSelectedUserId) ?? null;
  const full = data.users.length >= MAX_USERS;

  return (
    <div className="screen main-screen">
      <main className="screen-body">
        <div className="logo">
          <AvatarView avatarId={selected?.avatarId ?? 'bird'} face={selected?.faceImage} size={84} />
          <div>
            <h1>{t('app.title')}</h1>
            <p>{t('app.subtitle')}</p>
          </div>
        </div>

        <h2 className="section-title">{t('main.choosePlayer')}</h2>
        {data.users.length === 0 && <p className="empty">{t('main.noPlayers')}</p>}
        <div className="user-grid">
          {data.users.map((u) => {
            const isSel = u.id === selected?.id;
            return (
              <div key={u.id} className={`user-card ${isSel ? 'selected' : ''}`}>
                <button
                  className="user-card-main"
                  aria-pressed={isSel}
                  onClick={() => {
                    audio.unlock();
                    audio.play('click');
                    actions.selectUser(u.id);
                  }}
                >
                  <AvatarView avatarId={u.avatarId} face={u.faceImage} size={72} />
                  <span className="user-name">{u.name}</span>
                  <span className="small muted">{t('user.gamesPlayed')}: {gamesPlayedForUser(u.id, data.games)}</span>
                  {isSel && <span className="selected-tag">✓ {t('main.selected')}</span>}
                </button>
                <button
                  className="edit-btn"
                  aria-label={t('main.edit', { name: u.name })}
                  onClick={() => navigate(`/user/${u.id}/edit`)}
                >
                  ✏️
                </button>
              </div>
            );
          })}
          {!full && (
            <button className="user-card new-card" onClick={() => navigate('/user/new')}>
              <span className="plus" aria-hidden>+</span>
              <span className="user-name">{t('main.newPlayer')}</span>
            </button>
          )}
        </div>
        {full && <p className="muted center-text">{t('main.maxPlayers', { max: MAX_USERS })}</p>}

        <div className="main-actions">
          <button
            className="btn primary huge"
            disabled={!selected}
            onClick={() => {
              audio.unlock();
              navigate('/modes');
            }}
          >
            ▶ {t('main.play')}
          </button>
          <div className="button-row">
            <button className="btn" onClick={() => navigate('/ranks')}>
              🏆 {t('main.leaderboard')}
            </button>
            <button className="btn" onClick={() => navigate('/settings')}>
              ⚙️ {t('main.settings')}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
