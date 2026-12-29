/* Live 3D hero: carbon-copy bill-book papers drift gently by default,
   then sweep through the red scanner frame and land in neat ruled rows on scroll. */
import {
  AmbientLight,
  BoxGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  Euler,
  Fog,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Quaternion,
  RepeatWrapping,
  RGBADepthPacking,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';

const { clamp, lerp, smoothstep } = MathUtils;

const FOG_BG = '#e9ebf0';
const FLOOR_BG = '#dfe2ea';
const FLOOR_RULE = '#c2c8d6';
const INK = '#0d1020';
const GREY = '#5d6479';
const RULE = '#cbd0dc';
const SCAN_RED = '#ff5a45';

const COLS = 3;
const ROWS = 2;
const CELL_W = 640;
const CELL_H = 896;
const W = 1.68;
const H = 2.352;
const GAP_X = 2.02;
const GAP_Z = 2.7;

/* Carbon-copy bill-book paper tints (brightened slightly so dark ink stays crisp) */
const PAPER_TINTS = [
  new Color('#ffffff'), // white original
  new Color('#ffe166'), // yellow copy
  new Color('#ffaac5'), // pink copy
  new Color('#94ccff'), // azure copy
];

/* ---------- Six document faces drawn onto one canvas atlas + highlight mask ---------- */
function drawDocuments() {
  const page = Object.assign(document.createElement('canvas'), { width: COLS * CELL_W, height: ROWS * CELL_H });
  const mask = Object.assign(document.createElement('canvas'), { width: COLS * CELL_W, height: ROWS * CELL_H });
  const c = page.getContext('2d');
  const m = mask.getContext('2d');

  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, page.width, page.height);
  m.fillStyle = '#000000';
  m.fillRect(0, 0, mask.width, mask.height);

  function at(index, draw) {
    const ox = (index % COLS) * CELL_W;
    const oy = Math.floor(index / COLS) * CELL_H;
    c.save(); c.translate(ox, oy);
    m.save(); m.translate(ox, oy);
    c.beginPath(); c.rect(0, 0, CELL_W, CELL_H); c.clip();
    m.beginPath(); m.rect(0, 0, CELL_W, CELL_H); m.clip();
    draw();
    c.restore(); m.restore();
  }

  function rule(y, h = 2, col = RULE) {
    c.fillStyle = col;
    c.fillRect(48, y, 544, h);
  }

  function text(x, y, str, size = 30, opts = {}) {
    const { w = 400, f = '"IBM Plex Sans", sans-serif', a = 'left', col = INK, mark = false } = opts;
    c.font = `${w} ${size}px ${f}`;
    c.textAlign = a;
    c.fillStyle = col;
    c.fillText(str, x, y);
    if (mark) {
      m.font = c.font;
      m.textAlign = a;
      const tw = m.measureText(str).width;
      const mx = a === 'right' ? x - tw : a === 'center' ? x - tw / 2 : x;
      m.fillStyle = '#ffffff';
      m.fillRect(mx - 10, y - size * 0.92, tw + 20, size * 1.24);
    }
  }

  function num(x, y, str, opts = {}) {
    text(x, y, str, opts.size || 30, { a: 'right', f: '"IBM Plex Mono", monospace', ...opts });
  }

  function title(str) {
    text(48, 92, str, 42, { w: 600, f: '"Schibsted Grotesk", sans-serif' });
  }

  // 0: Invoice
  at(0, () => {
    title('Invoice');
    text(48, 152, 'Harbour Print Supply', 28, { w: 500 });
    text(48, 194, 'INV-2041', 24, { f: '"IBM Plex Mono", monospace', col: GREY });
    rule(238, 2, RULE);
    [['Letterhead', '640.00'], ['Business cards', '540.00'], ['Delivery', '35.00']].forEach(([a, b], i) => {
      rule(320 + i * 84);
      text(48, 372 + i * 84, a);
      num(592, 372 + i * 84, b);
    });
    rule(600, 4, INK);
    text(48, 662, 'Total due (RM)', 32, { w: 500 });
    num(592, 662, '1,215.00', { size: 34, mark: true });
    // Perforated top strip hint
    c.fillStyle = '#0d102014';
    for (let x = 24; x < CELL_W - 24; x += 24) c.fillRect(x, 22, 10, 4);
  });

  // 1: Order form
  at(1, () => {
    title('Order form');
    ['Name', 'Item', 'Quantity', 'Needed by'].forEach((label, i) => {
      const y = 190 + i * 150;
      text(48, y, label, 24, { col: GREY });
      c.strokeStyle = '#9aa3b5';
      c.lineWidth = 2;
      c.strokeRect(48, y + 18, 544, 76);
      text(68, y + 68, ['Farah', 'A4 paper', '40 boxes', 'Tuesday'][i], 32, { mark: i === 2 });
    });
  });

  // 2: Messages
  at(2, () => {
    c.fillStyle = '#f2f4f8';
    c.fillRect(0, 0, CELL_W, CELL_H);
    title('Messages');
    const bubble = (x, y, w, h, col, lines, mark) => {
      c.fillStyle = col;
      c.beginPath();
      c.roundRect(x, y, w, h, 24);
      c.fill();
      lines.forEach((l, i) => text(x + 28, y + 56 + i * 42, l, 30, { mark: mark === i }));
    };
    bubble(48, 150, 440, 158, '#ffffff', ['Can I get a quote for', '200 menus?'], 1);
    bubble(152, 344, 440, 116, '#dbe1ed', ['Sure, checking now']);
    bubble(48, 496, 440, 158, '#ffffff', ['Any update? Need it', 'by Friday'], 1);
    bubble(152, 690, 440, 116, '#dbe1ed', ['Sorry, still checking']);
  });

  // 3: Stock list
  at(3, () => {
    title('Stock list');
    for (let r = 0; r < 12; r++) {
      const y = 160 + r * 54;
      rule(y);
      if (r === 0) {
        c.fillStyle = '#e7eaf2';
        c.fillRect(48, y, 544, 54);
      }
      text(60, y + 38, r ? ['A4 paper', 'Envelopes', 'Toner', 'Folders', 'Labels', 'Pens'][r % 6] : 'Item', 26);
      num(580, y + 38, r ? String((r * 37) % 90 + 4) : 'Qty', { size: 26, mark: r === 4 || r === 9 });
    }
    c.fillStyle = RULE;
    c.fillRect(420, 160, 2, 648);
  });

  // 4: Weekly report
  at(4, () => {
    title('Weekly report');
    [220, 340, 180, 420, 300].forEach((h, i) => {
      c.fillStyle = i === 3 ? INK : '#aeb6c8';
      c.fillRect(60 + i * 108, 640 - h, 76, h);
      text(98 + i * 108, 684, ['M', 'T', 'W', 'T', 'F'][i], 26, { a: 'center', col: GREY });
    });
    rule(640, 3, INK);
    text(48, 770, 'Best day', 30);
    num(592, 770, 'Thursday', { mark: true });
  });

  // 5: Receipt
  at(5, () => {
    title('Receipt');
    ['Courier', 'Fuel', 'Parking', 'Lunch', 'Stationery'].forEach((l, i) => {
      text(48, 200 + i * 66, l, 30, { f: '"IBM Plex Mono", monospace' });
      num(592, 200 + i * 66, ['96.40', '80.00', '12.00', '45.50', '31.10'][i]);
    });
    rule(530, 4, INK);
    text(48, 594, 'Total', 34, { w: 500 });
    num(592, 594, '265.00', { size: 36, mark: true });
    c.fillStyle = INK;
    for (let x = 60, i = 0; x < 580; i++) {
      const w = 3 + (i * 7) % 9;
      c.fillRect(x, 680, w, 110);
      x += w + 5 + (i * 5) % 8;
    }
  });

  return [page, mask];
}

