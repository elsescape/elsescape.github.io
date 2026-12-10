// The painting behind the page: a shader (painting-shader.js) run by
// CanvasKit, Skia compiled to WebAssembly. Here are the planets it can show,
// each a palette and where its swirls, moon and cypress are; the clock that
// moves it; and the brush that follows the pointer.
//
// It is drawn at fewer pixels than the screen has and scaled up: the strokes
// are broad, and a slow device draws at fewer still. Until CanvasKit is
// loaded, and where it cannot run, the page shows the planet's colours as a
// plain gradient.

const CANVASKIT = 'https://cdn.jsdelivr.net/npm/canvaskit-wasm@0.42.0/bin/';
// The picture's own measure, whatever size it is shown at.
const W = 1600;
const H = 1000;

const PLANETS = [
  {
    name: '星夜',
    crescent: 1,
    moon: [1360, 190, 44],
    cypress: [1150, 150],
    swirls: [
      [800, 320, 250, 1],
      [470, 235, 165, -0.9],
      [1080, 420, 120, 0.7],
    ],
    colors: {
      skyTop: '#0b1640',
      skyMid: '#1d3c88',
      skyLow: '#4774b8',
      swirl: '#b4cfea',
      swirlDeep: '#2d5cab',
      orb: '#f5cf45',
      orbCore: '#fff5bf',
      halo: '#e5bd4f',
      star: '#fbe7a1',
      hillFar: '#2a3f6e',
      hillNear: '#121c33',
      hillDab: '#3d5e95',
      lamp: '#f2c64e',
      field: '#3e4c42',
      fieldLight: '#9c9a5c',
      fieldShadow: '#1a2638',
      cypress: '#0c1915',
      cypressLight: '#355a3f',
    },
  },
  {
    name: '麦田',
    crescent: 0,
    moon: [1320, 230, 52],
    cypress: [1170, 190],
    swirls: [
      [760, 300, 240, -0.8],
      [430, 210, 150, 0.8],
      [1040, 430, 130, -0.6],
    ],
    colors: {
      skyTop: '#1b3f7a',
      skyMid: '#3f86b4',
      skyLow: '#e6c46c',
      swirl: '#f5e3a6',
      swirlDeep: '#3874a6',
      orb: '#f0a12a',
      orbCore: '#ffe28a',
      halo: '#f4c35c',
      star: '#fff2c4',
      hillFar: '#3c6f90',
      hillNear: '#3f6b46',
      hillDab: '#86a55a',
      lamp: '#f7d064',
      field: '#c88d24',
      fieldLight: '#f3cd58',
      fieldShadow: '#7d5219',
      cypress: '#183326',
      cypressLight: '#5c8a3c',
    },
  },
  {
    name: '鸢尾',
    crescent: 1,
    moon: [1380, 170, 40],
    cypress: [1130, 130],
    swirls: [
      [840, 340, 260, 0.9],
      [500, 220, 160, -1],
      [1110, 400, 110, 0.8],
    ],
    colors: {
      skyTop: '#1c1238',
      skyMid: '#4a3483',
      skyLow: '#b685b4',
      swirl: '#e6c8ef',
      swirlDeep: '#6447a0',
      orb: '#f7d891',
      orbCore: '#fff6da',
      halo: '#e5a9c6',
      star: '#fde6f1',
      hillFar: '#33296a',
      hillNear: '#231d45',
      hillDab: '#6658a2',
      lamp: '#f4c770',
      field: '#4c3a66',
      fieldLight: '#b88bb2',
      fieldShadow: '#1f1530',
      cypress: '#14102a',
      cypressLight: '#4b3c6e',
    },
  },
  {
    name: '杏花',
    crescent: 0,
    moon: [1340, 210, 48],
    cypress: [1160, 170],
    swirls: [
      [780, 330, 230, 0.8],
      [460, 230, 160, -0.8],
      [1060, 410, 120, 0.6],
    ],
    colors: {
      skyTop: '#123c4c',
      skyMid: '#2f7a8a',
      skyLow: '#a8d2c6',
      swirl: '#e9f4ee',
      swirlDeep: '#3f95a0',
      orb: '#fbeec6',
      orbCore: '#ffffff',
      halo: '#f2d9d4',
      star: '#ffffff',
      hillFar: '#2f6a78',
      hillNear: '#2a5a4c',
      hillDab: '#79ab92',
      lamp: '#fbe3b0',
      field: '#5f8a4c',
      fieldLight: '#d9dc94',
      fieldShadow: '#2a4d3c',
      cypress: '#10302b',
      cypressLight: '#4c8060',
    },
  },
];

