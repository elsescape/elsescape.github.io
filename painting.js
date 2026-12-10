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

// The planets: each a palette, and a landscape laid out its own way.
// Colours go in this order: the sky at the top, middle and horizon; the
// light and the deeper paint of its swirls; the moon (or sun), its heart and
// its halo; the stars; the far hills, the near hills and the strokes on them;
// the village's windows; the field, where it is lit and where in shadow; and
// the cypress, in shadow and in light.
const COLOR_KEYS = [
  'skyTop',
  'skyMid',
  'skyLow',
  'swirl',
  'swirlDeep',
  'orb',
  'orbCore',
  'halo',
  'star',
  'hillFar',
  'hillNear',
  'hillDab',
  'lamp',
  'field',
  'fieldLight',
  'fieldShadow',
  'cypress',
  'cypressLight',
];
// Besides its colours, each has its moon or sun (where across, how high, how
// big), whether that is a crescent, how much its stars show, its cypress
// (where across, how high its tip) or none, and its land: how much lower it
// lies, how hilly, how its hills are placed, and how lit its village is.
const PLANETS = [
  [
    '星夜',
    '0b1640 1d3c88 4774b8 b4cfea 2d5cab f5cf45 fff5bf e5bd4f fbe7a1 2a3f6e 121c33 3d5e95 f2c64e 3e4c42 9c9a5c 1a2638 0c1915 355a3f',
    [1360, 190, 44],
    1,
    1,
    [1150, 150],
    [0, 1, 0, 1],
  ],
  [
    '麦田',
    '1b3f7a 3f86b4 e6c46c f5e3a6 3874a6 f0a12a ffe28a f4c35c fff2c4 3c6f90 3f6b46 86a55a f7d064 c88d24 f3cd58 7d5219 183326 5c8a3c',
    [1320, 230, 52],
    0,
    0.25,
    [1170, 190],
    [30, 0.7, 1.5, 0.2],
  ],
  [
    '鸢尾',
    '1c1238 4a3483 b685b4 e6c8ef 6447a0 f7d891 fff6da e5a9c6 fde6f1 33296a 231d45 6658a2 f4c770 4c3a66 b88bb2 1f1530 14102a 4b3c6e',
    [1380, 170, 40],
    1,
    1,
    [1130, 130],
    [-20, 1.3, 3, 0.6],
  ],
  [
    '杏花',
    '123c4c 2f7a8a a8d2c6 e9f4ee 3f95a0 fbeec6 ffffff f2d9d4 ffffff 2f6a78 2a5a4c 79ab92 fbe3b0 5f8a4c d9dc94 2a4d3c 10302b 4c8060',
    [1340, 210, 48],
    0,
    0.4,
    null,
    [10, 0.8, 4.2, 0.4],
  ],
  [
    '向日葵',
    '1d4f8a 3d8fc0 f0d070 fbeeb0 4a8ac0 f5b021 fff0a0 f8d050 fff6d0 4a7aa0 6a8a3a b0b040 f8d060 e0a820 fde070 a06a10 2a4a20 7a9a30',
    [1240, 160, 60],
    0,
    0,
    [1430, 260],
    [50, 0.6, 2.2, 0],
  ],
  [
    '橄榄林',
    '2a3a50 5a7a90 c8c8a8 e8ece0 6a8aa0 f0e0b0 fffbe8 e0d0a0 fff8e0 5a6a70 4a5a40 8a9a70 f0d090 7a8a50 c8c890 3a4a30 1e2e22 6a7a50',
    [1300, 250, 46],
    0,
    0.3,
    [1100, 220],
    [-10, 1.5, 5.1, 0.3],
  ],
  [
    '秋收',
    '2a2448 6a4a78 e09858 f8d0a0 8a5a88 f07a30 ffd080 f0a050 ffe0b0 6a4a6a 5a3a2a a86a3a f8c060 b8601e f0a040 6a2a10 2a1a14 7a4a24',
    [1180, 280, 50],
    0,
    0.5,
    null,
    [40, 0.9, 0.8, 0.8],
  ],
  [
    '雪夜',
    '101a30 2a4068 7090b8 dfeaf6 3a5a8a e8eef8 ffffff b8c8e0 ffffff 50668a 8090a8 c8d4e4 f4c060 b8c4d8 eef2fa 5a6a88 101c24 3a5060',
    [1400, 200, 40],
    1,
    1,
    [1220, 200],
    [-30, 1.1, 2.7, 1.4],
  ],
  [
    '黎明',
    '1a2a5a 6a6aa8 f0b8a0 fde0d0 7a80b8 fbd8a0 fff6e0 f6c0a8 fff0e8 5a5a8a 3a4a5a 8a8ab0 f8c890 6a7a5a d8c098 2a3448 182028 4a5a58',
    [1260, 330, 56],
    0,
    0.6,
    [1450, 170],
    [20, 0.8, 3.6, 0.6],
  ],
  [
    '薰衣草',
    '2a2a6a 5a5ab0 e8b8c8 f0e0f8 7a6ac0 f8e0a0 fffae0 f0c8d0 fff0f8 5a5a9a 3a4a6a 8a7ab8 f8d080 7050a8 b890e0 3a2a6a 1a2030 4a5a50',
    [1330, 200, 46],
    0,
    0.6,
    null,
    [-40, 0.6, 5.8, 0.5],
  ],
  [
    '暮色',
    '141a3a 4a3a70 e07a50 f8c090 6a4a80 f8603a ffc070 f0884a ffd8b0 3a2a50 1e1a2a 6a4a6a f8b050 4a3a3a b8784a 1a1420 120e14 4a3030',
    [1200, 310, 58],
    0,
    0.7,
    [1400, 140],
    [0, 1.2, 1.1, 1.2],
  ],
  [
    '海风',
    '06202e 0f4a5a 3a8a90 b8e8e0 1a6a78 f0e0a0 fffbe0 d0d8a0 f8f8d8 18485a 0e2a30 3a7a7a f0d070 2a5a50 8ab8a0 0a2028 061a18 2a5a48',
    [1420, 180, 42],
    1,
    1,
    [1180, 170],
    [-50, 1.4, 4.6, 0.7],
  ],
  [
    '葡萄园',
    '2a1a3a 5a3a6a e0a050 f8d890 7a4a7a f8b030 fff0a0 f0c058 ffe8b0 5a3a5a 3a2030 8a4a50 f8c060 a02a20 e86a30 501018 1a1018 5a3a30',
    [1290, 220, 50],
    0,
    0.5,
    [1460, 240],
    [25, 1, 2.9, 0.6],
  ],
  [
    '月光',
    '080c18 202a44 5a6a88 d0d8e8 3a4a6a f4f0e0 ffffff c8ccd8 f8f8ff 2a3448 161c28 4a5a70 e8d090 3a4450 9aa4b0 141a24 080c10 3a4452',
    [1250, 170, 50],
    1,
    1,
    [1080, 120],
    [-15, 0.9, 0.4, 0.9],
  ],
  [
    '夏夜',
    '0a1a30 1e4a5a 4a8a70 c8e8b0 2a6a6a f8e070 fffac0 d8d070 f8f8c0 1e4a4a 102a20 3a7a4a f8d860 2a5a2a 8ab850 0e2414 06140c 2a5a2a',
    [1380, 230, 44],
    1,
    1,
    [1200, 180],
    [5, 1.2, 5.5, 1.2],
  ],
].map(([name, colors, moon, crescent, starry, cypress, land], index) => ({
  name,
  colors: Object.fromEntries(
    colors.split(' ').map((hex, i) => [COLOR_KEYS[i], `#${hex}`]),
  ),
  moon,
  crescent,
  starry,
  // No cypress is one standing below the picture, so one can grow into it.
  cypress: cypress ?? [1300, 1400],
  land,
  ...skyOf(index + 1, moon),
}));

