// 白雞跳跳 v0.2 — Sculta 建模 3D 場景（溫暖粉彩、柔和日光）
// 只負責畫面：每一幀讀取遊戲狀態，擺放 3D 角色、跳台、金蛋與背景；不改物理、關卡或存檔。
// 場景裝飾（樹、房子、花草）一律站在 GROUND_Y 的背景草地上，底座與地面對齊，不再浮空。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const P = 64;                 // 1 世界單位 = 64 遊戲像素
const ELEV = 15 * Math.PI / 180;  // 鏡頭俯角
const AZIM = 17 * Math.PI / 180;  // 鏡頭斜側角（看到跳台正面與一點側面）
const FOV = 30;
const CAP = 0.32;             // 跳台端蓋長度（模型單位）
const CAP_OUT = 0.51;         // 端蓋外緣
const STYLES = ['isl', 'st', 'sb', 'rs', 'pk'];

const S = {
  ok: false, failed: false, loaded: 0, total: 3, frames: 0,
  renderer: null, scene: null, camera: null, canvas: null
};
window.__BAIJI3D__ = S;
window.__MODELS_LOADED__ = 0;

function mat(c, r = 0.88) { return new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 }); }

function initRenderer() {
  const c = document.createElement('canvas');
  c.id = 'gl';
  c.setAttribute('aria-hidden', 'true');
  c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:0;';
  const wrap = document.getElementById('wrap');
  wrap.insertBefore(c, wrap.firstChild);
  const renderer = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  S.renderer = renderer; S.canvas = c;
  const ui = document.getElementById('c');
  ui.style.position = 'relative'; ui.style.zIndex = '1';
}

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, 390 / 844, 0.5, 400);

// ---- 燈光：沿用樣品的溫暖日光 ----
const hemi = new THREE.HemisphereLight('#fff6e0', '#9ccf7a', 1.25);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0cf', 2.3);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 80;
sun.shadow.radius = 5;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.025;
scene.add(sun);
scene.add(sun.target);
const fill = new THREE.DirectionalLight('#d8ecff', 0.35);
fill.position.set(-6, 4, -5);
scene.add(fill);

// ---- 天空漸層（螢幕空間背景）----
const skyMat = new THREE.ShaderMaterial({
  depthWrite: false, depthTest: false,
  uniforms: { top: { value: new THREE.Color('#a9dcf2') }, mid: { value: new THREE.Color('#cdebf6') }, bot: { value: new THREE.Color('#f3f1dc') } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }',
  fragmentShader: 'varying vec2 vUv; uniform vec3 top; uniform vec3 mid; uniform vec3 bot; void main(){ float t = vUv.y; vec3 c = t > 0.45 ? mix(mid, top, (t-0.45)/0.55) : mix(bot, mid, t/0.45); gl_FragColor = vec4(c, 1.0);\n #include <colorspace_fragment>\n }'
});
const skyQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMat);
skyQuad.frustumCulled = false; skyQuad.renderOrder = -1000;
scene.add(skyQuad);

// ---- 遠景：起伏的柔和山丘與雲朵 ----
const hills = new THREE.Group(); scene.add(hills);
hills.position.y = 3.4;   // 山丘底部埋進背景草地，不再獨自浮在遠方
const clouds = new THREE.Group(); scene.add(clouds);
const hillMats = [mat('#b9dca0', 0.95), mat('#a6d190', 0.95), mat('#cfe6b4', 0.95)];
const cloudMat = new THREE.MeshStandardMaterial({ color: '#fffdf6', roughness: 1, metalness: 0 });
function hash01(n) { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; }
const hillGeo = new THREE.SphereGeometry(1, 24, 14);
const puffGeo = new THREE.SphereGeometry(1, 20, 14);
for (let i = -2; i < 60; i++) {
  for (let layer = 0; layer < 2; layer++) {
    const h = new THREE.Mesh(hillGeo, hillMats[(i + layer + 3) % 3 === 0 ? 2 : layer]);
    const r = 3.2 + hash01(i * 7 + layer) * 2.2;
    h.scale.set(r * 1.7, r * (0.55 + hash01(i * 3 + layer * 5) * 0.25), r * 0.8);
    h.position.set(i * 7.0 + layer * 3.5 + hash01(i + layer * 11) * 2, -14.6 - layer * 0.8, -22 - layer * 8);
    hills.add(h);
  }
  if (i % 2 === 0) {
    const cg = new THREE.Group();
    const s = 0.8 + hash01(i * 13) * 0.7;
    [[0, 0, 1.0], [0.9, -0.1, 0.75], [-0.9, -0.15, 0.7], [0.3, 0.45, 0.7]].forEach(([x, y, r]) => {
      const p = new THREE.Mesh(puffGeo, cloudMat);
      p.scale.set(r * s * 1.25, r * s * 0.8, r * s);
      p.position.set(x * s, y * s, 0);
      cg.add(p);
    });
    cg.position.set(i * 6.5 + hash01(i * 17) * 3, -3.2 + hash01(i * 19) * 4.2, -30 - hash01(i * 23) * 6);
    clouds.add(cg);
  }
}
// 星球（月球／火星關卡的天空點綴）
const planet = new THREE.Mesh(new THREE.SphereGeometry(1.6, 32, 22), mat('#8fc4ea', 0.9));
planet.visible = false; scene.add(planet);
const stars = new THREE.Group(); scene.add(stars);
const starMat = new THREE.MeshBasicMaterial({ color: '#fffbe8' });
const starGeo = new THREE.SphereGeometry(0.06, 6, 4);
for (let i = 0; i < 90; i++) {
  const s = new THREE.Mesh(starGeo, starMat);
  s.position.set((hash01(i * 31) - 0.2) * 90, -2 + hash01(i * 37) * 16, -34);
  s.scale.setScalar(0.6 + hash01(i * 41) * 0.9);
  stars.add(s);
}
stars.visible = false;