// The same stars on every planet: where, and how big.
const STARS = [
  [1040, 105, 15],
  [580, 82, 12],
  [1540, 330, 11],
  [240, 150, 11],
  [1225, 410, 10],
  [700, 540, 9],
  [130, 430, 8],
  [1555, 75, 13],
];

const canvas = document.querySelector('#painting');
const label = document.querySelector('#planet-name');
const themeColor = document.querySelector('meta[name="theme-color"]');
const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;

const rgb = (hex) =>
  [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const lerp = (a, b, t) => a + (b - a) * t;
const lerpList = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

// What a planet is as numbers, so two can be mixed.
function numbers(planet) {
  const colors = {};
  for (const [key, hex] of Object.entries(planet.colors)) colors[key] = rgb(hex);
  return {
    crescent: planet.crescent,
    moon: planet.moon,
    cypress: planet.cypress,
    swirls: planet.swirls.flat(),
    colors,
  };
}
function mixed(a, b, t) {
  const colors = {};
  for (const key of Object.keys(a.colors))
    colors[key] = lerpList(a.colors[key], b.colors[key], t);
  return {
    crescent: lerp(a.crescent, b.crescent, t),
    moon: lerpList(a.moon, b.moon, t),
    cypress: lerpList(a.cypress, b.cypress, t),
    swirls: lerpList(a.swirls, b.swirls, t),
    colors,
  };
}

// The planet shown, and the one it is turning into.
let planet = 0;
let from = numbers(PLANETS[0]);
let to = from;
let turnStart = -Infinity;
const TURN = 2.4;

function showPlanetName() {
  label.textContent = `第 ${planet + 1} 号星球 · ${PLANETS[planet].name}`;
  const c = PLANETS[planet].colors;
  themeColor.setAttribute('content', c.skyTop);
  document.body.style.setProperty('--sky-top', c.skyTop);
  document.body.style.setProperty('--sky-mid', c.skyMid);
  document.body.style.setProperty('--sky-low', c.skyLow);
}
showPlanetName();

// The clock, in seconds, kept still while the page is hidden.
let time = 8;
let last = null;
function current() {
  const t = Math.min(Math.max((time - turnStart) / TURN, 0), 1);
  return t >= 1 ? to : mixed(from, to, ease(t));
}

// The brush that follows the pointer: where it is, and how strongly it
// turns the paint, fading once it stops moving.
const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, pull: 0, moved: -Infinity };
let view = { left: 0, top: 0, scale: 1 };

addEventListener('pointermove', (event) => {
  pointer.tx = view.left + event.clientX / view.scale;
  pointer.ty = view.top + event.clientY / view.scale;
  if (pointer.x < -9000) {
    pointer.x = pointer.tx;
    pointer.y = pointer.ty;
  }
  pointer.moved = time;
});

// Where the picture sits on the screen: it covers it, and when cropped keeps
// the moon and the cypress in view. A tall screen would see only a sliver
// of it across, so there it is shown at least this wide, and the sky goes
// on up and the wheat on down to fill the rest.
const LEAST_WIDE = 820;
function layout() {
  const width = innerWidth;
  const height = innerHeight;
  const scale = Math.min(Math.max(width / W, height / H), width / LEAST_WIDE);
  const seenW = width / scale;
  const seenH = height / scale;
  const left = Math.min(Math.max(1520 - seenW, 0), W - seenW);
  const top = seenH > H ? 700 - 0.6 * seenH : (H - seenH) * 0.45;
  view = { left, top, scale };
}

