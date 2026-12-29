/* A pinned 3D view driven only by scroll. It draws when something changes and rests otherwise. */
import { MathUtils, PCFSoftShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer } from 'three';

const { clamp } = MathUtils;
export const NAV = 64;
export const FOV = 30;
/* world units visible per unit of distance */
export const SPAN = 2 * Math.tan(MathUtils.degToRad(FOV / 2));
export const ease = (x) => x * x * (3 - 2 * x);
export const part = (p, from, to) => clamp((p - from) / (to - from), 0, 1);

export function createStage(section, build) {
  const canvas = section.querySelector('canvas');
  const list = section.querySelector('.story__beats'), side = section.querySelector('.story__panel');
  const beats = [...section.querySelectorAll('.story__beats li')];
  const starts = beats.map((beat) => Number(beat.dataset.at));
  let started = false;

  function start() {
    if (started) return;
    started = true;
    const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap; renderer.outputColorSpace = SRGBColorSpace;
    const scene = new Scene(), camera = new PerspectiveCamera(FOV, 1, 0.5, 160);
    const view = { width: 0, height: 0, aspect: 1, wide: true, pointer: { x: 0, y: 0 }, free: { w: 1, h: 1 } };
    /* camera distance at which a subject of this size fills the free space */
    view.fit = (w, h) => Math.max(w / (SPAN * view.aspect * view.free.w), h / (SPAN * view.free.h));
    const draw = build({ scene, camera, renderer, section });
    let progress = -1, last = 0, frame = 0, visible = true, dpr = 1, slow = 0, sx = 0, sy = 0, tx = 0, ty = 0, beat = -1, drawn = 0;

    function target() {
      const box = section.getBoundingClientRect();
      return clamp((NAV - box.top) / Math.max(1, box.height - window.innerHeight + NAV), 0, 1);
    }
    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || (w === view.width && h === view.height)) return;
      Object.assign(view, { width: w, height: h, aspect: w / h, wide: w >= 1024 });
      dpr = Math.min(window.devicePixelRatio || 1, view.wide ? 1.75 : 2);
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      camera.aspect = w / h;
      /* centre the subject in the space the words and panel leave free */
      const box = canvas.getBoundingClientRect(), words = section.querySelector('.story__words').getBoundingClientRect(), panel = side.getBoundingClientRect();
      const left = view.wide ? words.right - box.left + 32 : 8, right = w - (view.wide ? 32 : 8);
      const top = view.wide ? 32 : words.bottom - box.top + 8, bottom = view.wide ? h - 32 : panel.top - box.top - 8;
      view.free = { w: (right - left) / w, h: Math.max(0.2, (bottom - top) / h) };
      camera.setViewOffset(w, h, w / 2 - (left + right) / 2, h / 2 - (top + bottom) / 2, w, h);
      camera.updateProjectionMatrix();
    }
    function tick(now) {
      frame = 0;
      const raw = now - last, dt = Math.min(0.05, raw / 1000 || 0.016); last = now;
      resize();
      const to = target();
      progress = progress < 0 ? to : progress + (to - progress) * (1 - Math.exp(-dt * 7));
      if (Math.abs(to - progress) < 0.0004) progress = to;
      sx += (tx - sx) * 0.08; sy += (ty - sy) * 0.08; view.pointer.x = sx; view.pointer.y = sy;
      const current = starts.reduce((found, at, i) => (progress >= at ? i : found), 0);
      if (current !== beat) { beat = current; beats.forEach((el, i) => el.classList.toggle('is-on', i === beat)); }
      const busy = draw(progress, dt, view);
      renderer.render(scene, camera);
      if (++drawn === 2) section.classList.add('is-ready');
      if (raw < 200) slow = raw > 30 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 40 && dpr > 1) { dpr = Math.max(1, dpr - 0.4); renderer.setPixelRatio(dpr); renderer.setSize(view.width, view.height, false); slow = 0; }
      if (busy || drawn < 3 || progress !== to || Math.abs(tx - sx) + Math.abs(ty - sy) > 0.004) queue();
    }
    function queue() { if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick); }

    new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; queue(); }).observe(section);
    document.addEventListener('visibilitychange', queue);
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    if (window.matchMedia('(hover: hover)').matches) {
      section.addEventListener('pointermove', (e) => { tx = e.clientX / window.innerWidth * 2 - 1; ty = e.clientY / window.innerHeight * 2 - 1; queue(); }, { passive: true });
    }
    queue();
  }

  /* build it shortly before it is needed */
  const near = new IntersectionObserver((e) => {
    if (!e.some((x) => x.isIntersecting)) return;
    near.disconnect();
    try { start(); } catch (err) { section.classList.remove('is-story'); }
  }, { rootMargin: '120% 0px' });
  near.observe(section);
}