// ---- 模型 ----
const models = { chick: null, plats: {}, decor: {} };
const platPool = new Map();   // plat id -> { group, style, ... }
const decorPool = new Map();  // slot -> group
const frontPool = new Map();  // 草地前緣的小花草
const nearPool = new Map();   // 畫面最下方的低矮花草

function prep(o) {
  o.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
  return o;
}
function collectMats(root, set) {
  root.traverse(n => { if (n.isMesh) { const ms = Array.isArray(n.material) ? n.material : [n.material]; ms.forEach(m => set.add(m)); } });
}

async function loadAll() {
  const loader = new GLTFLoader();
  const base = new URL('./models/', import.meta.url).href;
  const get = (f) => loader.loadAsync(base + f).then(g => { S.loaded++; window.__MODELS_LOADED__ = S.loaded; return prep(g.scene); });
  const [chick, plats, decor] = await Promise.all([get('baiji-chick.glb'), get('baiji-platforms.glb'), get('baiji-decor.glb')]);
  // 雞：拆成身體、左右翅膀、左右腳，方便跑步擺動
  const cg = new THREE.Group();
  const parts = { body: new THREE.Group(), wing_l: null, wing_r: null, legL: new THREE.Group(), legR: new THREE.Group() };
  for (const c of [...chick.children]) {
    if (c.name === 'wing_l' || c.name === 'wing_r') { parts[c.name] = c; cg.add(c); }
    else if (c.name === 'leg_l' || c.name === 'foot_l') parts.legL.add(c);
    else if (c.name === 'leg_r' || c.name === 'foot_r') parts.legR.add(c);
    else parts.body.add(c);
  }
  cg.add(parts.body, parts.legL, parts.legR);
  // 腳與翅膀的旋轉軸
  for (const w of [parts.wing_l, parts.wing_r]) if (w) { /* 以原點旋轉即可，翅膀靠近身體中央 */ }
  models.chick = cg; models.chickParts = parts;
  cg.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = false; } });
  scene.add(cg);

  for (const c of [...plats.children]) models.plats[c.name] = c;
  for (const c of [...decor.children]) {
    const key = c.name.startsWith('tree_') ? 'tree' : c.name.startsWith('house_') ? 'house' : c.name.startsWith('fence_') ? 'fence'
      : c.name.startsWith('bush_') ? 'bush' : c.name.startsWith('tuft') ? 'tuft' : c.name.startsWith('fl_') ? 'flowers' : null;
    if (!key) continue;
    if (!models.decor[key]) models.decor[key] = new THREE.Group();
    models.decor[key].add(c);
  }
  if (models.decor.flowers) {
    // 花分成三種顏色
    const fl = models.decor.flowers; models.decor.flowers = new THREE.Group();
    for (const k of ['w', 'p', 'y']) {
      const g = new THREE.Group(); g.name = 'fl_' + k;
      for (const c of [...fl.children]) if (c.name.endsWith('_' + k)) g.add(c);
      models.decor['fl_' + k] = g;
    }
  }
  // 記錄原始材質顏色，天氣換色時可還原
  S.baseMats = new Map();
  const set = new Set();
  collectMats(plats, set); collectMats(decor, set);
  set.forEach(m => S.baseMats.set(m, { color: m.color.clone(), roughness: m.roughness }));
  S.ok = true;
  window.__BAIJI3D_READY__ = true;
}

