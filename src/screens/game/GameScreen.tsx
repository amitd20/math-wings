import { useCallback, useEffect, useRef, useState } from 'react';
import { ACHIEVEMENT_BY_ID } from '../../achievements/definitions';
import { evaluateLive } from '../../achievements/evaluator';
import { audio } from '../../audio/audio';
import { loadAvatarImage } from '../../avatars/avatars';
import { Ltr, Modal } from '../../components/ui';
import { MODES, type ModeId } from '../../config/modes';
import { LIVES } from '../../config/physics';
import { actions, getData, notify } from '../../data/store';
import { bestScores } from '../../data/selectors';
import { easterEgg, GIGGLE_COUNT } from '../../game/easterEggs';
import { GameEngine } from '../../game/engine';
import { GIGGLE_STEP_MS, type RunStats, type SimEvent } from '../../game/sim';
import { formatEquation } from '../../math/equations';
import { translate, useT } from '../../i18n';
import { goBack, navigate, setNavigationBlocker } from '../../router';
import { setLastResult } from '../../session';

interface Hud {
  equation: string;
  revealed: boolean;
  result: 'correct' | 'wrong' | null;
  lives: number;
  score: number;
}

export function GameScreen({ modeId, userId }: { modeId: ModeId; userId: string }) {
  const t = useT();
  const mode = MODES[modeId];
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<Hud>({ equation: '', revealed: false, result: null, lives: LIVES, score: 0 });
  const [paused, setPaused] = useState(false);
  const [banner, setBanner] = useState<{ text: string; key: number } | null>(null);
  const [gameKey, setGameKey] = useState(0);
  const pausedRef = useRef(false);
  const liveUnlocked = useRef<string[]>([]);

  const pause = useCallback(() => {
    const e = engineRef.current;
    if (!e || pausedRef.current || e.sim.phase === 'over') return;
    e.pause();
    pausedRef.current = true;
    setPaused(true);
    audio.stopMusic();
  }, []);

  const resume = useCallback(() => {
    const e = engineRef.current;
    if (!e) return;
    audio.unlock();
    e.resume();
    pausedRef.current = false;
    setPaused(false);
    audio.startMusic();
  }, []);

  // Create the engine (once per game).
  useEffect(() => {
    let disposed = false;
    const canvas = canvasRef.current!;
    const wrap = wrapRef.current!;
    const user = getData().users.find((u) => u.id === userId);
    liveUnlocked.current = [];
    pausedRef.current = false;
    setPaused(false);
    let engine: GameEngine | null = null;
    let ro: ResizeObserver | null = null;

    const lang = getData().settings.lang;
    const onEvent = (e: SimEvent) => {
      switch (e.type) {
        case 'question':
          setHud((h) => ({ ...h, equation: formatEquation(e.question.equation), revealed: false, result: null }));
          break;
        case 'countdown':
          audio.play(e.value > 0 ? 'tick' : 'go');
          break;
        case 'flap':
          audio.play('flap');
          break;
        case 'judged':
          setHud((h) => ({
            ...h,
            equation: formatEquation(e.question.equation, true),
            revealed: true,
            result: e.correct ? 'correct' : 'wrong',
            score: e.run.score,
          }));
          audio.play(e.correct ? 'correct' : 'wrong');
          {
            const egg = easterEgg(e.question.equation);
            if (egg === 'sixSeven') {
              audio.sixSeven(() => {
                // Match the wobble to the recorded giggle's length when there is one.
                engine?.giggle(GIGGLE_COUNT, audio.giggleClipMs() ?? GIGGLE_COUNT * GIGGLE_STEP_MS);
                audio.giggle(GIGGLE_COUNT, GIGGLE_STEP_MS);
              });
            } else if (egg === 'twenty') {
              audio.twenty();
            }
          }
          checkLive(e.run);
          break;
        case 'strike':
          setHud((h) => ({ ...h, lives: e.run.lives }));
          if (e.reason === 'ground') audio.play('strike');
          if (navigator.vibrate) navigator.vibrate(60);
          break;
        case 'stage':
          audio.play('levelUp');
          setBanner({
            text: e.stage.lanes === 3 && e.stage.stage === 2 ? translate(lang, 'game.threeLanes') : translate(lang, 'game.levelUp'),
            key: Date.now(),
          });
          if (engine) checkLive({ ...engine.sim.run, maxLanes: e.stage.lanes });
          break;
        case 'gameOver':
          audio.stopMusic();
          audio.play('gameOver');
          finish(e.run);
          break;
      }
    };

    const checkLive = (run: RunStats) => {
      const u = getData().users.find((x) => x.id === userId);
      if (!u) return;
      const have = [...u.achievements.map((a) => a.id), ...liveUnlocked.current];
      const ids = evaluateLive({ ...run, mode: modeId }, have);
      if (ids.length === 0) return;
      liveUnlocked.current.push(...ids);
      actions.unlock(userId, ids);
      audio.play('reward');
      for (const id of ids) {
        const def = ACHIEVEMENT_BY_ID.get(id);
        notify(translate(lang, 'game.newReward', { name: translate(lang, `ach.${id}.name` as never) }), {
          icon: def?.icon, kind: 'reward',
        });
      }
    };

    const finish = (run: RunStats) => {
      const before = bestScores(getData().games).get(userId)?.[modeId]?.score ?? 0;
      const { record, unlocked } = actions.recordGame({
        userId, mode: modeId, score: run.score, correct: run.correct, wrong: run.wrong, strikes: run.strikes,
        bestStreak: run.bestStreak, maxLanes: run.maxLanes, comebackCorrect: run.comebackCorrect,
        durationMs: Math.round(run.durationMs), playedAt: Date.now(),
      });
      setLastResult({
        record, mode: modeId, newBest: run.score > before && run.score > 0,
        newRewards: [...liveUnlocked.current, ...unlocked],
      });
      navigate('/results', { replace: true });
    };

    const debug = new URLSearchParams(location.search).has('debug') || location.hash.includes('debug=1');
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    loadAvatarImage(user?.avatarId ?? 'bird', user?.faceImage)
      .catch(() => null)
      .then((img) => {
        if (disposed) return;
        engine = new GameEngine(canvas, { mode, avatarImage: img, onEvent, debug, reducedMotion });
        engineRef.current = engine;
        // Debug builds expose the engine for manual testing in the console.
        if (debug) (window as unknown as { __mwEngine?: GameEngine }).__mwEngine = engine;
        const doResize = () => {
          const r = wrap.getBoundingClientRect();
          engine!.resize(r.width, r.height);
        };
        ro = new ResizeObserver(doResize);
        ro.observe(wrap);
        doResize();
        engine.start();
        audio.startMusic();
      });

    return () => {
      disposed = true;
      ro?.disconnect();
      engine?.destroy();
      engineRef.current = null;
      audio.stopMusic();
    };
  }, [modeId, userId, mode, gameKey]);

  // Keyboard, visibility and back-button handling.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        if (!pausedRef.current) {
          audio.unlock();
          engineRef.current?.flap();
        }
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        if (pausedRef.current) resume();
        else pause();
      }
    };
    const onVis = () => {
      if (document.hidden) pause();
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', pause);
    // Back button: pause first; a second back (while paused) leaves the game.
    setNavigationBlocker(() => {
      if (pausedRef.current) return false;
      pause();
      return true;
    });
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', pause);
      setNavigationBlocker(null);
    };
  }, [pause, resume]);

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    audio.unlock();
    if (!pausedRef.current) engineRef.current?.flap();
  };

  const restart = () => {
    setHud({ equation: '', revealed: false, result: null, lives: LIVES, score: 0 });
    setGameKey((k) => k + 1);
  };

  return (
    <div className="game-screen">
      <div className="hud" role="status">
        <div className="hud-side">
          <div className="hearts" aria-label={t('game.lives', { n: hud.lives })}>
            {Array.from({ length: LIVES }, (_, i) => (
              <span key={i} className={`heart ${i < hud.lives ? '' : 'lost'}`} aria-hidden>
                {i < hud.lives ? '❤️' : '🤍'}
              </span>
            ))}
          </div>
        </div>
        <div className={`hud-equation ${hud.revealed ? `revealed ${hud.result}` : ''}`}>
          <Ltr>{hud.equation}</Ltr>
          {hud.revealed && (
            <span className="hud-mark" aria-hidden>
              {hud.result === 'correct' ? '✓' : '✗'}
            </span>
          )}
        </div>
        <div className="hud-side hud-end">
          <div className="hud-score">
            <small>{t('game.score')}</small>
            <Ltr>{hud.score}</Ltr>
          </div>
          <button className="icon-btn pause-btn" onClick={pause} aria-label={t('game.pause')}>
            ⏸
          </button>
        </div>
        {banner && (
          <div key={banner.key} className="level-banner" onAnimationEnd={() => setBanner(null)}>
            {banner.text}
          </div>
        )}
      </div>
      <div className="play-area" ref={wrapRef} onPointerDown={onPointerDown}>
        <canvas ref={canvasRef} key={gameKey} />
      </div>
      <Modal open={paused} title={t('game.paused')} onClose={resume}>
        <div className="stack">
          <button className="btn primary big" onClick={resume} autoFocus>
            ▶ {t('game.resume')}
          </button>
          <button className="btn" onClick={restart}>
            ↻ {t('game.restart')}
          </button>
          <button className="btn ghost" onClick={() => goBack('/modes')}>
            {t('game.quit')}
          </button>
        </div>
      </Modal>
    </div>
  );
}
