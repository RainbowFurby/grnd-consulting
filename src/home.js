/* Smart home quote: a floor plan stands up, devices are placed on it, and the quote fills in. */
import {
  AmbientLight, BoxGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, Group, Mesh,
  AdditiveBlending, MathUtils, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, ShadowMaterial, SphereGeometry,
  Sprite, SpriteMaterial, SRGBColorSpace, Vector3
} from 'three';
import { createStage, ease, part } from './stage.js';

const { lerp } = MathUtils;
const WALL = 1.4, SILL = 0.45, U = 170, PAD = 1.1;
/* x1, z1, x2, z2, height */
const WALLS = [
  [-5, -3.5, -3.6, -3.5], [-3.6, -3.5, -1.2, -3.5, SILL], [-1.2, -3.5, 1.7, -3.5], [1.7, -3.5, 4, -3.5, SILL], [4, -3.5, 5, -3.5],
  [5, -3.5, 5, 3.5], [-5, 3.5, -1.2, 3.5], [-0.1, 3.5, 5, 3.5], [-5, -3.5, -5, -1], [-5, -1, -5, 1.1, SILL], [-5, 1.1, -5, 3.5],
  [0.6, -3.5, 0.6, 0.4], [0.6, 0.4, 1.4, 0.4], [2.3, 0.4, 5, 0.4], [0.6, 1.5, 1.1, 1.5], [1.9, 1.5, 3, 1.5], [3.9, 1.5, 5, 1.5],
  [0.6, 1.5, 0.6, 3.5], [2.5, 1.5, 2.5, 3.5], [-1.6, 1.7, -1.6, 3.5]
];
const ROOMS = [['Living', -2.2, 0.1], ['Master bedroom', 2.8, -0.15], ['Kitchen', -3.3, 1.75], ['Bath', 1.55, 3.05], ['Bedroom 2', 3.75, 3.05]];
const FURNITURE = [
  [-3.9, -1.9, 1, 2.3, 0.45, '#7f9bff'], [-4.25, -1.9, 0.3, 2.3, 0.8, '#6a89f7'], [-2.5, -1.9, 0.9, 1.3, 0.3, '#d9b48a'],
  [-0.1, -1.9, 0.4, 2.2, 0.45, '#c79b6c'], [2.8, -2.2, 1.9, 2.1, 0.45, '#eef1f8'], [2.8, -3.2, 2, 0.16, 0.95, '#c79b6c'],
  [-4.6, 2.7, 0.65, 1.4, 0.7, '#dfe4ef'], [-3, 3.1, 2.2, 0.6, 0.7, '#dfe4ef'], [3.9, 2.7, 1.7, 1.2, 0.42, '#eef1f8'], [1.1, 3.05, 0.7, 0.6, 0.45, '#ffffff']
];
/* kind, x, y, z, turn, scroll position where it is placed */
const DEVICES = [
  ['hub', -0.1, 0.52, -1.9, 0, 0.3],
  ['switch', 0.5, 0.85, -0.5, -Math.PI / 2, 0.345], ['switch', 2.75, 0.85, 0.3, Math.PI, 0.375], ['switch', -1.7, 0.85, 2.2, -Math.PI / 2, 0.405],
  ['light', -2.4, 1.5, -1.5, 0, 0.45], ['light', -3.3, 1.5, 2.3, 0, 0.475], ['light', 2.8, 1.5, -1.5, 0, 0.5], ['light', 3.8, 1.5, 2.5, 0, 0.525],
  ['curtain', -2.4, 0, -3.36, 0, 0.56], ['curtain', 2.85, 0, -3.36, 0, 0.7], ['curtain', -4.86, 0, 0.05, Math.PI / 2, 0.73]
];
const NUMBER = { hub: 1, switch: 2, light: 3, curtain: 4 };

function canvasOf(w, h) { return Object.assign(document.createElement('canvas'), { width: w, height: h }); }