// ---- 天氣／時段的色調 ----
const THEMES = {
  day:   { sky: ['#9fd8f3', '#c9ebf7', '#f1f3dc'], fog: '#d6eef6', hemi: ['#fff6e0', '#9ccf7a', 1.25], sun: ['#fff0cf', 2.3], hills: ['#b9dca0', '#a6d190', '#cfe6b4'], tint: null, cloud: '#fffdf6' },
  golden:{ sky: ['#a9d3ee', '#f3dfc0', '#fbe9c8'], fog: '#f4e4cb', hemi: ['#fff0d0', '#a8c982', 1.2], sun: ['#ffd9a0', 2.3], hills: ['#bcd49a', '#a9c78a', '#d2dcae'], tint: null, cloud: '#fff6ea' },
  sunset:{ sky: ['#8fb4dc', '#f2c2a8', '#fbd9b4'], fog: '#f3cfb8', hemi: ['#ffe2c8', '#9cbd84', 1.1], sun: ['#ffc48e', 2.1], hills: ['#a9c492', '#93b183', '#c3cf a4'.replace(' ', '')], tint: null, cloud: '#ffeede' },
  night: { sky: ['#2c4470', '#4a6494', '#7d8fb0'], fog: '#6d80a4', hemi: ['#c9d6ff', '#5f7a78', 1.0], sun: ['#cdd8ff', 1.35], hills: ['#6f8f86', '#62827c', '#7f9a8e'], tint: null, cloud: '#c9d2e6' },
  dawn:  { sky: ['#a9c8ea', '#f1d6d8', '#fbe6d6'], fog: '#f2dde0', hemi: ['#fff0e6', '#a2c78c', 1.2], sun: ['#ffe0c0', 2.0], hills: ['#b4d3a0', '#a2c493', '#cbe0b4'], tint: null, cloud: '#fff6f2' },
  rain:  { sky: ['#9fb6c6', '#bccbd2', '#d9ded4'], fog: '#c6d2d4', hemi: ['#eef2f4', '#8fae86', 1.15], sun: ['#e8eef0', 1.5], hills: ['#9fbe98', '#8daf8a', '#b3cbaa'], tint: null, cloud: '#eef1f2' },
  storm: { sky: ['#5d6b80', '#7b8798', '#a3a9ad'], fog: '#8f98a2', hemi: ['#d8dee8', '#7c8d80', 1.0], sun: ['#d0d8e4', 1.3], hills: ['#7f9488', '#70867c', '#90a294'], tint: null, cloud: '#c5cbd3' },
  snow:  { sky: ['#c3d8ea', '#dce8f1', '#f2f5f6'], fog: '#e6eef3', hemi: ['#ffffff', '#b9cdd0', 1.3], sun: ['#fff8ee', 1.8], hills: ['#dfe9ee', '#d2dfe7', '#eaf0f3'], tint: 'snow', cloud: '#ffffff' },
  ice:   { sky: ['#b9dcf0', '#d6edf7', '#eef7fa'], fog: '#dff0f7', hemi: ['#f4fcff', '#a9cdd2', 1.3], sun: ['#f2fbff', 2.0], hills: ['#cfe6ee', '#c0dbe6', '#dceef4'], tint: 'ice', cloud: '#ffffff' },
  hot:   { sky: ['#a8d6ea', '#e6e3b8', '#f6e6b0'], fog: '#efe6bc', hemi: ['#fff4d0', '#b9c27a', 1.25], sun: ['#ffe7a8', 2.5], hills: ['#c9cf8c', '#b8c27e', '#dcd9a0'], tint: 'hot', cloud: '#fffbe8' },
  moon:  { sky: ['#070a18', '#10152a', '#1c2236'], fog: '#1a2034', hemi: ['#aebbe6', '#4a4e5c', 0.9], sun: ['#dfe6ff', 1.7], hills: ['#4b5060', '#3f4452', '#585d6c'], tint: 'moon', cloud: '#6c7286' },
  mars:  { sky: ['#d99a70', '#eab891', '#f4d3ae'], fog: '#ecc19c', hemi: ['#ffe2c4', '#a8603e', 1.15], sun: ['#ffe0b8', 2.2], hills: ['#c97a52', '#b86a46', '#d98c62'], tint: 'mars', cloud: '#f6dcc8' }
};
function themeFor(g) {
  const pal = g.weatherPal;
  if (pal === 'moon') return THEMES.moon;
  if (pal === 'mars') return THEMES.mars;
  if (pal === 'storm') return THEMES.storm;
  if (pal === 'rain') return THEMES.rain;
  if (pal === 'snow') return THEMES.snow;
  if (pal === 'ice') return THEMES.ice;
  if (pal === 'hot') return THEMES.hot;
  const t = g.tod;
  if (t === 'night' || t === 'dusk') return THEMES.night;
  if (t === 'sunset') return THEMES.sunset;
  if (t === 'golden') return THEMES.golden;
  if (t === 'dawn') return THEMES.dawn;
  return THEMES.day;
}
let curTheme = null;
function applyTheme(th) {
  if (th === curTheme) return;
  curTheme = th;
  skyMat.uniforms.top.value.set(th.sky[0]);
  skyMat.uniforms.mid.value.set(th.sky[1]);
  skyMat.uniforms.bot.value.set(th.sky[2]);
  scene.fog = new THREE.Fog(th.fog, 34, 90);
  hemi.color.set(th.hemi[0]); hemi.groundColor.set(th.hemi[1]); hemi.intensity = th.hemi[2];
  sun.color.set(th.sun[0]); sun.intensity = th.sun[1];
  hillMats.forEach((m, i) => m.color.set(th.hills[i]));
  fgGrass.color.set(th.hills[0]); fgGrass2.color.set(th.hills[1]);
  soilMat.color.set(th.hills[1]).lerp(new THREE.Color('#8b6b4a'), 0.55);
  cloudMat.color.set(th.cloud);
  applyTint(th.tint);
}
const TINTS = {
  moon: { soil: '#8b8f9c', top: '#c9ccd4', wood: '#8a8d98', cream: '#d6d8de', stone: '#b9bcc4', cloth: '#b7b3c6', leaf: '#7f8a86', bark: '#6d6a70' },
  mars: { soil: '#a8502f', top: '#d9744a', wood: '#a85a38', cream: '#e8b48c', stone: '#c98a68', cloth: '#e29a78', leaf: '#b07a4a', bark: '#7a4530' },
  snow: { top: '#f6f9fb', leaf: '#dfeaea' },
  ice:  { top: '#e3f3fb', soil: '#9fb6c6' }
};
function applyTint(tint) {
  if (!S.baseMats) return;
  const T = tint ? TINTS[tint] : null;
  S.baseMats.forEach((b, m) => {
    m.color.copy(b.color); m.roughness = b.roughness;
    if (!T) return;
    const n = m.name || '';
    if (tint === 'moon' || tint === 'mars') {
      if (/grass|leaf|bush|tuft|stem/.test(n)) m.color.set(T.leaf);
      else if (/soil/.test(n)) m.color.set(T.soil);
      else if (/bark|trunk/.test(n)) m.color.set(T.bark);
      else if (/stump_top|stool_top/.test(n)) m.color.set(T.top);
      else if (/wood|crate|bark|door|post/.test(n)) m.color.set(T.wood);
      else if (/cream|stool|wall|fence|house/.test(n)) m.color.set(T.cream);
      else if (/stone/.test(n)) m.color.set(T.stone);
      else if (/picnic/.test(n)) m.color.set(T.cloth);
      else if (/roof/.test(n)) m.color.set(tint === 'moon' ? '#8d8a9c' : '#b8563a');
    } else if (tint === 'snow') {
      if (/grass$|isl_grass|stump_top|stool_top|stone_top|picnic_cloth/.test(n)) m.color.lerp(new THREE.Color('#ffffff'), 0.75);
      if (/leaf|bush|tuft/.test(n)) m.color.lerp(new THREE.Color('#e8f0f0'), 0.45);
    } else if (tint === 'ice') {
      if (/grass$|isl_grass|stump_top|stool_top|stone_top/.test(n)) { m.color.lerp(new THREE.Color('#dff2fb'), 0.7); m.roughness = 0.35; }
    }
    m.needsUpdate = true;
  });
}