/* ---------- Paper curls gently while loose and lies flat once filed ---------- */
function curlVertex(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      attribute vec3 aState; attribute vec2 aCell; attribute vec3 aTint; varying vec2 vSheet; varying float vRead; varying vec3 vTint;`)
    .replace('#include <begin_vertex>', `
      vec3 transformed = position;
      float bendX = position.x * 0.9 + position.y * 0.45;
      transformed.z += aState.x * (bendX * bendX - 0.35) + aState.x * 0.25 * sin(position.y * 2.4 + aState.z);
      vSheet = (aCell + uv) / vec2(${COLS}.0, ${ROWS}.0);
      vRead = aState.y;
      vTint = aTint;`)
    .replace('#include <beginnormal_vertex>', `
      float nb = position.x * 0.9 + position.y * 0.45;
      float wave = aState.x * 0.6 * cos(position.y * 2.4 + aState.z);
      vec3 objectNormal = normalize(vec3(-aState.x * 1.8 * nb, -aState.x * 0.9 * nb - wave, 1.0));`);
}

function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export function startHero(canvas, hero, onReady) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  scene.background = new Color(FOG_BG);
  scene.fog = new Fog(FOG_BG, 14, 36);
  const camera = new PerspectiveCamera(36, 1, 0.1, 80);

  // Clean studio daylight matching the pale bill-book backdrop
  scene.add(new AmbientLight('#f6f7fb', 1.65));
  const key = new DirectionalLight('#ffffff', 1.75);
  key.position.set(-6, 12, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -15, right: 15, top: 14, bottom: -14, near: 1, far: 45 });
  scene.add(key);

  const rim = new DirectionalLight('#dfe6f8', 0.55);
  rim.position.set(10, 6, -8);
  scene.add(rim);

  /* Ruled ledger floor: aligned to the size of a filed sheet */
  const tile = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
  const t = tile.getContext('2d');
  t.fillStyle = FLOOR_BG;
  t.fillRect(0, 0, 256, 256);
  t.fillStyle = FLOOR_RULE;
  t.fillRect(0, 0, 256, 3);
  t.fillRect(0, 0, 3, 256);
  const ruled = new CanvasTexture(tile);
  ruled.colorSpace = SRGBColorSpace;
  ruled.wrapS = ruled.wrapT = RepeatWrapping;
  ruled.repeat.set(40, 40);
  ruled.anisotropy = 8;
  const floor = new Mesh(
    new PlaneGeometry(40 * GAP_X, 40 * GAP_Z),
    new MeshStandardMaterial({ map: ruled, roughness: 0.96 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  /* The scanner frame: bright bill-book red gate every sheet passes through */
  const gate = new Group();
  const glow = new MeshBasicMaterial({ color: SCAN_RED, transparent: true, fog: false });
  const GW = 3.1;
  const GH = 3.4;
  const T = 0.075;
  [[GW, T, 0, GH / 2], [GW, T, 0, -GH / 2], [T, GH, GW / 2, 0], [T, GH, -GW / 2, 0]].forEach(([w, h, x, y]) => {
    const bar = new Mesh(new BoxGeometry(w + T, h, T), glow);
    bar.position.set(x, y, 0);
    gate.add(bar);
  });
  const film = new MeshBasicMaterial({
    color: SCAN_RED,
    transparent: true,
    opacity: 0.12,
    side: DoubleSide,
    depthWrite: false,
    fog: false,
  });
  gate.add(new Mesh(new PlaneGeometry(GW, GH), film));
  const lamp = new PointLight(SCAN_RED, 0, 11, 1.8);
  gate.add(lamp);
  scene.add(gate);

  const [pageCanvas, maskCanvas] = drawDocuments();
  const pages = new CanvasTexture(pageCanvas);
  const marks = new CanvasTexture(maskCanvas);
  pages.colorSpace = SRGBColorSpace;
  pages.anisotropy = marks.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const paper = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.88, side: DoubleSide });
  paper.onBeforeCompile = (shader) => {
    shader.uniforms.uPages = { value: pages };
    shader.uniforms.uMarks = { value: marks };
    curlVertex(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uPages; uniform sampler2D uMarks; varying vec2 vSheet; varying float vRead; varying vec3 vTint;`)
      .replace('#include <map_fragment>', `
        vec3 basePage = texture2D(uPages, vSheet).rgb * vTint;
        float markHit = texture2D(uMarks, vSheet).r * vRead;
        vec3 hl = mix(basePage, vec3(1.0, 0.35, 0.27), 0.72);
        diffuseColor.rgb = gl_FrontFacing ? mix(basePage, hl, markHit) : vTint * 0.9;`);
  };

  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide });
  depth.onBeforeCompile = curlVertex;

  let ground = -4;
  let sheets;
  let state;
  let layout;
  let width = 0;
  let height = 0;
  let wide = true;
  let dpr = 1;

  function build() {
    if (sheets) {
      scene.remove(sheets);
      sheets.geometry.dispose();
      sheets.dispose();
    }
    const cols = wide ? 11 : 6;
    const rows = wide ? 8 : 9;
    const count = cols * rows;
    ground = wide ? -4 : -5.4;
    floor.position.y = ground;

    const rand = seeded(71);
    const geo = new PlaneGeometry(W, H, 12, 16);
    const cell = new Float32Array(count * 2);
    const tints = new Float32Array(count * 3);
    state = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
    state.setUsage(DynamicDrawUsage);
    layout = [];

    for (let i = 0; i < count; i++) {
      const doc = i < 6 ? [0, 2, 3, 5, 1, 4][i] : Math.floor(rand() * 6);
      cell[i * 2] = doc % COLS;
      cell[i * 2 + 1] = ROWS - 1 - Math.floor(doc / COLS);

      // Cycle cleanly through white, yellow, pink, azure carbon-copy sheets
      const tintIdx = i < 4 ? i : Math.floor(rand() * PAPER_TINTS.length);
      const colObj = PAPER_TINTS[tintIdx];
      tints[i * 3] = colObj.r;
      tints[i * 3 + 1] = colObj.g;
      tints[i * 3 + 2] = colObj.b;

      const near = i % 4 === 0;
      const angle = rand() * Math.PI * 2;
      const radius = 1.2 + Math.sqrt(rand()) * (wide ? 4.4 : 3);
      const z = near ? 1 + rand() * 3.4 : -rand() * 13;
      const cy = wide ? 0 : -3.8;
      const col = i % cols;
      const row = Math.floor(i / cols);

      layout.push({
        angle,
        radius,
        z,
        cy,
        squash: wide ? 0.8 : 0.3,
        spin: 0.05 + rand() * 0.06,
        bob: rand() * 6.28,
        tilt: new Euler((rand() - 0.5) * 1.5, (rand() - 0.5) * 1.7, (rand() - 0.5) * 2.2),
        curl: 0.12 + rand() * 0.3,
        home: new Vector3(
          (col - (cols - 1) / 2) * GAP_X + (wide ? 2.7 : 0),
          ground + 0.03,
          (row - rows + 2.5) * GAP_Z + 1.2
        ),
        begin: (i / count) * 0.62 + rand() * 0.02,
      });
    }

    geo.setAttribute('aCell', new InstancedBufferAttribute(cell, 2));
    geo.setAttribute('aTint', new InstancedBufferAttribute(tints, 3));
    geo.setAttribute('aState', state);

    sheets = new InstancedMesh(geo, paper, count);
    sheets.customDepthMaterial = depth;
    sheets.castShadow = true;
    sheets.receiveShadow = true;
    sheets.frustumCulled = false;
    sheets.instanceMatrix.setUsage(DynamicDrawUsage);
    scene.add(sheets);

    /* Line the floor grid up with the filed sheets */
    const h = layout[0].home;
    floor.position.x = h.x + GAP_X / 2;
    floor.position.z = h.z + GAP_Z / 2;
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || (w === width && Math.abs(h - height) < 2)) return;
    const wasWide = wide;
    width = w;
    height = h;
    wide = w >= 1024;
    dpr = Math.min(window.devicePixelRatio || 1, wide ? 1.75 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!sheets || wasWide !== wide) build();
  }

  const pos = new Vector3();
  const a = new Vector3();
  const b = new Vector3();
  const g = new Vector3();
  const look = new Vector3();
  const one = new Vector3(1, 1, 1);
  const q = new Quaternion();
  const q0 = new Quaternion();
  const qGate = new Quaternion();
  const qHome = new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0));
  const e = new Euler();
  const mat = new Matrix4();
  const ease = (x) => x * x * (3 - 2 * x);
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };

  let progress = 0;
  let clock = 0;
  let last = 0;
  let playing = true;
  let visible = true;
  let frame = 0;
  let slow = 0;
  let drawn = 0;

  const intro = hero.querySelector('.hero__inner');
  const beats = [...hero.querySelectorAll('.beat')];
  const beatTimes = [[0.2, 0.27, 0.54, 0.6], [0.72, 0.8, 2, 3]];

  function between(p, from, to) {
    const x = clamp((p - from) / (to - from), 0, 1);
    return x * x * (3 - 2 * x);
  }

  function target() {
    const box = hero.getBoundingClientRect();
    return clamp((64 - box.top) / Math.max(1, box.height - window.innerHeight + 64), 0, 1);
  }

  function draw(now) {
    frame = 0;
    const raw = now - last;
    const dt = Math.min(0.05, raw / 1000 || 0.016);
    last = now;
    resize();

    if (playing) clock += dt;
    progress += (target() - progress) * (1 - Math.exp(-dt * 7));
    if (Math.abs(target() - progress) < 0.0004) progress = target();
    pointer.sx += (pointer.x - pointer.sx) * 0.05;
    pointer.sy += (pointer.y - pointer.sy) * 0.05;

    const p = progress;
    const gone = between(p, 0.04, 0.13);
    if (intro) {
      intro.style.opacity = String(1 - gone);
      intro.style.visibility = gone < 1 ? 'visible' : 'hidden';
    }
    beats.forEach((beat, i) => {
      const [t0, t1, t2, t3] = beatTimes[i];
      const o = between(p, t0, t1) * (1 - between(p, t2, t3));
      beat.style.opacity = String(o);
      beat.style.transform = `translateY(${(1 - o) * 24}px)`;
    });

    const run = clamp((p - 0.06) / 0.8, 0, 1);
    const end = smoothstep(p, 0.5, 0.92);
    const reach = 4.22 * camera.aspect;

    gate.position.set(wide ? reach * 0.5 : 0, wide ? 0.1 : -0.9, 1.6);
    gate.rotation.y = wide ? -0.55 : -0.3;
    const lit = smoothstep(p, 0.05, 0.16) * (1 - smoothstep(p, 0.86, 0.95));
    glow.opacity = lit;
    film.opacity = lit * 0.12;
    lamp.intensity = lit * 4.5;
    gate.visible = lit > 0.01;
    gate.scale.setScalar(0.7 + 0.3 * lit);
    qGate.setFromEuler(gate.rotation);

    layout.forEach((s, i) => {
      const k = clamp((run - s.begin) / 0.36, 0, 1);
      const turn = s.angle + clock * s.spin + p * 1.4;
      const side = Math.cos(turn);
      /* Keep loose sheets clear of the headline on desktop */
      const middle = wide ? reach * 0.64 * (1 - Math.min(0, s.z) * 0.06) : 0;
      a.set(
        middle + side * s.radius * (wide && side < 0 ? 0.55 : 1),
        s.cy + Math.sin(turn) * s.radius * s.squash + Math.sin(clock * 0.6 + s.bob) * 0.12,
        s.z
      );
      e.set(
        s.tilt.x + Math.sin(clock * 0.35 + s.bob) * 0.18,
        s.tilt.y + Math.cos(clock * 0.3 + s.bob) * 0.22,
        s.tilt.z + clock * s.spin * 0.4
      );
      q0.setFromEuler(e);
      g.copy(gate.position);

      if (k < 0.45) {
        const n = k / 0.45;
        const u = n * n * (1.6 - 0.6 * n);
        pos.lerpVectors(a, g, u);
        pos.z += Math.sin(u * Math.PI) * 1.6;
        q.slerpQuaternions(q0, qGate, ease(clamp(u * 1.25, 0, 1)));
      } else {
        const u = (k - 0.45) / 0.55;
        const v = 1 - (1 - u) * (1 - u);
        b.copy(s.home);
        pos.lerpVectors(g, b, v);
        pos.y += Math.sin(v * Math.PI) * 1.5;
        q.slerpQuaternions(qGate, qHome, ease(clamp(u * 1.15, 0, 1)));
      }

      mat.compose(pos, q, one);
      sheets.setMatrixAt(i, mat);
      state.setXYZ(i, s.curl * (1 - smoothstep(k, 0.1, 0.42)), smoothstep(k, 0.43, 0.5), s.bob);
    });

    sheets.instanceMatrix.needsUpdate = true;
    state.needsUpdate = true;

    camera.position.set(
      lerp(0, wide ? -1.5 : 0, end) + pointer.sx * 0.7,
      lerp(0.4, wide ? 5.6 : 6.4, end) - pointer.sy * 0.45,
      lerp(13, wide ? 12.5 : 14, end)
    );
    look.set(lerp(0, 0.4, end), lerp(0, wide ? -1.7 : -2, end), lerp(0, -3, end));
    camera.lookAt(look);

    renderer.render(scene, camera);
    if (++drawn === 2 && onReady) onReady();

    if (raw < 200) slow = raw > 30 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40 && dpr > 1) {
      dpr = Math.max(1, dpr - 0.4);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      slow = 0;
    }

    if (playing || Math.abs(target() - progress) > 0.0005 || Math.abs(pointer.x - pointer.sx) + Math.abs(pointer.y - pointer.sy) > 0.004) {
      queue();
    }
  }

  function queue() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }

  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    queue();
  }).observe(hero);

  document.addEventListener('visibilitychange', queue);
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);

  if (window.matchMedia('(hover: hover)').matches) {
    window.addEventListener('pointermove', (ev) => {
      pointer.x = (ev.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (ev.clientY / window.innerHeight) * 2 - 1;
      queue();
    }, { passive: true });
  }

  resize();
  queue();

  return {
    setPlaying(on) {
      playing = on;
      queue();
    },
  };
}
