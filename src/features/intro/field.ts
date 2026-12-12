import vertex from './field.vert?raw';
import fragment from './field.frag?raw';

// The vertex index stays fixed across all four projections and the home rail.
const count = 30 * 48 * 48;

function link(gl: WebGL2RenderingContext) {
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    for (const shader of gl.getAttachedShaders(program) ?? []) console.error(gl.getShaderInfoLog(shader));
    gl.deleteProgram(program);
    return;
  }
  return program;
}

export function mountField(canvas: HTMLCanvasElement, scroll: HTMLElement, reduced: boolean, fallback: () => void, rail = false) {
  const gl = canvas.getContext('webgl2', { alpha: false, depth: false, antialias: false });
  const program = gl && link(gl);
  if (!gl || !program) {
    fallback();
    return;
  }

  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(10 / 255, 10 / 255, 10 / 255, 1);
  const size = gl.getUniformLocation(program, 'size');
  const motion = gl.getUniformLocation(program, 'motion');
  const stacked = gl.getUniformLocation(program, 'stacked');
  const fold = gl.getUniformLocation(program, 'fold');
  let collapse = 0;
  let pageProgress = 0;
  let frame = 0;
  let last = 0;
  let elapsed = 0;
  let paused = false;
  let x = 0, y = 0, targetX = 0, targetY = 0;
  let progress = rail ? 0 : scroll.scrollTop / scroll.clientHeight;

  function request() {
    if (!frame && canvas.width && canvas.height && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function draw(now: number) {
    frame = 0;
    const dt = last ? Math.min((now - last) / 1000, .075) : 0;
    last = now;
    const target = rail ? 0 : Math.min(3, Math.max(0, scroll.scrollTop / scroll.clientHeight));
    const still = paused || reduced;
    if (still || Math.abs(target - progress) > 1.1) progress = Math.round(target);
    else {
      elapsed += dt;
      const ease = 1 - Math.exp(-5 * dt);
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;
      progress += (target - progress) * (1 - Math.exp(-10 * dt));
    }
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.uniform4f(motion, elapsed, rail ? pageProgress : progress, x, y);
    gl!.uniform1f(fold, rail ? collapse : -1);
    gl!.drawArrays(gl!.POINTS, 0, count);
    if (!still) request();
  }

  const resize = new ResizeObserver(() => {
    const ratio = Math.min(2, window.devicePixelRatio);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform3f(size, canvas.width, canvas.height, ratio);
    gl.uniform1i(stacked, Number(rail ? innerWidth <= 760 : canvas.clientWidth === scroll.clientWidth));
    request();
  });
  resize.observe(canvas);

  function pointer(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    targetX = event.clientX / innerWidth * 2 - 1;
    targetY = 1 - event.clientY / innerHeight * 2;
  }
  function center() { targetX = targetY = 0; }
  scroll.addEventListener('pointermove', pointer);
  scroll.addEventListener('pointerleave', center);
  scroll.addEventListener('scroll', request);
  document.addEventListener('visibilitychange', request);
  canvas.addEventListener('webglcontextlost', fallback);

  return {
    setRail(value: number, fraction: number) {
      collapse = value;
      pageProgress = fraction;
      request();
    },
    pause(value: boolean) {
      if (paused === value) return;
      paused = value;
      last = 0;
      request();
    },
    restart() { elapsed = progress = x = y = 0; request(); },
    dispose() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      scroll.removeEventListener('pointermove', pointer);
      scroll.removeEventListener('pointerleave', center);
      scroll.removeEventListener('scroll', request);
      document.removeEventListener('visibilitychange', request);
      canvas.removeEventListener('webglcontextlost', fallback);
      gl.useProgram(null);
      gl.deleteProgram(program);
    },
  };
}
