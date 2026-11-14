import { useState } from 'react';
import { audio } from '../../audio/audio';
import { HoldButton, Modal, Screen, Toggle } from '../../components/ui';
import { actions, notify, useAppData } from '../../data/store';
import { translate, useT } from '../../i18n';
import { navigate } from '../../router';

export function SettingsScreen() {
  const t = useT();
  const { settings } = useAppData();
  const [confirm, setConfirm] = useState(false);

  return (
    <Screen title={t('settings.title')}>
      <section className="card settings-list">
        <Toggle
          label={`🔊 ${t('settings.sound')}`}
          checked={settings.sound}
          onText={t('settings.on')}
          offText={t('settings.off')}
          onChange={(v) => {
            actions.setSettings({ sound: v });
            audio.unlock();
          }}
        />
        <Toggle
          label={`🎵 ${t('settings.music')}`}
          checked={settings.music}
          onText={t('settings.on')}
          offText={t('settings.off')}
          onChange={(v) => actions.setSettings({ music: v })}
        />
        <div className="toggle-row">
          <span>🌐 {t('settings.language')}</span>
          <div className="segmented">
            <button className={settings.lang === 'he' ? 'active' : ''} aria-pressed={settings.lang === 'he'} onClick={() => actions.setSettings({ lang: 'he' })}>
              עברית
            </button>
            <button className={settings.lang === 'en' ? 'active' : ''} aria-pressed={settings.lang === 'en'} onClick={() => actions.setSettings({ lang: 'en' })}>
              English
            </button>
          </div>
        </div>
      </section>

      <button className="btn big" onClick={() => navigate('/howto')}>
        ❓ {t('settings.tutorial')}
      </button>

      <button className="btn danger" onClick={() => setConfirm(true)}>
        🗑 {t('settings.reset')}
      </button>

      <Modal open={confirm} title={t('settings.reset')} onClose={() => setConfirm(false)}>
        <p>⚠️ {t('settings.resetConfirm')}</p>
        <div className="stack">
          <HoldButton
            label={t('settings.holdToReset')}
            onComplete={() => {
              actions.resetAll();
              setConfirm(false);
              notify(translate(settings.lang, 'settings.resetDone'), { icon: '✓' });
              navigate('/', { replace: true });
            }}
          />
          <button className="btn" onClick={() => setConfirm(false)} autoFocus>
            {t('common.cancel')}
          </button>
        </div>
      </Modal>
    </Screen>
  );
}