// ---- 跳台 ----
function styleFor(p) {
  if (p.id === 1) return 'isl';
  return STYLES[Math.floor(hash01(p.id * 131 + 17) * STYLES.length) % STYLES.length];
}
function makePlat(style) {
  const g = new THREE.Group();
  const L = models.plats[style + '_l'], M = models.plats[style + '_m'], R = models.plats[style + '_r'];
  const l = L.clone(true), m = M.clone(true), r = R.clone(true);
  g.add(l, m, r);
  // 起跳邊小旗：提示台緣
  const flag = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.46, 8), mat('#fbf3df', 0.7));
  pole.position.y = 0.23;
  const cloth = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), mat('#f4a3a0', 0.75));
  cloth.scale.set(1.5, 0.8, 0.35); cloth.position.set(0.12, 0.39, 0);
  flag.add(pole, cloth);
  flag.traverse(n => { if (n.isMesh) n.castShadow = true; });
  g.add(flag);
  g.userData = { l, m, r, flag, style };
  return g;
}
const DEPTH = 1.3;
// 功能平台的專屬配件（粉彩霧面，與原本跳台同一套材質語言）
const padMat = mat('#f58fae', 0.7), padLidMat = mat('#ffc2d4', 0.6), creamMat = mat('#fff4dc', 0.7);
const puffMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0 });
const arrowMat = mat('#8fd0ee', 0.7), crackMat = mat('#7b6347', 0.9), pebbleMat = mat('#bda27a', 0.95);
const sandMat = new THREE.MeshStandardMaterial({ color: '#ead3a2', roughness: 1, metalness: 0, transparent: true, opacity: 0.72 });
const padBaseGeo = new THREE.CylinderGeometry(0.34, 0.38, 0.07, 24);
const padLidGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.04, 24);
const chevGeo = new THREE.BoxGeometry(0.2, 0.012, 0.05);
const puffGeo2 = new THREE.SphereGeometry(1, 16, 12);
const coneGeo = new THREE.ConeGeometry(0.11, 0.22, 12);
function decorateType(e, type, wU, seed) {
  const d = new THREE.Group(); e.add(d);
  e.userData.deco = d; e.userData.type = type;
  const add = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
  if (type === 'spring') {
    const n = Math.max(1, Math.round(wU / 1.35));
    const pads = [];
    for (let i = 0; i < n; i++) {
      const pg = new THREE.Group();
      pg.position.set(wU * (i + 0.5) / n, 0, 0);
      const base = add(new THREE.Mesh(padBaseGeo, padMat)); base.position.y = 0.035;
      const lid = add(new THREE.Mesh(padLidGeo, padLidMat)); lid.position.y = 0.09;
      const c1 = new THREE.Mesh(chevGeo, creamMat), c2 = new THREE.Mesh(chevGeo, creamMat);
      c1.rotation.y = 0.75; c2.rotation.y = -0.75;
      c1.position.set(-0.07, 0.115, 0.02); c2.position.set(0.07, 0.115, 0.02);
      pg.add(base, lid, c1, c2); d.add(pg); pads.push(pg);
    }
    e.userData.pads = pads;
  } else if (type === 'moving') {
    const puffs = [];
    const n = Math.max(2, Math.round(wU / 0.9));
    for (let i = 0; i < n; i++) {
      const p = add(new THREE.Mesh(puffGeo2, puffMat));
      const r = 0.26 + hash01(seed * 5 + i) * 0.12;
      p.scale.set(r * 1.3, r * 0.85, r);
      p.position.set(wU * (i + 0.5) / n, -0.82 - hash01(seed * 7 + i) * 0.1, (hash01(seed * 3 + i) - 0.5) * 0.5);
      d.add(p); puffs.push(p);
    }
    const arr = new THREE.Group();
    const up = new THREE.Mesh(coneGeo, arrowMat), dn = new THREE.Mesh(coneGeo, arrowMat);
    up.position.set(0, 0.2, 0); dn.position.set(0, -0.06, 0); dn.rotation.z = Math.PI;
    arr.add(up, dn); arr.position.set(-0.42, 0.62, 0.35); d.add(arr);
    e.userData.puffs = puffs; e.userData.arrows = arr;
  } else if (type === 'fragile') {
    const sand = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.3, wU - 0.5), 0.012, 1.05), sandMat);
    sand.position.set(wU / 2, 0.008, 0); sand.receiveShadow = true; d.add(sand);
    const cn = Math.max(2, Math.round(wU / 0.7));
    for (let i = 0; i < cn; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.34 + hash01(seed + i) * 0.22, 0.016, 0.03), crackMat);
      c.position.set(wU * (i + 0.5) / cn, 0.016, (hash01(seed * 3 + i) - 0.5) * 0.7);
      c.rotation.y = (hash01(seed * 7 + i) - 0.5) * 1.6;
      d.add(c);
    }
    for (let i = 0; i < 3; i++) {
      const pb = add(new THREE.Mesh(puffGeo2, pebbleMat));
      pb.scale.setScalar(0.05 + hash01(seed * 11 + i) * 0.04);
      pb.position.set(wU * hash01(seed * 13 + i), 0.04, (hash01(seed * 17 + i) - 0.5) * 1.0);
      d.add(pb);
    }
  }
}

