import { useRef, useState } from 'react';
import { ACHIEVEMENTS } from '../../achievements/definitions';
import { audio } from '../../audio/audio';
import { AVATAR_IDS, type AvatarId } from '../../avatars/avatars';
import { AvatarView, Badge, Ltr, Modal, Screen } from '../../components/ui';
import { actions, isNameTaken, notify, useAppData } from '../../data/store';
import { BOARD_IDS, userStats } from '../../data/selectors';
import { formatDate, useLang, useT, type StringKey } from '../../i18n';
import { goBack, navigate } from '../../router';
import { FaceCropper } from './FaceCropper';

type Mode = 'create' | 'edit' | 'view';

export function UserScreen({ mode, userId }: { mode: Mode; userId?: string }) {
  const t = useT();
  const lang = useLang();
  const data = useAppData();
  const user = userId ? data.users.find((u) => u.id === userId) : undefined;

  const [name, setName] = useState(user?.name ?? '');
  const [avatarId, setAvatarId] = useState<AvatarId>(user?.avatarId ?? 'bird');
  const [face, setFace] = useState<string | undefined>(user?.faceImage);
  const [touched, setTouched] = useState(false);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);

  if (mode !== 'create' && !user) {
    return (
      <Screen title={t('user.viewTitle')}>
        <p className="empty">–</p>
      </Screen>
    );
  }

  const readOnly = mode === 'view';
  const trimmed = name.trim();
  const nameError = !trimmed
    ? t('user.nameRequired')
    : trimmed.length > 16
      ? t('user.nameTooLong')
      : isNameTaken(trimmed, user?.id)
        ? t('user.nameTaken')
        : null;

  const save = () => {
    setTouched(true);
    if (nameError) return;
    audio.play('click');
    if (mode === 'create') actions.createUser({ name: trimmed, avatarId, faceImage: face });
    else if (user) actions.updateUser(user.id, { name: trimmed, avatarId, faceImage: face });
    goBack('/');
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) setCropFile(f);
  };

  const title = mode === 'create' ? t('user.createTitle') : mode === 'edit' ? t('user.editTitle') : t('user.viewTitle');
  const stats = user ? userStats(user.id, data.users, data.games) : null;
  const earned = new Map(user?.achievements.map((a) => [a.id, a.unlockedAt]) ?? []);

  return (
    <Screen title={title}>
      <section className="card user-hero">
        <AvatarView avatarId={avatarId} face={face} size={130} alt={name} />
        {readOnly ? (
          <h2 className="user-big-name">{user!.name}</h2>
        ) : (
          <div className="field">
            <label htmlFor="name">{t('user.name')}</label>
            <input
              id="name"
              className={`input ${touched && nameError ? 'invalid' : ''}`}
              value={name}
              maxLength={16}
              placeholder={t('user.namePlaceholder')}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setTouched(true)}
              autoComplete="off"
            />
            {touched && nameError && <span className="error">⚠ {nameError}</span>}
          </div>
        )}
      </section>

      {!readOnly && (
        <>
          <section className="card">
            <h3>{t('user.chooseAvatar')}</h3>
            <div className="avatar-picker" role="radiogroup">
              {AVATAR_IDS.map((id) => (
                <button
                  key={id}
                  role="radio"
                  aria-checked={id === avatarId}
                  className={`avatar-option ${id === avatarId ? 'selected' : ''}`}
                  onClick={() => {
                    audio.play('click');
                    setAvatarId(id);
                  }}
                >
                  <AvatarView avatarId={id} face={face} size={64} />
                  <span>{t(`user.avatar.${id}` as StringKey)}</span>
                  {id === avatarId && <span className="check" aria-hidden>✓</span>}
                </button>
              ))}
            </div>
          </section>

          <section className="card">
            <h3>📷 {t('user.addFace')}</h3>
            {cropFile ? (
              <FaceCropper
                file={cropFile}
                onDone={(url) => {
                  setFace(url);
                  setCropFile(null);
                }}
                onCancel={() => setCropFile(null)}
                onError={() => {
                  setCropFile(null);
                  notify(t('user.photoError'), { kind: 'error', icon: '⚠️' });
                }}
              />
            ) : (
              <div className="button-row">
                <button className="btn" onClick={() => cameraRef.current?.click()}>
                  📸 {t('user.takePhoto')}
                </button>
                <button className="btn" onClick={() => uploadRef.current?.click()}>
                  🖼️ {t('user.uploadPhoto')}
                </button>
                {face && (
                  <button className="btn ghost" onClick={() => setFace(undefined)}>
                    ✕ {t('user.removeFace')}
                  </button>
                )}
              </div>
            )}
            <input ref={cameraRef} type="file" accept="image/*" capture="user" hidden onChange={onFile} />
            <input ref={uploadRef} type="file" accept="image/*" hidden onChange={onFile} />
            <p className="muted small">🔒 {t('user.privacy')}</p>
          </section>
        </>
      )}

      {stats && user && (
        <>
          <section className="card">
            <h3>📊 {t('user.stats')}</h3>
            <div className="stat-grid">
              {BOARD_IDS.map((b) => {
                const s = stats.boards[b];
                const label = b === 'total' ? t('user.totalRank') : t(`mode.${b}.name` as StringKey);
                return (
                  <button
                    key={b}
                    className={`stat clickable ${b === 'total' ? 'wide' : ''}`}
                    onClick={() => navigate(`/ranks?tab=${b}`)}
                  >
                    <span>{label}</span>
                    <strong>{s.position ? <Ltr>#{s.position}</Ltr> : t('user.noRank')}</strong>
                    <small>{t('user.score', { n: s.score })}</small>
                  </button>
                );
              })}
              <div className="stat">
                <span>{t('user.gamesPlayed')}</span>
                <strong><Ltr>{stats.gamesPlayed}</Ltr></strong>
              </div>
              <div className="stat">
                <span>{t('user.totalCorrect')}</span>
                <strong><Ltr>{stats.totalCorrect}</Ltr></strong>
              </div>
              <div className="stat">
                <span>{t('user.bestStreak')}</span>
                <strong><Ltr>{stats.bestStreak}</Ltr></strong>
              </div>
            </div>
          </section>

          <section className="card">
            <h3>
              🏅 {t('user.rewards')} <Ltr className="muted">({earned.size}/{ACHIEVEMENTS.length})</Ltr>
            </h3>
            <div className="badge-list">
              {[...ACHIEVEMENTS]
                .sort((a, b) => Number(earned.has(b.id)) - Number(earned.has(a.id)))
                .map((a) => {
                  const at = earned.get(a.id);
                  return (
                    <Badge
                      key={a.id}
                      icon={a.icon}
                      name={t(`ach.${a.id}.name` as StringKey)}
                      desc={t(`ach.${a.id}.desc` as StringKey)}
                      locked={at === undefined}
                      earnedText={at !== undefined ? t('user.earnedOn', { date: formatDate(at, lang) }) : undefined}
                    />
                  );
                })}
            </div>
          </section>
        </>
      )}

      {!readOnly && (
        <div className="button-row sticky-actions">
          <button className="btn primary big" onClick={save} disabled={touched && !!nameError}>
            ✓ {t('common.save')}
          </button>
          <button className="btn ghost" onClick={() => goBack('/')}>
            {t('common.cancel')}
          </button>
        </div>
      )}

      {mode === 'edit' && user && (
        <>
          <button className="btn danger" onClick={() => setConfirmDelete(true)}>
            🗑 {t('user.delete')}
          </button>
          <Modal open={confirmDelete} title={t('user.delete')} onClose={() => setConfirmDelete(false)}>
            <p>{t('user.deleteConfirm', { name: user.name })}</p>
            <div className="button-row">
              <button
                className="btn danger"
                onClick={() => {
                  actions.deleteUser(user.id);
                  navigate('/', { replace: true });
                }}
              >
                {t('common.delete')}
              </button>
              <button className="btn" onClick={() => setConfirmDelete(false)} autoFocus>
                {t('common.cancel')}
              </button>
            </div>
          </Modal>
        </>
      )}
    </Screen>
  );
}
