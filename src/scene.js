/* The hero's 3D scene: loose paperwork is read, one sheet at a time, and filed.
   Rebuild scene.js after editing this file: npm install && npm run build:scene */
import {
  AmbientLight, BoxGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, DynamicDrawUsage, Euler, Fog,
  Group, InstancedBufferAttribute, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
  MeshDepthMaterial, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PointLight,
  Quaternion, RGBADepthPacking, RepeatWrapping, Scene, SRGBColorSpace, Vector3, WebGLRenderer
} from 'three';

const DEEP = '#0f3324', GOLD = '#f2b13c', PAPER = '#fffdf6', INK = '#18211b', GREY = '#6c786f';
const W = 1.5, H = 2.06, GAP_X = 1.8, GAP_Z = 2.4;
const { clamp, lerp, smoothstep } = MathUtils;

/* ---------- The documents, drawn on one sheet ---------- */
const CELL_W = 640, CELL_H = 880, COLS = 3, ROWS = 2;

function drawDocuments() {
  const make = () => Object.assign(document.createElement('canvas'), { width: CELL_W * COLS, height: CELL_H * ROWS });
  const page = make(), mask = make();
  const c = page.getContext('2d'), m = mask.getContext('2d');
  m.fillStyle = '#000'; m.fillRect(0, 0, mask.width, mask.height); m.fillStyle = '#fff';
  c.fillStyle = PAPER; c.fillRect(0, 0, page.width, page.height);

  const text = (x, y, s, size = 30, o = {}) => {
    c.font = `${o.w || 400} ${size}px ${o.f || '"IBM Plex Sans"'}, sans-serif`;
    c.fillStyle = o.c || INK; c.textAlign = o.a || 'left'; c.fillText(s, x, y);
    if (o.mark) {
      const w = c.measureText(s).width;
      m.fillRect(o.a === 'right' ? x - w - 10 : x - 10, y - size, w + 20, size * 1.4);
    }
  };
  const num = (x, y, s, o = {}) => text(x, y, s, o.size || 30, { f: '"IBM Plex Mono"', a: 'right', ...o });
  const rule = (y, t = 2, col = '#d5dad3') => { c.fillStyle = col; c.fillRect(48, y, CELL_W - 96, t); };
  const title = (s) => text(48, 104, s, 52, { f: 'Besley', w: 500 });
  const at = (i, draw) => {
    const x = (i % COLS) * CELL_W, y = Math.floor(i / COLS) * CELL_H;
    c.save(); m.save(); c.translate(x, y); m.translate(x, y); draw(); c.restore(); m.restore();
  };

  at(0, () => {
    title('Invoice');
    text(48, 176, 'Harbour Print Supply', 32, { w: 500, mark: 1 });
    text(48, 236, 'INV-2041', 28, { f: '"IBM Plex Mono"', c: GREY, mark: 1 });
    [['Letterhead', '640.00'], ['Business cards', '540.00'], ['Delivery', '35.00']].forEach(([a, b], i) => {
      rule(320 + i * 84); text(48, 372 + i * 84, a); num(592, 372 + i * 84, b);
    });
    rule(600, 4, INK); text(48, 662, 'Total due (RM)', 32, { w: 500 }); num(592, 662, '1,215.00', { size: 34, mark: 1 });
  });
  at(1, () => {
    title('Order form');
    ['Name', 'Item', 'Quantity', 'Needed by'].forEach((l, i) => {
      const y = 190 + i * 150;
      text(48, y, l, 24, { c: GREY }); c.strokeStyle = '#b9c4bb'; c.lineWidth = 2; c.strokeRect(48, y + 18, 544, 76);
      text(68, y + 68, ['Farah', 'A4 paper', '40 boxes', 'Tuesday'][i], 32, { mark: i === 2 });
    });
  });
  at(2, () => {
    c.fillStyle = '#e4f0e2'; c.fillRect(0, 0, CELL_W, CELL_H); text(48, 90, 'Messages', 40, { w: 500 });
    const bubble = (x, y, w, h, col, lines, mark) => {
      c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, 24); c.fill();
      lines.forEach((l, i) => text(x + 28, y + 56 + i * 42, l, 30, { mark: mark === i }));
    };
    bubble(48, 150, 440, 158, '#fff', ['Can I get a quote for', '200 menus?'], 1);
    bubble(152, 344, 440, 116, '#bfe3b4', ['Sure, checking now']);
    bubble(48, 496, 440, 158, '#fff', ['Any update? Need it', 'by Friday'], 1);
    bubble(152, 690, 440, 116, '#bfe3b4', ['Sorry, still checking']);
  });
  at(3, () => {
    title('Stock list');
    for (let r = 0; r < 12; r++) {
      const y = 160 + r * 54; rule(y);
      if (r === 0) c.fillStyle = '#dfe9df', c.fillRect(48, y, 544, 54);
      text(60, y + 38, r ? ['A4 paper', 'Envelopes', 'Toner', 'Folders', 'Labels', 'Pens'][r % 6] : 'Item', 26);
      num(580, y + 38, r ? String((r * 37) % 90 + 4) : 'Qty', { size: 26, mark: r === 4 || r === 9 });
    }
    c.fillStyle = '#d5dad3'; c.fillRect(420, 160, 2, 648);
  });
  at(4, () => {
    title('Weekly report');
    [220, 340, 180, 420, 300].forEach((h, i) => {
      c.fillStyle = i === 3 ? '#1d5a3b' : '#a9c4b0'; c.fillRect(60 + i * 108, 640 - h, 76, h);
      text(98 + i * 108, 684, ['M', 'T', 'W', 'T', 'F'][i], 26, { a: 'center', c: GREY });
    });
    rule(640, 3, INK); text(48, 770, 'Best day', 30); num(592, 770, 'Thursday', { mark: 1 });
  });
  at(5, () => {
    title('Receipt');
    ['Courier', 'Fuel', 'Parking', 'Lunch', 'Stationery'].forEach((l, i) => {
      text(48, 200 + i * 66, l, 30, { f: '"IBM Plex Mono"' }); num(592, 200 + i * 66, ['96.40', '80.00', '12.00', '45.50', '31.10'][i]);
    });
    rule(530, 4, INK); text(48, 594, 'Total', 34, { w: 500 }); num(592, 594, '265.00', { size: 36, mark: 1 });
    c.fillStyle = INK; for (let x = 60, i = 0; x < 580; i++) { const w = 3 + (i * 7) % 9; c.fillRect(x, 680, w, 110); x += w + 5 + (i * 5) % 8; }
  });
  return [page, mask];
}