// ---- 金蛋（在兩座跳台之間的弧線上）----
const eggMat = new THREE.MeshStandardMaterial({ color: '#ffd25a', emissive: '#ffb62e', emissiveIntensity: 0.38, roughness: 0.35, metalness: 0.1 });
const eggGeo = new THREE.SphereGeometry(0.2, 20, 14);
const eggShineGeo = new THREE.SphereGeometry(0.05, 10, 8);
const eggShineMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 });
const eggRingGeo = new THREE.TorusGeometry(0.31, 0.014, 8, 28);
const eggRingMat = new THREE.MeshBasicMaterial({ color: '#fff1b0', transparent: true, opacity: 0.55 });
const eggPool = new Map();
function makeEgg() {
  const g = new THREE.Group();
  const m = new THREE.Mesh(eggGeo, eggMat); m.scale.set(0.82, 1.1, 0.82); m.castShadow = true;
  const sh = new THREE.Mesh(eggShineGeo, eggShineMat); sh.position.set(-0.07, 0.12, 0.13);
  const ring = new THREE.Mesh(eggRingGeo, eggRingMat);
  g.add(m, sh, ring); g.userData = { m, ring };
  return g;
}

// ---- Fever 光暈 ----
const auraMat = new THREE.MeshBasicMaterial({ color: '#ffd86b', transparent: true, opacity: 0.2, depthWrite: false });
const aura = new THREE.Mesh(new THREE.SphereGeometry(0.78, 24, 16), auraMat);
aura.visible = false; scene.add(aura);
const auraRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.03, 8, 36), new THREE.MeshBasicMaterial({ color: '#fff3b8', transparent: true, opacity: 0.8 }));
auraRing.visible = false; scene.add(auraRing);
function layoutPlat(g, wUnits) {
  const { l, m, r, flag } = g.userData;
  const capLen = Math.min(CAP, wUnits * 0.42);
  const k = capLen / CAP;              // 極窄台時端蓋等比縮小一點點（只在 < 0.76 單位時）
  l.scale.set(k, 1, 1); r.scale.set(k, 1, 1);
  l.position.x = CAP_OUT * k;
  r.position.x = wUnits - CAP_OUT * k;
  const innerL = capLen, innerR = wUnits - capLen;
  const midLen = Math.max(0.001, innerR - innerL);
  m.scale.set(midLen, 1, 1);
  m.position.x = (innerL + innerR) / 2;
  flag.position.set(wUnits - 0.13, 0, -DEPTH * 0.36);
  flag.visible = wUnits > 0.9;
}

// ---- 前景：畫面下方的柔和草地帶與小花 ----
const fg = new THREE.Group(); scene.add(fg);
const fgGrass = mat('#a9d68a', 0.95), fgGrass2 = mat('#97ca79', 0.95);
const fgBand = new THREE.Mesh(new THREE.BoxGeometry(80, 3.2, 3.0), fgGrass);
fgBand.position.set(0, -14.3, 3.2);
fgBand.receiveShadow = true;
fg.add(fgBand);
fg.visible = false;   // 舊的前景草帶被新的整片草地取代
const fgTop = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12), fgGrass2);
fgTop.scale.set(40, 0.5, 1.6); fgTop.position.set(0, -12.75, 3.2);
fg.add(fgTop);