function planTexture() {
  const w = (10 + PAD * 2) * U, h = (7 + PAD * 2) * U, el = canvasOf(w, h), c = el.getContext('2d');
  const X = (x) => (x + 5 + PAD) * U, Z = (z) => (z + 3.5 + PAD) * U;
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#e6ebf7'; c.lineWidth = 2;
  for (let x = 0; x < w; x += U / 2) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  for (let y = 0; y < h; y += U / 2) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.fillStyle = 'rgba(223,231,255,0.5)'; c.fillRect(X(-5), Z(-3.5), 10 * U, 7 * U);
  WALLS.forEach(([a, b, d, e, low]) => {
    c.strokeStyle = '#0d1020'; c.lineWidth = low ? 8 : 26; c.lineCap = 'square';
    if (low) [-9, 9].forEach((o) => { c.beginPath(); a === d ? (c.moveTo(X(a) + o, Z(b)), c.lineTo(X(d) + o, Z(e))) : (c.moveTo(X(a), Z(b) + o), c.lineTo(X(d), Z(e) + o)); c.stroke(); });
    else { c.beginPath(); c.moveTo(X(a), Z(b)); c.lineTo(X(d), Z(e)); c.stroke(); }
  });
  c.strokeStyle = '#8188a0'; c.lineWidth = 4;
  [[-1.2, 3.5, 1.1, -Math.PI / 2, 0], [1.4, 0.4, 0.9, -Math.PI / 2, 0], [1.1, 1.5, 0.8, 0, Math.PI / 2], [3, 1.5, 0.9, 0, Math.PI / 2]].forEach(([x, z, r, s, e]) => {
    c.beginPath(); c.moveTo(X(x), Z(z)); c.arc(X(x), Z(z), r * U, s, e); c.closePath(); c.stroke();
  });
  const texture = new CanvasTexture(el); texture.colorSpace = SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}

function labelTexture() {
  const el = canvasOf(2000, 1400), c = el.getContext('2d');
  c.fillStyle = '#434a5e'; c.textAlign = 'center'; c.font = '500 54px "IBM Plex Sans", sans-serif';
  ROOMS.forEach(([name, x, z]) => c.fillText(name, (x + 5) * 200, (z + 3.5) * 200));
  const t = new CanvasTexture(el); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}

function pinTexture(n) {
  const el = canvasOf(128, 128), c = el.getContext('2d');
  c.fillStyle = '#c8ff3d'; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.fill(); c.lineWidth = 6; c.strokeStyle = '#0d1020'; c.stroke();
  c.fillStyle = '#0d1020'; c.font = '500 72px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.fillText(n, 64, 90);
  const t = new CanvasTexture(el); t.colorSpace = SRGBColorSpace; return t;
}

function glowTexture() {
  const el = canvasOf(256, 256), c = el.getContext('2d'), g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,205,120,0.9)'); g.addColorStop(0.5, 'rgba(255,190,90,0.28)'); g.addColorStop(1, 'rgba(255,190,90,0)');
  c.fillStyle = g; c.fillRect(0, 0, 256, 256); return new CanvasTexture(el);
}

