/* Weekly billing: six report layouts become one master file per country, then 130 invoices are checked. */
import {
  AmbientLight, CanvasTexture, Color, DirectionalLight, DoubleSide, DynamicDrawUsage, Euler, InstancedBufferAttribute, InstancedMesh, MathUtils,
  Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, ShadowMaterial, Sprite, SpriteMaterial, SRGBColorSpace, Vector3
} from 'three';
import { createStage, ease, part } from './stage.js';

const { lerp } = MathUtils;
const COUNT = 130, COLS = 13, ROWS = 10, W = 0.92, H = 1.2, CW = 368, CH = 480;
const FLAGGED = new Set([7, 19, 34, 46, 58, 63, 77, 88, 101, 112, 124]);

function reports() {
  const el = Object.assign(document.createElement('canvas'), { width: CW * 4, height: CH * 2 }), c = el.getContext('2d');
  const heads = ['#1746ff', '#ff8a4c', '#17b3a3', '#e5488b', '#f2b600', '#0d1020'], cols = [3, 5, 2, 4, 6, 3], rowH = [34, 24, 46, 28, 22, 38], top = [70, 44, 110, 90, 56, 130];
  for (let i = 0; i < 8; i++) {
    c.save(); c.translate((i % 4) * CW, Math.floor(i / 4) * CH); c.beginPath(); c.rect(0, 0, CW, CH); c.clip();
    if (i < 6) {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, CW, CH); c.fillStyle = heads[i];
      if (i % 3 === 2) c.fillRect(0, 0, 70, CH); else c.fillRect(0, 0, CW, top[i] - 16);
      const left = i % 3 === 2 ? 90 : 20, cw = (CW - left - 20) / cols[i];
      for (let y = top[i], r = 0; y < CH - 30; y += rowH[i], r++) {
        if (r % 2) { c.fillStyle = '#eef2fc'; c.fillRect(left, y, CW - left - 20, rowH[i]); }
        for (let k = 0; k < cols[i]; k++) { c.fillStyle = r ? '#8d94ab' : '#0d1020'; const w = cw * (0.35 + ((r * 7 + k * 5 + i) % 5) / 10); c.fillRect(left + k * cw + 5, y + rowH[i] / 2 - 4, w, 8); }
      }
    } else {
      const ok = i === 6;
      c.fillStyle = ok ? '#1746ff' : '#ff8a4c'; c.fillRect(0, 0, CW, CH); c.strokeStyle = ok ? '#ffffff' : '#0d1020'; c.lineWidth = 34; c.lineCap = c.lineJoin = 'round'; c.beginPath();
      if (ok) { c.moveTo(104, 250); c.lineTo(162, 308); c.lineTo(268, 180); } else { c.moveTo(184, 140); c.lineTo(184, 270); c.moveTo(184, 338); c.lineTo(184, 340); }
      c.stroke();
    }
    c.restore();
  }
  const t = new CanvasTexture(el); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}

