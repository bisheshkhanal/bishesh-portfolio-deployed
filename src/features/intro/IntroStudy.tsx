import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BEAT_CONFIGS as beats } from '../topology/topologyConfig';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { mountField } from './field';
import './study.css';

const last = beats.length - 1;

export function IntroStudy({ onExit }: { onExit?: () => void } = {}) {
  const reduced = usePrefersReducedMotion();
  const scroller = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [available, setAvailable] = useState(true);
  const field = useRef<ReturnType<typeof mountField>>(undefined);

  useEffect(() => {
    if (!available) return;
    field.current = mountField(canvas.current!, scroller.current!, reduced, () => setAvailable(false));
    return () => field.current?.dispose();
  }, [available, reduced]);

  useEffect(() => field.current?.pause(paused), [paused, reduced]);

  const go = useCallback((index: number, instant = false) => {
    if (index > last && onExit) return onExit();
    const el = scroller.current!;
    el.scrollTo({ top: index * el.clientHeight, behavior: reduced || instant ? 'instant' : 'smooth' });
  }, [reduced, onExit]);

  // A single wheel detent can fall short of the browser's snap threshold.
  // Group trackpad inertia into the same gesture so it advances one beat.
  useEffect(() => {
    const el = scroller.current!;
    let previous = -Infinity;
    let travel = 0;
    let advanced = false;
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (e.timeStamp - previous > 160 || travel * e.deltaY < 0) {
        travel = 0;
        advanced = false;
      }
      previous = e.timeStamp;
      travel += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1);
      if (advanced || Math.abs(travel) < 32) return;
      advanced = true;
      go(Math.round(el.scrollTop / el.clientHeight) + Math.sign(travel));
    }
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [go]);

  useEffect(() => {
    function navigate(e: KeyboardEvent) {
      if (e.metaKey || e.altKey || e.ctrlKey || e.defaultPrevented) return;
      switch (e.key) {
        case 'ArrowRight': case 'ArrowDown': case 'PageDown': go(active + 1); break;
        case 'ArrowLeft': case 'ArrowUp': case 'PageUp': go(active - 1); break;
        case 'Home': go(0); break;
        case 'End': go(last, true); break;
        case 'Escape': go(last + 1, true); break;
        case ' ':
          if (e.target instanceof HTMLButtonElement) return;
          go(active + (e.shiftKey ? -1 : 1)); break;
        default: return;
      }
      e.preventDefault();
    }
    window.addEventListener('keydown', navigate);
    return () => window.removeEventListener('keydown', navigate);
  }, [active, go]);

  function skipOrReplay() {
    if (active !== last) return go(last, true);
    go(0, true);
    field.current?.restart();
  }

  return (
    <main className="study" data-testid="intro-overlay" data-visual={available}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="study-scroll" ref={scroller} tabIndex={0} role="region" aria-label="Intro chapters"
        onScroll={e => {
          const el = e.currentTarget;
          const index = Math.round(el.scrollTop / el.clientHeight);
          setActive(Math.max(0, Math.min(last, index)));
        }}>
        {beats.map(beat => <div className="study-stop" aria-hidden="true" key={beat.label} />)}
      </div>
      <div className="study-copy" aria-live="polite" aria-atomic="true">
        <article key={active}>
          <h1><span>0{active + 1}</span>{beats[active].label}</h1>
          <p>{beats[active].copy}</p>
        </article>
      </div>
      <footer>
        {available && !reduced && (
          <button className="study-pause" aria-label={paused ? 'Resume animation' : 'Pause animation'} onClick={() => setPaused(!paused)}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
              <path d={paused ? 'M5 3 L14 9 L5 15 Z' : 'M6 3 V15 M12 3 V15'} />
            </svg>
          </button>
        )}
        <button className="study-next" onClick={() => go(active === last ? last - 1 : active + 1)}>
          <svg width="14" height="20" viewBox="0 0 14 20" fill="none" stroke="currentColor" aria-hidden="true">
            <path d={active === last ? 'M7 19 V2 M1 8 L7 2 L13 8' : 'M7 1 V18 M1 12 L7 18 L13 12'} />
          </svg>
          {active === last ? 'Back' : active === 0 ? 'Scroll' : 'Next'}
        </button>
        <button className="study-skip" data-testid="skip-intro" onClick={onExit ?? skipOrReplay}>
          {active === last ? (onExit ? 'Enter site' : 'Replay Intro') : 'Skip Intro'}
        </button>
      </footer>
    </main>
  );
}