// ---- 背景草地：樹木、房子、花草的底座全部落在這片草地表面 ----
const GROUND_Y = -11.6;            // 草地表面高度（世界單位）；裝飾物底座 y 一律等於它
const GROUND_Z0 = 7, GROUND_Z1 = -36;     // 草地一路延伸到畫面最下方，跳台浮在草地上方，掉下去就是掉到草地
const soilMat = mat('#c9a57a', 0.95);
const ground = new THREE.Group(); scene.add(ground);
{
  const depth = GROUND_Z0 - GROUND_Z1, cz = (GROUND_Z0 + GROUND_Z1) / 2;
  const top = new THREE.Mesh(new THREE.BoxGeometry(110, 0.5, depth), fgGrass);
  top.position.set(0, GROUND_Y - 0.25, cz);
  const soil = new THREE.Mesh(new THREE.BoxGeometry(110, 7, depth), soilMat);
  soil.position.set(0, GROUND_Y - 0.5 - 3.5, cz);
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 110, 16), fgGrass2);
  lip.rotation.z = Math.PI / 2; lip.position.set(0, GROUND_Y - 0.28, GROUND_Z0);
  [top, soil, lip].forEach(m => { m.receiveShadow = true; ground.add(m); });
}
const moundPool = new Map();   // 背景緩坡：半埋在草地裡的圓丘，增加起伏但不會漂浮
const moundGeo = new THREE.SphereGeometry(1, 20, 12);
const blobMat = new THREE.MeshBasicMaterial({ color: '#4a6a34', transparent: true, opacity: 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const blobGeo = new THREE.CircleGeometry(1, 24);
const DECOR_KINDS = ['tree', 'bush', 'house', 'fence', 'fl_w', 'fl_p', 'tree', 'tuft', 'fl_y', 'bush'];
const FRONT_KINDS = ['bush', 'tuft', 'fl_w', 'fl_p', 'fl_y', 'tuft', 'fence', 'fl_p'];
const NEAR_KINDS = ['tuft', 'fl_w', 'fl_p', 'fl_y', 'tuft', 'fl_p'];
const BLOB_R = { tree: 1.15, house: 1.3, fence: 1.05, bush: 0.75 };
function makeDecor(slot, front, near) {
  const g = new THREE.Group();
  const kinds = near ? NEAR_KINDS : front ? FRONT_KINDS : DECOR_KINDS;
  const kind = kinds[Math.floor(hash01(slot * 7 + 3) * kinds.length)];
  const srcM = models.decor[kind] || models.decor.bush;
  const o = srcM.clone(true);
  const s = (kind === 'tree' ? 1.15 : kind === 'house' ? 1.05 : kind === 'fence' ? 1.15 : 1.35) * (front ? 0.85 : 1);
  const jitter = 0.9 + hash01(slot * 11) * 0.25;
  o.scale.setScalar(s * jitter);
  o.rotation.y = (hash01(slot * 5) - 0.5) * 0.6;
  g.add(o);
  // 旁邊再放一點小花草
  if (!front && (kind === 'tree' || kind === 'house' || kind === 'fence')) {
    const extra = (models.decor[hash01(slot) > 0.5 ? 'fl_p' : 'tuft'] || models.decor.tuft).clone(true);
    extra.position.set(1.1 + hash01(slot * 3) * 0.4, 0, 0.3);
    extra.scale.setScalar(1.2);
    g.add(extra);
  }
  // 腳下的柔軟接觸陰影，讓底座和草地黏在一起
  const blob = new THREE.Mesh(blobGeo, blobMat);
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012;
  const br = (BLOB_R[kind] || 0.32) * (front ? 0.85 : 1) * jitter;
  blob.scale.set(br * 1.25, br * 0.9, 1);
  blob.renderOrder = 1;
  blob.userData.blob = true;
  g.add(blob);
  g.userData = { kind, front: !!front };
  return g;
}

// ---- 場景驗證用：回報每個裝飾物的最低點與草地高度差 ----
S.groundY = GROUND_Y;
S.debugDecor = function () {
  scene.updateMatrixWorld(true);
  const out = [];
  const b = new THREE.Box3();
  const take = (d, s, row) => {
    b.makeEmpty();
    d.children.filter(c => !c.userData.blob).forEach(c => b.expandByObject(c));
    out.push({ slot: s, row, kind: d.userData.kind, minY: +b.min.y.toFixed(3), x: +d.position.x.toFixed(2), z: +d.position.z.toFixed(2), gap: +(b.min.y - GROUND_Y).toFixed(3) });
  };
  for (const [s, d] of decorPool) take(d, s, 'back');
  for (const [s, d] of frontPool) take(d, s, 'front');
  for (const [s, d] of nearPool) take(d, s, 'near');
  return out;
};

// ---- 每幀更新 ----
const tmpV = new THREE.Vector3();
let lastSize = '';
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  const key = w + 'x' + h;
  if (key === lastSize) return;
  lastSize = key;
  S.renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

let homeSpin = 0;
S.render = function (g) {
  if (!S.ok) return false;
  resize();
  applyTheme(themeFor(g));
  const pal = g.weatherPal;
  stars.visible = pal === 'moon' || g.tod === 'night' || g.tod === 'dusk';
  planet.visible = pal === 'moon' || pal === 'mars';
  if (planet.visible) { planet.material.color.set(pal === 'moon' ? '#7fb2dc' : '#f0c9a0'); }

  // 鏡頭：對齊 2D 版面。畫面高度 844 邏輯像素 = viewH，寬 viewW。
  const viewH = g.viewH, viewW = g.viewW;
  const pxScale = S.canvas.clientHeight ? S.canvas.clientHeight / viewH : 1; // css px per logical px
  const halfH = viewH / P / 2;
  const isHome = g.st === 'ready';
  const zoom = isHome ? 1.0 : 0.86;
  const D = (halfH / Math.tan(FOV * Math.PI / 360)) * zoom;
  S.dist = D;
  // 讓 y=0（畫面頂）..y=viewH 對應垂直視野；遊玩時略拉近並下移取景，減少中間天空留白
  const centerY = -viewH / P / 2;
  const camLeftLogical = g.camX - g.viewPadX;
  const centerLogicalX = camLeftLogical + viewW / 2;
  const tx = centerLogicalX / P - (isHome ? 0 : 0.15);
  const ty = isHome ? centerY : centerY - 1.15;
  camera.position.set(tx + D * Math.cos(ELEV) * Math.sin(AZIM), ty + D * Math.sin(ELEV), D * Math.cos(ELEV) * Math.cos(AZIM));
  camera.lookAt(tx, ty, 0);
  camera.updateMatrixWorld();

  // 太陽跟著鏡頭，陰影範圍固定
  sun.position.set(tx - 5, ty + 12, 7);
  sun.target.position.set(tx, ty - 2, 0);
  const sc = sun.shadow.camera;
  sc.left = -11; sc.right = 11; sc.top = 12; sc.bottom = -12;
  sc.updateProjectionMatrix();

  hills.position.x = tx * 0.12;
  fg.position.x = tx * 0.85;
  clouds.position.x = tx * 0.2 + (g.time || 0) * 0.05;
  stars.position.x = tx * 0.05;
  if (planet.visible) planet.position.set(tx + 3.2, 2.2, -33);

  // ---- 跳台 ----
  const seen = new Set();
  const tNow = g.time || 0;
  for (const p of g.plats) {
    seen.add(p.id);
    let e = platPool.get(p.id);
    const type = p.type || 'normal';
    const style = styleFor(p);
    if (e && (e.userData.style !== style || e.userData.type !== type)) { scene.remove(e); e = null; }
    if (!e) { e = makePlat(style); decorateType(e, type, p.w / P, p.id); platPool.set(p.id, e); scene.add(e); }
    const wU = p.w / P;
    layoutPlat(e, wU);
    let px = p.x / P, py = -p.y / P, rz = 0, vis = true;
    const u = e.userData;
    if (type === 'spring') {
      const b = p.bounceT > 0 ? Math.sin((1 - p.bounceT / 0.32) * Math.PI) : 0;
      const idle = 0.04 * Math.sin(tNow * 3 + p.id);
      u.pads.forEach((pg, i) => { pg.scale.set(1 + 0.12 * b, 1 - 0.55 * b + idle, 1 + 0.12 * b); });
    } else if (type === 'moving') {
      u.puffs.forEach((pf, i) => { pf.position.y = -0.82 + 0.05 * Math.sin(tNow * 2.2 + i * 1.7); });
      u.arrows.position.y = 0.62 + 0.06 * Math.sin(tNow * 3);
    } else if (type === 'fragile') {
      if (p.gone) {
        const ft = p.fallT || 0;
        py -= ft * ft * 15; rz = ft * 1.1; px += ft * 0.25;
        vis = ft < 1.4;
      } else if (p.crumbleT > 0) {
        const k = 1 - p.crumbleT / (p.crumbleMax || 0.42);
        px += Math.sin(tNow * 85) * 0.03 * (0.4 + k);
        py += Math.sin(tNow * 63) * 0.015 * (0.4 + k);
      }
    }
    e.position.set(px, py, 0);
    e.rotation.z = rz;
    e.visible = vis;
  }
  for (const [id, e] of platPool) if (!seen.has(id)) { scene.remove(e); platPool.delete(id); }

  // ---- 金蛋 ----
  const eSeen = new Set();
  for (const p of g.plats) {
    if (!p.eggs) continue;
    for (let i = 0; i < p.eggs.length; i++) {
      const eg = p.eggs[i];
      if (eg.got) continue;
      const key = p.id * 8 + i;
      eSeen.add(key);
      let m = eggPool.get(key);
      if (!m) { m = makeEgg(); eggPool.set(key, m); scene.add(m); }
      m.position.set(eg.x / P, -eg.y / P + 0.07 * Math.sin(tNow * 3.2 + key), 0);
      m.rotation.y = tNow * 2.4 + key;
      const ring = m.userData.ring; ring.rotation.x = Math.PI / 2 + 0.5 * Math.sin(tNow * 2 + key); ring.rotation.y = tNow * 1.6;
      const pulse = 1 + 0.08 * Math.sin(tNow * 5 + key);
      m.scale.setScalar(pulse);
    }
  }
  for (const [k, m] of eggPool) if (!eSeen.has(k)) { scene.remove(m); eggPool.delete(k); }

  // ---- 背景裝飾：固定在世界座標的稀疏排列，站在背景草地上（底座 y = GROUND_Y）----
  ground.position.x = tx;
  const SLOT = 4.2;
  const x0 = Math.floor((camLeftLogical / P - 6) / SLOT), x1 = Math.ceil((camLeftLogical + viewW) / P / SLOT) + 2;
  const dSeen = new Set();
  for (let s = x0; s <= x1; s++) {
    dSeen.add(s);
    let d = decorPool.get(s);
    if (!d) { d = makeDecor(s + 1000, false); decorPool.set(s, d); scene.add(d); }
    const wx = s * SLOT + hash01(s * 23 + 1) * 1.6;
    d.position.set(wx, GROUND_Y, -4.4 - hash01(s * 29) * 3.2);
  }
  for (const [s, d] of decorPool) if (!dSeen.has(s)) { scene.remove(d); decorPool.delete(s); }
  const FS = 2.6;
  const f0 = Math.floor((camLeftLogical / P - 4) / FS), f1 = Math.ceil((camLeftLogical + viewW) / P / FS) + 1;
  const fSeen = new Set();
  for (let s = f0; s <= f1; s++) {
    fSeen.add(s);
    let d = frontPool.get(s);
    if (!d) { d = makeDecor(s * 3 + 5000, true); frontPool.set(s, d); scene.add(d); }
    d.position.set(s * FS + hash01(s * 41 + 7) * 1.4, GROUND_Y, -3.0 - hash01(s * 43) * 0.7);
  }
  for (const [s, d] of frontPool) if (!fSeen.has(s)) { scene.remove(d); frontPool.delete(s); }
  const NS = 1.7;
  const n0 = Math.floor((camLeftLogical / P - 4) / NS), n1 = Math.ceil((camLeftLogical + viewW) / P / NS) + 1;
  const nSeen = new Set();
  for (let s = n0; s <= n1; s++) {
    nSeen.add(s);
    let d = nearPool.get(s);
    if (!d) { d = makeDecor(s * 5 + 9000, true, true); nearPool.set(s, d); scene.add(d); }
    d.position.set(s * NS + hash01(s * 71 + 3) * 1.2, GROUND_Y, 1.2 + hash01(s * 73) * 2.6);
  }
  for (const [s, d] of nearPool) if (!nSeen.has(s)) { scene.remove(d); nearPool.delete(s); }
  const MS = 9;
  const m0 = Math.floor((camLeftLogical / P - 14) / MS), m1 = Math.ceil((camLeftLogical + viewW) / P / MS) + 2;
  const mSeen = new Set();
  for (let s = m0; s <= m1; s++) {
    mSeen.add(s);
    let m = moundPool.get(s);
    if (!m) {
      m = new THREE.Mesh(moundGeo, hillMats[Math.abs(s) % 3]);
      const h = hash01(s * 53 + 9);
      m.scale.set(2.6 + h * 2.2, 0.9 + hash01(s * 59) * 0.7, 2.0 + h * 1.6);
      m.receiveShadow = true;
      moundPool.set(s, m); scene.add(m);
    }
    m.position.set(s * MS + hash01(s * 61) * 3, GROUND_Y - 0.15, -11.5 - hash01(s * 67) * 9);
  }
  for (const [s, m] of moundPool) if (!mSeen.has(s)) { scene.remove(m); moundPool.delete(s); }

  // ---- 白雞 ----
  const ck = models.chick, parts = models.chickParts;
  const feetY = g.chickY + g.chickR;
  ck.visible = g.st !== 'over' || true;
  ck.position.set(g.chickX / P, -feetY / P, 0);
  aura.visible = auraRing.visible = !!g.fever;
  if (g.fever) {
    const pz = 1 + 0.07 * Math.sin((g.time || 0) * 9);
    aura.position.set(g.chickX / P, -feetY / P + 0.55, 0); aura.scale.setScalar(pz);
    auraRing.position.copy(aura.position); auraRing.rotation.set(Math.PI / 2 + 0.4, (g.time || 0) * 3, 0);
    auraMat.opacity = 0.16 + 0.08 * Math.sin((g.time || 0) * 7);
  }
  hemi.intensity = (curTheme ? curTheme.hemi[2] : 1.25) + (g.fever ? 0.3 : 0);
  const landSq = g.squashT > 0 ? 0.30 * (g.squashT / g.LAND_SQUASH) : 0;
  const chargeSq = g.charging ? 0.40 * g.charge : 0;
  const stretch = g.stretchT > 0 ? 0.36 * (g.stretchT / g.JUMP_STRETCH_S) : 0;
  const squat = stretch > 0 ? 0 : Math.max(chargeSq, landSq);
  const running = g.grounded && g.st === 'play';
  const phase = (g.chickX % 68) * Math.PI * 2 / 68;
  const bob = running && !g.charging ? 0.025 * Math.sin(phase) ** 2 : 0;
  const sY = (1 - squat) * (1 + stretch);
  const sXZ = 1 + squat * 0.6 - stretch * 0.35;
  ck.scale.set(sXZ, sY, sXZ);
  parts.body.position.y = bob;
  // 面向：平常朝右前方，首頁稍微轉向鏡頭
  const targetRot = g.st === 'ready' ? 0.55 : 0.22;
  ck.rotation.y += (targetRot - ck.rotation.y) * 0.15;
  let tilt = 0;
  if (!g.grounded) tilt = Math.max(-0.35, Math.min(0.45, -g.vy / 1600));
  else if (g.charging) tilt = -0.08 * g.charge;
  ck.rotation.z = tilt;
  if (g.st === 'over') ck.rotation.z = 0.0;
  // 跑步：雙腳交替、翅膀輕拍
  const amp = running ? (g.charging ? 0.25 : 0.7) : 0;
  parts.legL.rotation.z = amp * Math.sin(phase) * 0.8;
  parts.legR.rotation.z = amp * Math.sin(phase + Math.PI) * 0.8;
  if (!g.grounded) { parts.legL.rotation.z = -0.5; parts.legR.rotation.z = -0.3; }
  const flap = !g.grounded ? Math.sin((g.time || 0) * 28) * 0.6 : (running ? Math.sin(phase * 2) * 0.12 : Math.sin((g.time || 0) * 2) * 0.05);
  if (parts.wing_l) parts.wing_l.rotation.x = flap;
  if (parts.wing_r) parts.wing_r.rotation.x = -flap;
  if (g.st === 'ready') { ck.rotation.z = 0; }

  // 蓄力條位置：投影到畫面
  tmpV.set(g.chickX / P, -(g.chickY - g.chickR - 26) / P + 0.25, 0);
  tmpV.project(camera);
  S.barScreen = { x: (tmpV.x + 1) / 2 * viewW, y: (1 - tmpV.y) / 2 * viewH };
  tmpV.set(g.chickX / P, -g.chickY / P, 0);
  tmpV.project(camera);
  S.chickScreen = { x: (tmpV.x + 1) / 2 * viewW, y: (1 - tmpV.y) / 2 * viewH };

  S.renderer.render(scene, camera);
  S.frames++;
  return true;
};

S.toCss = function (x, y) {
  const r = S.canvas.getBoundingClientRect();
  tmpV.set(x / P, -y / P, 0).project(camera);
  return { x: r.left + (tmpV.x + 1) / 2 * r.width, y: r.top + (1 - tmpV.y) / 2 * r.height };
};
S.scene = scene; S.camera = camera; S.models = models; S.THREE = THREE;
try {
  initRenderer();
  loadAll().catch(err => { S.failed = true; console.warn('[baiji3d] 模型載入失敗，改用原本 2D 畫面', err); });
} catch (err) {
  S.failed = true;
  console.warn('[baiji3d] WebGL 初始化失敗，改用原本 2D 畫面', err);
}