function next() {
  from = current();
  planet = (planet + 1) % PLANETS.length;
  to = numbers(PLANETS[planet]);
  turnStart = motion ? time : time - TURN;
  showPlanetName();
  redraw?.();
}
document.querySelector('#next-planet').addEventListener('click', next);

let redraw = null;

async function paint() {
  if (typeof CanvasKitInit !== 'function') return;
  const CanvasKit = await CanvasKitInit({ locateFile: (file) => CANVASKIT + file });
  const effect = CanvasKit.RuntimeEffect.Make(window.PAINTING_SKSL, (error) =>
    console.error('The painting did not compile:', error),
  );
  if (!effect) return;

  // Where each uniform goes in the flat list the shader takes.
  const total = effect.getUniformFloatCount();
  const slots = {};
  const count = effect.getUniformCount();
  for (let i = 0; i < count; i++)
    slots[effect.getUniformName(i)] = effect.getUniform(i).slot;
  const uniforms = new Float32Array(total);
  const set = (name, values) => {
    if (!(name in slots)) return;
    if (typeof values === 'number') uniforms[slots[name]] = values;
    else uniforms.set(values, slots[name]);
  };
  set('uStars', STARS.flat());

  const paintObject = new CanvasKit.Paint();
  let surface = null;
  // Of the screen's pixels, how many are drawn, each way.
  let quality = 0;
  let size = '';

  function fit() {
    layout();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (!quality)
      quality = Math.min(
        1,
        Math.sqrt(1_100_000 / (innerWidth * innerHeight * dpr * dpr)),
      );
    const width = Math.max(1, Math.round(innerWidth * dpr * quality));
    const height = Math.max(1, Math.round(innerHeight * dpr * quality));
    if (`${width}x${height}` === size && surface) return;
    size = `${width}x${height}`;
    canvas.width = width;
    canvas.height = height;
    surface?.delete();
    surface = CanvasKit.MakeWebGLCanvasSurface(canvas);
  }

  function draw() {
    if (!surface) return;
    const now = current();
    set('origin', [view.left, view.top]);
    set('unit', 1 / (view.scale * (canvas.width / innerWidth)));
    set('time', time);
    set('pointer', [pointer.x, pointer.y]);
    set('pull', pointer.pull);
    set('crescent', now.crescent);
    set('uMoon', now.moon);
    set('uCypress', now.cypress);
    set('uSwirls', now.swirls);
    for (const [key, value] of Object.entries(now.colors)) set(key, value);
    const shader = effect.makeShader(uniforms);
    paintObject.setShader(shader);
    surface.getCanvas().drawPaint(paintObject);
    surface.flush();
    shader.delete();
  }

  fit();
  if (!surface) return;
  draw();
  canvas.classList.add('shown');
  redraw = draw;
  addEventListener('resize', () => {
    fit();
    draw();
  });
  if (!motion) return;

  // How long frames have been taking, to draw at fewer pixels if too long.
  let slow = 0;
  let frames = 0;
  function frame(stamp) {
    if (last !== null && !document.hidden) {
      const dt = Math.min((stamp - last) / 1000, 0.05);
      time += dt;
      frames++;
      slow = slow * 0.95 + (stamp - last) * 0.05;
      if (frames > 40 && slow > 26 && quality > 0.3) {
        quality *= 0.82;
        frames = 0;
        fit();
      }
    }
    last = stamp;
    const k = 0.08;
    pointer.x += (pointer.tx - pointer.x) * k;
    pointer.y += (pointer.ty - pointer.y) * k;
    const target = time - pointer.moved < 1.2 ? 1 : 0;
    pointer.pull += (target - pointer.pull) * 0.03;
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

layout();
paint().catch((error) => console.error('The painting could not start:', error));

// About.
const dialog = document.querySelector('#about');
document.getElementById('about-open').addEventListener('click', () => dialog.showModal());
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  if (event.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (
    event.clientX < r.left ||
    event.clientX > r.right ||
    event.clientY < r.top ||
    event.clientY > r.bottom
  )
    dialog.close();
});
document.querySelector('#year').textContent = new Date().getFullYear();
