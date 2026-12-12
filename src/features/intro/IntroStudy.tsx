import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BEAT_CONFIGS as beats } from '../topology/topologyConfig';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { mountField } from './field';
import './study.css';

const last = beats.length - 1;

export function IntroStudy({ onExit }: { onExit?: () => void } = {}) {
  const reduced = usePrefersReducedMotion();
  const overlay = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [available, setAvailable] = useState(true);
  const [departing, setDeparting] = useState(false);
  const field = useRef<ReturnType<typeof mountField>>(undefined);

  useEffect(() => {
    if (!available) return;
    field.current = mountField(canvas.current!, scroller.current!, reduced, () => setAvailable(false));
    return () => field.current?.dispose();
  }, [available, reduced]);

  useEffect(() => field.current?.pause(paused), [paused, reduced]);

  useEffect(() => {
    if (!departing || !onExit) return;
    if (!available || reduced) { onExit(); return; }
    const timeout = window.setTimeout(onExit, 1800);
    window.addEventListener('resize', onExit);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener('resize', onExit);
    };
  }, [departing, available, reduced, onExit]);

  const go = useCallback((index: number, instant = false) => {
    if (departing) { if (instant) onExit?.(); return; }
    if (index > last && onExit) {
      const target = document.querySelector('.helix canvas')?.getBoundingClientRect();
      if (instant || reduced || paused || !available || !field.current || !canvas.current?.clientHeight ||
          !target?.width || !target.height || window.scrollY > 1) return onExit();
      setDeparting(true);
      field.current.flyTo(target, onExit);
      return;
    }
    const el = scroller.current!;
    el.scrollTo({ top: index * el.clientHeight, behavior: reduced || instant ? 'instant' : 'smooth' });
  }, [reduced, onExit, departing, paused, available]);

  // Listen across the overlay so the footer buttons also accept wheel input.
  useEffect(() => {
    const root = overlay.current!;
    const el = scroller.current!;
    let previous = -Infinity;
    let lastStep = -Infinity;
    let direction = 0;
    let travel = 0;
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (e.timeStamp - previous > 160 || direction !== Math.sign(e.deltaY)) {
        direction = Math.sign(e.deltaY);
        travel = 0;
        lastStep = -Infinity;
      }
      previous = e.timeStamp;
      // Let the snap settle, then require fresh travel to filter trackpad inertia.
      if (e.timeStamp - lastStep < 650) return;
      travel += Math.abs(e.deltaY) * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1);
      if (travel < (lastStep === -Infinity ? 32 : 96)) return;
      lastStep = e.timeStamp;
      travel = 0;
      go(Math.round(el.scrollTop / el.clientHeight) + direction);
    }
    root.addEventListener('wheel', wheel, { passive: false });
    return () => root.removeEventListener('wheel', wheel);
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
    <main ref={overlay} className={`study${departing ? ' departing' : ''}`} data-testid="intro-overlay" data-visual={available}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="study-scroll" inert={departing} ref={scroller} tabIndex={0} role="region" aria-label="Intro chapters"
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
      <nav className="beat-track" aria-label="Jump to chapter" inert={departing}>
        {beats.map((beat, i) => <button key={beat.label} aria-label={`${i + 1} of ${beats.length}: ${beat.label}`}
          aria-current={active === i ? 'step' : undefined} onClick={() => go(i, Math.abs(i-active) > 1)} />)}
      </nav>
      <footer inert={departing}>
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
        <button className="study-skip" data-testid="skip-intro" onClick={onExit ? () => go(last + 1, active !== last) : skipOrReplay}>
          {active === last ? (onExit ? 'Enter site' : 'Replay Intro') : 'Skip Intro'}
        </button>
      </footer>
    </main>
  );
}
