import { useEffect, useRef, useState, type ReactNode } from 'react';
import { avatarDataUrl, type AvatarId } from '../avatars/avatars';
import { audio } from '../audio/audio';
import { useNotices } from '../data/store';
import { useLang, useT } from '../i18n';
import { goBack } from '../router';

export function AvatarView({ avatarId, face, size = 80, alt = '' }: { avatarId: AvatarId; face?: string; size?: number; alt?: string }) {
  return (
    <img
      className="avatar-img"
      src={avatarDataUrl(avatarId, face)}
      width={size * 1.2}
      height={size}
      alt={alt}
      draggable={false}
    />
  );
}

/** Math is always shown left-to-right, even in RTL layouts. */
export function Ltr({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <bdi dir="ltr" className={className}>
      {children}
    </bdi>
  );
}

export function Screen({
  title, children, onBack, headerExtra, className = '',
}: { title: string; children: ReactNode; onBack?: () => void; headerExtra?: ReactNode; className?: string }) {
  const t = useT();
  const lang = useLang();
  return (
    <div className={`screen ${className}`}>
      <header className="screen-header">
        <button
          className="icon-btn"
          onClick={() => {
            audio.play('click');
            (onBack ?? (() => goBack()))();
          }}
          aria-label={t('common.back')}
        >
          <span aria-hidden>{lang === 'he' ? '→' : '←'}</span>
        </button>
        <h1>{title}</h1>
        <div className="header-extra">{headerExtra}</div>
      </header>
      <main className="screen-body">{children}</main>
    </div>
  );
}

export function Modal({ open, title, children, onClose }: { open: boolean; title: string; children: ReactNode; onClose?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={tab.id === value}
          className={`tab ${tab.id === value ? 'active' : ''}`}
          onClick={() => {
            audio.play('click');
            onChange(tab.id);
          }}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function Badge({ icon, name, desc, earnedText, locked, reveal }: { icon: string; name: string; desc: string; earnedText?: string; locked: boolean; reveal?: number }) {
  return (
    <div
      className={`badge ${locked ? 'locked' : 'earned'} ${reveal !== undefined ? 'reveal' : ''}`}
      style={reveal !== undefined ? { animationDelay: `${reveal * 0.25}s` } : undefined}
    >
      <div className="badge-icon" aria-hidden>
        {locked ? '🔒' : icon}
      </div>
      <div className="badge-text">
        <strong>{name}</strong>
        <span>{desc}</span>
        {earnedText && <small>{earnedText}</small>}
      </div>
    </div>
  );
}

export function Toasts() {
  const notices = useNotices();
  return (
    <div className="toasts" aria-live="polite">
      {notices.map((n) => (
        <div key={n.id} className={`toast ${n.kind ?? 'info'}`}>
          {n.icon && <span aria-hidden>{n.icon}</span>} {n.text}
        </div>
      ))}
    </div>
  );
}

/** A button that must be held down for `ms` (protects destructive actions from accidental taps). */
export function HoldButton({ ms = 3000, label, onComplete }: { ms?: number; label: string; onComplete: () => void }) {
  const [progress, setProgress] = useState(0);
  const timer = useRef<number | null>(null);
  const start = useRef(0);

  const stop = () => {
    if (timer.current !== null) cancelAnimationFrame(timer.current);
    timer.current = null;
    setProgress(0);
  };
  const tick = () => {
    const p = Math.min(1, (performance.now() - start.current) / ms);
    setProgress(p);
    if (p >= 1) {
      timer.current = null;
      onComplete();
      return;
    }
    timer.current = requestAnimationFrame(tick);
  };
  useEffect(() => stop, []);

  return (
    <button
      className="btn danger hold-btn"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = performance.now();
        timer.current = requestAnimationFrame(tick);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="hold-fill" style={{ transform: `scaleX(${progress})` }} />
      <span className="hold-label">{label}</span>
    </button>
  );
}

export function Toggle({ label, checked, onChange, onText, offText }: { label: string; checked: boolean; onChange: (v: boolean) => void; onText: string; offText: string }) {
  return (
    <label className="toggle-row">
      <span>{label}</span>
      <button
        role="switch"
        aria-checked={checked}
        className={`switch ${checked ? 'on' : ''}`}
        onClick={() => onChange(!checked)}
      >
        <span className="knob" />
        <span className="switch-text">{checked ? onText : offText}</span>
      </button>
    </label>
  );
}