/* ---------- Paper that curls while loose and lies flat once filed ---------- */
function curlVertex(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      attribute vec3 aState; attribute vec2 aCell; varying vec2 vSheet; varying float vRead;`)
    .replace('#include <begin_vertex>', `
      vec3 transformed = position;
      float bendX = position.x * 0.9 + position.y * 0.45;
      transformed.z += aState.x * (bendX * bendX - 0.35) + aState.x * 0.25 * sin(position.y * 2.4 + aState.z);
      vSheet = (aCell + uv) / vec2(${COLS}.0, ${ROWS}.0); vRead = aState.y;`)
    .replace('#include <beginnormal_vertex>', `
      float nb = position.x * 0.9 + position.y * 0.45;
      float wave = aState.x * 0.6 * cos(position.y * 2.4 + aState.z);
      vec3 objectNormal = normalize(vec3(-aState.x * 1.8 * nb, -aState.x * 0.9 * nb - wave, 1.0));`);
}

function seeded(seed) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

function start(canvas, hero, onReady) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  scene.background = new Color(DEEP);
  scene.fog = new Fog(DEEP, 13, 34);
  const camera = new PerspectiveCamera(36, 1, 0.1, 80);

  scene.add(new AmbientLight('#dbeae0', 1.25));
  const key = new DirectionalLight('#fff4de', 2.6);
  key.position.set(-6, 11, 9); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -15, right: 15, top: 14, bottom: -14, near: 1, far: 45 });
  scene.add(key);

  /* ledger floor: ruled to the size of a filed sheet */
  const tile = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
  const t = tile.getContext('2d');
  t.fillStyle = '#17452f'; t.fillRect(0, 0, 256, 256); t.fillStyle = '#2b6146'; t.fillRect(0, 0, 256, 3); t.fillRect(0, 0, 3, 256);
  const ruled = new CanvasTexture(tile);
  ruled.colorSpace = SRGBColorSpace; ruled.wrapS = ruled.wrapT = RepeatWrapping; ruled.repeat.set(40, 40); ruled.anisotropy = 8;
  const floor = new Mesh(new PlaneGeometry(40 * GAP_X, 40 * GAP_Z), new MeshStandardMaterial({ map: ruled, roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor);

  /* the reader: a bright frame every sheet passes through */
  const gate = new Group();
  const glow = new MeshBasicMaterial({ color: '#ffc85e', transparent: true, fog: false });
  const GW = 3.1, GH = 3.4, T = 0.07;
  [[GW, T, 0, GH / 2], [GW, T, 0, -GH / 2], [T, GH, GW / 2, 0], [T, GH, -GW / 2, 0]].forEach(([w, h, x, y]) => {
    const bar = new Mesh(new BoxGeometry(w + T, h, T), glow); bar.position.set(x, y, 0); gate.add(bar);
  });
  const film = new MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.12, side: DoubleSide, depthWrite: false, fog: false });
  gate.add(new Mesh(new PlaneGeometry(GW, GH), film));
  const lamp = new PointLight('#ffb53c', 0, 12, 1.6); gate.add(lamp);
  scene.add(gate);

  const [pageCanvas, maskCanvas] = drawDocuments();
  const pages = new CanvasTexture(pageCanvas), marks = new CanvasTexture(maskCanvas);
  pages.colorSpace = SRGBColorSpace; pages.anisotropy = marks.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const paper = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.82, side: DoubleSide });
  paper.onBeforeCompile = (shader) => {
    shader.uniforms.uPages = { value: pages }; shader.uniforms.uMarks = { value: marks };
    curlVertex(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uPages; uniform sampler2D uMarks; varying vec2 vSheet; varying float vRead;`)
      .replace('#include <map_fragment>', `
        vec3 sheet = texture2D(uPages, vSheet).rgb;
        sheet = mix(sheet, sheet * vec3(0.95, 0.52, 0.08), texture2D(uMarks, vSheet).r * vRead);
        diffuseColor.rgb = gl_FrontFacing ? sheet : vec3(0.86, 0.85, 0.78);`);
  };
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide });
  depth.onBeforeCompile = curlVertex;

  let ground = -4, sheets, state, layout, width = 0, height = 0, wide = true, dpr = 1;

  function build() {
    if (sheets) { scene.remove(sheets); sheets.geometry.dispose(); sheets.dispose(); }
    const cols = wide ? 11 : 6, rows = wide ? 8 : 9, count = cols * rows;
    ground = wide ? -4 : -5.4; floor.position.y = ground;
    const rand = seeded(71), geo = new PlaneGeometry(W, H, 12, 16), cell = new Float32Array(count * 2);
    state = new InstancedBufferAttribute(new Float32Array(count * 3), 3); state.setUsage(DynamicDrawUsage);
    layout = [];
    for (let i = 0; i < count; i++) {
      const doc = i < 6 ? [0, 2, 3, 5, 1, 4][i] : Math.floor(rand() * 6);
      cell[i * 2] = doc % COLS; cell[i * 2 + 1] = ROWS - 1 - Math.floor(doc / COLS);
      const near = i % 4 === 0, angle = rand() * Math.PI * 2, radius = 1.2 + Math.sqrt(rand()) * (wide ? 4.4 : 3);
      const z = near ? 1 + rand() * 3.4 : -rand() * 13;
      const cy = wide ? 0 : -3.8;
      const col = i % cols, row = Math.floor(i / cols);
      layout.push({
        angle, radius, z, cy, squash: wide ? 0.8 : 0.3,
        spin: (0.05 + rand() * 0.06), bob: rand() * 6.28,
        tilt: new Euler((rand() - 0.5) * 1.5, (rand() - 0.5) * 1.7, (rand() - 0.5) * 2.2),
        curl: 0.12 + rand() * 0.3,
        home: new Vector3((col - (cols - 1) / 2) * GAP_X + (wide ? 2.7 : 0), ground + 0.03, (row - rows + 2.5) * GAP_Z + 1.2),
        begin: (i / count) * 0.62 + rand() * 0.02
      });
    }
    geo.setAttribute('aCell', new InstancedBufferAttribute(cell, 2)); geo.setAttribute('aState', state);
    sheets = new InstancedMesh(geo, paper, count);
    sheets.customDepthMaterial = depth; sheets.castShadow = sheets.receiveShadow = true; sheets.frustumCulled = false;
    sheets.instanceMatrix.setUsage(DynamicDrawUsage);
    scene.add(sheets);
    /* line the ruling up with the filed sheets */
    const h = layout[0].home; floor.position.x = h.x + GAP_X / 2; floor.position.z = h.z + GAP_Z / 2;
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || (w === width && Math.abs(h - height) < 2)) return;
    const wasWide = wide; width = w; height = h; wide = w >= 1024;
    dpr = Math.min(window.devicePixelRatio || 1, wide ? 1.75 : 2);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (!sheets || wasWide !== wide) build();
  }

  const pos = new Vector3(), a = new Vector3(), b = new Vector3(), g = new Vector3(), look = new Vector3(), one = new Vector3(1, 1, 1);
  const q = new Quaternion(), q0 = new Quaternion(), qGate = new Quaternion(), qHome = new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0));
  const e = new Euler(), mat = new Matrix4(), ease = (x) => x * x * (3 - 2 * x);
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let progress = 0, clock = 0, last = 0, playing = true, visible = true, frame = 0, slow = 0, drawn = 0;

  function target() {
    const box = hero.getBoundingClientRect();
    return clamp((64 - box.top) / Math.max(1, box.height - window.innerHeight + 64), 0, 1);
  }

  function draw(now) {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016), raw = now - last; last = now;
    resize();
    if (playing) clock += dt;
    progress += (target() - progress) * (1 - Math.exp(-dt * 7));
    pointer.sx += (pointer.x - pointer.sx) * 0.05; pointer.sy += (pointer.y - pointer.sy) * 0.05;

    const p = progress, run = clamp((p - 0.06) / 0.8, 0, 1), end = smoothstep(p, 0.5, 0.92);
    const reach = 4.22 * camera.aspect;
    gate.position.set(wide ? reach * 0.5 : 0, wide ? 0.1 : -0.9, 1.6); gate.rotation.y = wide ? -0.55 : -0.3;
    const lit = smoothstep(p, 0.05, 0.16) * (1 - smoothstep(p, 0.86, 0.95));
    glow.opacity = lit; film.opacity = lit * 0.14; lamp.intensity = lit * 5; gate.visible = lit > 0.01;
    gate.scale.setScalar(0.7 + 0.3 * lit); qGate.setFromEuler(gate.rotation);

    layout.forEach((s, i) => {
      const k = clamp((run - s.begin) / 0.36, 0, 1), turn = s.angle + clock * s.spin + p * 1.4;
      const side = Math.cos(turn);
      /* keep the loose sheets clear of the headline: half as wide on the text side */
      const middle = wide ? reach * 0.64 * (1 - Math.min(0, s.z) * 0.06) : 0;
      a.set(middle + side * s.radius * (wide && side < 0 ? 0.55 : 1), s.cy + Math.sin(turn) * s.radius * s.squash + Math.sin(clock * 0.6 + s.bob) * 0.12, s.z);
      e.set(s.tilt.x + Math.sin(clock * 0.35 + s.bob) * 0.18, s.tilt.y + Math.cos(clock * 0.3 + s.bob) * 0.22, s.tilt.z + clock * s.spin * 0.4);
      q0.setFromEuler(e);
      g.copy(gate.position);
      if (k < 0.45) {
        const n = k / 0.45, u = n * n * (1.6 - 0.6 * n);
        pos.lerpVectors(a, g, u); pos.z += Math.sin(u * Math.PI) * 1.6; q.slerpQuaternions(q0, qGate, ease(clamp(u * 1.25, 0, 1)));
      } else {
        const u = (k - 0.45) / 0.55, v = 1 - (1 - u) * (1 - u);
        b.copy(s.home); pos.lerpVectors(g, b, v); pos.y += Math.sin(v * Math.PI) * 1.5; q.slerpQuaternions(qGate, qHome, ease(clamp(u * 1.15, 0, 1)));
      }
      mat.compose(pos, q, one); sheets.setMatrixAt(i, mat);
      state.setXYZ(i, s.curl * (1 - smoothstep(k, 0.1, 0.42)), smoothstep(k, 0.43, 0.5), s.bob);
    });
    sheets.instanceMatrix.needsUpdate = true; state.needsUpdate = true;

    camera.position.set(lerp(0, wide ? -1.5 : 0, end) + pointer.sx * 0.7, lerp(0.4, wide ? 5.6 : 6.4, end) - pointer.sy * 0.45, lerp(13, wide ? 12.5 : 14, end));
    look.set(lerp(0, 0.4, end), lerp(0, wide ? -1.7 : -2, end), lerp(0, -3, end));
    camera.lookAt(look);
    renderer.render(scene, camera);

    if (++drawn === 2) onReady();
    /* ease off the resolution on slower devices */
    if (raw < 200) slow = raw > 30 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40 && dpr > 1) { dpr = Math.max(1, dpr - 0.4); renderer.setPixelRatio(dpr); renderer.setSize(width, height, false); slow = 0; }
    if (playing || Math.abs(target() - progress) > 0.0005) queue();
  }
  function queue() { if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw); }

  new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; queue(); }).observe(hero);
  document.addEventListener('visibilitychange', queue);
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  if (window.matchMedia('(hover: hover)').matches) {
    window.addEventListener('pointermove', (ev) => {
      pointer.x = ev.clientX / window.innerWidth * 2 - 1; pointer.y = ev.clientY / window.innerHeight * 2 - 1;
    }, { passive: true });
  }
  resize(); queue();
  return { setPlaying(on) { playing = on; queue(); } };
}

window.GRNDScene = { start };