function build({ scene, camera, section }) {
  const day = new Color('#f2f5fb'), dark = new Color('#0d1020'), background = new Color(day);
  scene.background = background;
  const ambient = new AmbientLight('#ffffff', 1.7), sun = new DirectionalLight('#fff1d8', 2.4);
  sun.position.set(-7, 13, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 });
  scene.add(ambient, sun);

  const std = (color, o) => new MeshStandardMaterial({ color, roughness: 0.85, ...o });
  const shade = new ShadowMaterial({ opacity: 0.2 });
  const ground = new Mesh(new PlaneGeometry(80, 80), shade); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.14; ground.receiveShadow = true; scene.add(ground);
  const blank = std('#ffffff');
  const slab = new Mesh(new BoxGeometry(10 + PAD * 2, 0.12, 7 + PAD * 2), [blank, blank, std('#ffffff', { map: planTexture() }), blank, blank, blank]);
  slab.position.y = -0.06; slab.receiveShadow = slab.castShadow = true; scene.add(slab);

  /* room names belong to the flat plan and fade as the walls rise */
  const names = new Mesh(new PlaneGeometry(10, 7), new MeshBasicMaterial({ map: labelTexture(), transparent: true, depthWrite: false }));
  names.rotation.x = -Math.PI / 2; names.position.y = 0.012; scene.add(names);

  const house = new Group(), wallMat = std('#f7f8fc'), capMat = std('#1746ff');
  const unit = new BoxGeometry(1, 1, 1); unit.translate(0, 0.5, 0);
  WALLS.forEach(([a, b, d, e, low]) => {
    const wall = new Mesh(unit, [wallMat, wallMat, capMat, wallMat, wallMat, wallMat]);
    wall.scale.set(Math.abs(d - a) + 0.15, low || WALL, Math.abs(e - b) + 0.15); wall.position.set((a + d) / 2, 0, (b + e) / 2);
    wall.castShadow = wall.receiveShadow = true; house.add(wall);
  });
  scene.add(house);
  const rooms = new Group();
  FURNITURE.forEach(([x, z, w, d, h, color]) => {
    const item = new Mesh(unit, std(color)); item.scale.set(w, h, d); item.position.set(x, 0, z); item.castShadow = item.receiveShadow = true; rooms.add(item);
  });
  scene.add(rooms);

  const accent = std('#1746ff', { roughness: 0.45 }), white = std('#ffffff', { roughness: 0.4 }), glow = glowTexture();
  const pins = [1, 2, 3, 4].map((n) => new SpriteMaterial({ map: pinTexture(n), depthTest: false, transparent: true }));
  const bulbs = [], curtains = [], linen = std('#ff8a4c', { side: DoubleSide });

  const devices = DEVICES.map(([kind, x, y, z, turn, at], index) => {
    const g = new Group(); let pinY = 0.62;
    const add = (geo, mat, px = 0, py = 0, pz = 0) => { const m = new Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = true; g.add(m); return m; };
    if (kind === 'hub') {
      add(new CylinderGeometry(0.24, 0.26, 0.14, 40), white); add(new CylinderGeometry(0.13, 0.13, 0.02, 32), accent, 0, 0.08);
    } else if (kind === 'switch') {
      add(new BoxGeometry(0.38, 0.38, 0.05), accent); add(new BoxGeometry(0.32, 0.32, 0.05), white, 0, 0, 0.02); add(new BoxGeometry(0.02, 0.28, 0.06), accent, 0, 0, 0.025);
    } else if (kind === 'light') {
      const glass = new MeshStandardMaterial({ color: '#fff4da', emissive: '#ffb84a', emissiveIntensity: 0, roughness: 0.4 });
      add(new CylinderGeometry(0.25, 0.25, 0.08, 32), accent); add(new SphereGeometry(0.17, 24, 16), glass, 0, -0.1);
      const lamp = new PointLight('#ffc068', 0, 7, 1.5); lamp.position.y = -0.3; g.add(lamp);
      const pool = new Mesh(new PlaneGeometry(4.2, 4.2), new MeshBasicMaterial({ map: glow, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending }));
      pool.rotation.x = -Math.PI / 2; pool.position.y = 0.03 - y; g.add(pool);
      bulbs.push({ glass, lamp, pool });
    } else {
      const cloth = new PlaneGeometry(1, 1.35, 40, 1), v = cloth.attributes.position;
      for (let i = 0; i < v.count; i++) v.setZ(i, Math.sin((v.getX(i) + 0.5) * Math.PI * 10) * 0.05);
      cloth.translate(0.5, 0.68, 0); cloth.computeVertexNormals();
      add(new BoxGeometry(2.4, 0.07, 0.1), accent, 0, 1.4, 0.1);
      const pair = [1, -1].map((s) => { const m = add(cloth, linen, -1.15 * s, 0, 0.1); m.userData.side = s; return m; });
      curtains.push(pair); pinY = 1.85;
    }
    const pin = new Sprite(pins[NUMBER[kind] - 1]); pin.position.y = pinY; pin.renderOrder = 5; g.add(pin);
    g.rotation.y = turn; scene.add(g);
    return { g, pin, kind, at, home: new Vector3(x, y, z), index };
  });

  const quote = section.querySelector('.device-quote'), total = quote.querySelector('output'), status = quote.querySelector('.device-quote__status');
  const lines = [...quote.querySelectorAll('[data-kind]')].map((el) => ({ kind: el.dataset.kind, price: Number(el.dataset.price), el, qty: el.querySelector('.q'), sum: el.querySelector('.s'), n: -1 }));
  const money = (n) => n.toLocaleString('en-MY', { minimumFractionDigits: 2 });
  let night = 0, ready = null;

  return (p, dt, view) => {
    const rise = ease(part(p, 0.1, 0.26));
    house.scale.y = Math.max(0.001, rise); house.visible = rise > 0.002;
    names.material.opacity = 1 - rise; names.visible = rise < 1;
    const settle = ease(part(p, 0.17, 0.29)); rooms.scale.y = Math.max(0.001, settle); rooms.visible = settle > 0.002;

    /* the last beat turns to evening on its own clock, so the page and scene change together */
    const wantNight = p > 0.84 ? 1 : 0;
    night += Math.sign(wantNight - night) * Math.min(Math.abs(wantNight - night), dt / 0.7);
    section.classList.toggle('is-night', wantNight === 1);
    const n = ease(night);
    background.lerpColors(day, dark, n); ambient.intensity = lerp(1.7, 0.42, n); sun.intensity = lerp(2.4, 0.3, n); shade.opacity = lerp(0.2, 0.34, n);

    const counts = { hub: 0, switch: 0, light: 0, curtain: 0 };
    devices.forEach((d) => {
      const k = part(p, d.at, d.at + 0.055), e = 1 - Math.pow(1 - k, 3);
      d.g.visible = k > 0; if (k > 0.6) counts[d.kind]++;
      d.g.position.copy(d.home); d.g.position.y += (1 - e) * 4;
      d.g.scale.setScalar(Math.max(0.01, 0.4 + 0.6 * e));
      d.pin.scale.setScalar((view.wide ? 0.52 : 0.8) * (1 - n) + 0.001);
    });
    bulbs.forEach((b, i) => { const on = ease(part(night, i * 0.12, 0.6 + i * 0.12)); b.glass.emissiveIntensity = on * 3; b.lamp.intensity = on * 9; b.pool.material.opacity = on * 0.75; });
    curtains.forEach((pair) => pair.forEach((m) => { m.scale.x = lerp(0.3, 1.14, n) * m.userData.side; }));

    let sum = 0;
    lines.forEach((l) => {
      const c = counts[l.kind]; sum += c * l.price;
      if (c === l.n) return;
      l.n = c; l.qty.textContent = c; l.sum.textContent = money(c * l.price); l.el.classList.toggle('is-in', c > 0);
    });
    const text = money(sum); if (total.textContent !== text) total.textContent = text;
    if (ready !== wantNight) { ready = wantNight; quote.classList.toggle('is-sent', !!ready); status.textContent = ready ? 'Quote ready' : 'Generate quote'; }

    const tilt = ease(part(p, 0.06, 0.28)), orbit = part(p, 0.2, 1);
    const up = lerp(1.553, view.wide ? 0.8 : 0.92, tilt), round = lerp(0, -0.42, tilt) + orbit * 0.75 + view.pointer.x * 0.06;
    const far = view.fit(lerp(12.6, 14.6, tilt), lerp(9.8, 11.4, tilt)), up2 = up - view.pointer.y * 0.04 * tilt;
    camera.position.set(Math.sin(round) * Math.cos(up2) * far, Math.sin(up2) * far, Math.cos(round) * Math.cos(up2) * far);
    camera.lookAt(0, 0.3 * tilt, 0);
    return night !== wantNight;
  };
}

export function startHome(section) { createStage(section, build); }
