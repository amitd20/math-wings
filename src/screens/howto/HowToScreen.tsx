import { useState } from 'react';
import { audio } from '../../audio/audio';
import { Ltr, Screen } from '../../components/ui';
import { actions, useAppData } from '../../data/store';
import { useT, type StringKey } from '../../i18n';
import { goBack, navigate } from '../../router';

function StepArt({ step }: { step: number }) {
  if (step === 0) {
    return (
      <svg viewBox="0 0 200 140" className="howto-art" aria-hidden>
        <rect width="200" height="140" rx="16" fill="#bfe6ff" />
        <circle cx="80" cy="60" r="20" fill="#ffd23f" stroke="#1d2b53" strokeWidth="3" />
        <path d="M100 58 l12 4 l-12 4z" fill="#fb8500" />
        <path d="M80 100 v-14 M72 92 l8 -8 l8 8" stroke="#1d2b53" strokeWidth="4" fill="none" strokeLinecap="round" />
        <g className="tap-anim">
          <circle cx="150" cy="95" r="16" fill="#fff" stroke="#4f7cff" strokeWidth="4" />
          <circle cx="150" cy="95" r="26" fill="none" stroke="#4f7cff" strokeWidth="2" opacity=".5" />
        </g>
      </svg>
    );
  }
  if (step === 1) {
    return (
      <svg viewBox="0 0 200 140" className="howto-art" aria-hidden>
        <rect width="200" height="140" rx="16" fill="#bfe6ff" />
        <rect x="20" y="14" width="160" height="40" rx="12" fill="#fff" stroke="#1d2b53" strokeWidth="3" />
        <text x="100" y="42" textAnchor="middle" fontSize="24" fontWeight="800" fill="#1d2b53" direction="ltr">7 + 5 = ?</text>
        <text x="100" y="105" textAnchor="middle" fontSize="40">🤔</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 200 140" className="howto-art" aria-hidden>
      <rect width="200" height="140" rx="16" fill="#bfe6ff" />
      <rect x="120" y="0" width="50" height="70" fill="#1faa59" opacity=".6" />
      <rect x="120" y="70" width="50" height="70" fill="#bfe6ff" />
      <rect x="114" y="66" width="62" height="8" fill="#1d2b53" />
      <text x="145" y="44" textAnchor="middle" fontSize="22" fontWeight="800" fill="#1d2b53">12 ✓</text>
      <text x="145" y="112" textAnchor="middle" fontSize="22" fontWeight="800" fill="#1d2b53">13</text>
      <circle cx="70" cy="36" r="16" fill="#ffd23f" stroke="#1d2b53" strokeWidth="3" />
      <path d="M90 36 h20" stroke="#1d2b53" strokeWidth="3" strokeDasharray="4 4" />
    </svg>
  );
}

export function HowToScreen({ next }: { next?: string }) {
  const t = useT();
  const data = useAppData();
  const [step, setStep] = useState(0);
  const userId = data.lastSelectedUserId;

  const finish = () => {
    audio.unlock();
    if (userId) actions.updateUser(userId, { seenTutorial: true });
    if (next) navigate(next, { replace: true });
    else goBack('/');
  };

  const n = step + 1;
  return (
    <Screen title={t('howto.title')}>
      <div className="howto card">
        <StepArt step={step} />
        <h2>
          <Ltr>{n}.</Ltr> {t(`howto.step${n}.title` as StringKey)}
        </h2>
        <p>{t(`howto.step${n}.text` as StringKey)}</p>
        <div className="dots" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className={i === step ? 'on' : ''} />
          ))}
        </div>
        <button
          className="btn primary big"
          onClick={() => {
            audio.play('click');
            if (step < 2) setStep(step + 1);
            else finish();
          }}
        >
          {step < 2 ? t('common.next') : t('common.start')}
        </button>
      </div>
    </Screen>
  );
}
