import { useLayoutEffect, useRef } from 'react';

// All illustrations share a 600 by 340 drawing surface. Keep the point positions
// deterministic so the small Work previews match their full-page counterparts.
function draw(canvas: HTMLCanvasElement, name: string) {
  const ctx = canvas.getContext('2d')!;
  const {cos, sin, PI} = Math;
  const tau = PI * 2;
  let state = 39;
  const rand = () => (state = state * 16807 % 2147483647) / 2147483647;
  ctx.setTransform(2, 0, 0, 2, 600, 340);
  ctx.clearRect(-300, -170, 600, 340);
  ctx.globalCompositeOperation = 'lighter';
  function dot(x: number, y: number, alpha: number, size = 1.6) {
    ctx.globalAlpha = Math.min(1, Math.max(0, alpha));
    ctx.fillRect(x, y, size, size);
  }
  ctx.fillStyle = '#bad9ff';
  for (let i = 0; i < 1100; i++) dot(rand()*600-300, rand()*340-170, rand()*.27, rand()*2);

  if (name === 'ragebaiter') {
    // Two voice prints converge and scatter along their opposing edges.
    for (const sign of [-1,1]) {
      ctx.fillStyle = sign < 0 ? '#ff7047' : '#549dff';
      for (let row = 0; row < 115; row++) {
        const t = row / 114;
        for (let j = 0; j < 230; j++) {
          const u = j/230;
          const x = 290*u - 20 + 36*sin(t*6 + u*3) * (1-u);
          const y = (t-.5)*245 + 43*sin(t*7+u*9)*sin(u*PI) + 21*cos(13*u-3*t);
          const noise = rand()**9 * 49;
          dot(sign*x + noise*(rand()-.5), sign*y + noise*(rand()-.5), (.25+.6*rand())*(1-u**3), 1.65);
        }
      }
    }
  } else if (name === 'securewebsuite') {
    for (let j = 0; j < 44; j++) {
      ctx.fillStyle = j%3 ? '#38cfc6' : '#b2fff3';
      for (let i = -160; i < 160; i+=2) {
        dot(i, 33*sin(i*.018 + j*.09) + .45*j - 12, rand()*.6, rand()*2.2);
      }
    }
    for (const side of [-1,1]) {
      for (let layer = -3; layer <= 3; layer++) {
        ctx.fillStyle = layer === 0 ? '#ccfffc' : '#43ecdb';
        for (let i = -30; i <= 30; i++) for (let j = -30; j <= 30; j++) {
          dot(side*165 + (i-j)*1.55, layer*25 + (i+j)*.82, Math.max(Math.abs(i),Math.abs(j)) === 30 ? 1 : rand()*.37);
        }
      }
    }
  } else if (name === 'onepiecedle') {
    ctx.rotate(.33);
    for (let i=0; i<720; i++) {
      const a = tau*i/720;
      ctx.fillStyle = '#ffd291';
      for (const r of [112,116,137,145]) dot(cos(a)*r, sin(a)*r, rand()*.7);
      if (i%6 === 0) for (let r = 121; r < (i%30 ? 126 : 136); r++) dot(cos(a)*r, sin(a)*r, .6);
    }
    for (let i=0; i<8; i++) {
      ctx.rotate(PI/4);
      for (let j=0; j<2300; j++) {
        const s = rand();
        ctx.fillStyle = j%2 ? '#ffbd58' : '#fff5df';
        dot((j%2 ? -1 : 1)*rand()*(1-s)*28, s*(i%2 ? 155 : 85), (j%2 ? .18 : .54)*rand());
      }
    }
  } else if (name === 'betterimpostor') {
    ctx.rotate(-.22);
    for (let i = -2; i<=2; i++) for (let j = -1; j<=1; j++) {
      const odd = i===1 && j===0;
      ctx.fillStyle = odd ? '#ffa76b' : '#b595ff';
      for (let k = 0; k<2100; k++) {
        const a = 2.39996*k;
        const r = Math.sqrt(1-(k/1050-1)**2) * (odd ? 44 : 34);
        dot(i*96+r*cos(a), j*91+r*sin(a), (.12+rand()*.65)*(k/1800 + .25));
      }
    }
  } else {
    ctx.fillStyle = name === 'contact' ? '#64deee' : '#b9cfff';
    for (let i=0; i<350; i++) for (let j=0; j<90; j++) {
      const t = j/90, x = i/350;
      const y = 72*sin(x*8+t*4) + 42*cos(x*14-t*2) + (t-.5)*95;
      dot(x*600-300, y, (.3+.58*rand()) * Math.sin(PI*x));
    }
  }
}

// Deflect narrow slices of the cached point cloud around the pointer. The
// original illustration stays intact for the route transition and for touch.
function ripple(node: HTMLCanvasElement) {
  if (!node.closest('a')) return;
  const still = document.createElement('canvas');
  let frame = 0, strength = 0, target = 0, x = 600, y = 340;
  const ctx = node.getContext('2d')!;
  ctx.resetTransform();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  function paint() {
    strength += (target - strength) * .14;
    ctx.clearRect(0,0,node.width,node.height);
    if (strength < .01 && !target) {
      ctx.drawImage(still,0,0);
      frame = 0;
      return;
    }
    for (let row=0; row<node.height; row+=4) {
      const distance = (row-y)/145;
      const drift = strength * Math.exp(-distance*distance);
      const shift = Math.sin(row*.13) * drift * 14;
      const spread = drift * .16;
      ctx.drawImage(still,0,row,node.width,4, shift-x*spread,row,node.width*(1+spread),4);
    }
    frame = Math.abs(strength-target) > .005 ? requestAnimationFrame(paint) : 0;
  }
  function move(e: PointerEvent) {
    if (e.pointerType === 'touch' || matchMedia('(prefers-reduced-motion: reduce)').matches || node.closest('[data-paused=true]')) return;
    if (still.width !== node.width) {
      still.width = node.width;
      still.height = node.height;
      still.getContext('2d')!.drawImage(node,0,0);
    }
    const rect = node.getBoundingClientRect();
    x = (e.clientX-rect.left)*node.width/rect.width;
    y = (e.clientY-rect.top)*node.height/rect.height;
    target = 1;
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function leave() {
    target = 0;
    if (strength && !frame) frame = requestAnimationFrame(paint);
  }
  node.addEventListener('pointermove',move);
  node.addEventListener('pointerleave',leave);
  return () => {
    cancelAnimationFrame(frame);
    node.removeEventListener('pointermove',move);
    node.removeEventListener('pointerleave',leave);
  };
}

export function Plate({name}: {name: string}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const node = ref.current!;
    if (node.closest('.detail')) { draw(node, name); return; }
    let dispose: (() => void) | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      draw(node, name);
      dispose = ripple(node);
      observer.disconnect();
    }, {rootMargin: '320px'});
    observer.observe(node);
    return () => { observer.disconnect(); dispose?.(); };
  }, [name]);
  return <div className="plate" style={{viewTransitionName:`art-${name}`}} aria-hidden="true"><canvas width="1200" height="680" ref={ref} /></div>;
}