function label(text) {
  const el = Object.assign(document.createElement('canvas'), { width: 640, height: 128 }), c = el.getContext('2d');
  c.fillStyle = '#0d1020'; c.font = '500 64px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.fillText(text, 320, 88);
  const t = new CanvasTexture(el); t.colorSpace = SRGBColorSpace;
  const s = new Sprite(new SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(6, 1.2, 1); return s;
}

function build({ scene, camera, section }) {
  scene.background = new Color('#dfe7ff');
  const sun = new DirectionalLight('#ffffff', 2.7); sun.position.set(-7, 9, 16); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.003;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 12, bottom: -12, near: 1, far: 45 });
  scene.add(new AmbientLight('#ffffff', 1.35), sun);
  const wall = new Mesh(new PlaneGeometry(120, 90), new ShadowMaterial({ opacity: 0.16 })); wall.position.z = -1.6; wall.receiveShadow = true; scene.add(wall);

  const map = reports(), geo = new PlaneGeometry(W, H), cell = new Float32Array(COUNT * 4);
  const paper = new MeshStandardMaterial({ roughness: 0.85, side: DoubleSide });
  paper.onBeforeCompile = (s) => {
    s.uniforms.uMap = { value: map };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCell; varying vec4 vCell; varying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCell = aCell; vAt = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMap; varying vec4 vCell; varying vec2 vAt;')
      .replace('#include <map_fragment>', `vec2 at = gl_FrontFacing ? vCell.xy + vAt : vCell.zw + vec2(1.0 - vAt.x, vAt.y);
        diffuseColor.rgb = texture2D(uMap, at / vec2(4.0, 2.0)).rgb;`);
  };
  let seed = 23; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const items = [], height = [0, 0];
  for (let i = 0; i < COUNT; i++) {
    const type = i % 6, flag = FLAGGED.has(i), back = flag ? 7 : 6;
    cell.set([type % 4, 1 - Math.floor(type / 4), back % 4, 0], i * 4);
    const stack = flag || height[1] === height[0] + 9 ? 0 : i % 2, depth = height[stack]++,  col = i % COLS, row = Math.floor(i / COLS);
    items.push({
      flag, order: rand(),
      heap: new Vector3((type % 3 - 1) * 4.7 + (rand() - 0.5) * 2.4, (type < 3 ? 2.7 : -2.7) + (rand() - 0.5) * 2.4, rand() * 3),
      heapTurn: new Euler((rand() - 0.5) * 0.9, (rand() - 0.5) * 0.9, (rand() - 0.5) * 2.2),
      stack: new Vector3(stack ? 3.1 : -3.1, -1.1 + depth * 0.042, 0.4),
      home: new Vector3((col - (COLS - 1) / 2) * 1.04, ((ROWS - 1) / 2 - row) * 1.34, 0),
      check: 0.68 + (col + row * 0.7) / (COLS + ROWS * 0.7) * 0.2
    });
  }
  geo.setAttribute('aCell', new InstancedBufferAttribute(cell, 4));
  const sheets = new InstancedMesh(geo, paper, COUNT); sheets.castShadow = sheets.receiveShadow = true; sheets.frustumCulled = false; sheets.instanceMatrix.setUsage(DynamicDrawUsage); scene.add(sheets);
  const names = [label('Australia'), label('New Zealand')]; names.forEach((s, i) => { s.position.set(i ? 3.1 : -3.1, -3.2, 1.5); scene.add(s); });

  const card = section.querySelector('.checks'), done = card.querySelector('[data-checked]'), good = card.querySelector('[data-match]'), bad = card.querySelector('[data-flag]');
  const pos = new Vector3(), q = new Quaternion(), qa = new Quaternion(), flat = new Quaternion().setFromEuler(new Euler(-1.15, 0, 0)), qb = new Quaternion(), e = new Euler(), mat = new Matrix4(), size = new Vector3();
  let shown = -1;

  return (p, dt, view) => {
    let matched = 0, flagged = 0;
    items.forEach((s, i) => {
      const a = ease(part(p, 0.14 + s.order * 0.14, 0.28 + s.order * 0.14)), b = ease(part(p, 0.47 + s.order * 0.08, 0.57 + s.order * 0.08)), c = ease(part(p, s.check, s.check + 0.05));
      if (c > 0.5) s.flag ? flagged++ : matched++;
      qa.setFromEuler(s.heapTurn);
      if (b <= 0) {
        pos.lerpVectors(s.heap, s.stack, a); pos.z += Math.sin(a * Math.PI) * 3; pos.y += (1 - a) * Math.sin(p * 9 + s.order * 6) * 0.12; q.slerpQuaternions(qa, flat, a);
      } else {
        pos.lerpVectors(s.stack, s.home, b); pos.z += Math.sin(b * Math.PI) * 3.5 + Math.sin(c * Math.PI) * 0.5 + (s.flag ? c * 0.95 : 0);
        e.set(0, c * Math.PI, 0); qb.setFromEuler(e); q.slerpQuaternions(flat, qb, b);
      }
      const k = lerp(lerp(1.5, 1.9, a), 1, b) * (s.flag ? 1 + c * 0.14 : 1);
      size.set(k, k, 1); mat.compose(pos, q, size); sheets.setMatrixAt(i, mat);
    });
    sheets.instanceMatrix.needsUpdate = true;
    const named = part(p, 0.38, 0.42) * (1 - part(p, 0.46, 0.5)); names.forEach((s) => { s.material.opacity = named; s.visible = named > 0; });
    if (shown !== matched * 1000 + flagged) { shown = matched * 1000 + flagged; done.textContent = matched + flagged; good.textContent = matched; bad.textContent = flagged; }
    card.classList.toggle('is-done', matched + flagged === COUNT);

    const far = view.fit(14.8, 14.6), swing = lerp(0.3, -0.24, ease(part(p, 0.05, 0.95))) + view.pointer.x * 0.06;
    camera.position.set(Math.sin(swing) * far, 0.6 - view.pointer.y * 0.6, Math.cos(swing) * far); camera.lookAt(0, 0, 0);
    return false;
  };
}

export function startAudit(section) { createStage(section, build); }
