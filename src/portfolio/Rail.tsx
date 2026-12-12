import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { DNA_ROUTE_CONFIG } from '../components/DNAHelix/dnaRouteConfig';
import { mountField } from '../features/intro/field';

const sections = [...DNA_ROUTE_CONFIG['/'].sections, { id: 'contact', label: 'Contact', color: '#87ecc8' }];

function StaticStrands() {
  const points = Array.from({length: 181}, (_, i) => ({ y: i * 5, x: 96 * Math.sin(i * .12) }));
  return <svg viewBox="-160 0 320 600" aria-hidden="true" stroke="#76deff" fill="none">
    <g>
    {[-1, 1].map(side => <polyline key={side} points={points.map(p => `${side*p.x},${p.y}`).join(' ')} strokeWidth="6" strokeDasharray="2 2" />)}
    {points.filter((_, i) => i % 4 === 0).map(p => <path key={p.y} d={`M${p.x} ${p.y} H${-p.x}`} />)}
    </g>
  </svg>;
}

export function Rail({ paused, reduced, intro }: { paused: boolean; reduced: boolean; intro: boolean }) {
  const rail = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stopped = useRef(paused);
  const renderer = useRef<ReturnType<typeof mountField>>(undefined);
  const updateMotion = useRef<() => void>(() => {});
  const [fallback, setFallback] = useState(false);
  const [current, setCurrent] = useState(0);

  useLayoutEffect(() => {
    const container = rail.current!;
    const anchors = sections.map(s => document.getElementById(s.id)!);
    const field = fallback ? undefined : mountField(canvas.current!, document.body, reduced, () => setFallback(true), 'rail');
    const strands = container.querySelector('svg g');
    renderer.current = field;
    let frame = 0;
    function measure() {
      frame = 0;
      const mobile = innerWidth <= 760;
      const fraction = Math.min(1, Math.max(0, scrollY / (anchors[0].offsetHeight * .77)));
      const fold = reduced ? Number(fraction > .55) : fraction * fraction * (3 - 2 * fraction);
      const range = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const progress = reduced ? 0 : Math.min(1, Math.max(0, scrollY / range));
      container.style.setProperty('--fold', String(fold));
      container.style.setProperty('--progress', String(progress));
      field?.setRail(mobile ? 0 : fold, progress);
      strands?.setAttribute('transform', `translate(0 ${-progress * 2 * Math.PI * 5 / .12})`);
      field?.pause(stopped.current || (mobile && fraction === 1));
      let index = 0;
      anchors.forEach((el, i) => { if (el.getBoundingClientRect().top <= innerHeight * .38) index = i; });
      if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) index = anchors.length - 1;
      setCurrent(index);
    }
    function update() { if (!frame) frame = requestAnimationFrame(measure); }
    updateMotion.current = update;
    measure();
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener('scroll', update, {passive: true});
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      cancelAnimationFrame(frame);
      observer.disconnect();
      field?.dispose();
    };
  }, [fallback, reduced]);

  useLayoutEffect(() => {
    if (intro) renderer.current?.restart();
    stopped.current = paused;
    updateMotion.current();
  }, [paused, intro]);

  return <nav ref={rail} className="strand" data-testid="dna-rail" aria-label="Home sections">
    <div className="helix">{fallback ? <StaticStrands /> : <canvas ref={canvas} aria-hidden="true" />}</div>
    <div className="markers">
      {sections.map(({id, label, color}, i) => <a key={id} href={`#${id}`} style={{'--marker':color} as CSSProperties}
        aria-current={i === current ? 'location' : undefined}>
        <span>{i === 0 ? 'Home' : label}</span><i />
      </a>)}
    </div>
  </nav>;
}