// A planet's swirls and stars, laid out by its own seed so they are the same
// each time it comes round.
function skyOf(seed, moon) {
  let state = seed * 9973;
  const random = () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
  const between = (a, b) => a + (b - a) * random();
  const turn = random() < 0.5 ? 1 : -1;
  const swirls = [
    [between(650, 950), between(260, 380), between(200, 270), turn * between(0.75, 1)],
    [between(380, 550), between(180, 280), between(140, 180), -turn * between(0.75, 1)],
    [
      between(1000, 1150),
      between(380, 450),
      between(100, 130),
      turn * between(0.55, 0.8),
    ],
  ];
  const stars = [];
  for (let tries = 0; stars.length < 8 && tries < 400; tries++) {
    const star = [between(80, 1560), between(50, 540), between(8, 15)];
    const clear =
      Math.hypot(star[0] - moon[0], star[1] - moon[1]) > moon[2] * 4.5 &&
      stars.every((s) => Math.hypot(s[0] - star[0], s[1] - star[1]) > 150);
    if (clear) stars.push(star);
  }
  while (stars.length < 8) stars.push([-500, -500, 1]);
  return { swirls, stars };
}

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
    starry: planet.starry,
    moon: planet.moon,
    cypress: planet.cypress,
    land: planet.land,
    swirls: planet.swirls.flat(),
    stars: planet.stars.flat(),
    colors,
  };
}
function mixed(a, b, t) {
  const colors = {};
  for (const key of Object.keys(a.colors))
    colors[key] = lerpList(a.colors[key], b.colors[key], t);
  const out = { colors };
  for (const key of ['crescent', 'starry']) out[key] = lerp(a[key], b[key], t);
  for (const key of ['moon', 'cypress', 'land', 'swirls', 'stars'])
    out[key] = lerpList(a[key], b[key], t);
  return out;
}

// Each visit lands on a planet at random, never the one seen last time.
const LAST_SEEN = 'elsescape.planet';
// A link can name one, as ?planet=3.
function firstPlanet() {
  const named = Number(new URLSearchParams(location.search).get('planet'));
  if (Number.isInteger(named) && named >= 1 && named <= PLANETS.length) return named - 1;
  let last = -1;
  try {
    last = Number(localStorage.getItem(LAST_SEEN) ?? -1);
  } catch {}
  let pick = Math.floor(Math.random() * (PLANETS.length - 1));
  if (pick >= last && last >= 0) pick++;
  return pick % PLANETS.length;
}

// The planet shown, and the one it is turning into.
let planet = firstPlanet();
let from = numbers(PLANETS[planet]);
let to = from;
let turnStart = -Infinity;
const TURN = 2.4;

function showPlanetName() {
  label.textContent = `第 ${planet + 1} 号星球 · ${PLANETS[planet].name}`;
  try {
    localStorage.setItem(LAST_SEEN, String(planet));
  } catch {}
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
    set('starry', now.starry);
    set('uStars', now.stars);
    set('uLand', now.land);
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
