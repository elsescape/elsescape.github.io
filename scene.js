const canvas = document.querySelector('#landscape');
const ctx = canvas.getContext('2d');
const atmosphere = window.createAtmosphere?.(document.querySelector('#atmosphere'));
// Keep landscape geometry in a fixed coordinate system; resize only the camera.
const w = 1600,
  h = 1000;
const motionEnabled = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let time = 0,
  lastTimestamp = null;
let seed = 42;
const moonTexture = createMoonTexture();
function random() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}
function polygon(points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) =>
    i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h),
  );
  ctx.closePath();
  ctx.fill();
}
function terrain(points, bottom, colors, rows = 3) {
  const grid = [points];
  for (let r = 1; r <= rows; r++)
    grid.push(
      points.map(([x, y], i) => [
        x + (i > 0 && i < points.length - 1 ? (random() - 0.5) * 0.08 : 0),
        y + (bottom - y) * (r / rows) + (r < rows ? (random() - 0.5) * 0.04 : 0),
      ]),
    );
  for (let r = 0; r < rows; r++)
    for (let i = 0; i < points.length - 1; i++) {
      const a = grid[r][i],
        b = grid[r][i + 1],
        c = grid[r + 1][i],
        d = grid[r + 1][i + 1];
      polygon([a, b, c], colors[Math.floor(random() * colors.length)]);
      polygon([b, d, c], colors[Math.floor(random() * colors.length)]);
    }
}
// Feathered atmosphere separates ridges without obscuring their low-poly silhouette.
function valleyHaze(y, opacity) {
  ctx.save();
  ctx.translate(w * 0.69, h * y);
  ctx.scale(1, 0.16);
  const fog = ctx.createRadialGradient(0, 0, 0, 0, 0, 720);
  fog.addColorStop(0, `rgba(157,160,203,${opacity})`);
  fog.addColorStop(0.55, `rgba(133,142,190,${opacity * 0.45})`);
  fog.addColorStop(1, 'rgba(133,142,190,0)');
  ctx.fillStyle = fog;
  ctx.fillRect(-720, -720, 1440, 1440);
  ctx.restore();
}
function valleyDetails() {
  // Broken moonlit faces follow the existing ridges, rather than outlining every facet.
  for (const [points, color] of [
    [
      [
        [0.56, 0.4],
        [0.63, 0.52],
        [0.59, 0.55],
        [0.579, 0.465],
      ],
      '#c3bddb16',
    ],
    [
      [
        [0.96, 0.43],
        [0.91, 0.57],
        [0.94, 0.55],
        [0.978, 0.5],
      ],
      '#d1c9e322',
    ],
    [
      [
        [0.61, 0.59],
        [0.68, 0.68],
        [0.635, 0.65],
      ],
      '#b1a9cb18',
    ],
    [
      [
        [0.89, 0.59],
        [0.82, 0.7],
        [0.872, 0.665],
      ],
      '#b3b6d71c',
    ],
    [
      [
        [0.68, 0.74],
        [0.65, 0.79],
        [0.61, 0.82],
        [0.64, 0.78],
      ],
      '#a99ac61c',
    ],
    [
      [
        [0.82, 0.73],
        [0.89, 0.79],
        [0.86, 0.815],
        [0.841, 0.77],
      ],
      '#a99bc51b',
    ],
  ])
    polygon(points, color);
}
// Small, asymmetric rock outcrops give the foreground a sense of scale.
function rock(x, y, size) {
  const top = [x + size * 0.18, y - size * 0.62];
  const shoulder = [x + size * 0.52, y - size * 0.47];
  const foot = [x + size, y];
  const split = [x + size * 0.42, y - size * 0.13];
  polygon([[x, y], top, split], '#38324e');
  polygon([top, shoulder, split], '#746780');
  polygon([shoulder, foot, split], '#51455f');
  polygon([[x, y], split, foot], '#40364f');
}
// Paint once at high resolution: subtle lunar seas and shallow, softly lit craters.
function createMoonTexture() {
  const texture = document.createElement('canvas');
  texture.width = texture.height = 192;
  const moon = texture.getContext('2d');
  moon.translate(96, 96);
  moon.scale(92, 92);
  moon.beginPath();
  moon.arc(0, 0, 1, 0, Math.PI * 2);
  moon.clip();
  const surface = moon.createRadialGradient(-0.35, -0.4, 0.05, 0.12, 0.12, 1.35);
  surface.addColorStop(0, '#eef0ff');
  surface.addColorStop(0.6, '#cdd5ed');
  surface.addColorStop(1, '#93a3c5');
  moon.fillStyle = surface;
  moon.fillRect(-1, -1, 2, 2);
  // Broad lunar seas are feathered patches rather than outlines.
  for (const [x, y, rx, ry, alpha] of [
    [-0.28, -0.24, 0.37, 0.46, 0.12],
    [0.22, -0.4, 0.32, 0.25, 0.1],
    [-0.46, 0.2, 0.23, 0.32, 0.09],
    [0.21, 0.17, 0.3, 0.22, 0.07],
  ]) {
    moon.save();
    moon.translate(x, y);
    moon.scale(rx, ry);
    const sea = moon.createRadialGradient(0, 0, 0, 0, 0, 1);
    sea.addColorStop(0, `rgba(83,100,143,${alpha})`);
    sea.addColorStop(0.5, `rgba(83,100,143,${alpha * 0.8})`);
    sea.addColorStop(1, 'rgba(83,100,143,0)');
    moon.fillStyle = sea;
    moon.fillRect(-1, -1, 2, 2);
    moon.restore();
  }
  for (const [x, y, r] of [
    [-0.43, -0.28, 0.19],
    [0.24, -0.43, 0.135],
    [0.36, 0.31, 0.22],
    [-0.22, 0.48, 0.12],
    [-0.62, 0.22, 0.095],
    [0.57, -0.11, 0.08],
    [0.02, 0.04, 0.09],
  ]) {
    moon.save();
    moon.translate(x, y);
    const basin = moon.createRadialGradient(-r * 0.22, -r * 0.2, 0, 0, 0, r);
    basin.addColorStop(0, 'rgba(87,104,144,.16)');
    basin.addColorStop(0.65, 'rgba(105,121,159,.11)');
    basin.addColorStop(1, 'rgba(105,121,159,0)');
    moon.fillStyle = basin;
    moon.beginPath();
    moon.arc(0, 0, r, 0, Math.PI * 2);
    moon.fill();
    // Opposing half-rims suggest depth, illuminated from the upper left.
    moon.lineWidth = r * 0.12;
    moon.lineCap = 'round';
    moon.strokeStyle = 'rgba(91,108,146,.16)';
    moon.beginPath();
    moon.arc(0, 0, r * 0.85, Math.PI * 0.95, Math.PI * 1.65);
    moon.stroke();
    moon.strokeStyle = 'rgba(249,249,255,.32)';
    moon.beginPath();
    moon.arc(0, 0, r * 0.9, -Math.PI * 0.05, Math.PI * 0.65);
    moon.stroke();
    moon.restore();
  }
  return texture;
}
// A sparse, layered sky: dim dust, a few luminous stars, and very slow scintillation.
function drawStars() {
  const terrainSeed = seed;
  seed = 721;
  // A barely visible violet haze gives the stars depth without a literal galaxy stripe.
  ctx.save();
  ctx.translate(w * 0.74, h * 0.22);
  ctx.rotate(-0.36);
  ctx.scale(1, 0.25);
  const haze = ctx.createRadialGradient(0, 0, 0, 0, 0, 630);
  haze.addColorStop(0, 'rgba(151,137,198,.055)');
  haze.addColorStop(0.5, 'rgba(130,136,187,.022)');
  haze.addColorStop(1, 'rgba(130,136,187,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(-630, -630, 1260, 1260);
  ctx.restore();
  for (let i = 0; i < 245; i++) {
    const x = random() * w,
      y = random() * h * 0.55;
    const size = random(),
      phase = random() * Math.PI * 2;
    const horizon = Math.max(0, Math.min(1, (0.53 - y / h) / 0.17));
    const nearMoon = Math.hypot(x - w * 0.735, y - h * 0.205);
    const moonFade = Math.min(1, nearMoon / 100);
    const bright = size > 0.94;
    const prominent = size > 0.985;
    // Each star has its own phase and period; brightness ebbs without flashing.
    const shimmer = bright
      ? 0.72 +
        0.22 * Math.sin(time * (0.45 + size * 0.3) + phase) +
        0.06 * Math.sin(time * 1.1 + phase * 2)
      : 0.84 + 0.16 * Math.sin(time * (0.2 + size * 0.3) + phase);
    const alpha = (bright ? 0.95 : 0.18 + size * 0.3) * horizon * moonFade * shimmer;
    const radius = prominent ? 1.65 : bright ? 1.15 : 0.35 + size * 0.45;
    if (size > 0.82) {
      const haloRadius = prominent ? 22 : bright ? 15 : 6;
      const bloom = ctx.createRadialGradient(x, y, 0, x, y, haloRadius);
      bloom.addColorStop(0, `rgba(224,230,255,${alpha * 0.65})`);
      bloom.addColorStop(0.12, `rgba(199,213,255,${alpha * 0.24})`);
      bloom.addColorStop(0.4, `rgba(172,185,239,${alpha * 0.07})`);
      bloom.addColorStop(1, 'rgba(172,185,239,0)');
      ctx.fillStyle = bloom;
      ctx.fillRect(x - haloRadius, y - haloRadius, haloRadius * 2, haloRadius * 2);
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = i % 7 === 0 ? '#ead9eb' : '#d7e2ff';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    if (bright) {
      ctx.strokeStyle = '#dce6ff';
      ctx.lineWidth = 0.5;
      ctx.globalAlpha = alpha * 0.4;
      const rayLength = (prominent ? 5.5 : 3.5) * (0.8 + shimmer * 0.2);
      ctx.beginPath();
      ctx.moveTo(x - rayLength, y);
      ctx.lineTo(x + rayLength, y);
      ctx.moveTo(x, y - rayLength);
      ctx.lineTo(x, y + rayLength);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  seed = terrainSeed;
}
// A small, distant flock alternates quiet glides with a few unhurried wingbeats.
function drawBirds() {
  const flockX = w + 120 - ((time * 14 + 600) % (w + 400));
  const flockY = h * 0.345 + Math.sin(time * 0.1) * 12;
  ctx.save();
  ctx.fillStyle = '#151a2b';
  for (const [offsetX, offsetY, size, phase] of [
    [0, 0, 7, 0],
    [38, 13, 5.5, 1.7],
    [72, -8, 4.5, 3.4],
  ]) {
    const x = flockX + offsetX;
    const y = flockY + offsetY + Math.sin(time * 0.38 + phase) * 3;
    // Wide, smooth fade zones keep the flock from popping at the edges of its route.
    const visibility = Math.max(0, Math.min(1, (x + 60) / 140, (w + 100 - x) / 140));
    const beating = Math.max(0, Math.sin(time * 0.32 + phase));
    const wing = -0.25 + Math.sin(time * 3.8 + phase) * 0.52 * beating;
    ctx.globalAlpha = visibility * 0.72;
    ctx.save();
    ctx.translate(x, y);
    // Filled tapered wings, rather than a letter-like pair of straight strokes.
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.bezierCurveTo(
      -size * 0.3,
      -size * 0.22,
      -size * 0.7,
      size * wing,
      -size,
      size * (wing + 0.12),
    );
    ctx.quadraticCurveTo(-size * 0.55, size * (wing + 0.2), -0.7, 2);
    ctx.lineTo(0, 3.2);
    ctx.lineTo(0.7, 2);
    ctx.quadraticCurveTo(size * 0.55, size * (wing + 0.2), size, size * (wing + 0.12));
    ctx.bezierCurveTo(size * 0.7, size * wing, size * 0.3, -size * 0.22, 0, 1);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
function draw() {
  seed = 139;
  const sky = ctx.createLinearGradient(0, 0, w * 0.5, h);
  sky.addColorStop(0, '#11172e');
  sky.addColorStop(0.43, '#292940');
  sky.addColorStop(0.72, '#55516f');
  sky.addColorStop(1, '#82728f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(
    w * 0.73,
    h * 0.46,
    0,
    w * 0.73,
    h * 0.46,
    w * 0.43,
  );
  glow.addColorStop(0, '#c7d1f52b');
  glow.addColorStop(0.45, '#8b9ed51a');
  glow.addColorStop(1, '#8b9ed500');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  drawStars();
  // Cool moon bloom; one slow breathing cycle takes about 35 seconds.
  const moonBloom = ctx.createRadialGradient(
    w * 0.735,
    h * 0.205,
    12,
    w * 0.735,
    h * 0.205,
    190,
  );
  moonBloom.addColorStop(0, `rgba(194,211,255,${0.15 + 0.025 * Math.sin(time * 0.18)})`);
  moonBloom.addColorStop(0.15, 'rgba(182,193,235,.075)');
  moonBloom.addColorStop(0.5, 'rgba(156,180,233,.025)');
  moonBloom.addColorStop(1, 'rgba(156,180,233,0)');
  ctx.fillStyle = moonBloom;
  ctx.fillRect(0, 0, w, h);
  const moonRadius = Math.min(w, h) * 0.019;
  ctx.save();
  ctx.translate(w * 0.735, h * 0.205);
  ctx.rotate(-0.3);
  ctx.drawImage(moonTexture, -moonRadius, -moonRadius, moonRadius * 2, moonRadius * 2);
  ctx.restore();
  drawBirds();
  // A quieter, distant ridge behind the main peaks adds aerial perspective.
  polygon(
    [
      [-0.1, 0.64],
      [0.12, 0.53],
      [0.22, 0.56],
      [0.34, 0.46],
      [0.4, 0.49],
      [0.47, 0.43],
      [0.53, 0.48],
      [0.64, 0.38],
      [0.7, 0.42],
      [0.79, 0.37],
      [0.86, 0.45],
      [0.97, 0.39],
      [1.1, 0.48],
      [1.1, 0.78],
      [-0.1, 0.78],
    ],
    '#666481',
  );
  valleyHaze(0.55, 0.11);
  terrain(
    [
      [-0.1, 0.64],
      [0.1, 0.58],
      [0.23, 0.59],
      [0.36, 0.49],
      [0.45, 0.56],
      [0.56, 0.4],
      [0.63, 0.52],
      [0.72, 0.47],
      [0.83, 0.54],
      [0.96, 0.43],
      [1.1, 0.55],
    ],
    0.89,
    ['#50516e', '#575773', '#62617d', '#53536f', '#6c6884'],
    2,
  );
  valleyHaze(0.62, 0.14);
  terrain(
    [
      [-0.1, 0.77],
      [0.05, 0.63],
      [0.2, 0.7],
      [0.35, 0.6],
      [0.48, 0.71],
      [0.61, 0.59],
      [0.74, 0.65],
      [0.89, 0.59],
      [1.1, 0.66],
    ],
    1.05,
    ['#41415e', '#4a4866', '#53516e', '#5c5777', '#454461'],
    3,
  );
  // The luminous passage on the far ridge.
  const px = w * 0.724,
    py = h * 0.558,
    pw = Math.max(9, w * 0.009),
    ph = h * 0.087;
  const halo = ctx.createRadialGradient(px, py, 0, px, py, ph * 1.6);
  halo.addColorStop(0, '#e6c9ff50');
  halo.addColorStop(1, '#d7adff00');
  ctx.fillStyle = halo;
  ctx.fillRect(px - ph * 2, py - ph * 2, ph * 4, ph * 4);
  ctx.shadowColor = '#e9c9ff';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#e9d1f9';
  ctx.fillRect(px - pw / 2, py - ph, pw, ph);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#a988bf';
  ctx.fillRect(px + pw / 2, py - ph, Math.max(2, pw * 0.3), ph);
  polygon(
    [
      [0.71, 0.56],
      [0.728, 0.556],
      [0.754, 0.62],
      [0.702, 0.62],
    ],
    '#cfb2d42b',
  );
  terrain(
    [
      [-0.1, 0.69],
      [0.06, 0.72],
      [0.21, 0.8],
      [0.37, 0.85],
      [0.53, 0.81],
      [0.68, 0.74],
      [0.82, 0.73],
      [1.1, 0.81],
    ],
    1.16,
    ['#303049', '#37334f', '#403958', '#463e60', '#4e4468'],
    3,
  );
  valleyDetails();
  // A pale ribbon of sand leads beyond the familiar.
  const pathLight = ctx.createLinearGradient(w * 0.72, h * 0.56, w * 0.56, h);
  pathLight.addColorStop(0, '#b8aacb');
  pathLight.addColorStop(0.45, '#9486a7');
  pathLight.addColorStop(1, '#766983');
  polygon(
    [
      [0.724, 0.565],
      [0.719, 0.62],
      [0.68, 0.686],
      [0.631, 0.73],
      [0.619, 0.776],
      [0.67, 0.82],
      [0.737, 0.86],
      [0.72, 0.92],
      [0.6, 1],
      [0.42, 1],
      [0.61, 0.91],
      [0.64, 0.866],
      [0.57, 0.806],
      [0.57, 0.756],
      [0.614, 0.705],
      [0.674, 0.663],
    ],
    '#726986',
  );
  polygon(
    [
      [0.724, 0.565],
      [0.68, 0.686],
      [0.631, 0.73],
      [0.619, 0.776],
      [0.67, 0.82],
      [0.737, 0.86],
      [0.72, 0.92],
      [0.6, 1],
      [0.54, 1],
      [0.68, 0.91],
      [0.691, 0.865],
      [0.601, 0.797],
      [0.6, 0.75],
      [0.651, 0.693],
    ],
    pathLight,
  );
  terrain(
    [
      [-0.1, 0.85],
      [0.04, 0.81],
      [0.18, 0.85],
      [0.34, 0.95],
      [0.49, 1.02],
      [0.6, 1.1],
    ],
    1.24,
    ['#352b49', '#3b2d4e', '#433253', '#493759', '#3c2f4d'],
    2,
  );
  terrain(
    [
      [0.78, 1.08],
      [0.87, 0.94],
      [0.98, 0.84],
      [1.1, 0.82],
    ],
    1.25,
    ['#3d2f50', '#453457', '#4b385e', '#513c64'],
    2,
  );
  // Sparse stone clusters stay beside the path and away from the main copy.
  rock(0.83, 0.945, 0.043);
  rock(0.875, 0.964, 0.021);
  rock(0.946, 0.89, 0.03);
  rock(0.21, 0.954, 0.026);
  valleyHaze(0.79, 0.055);
  if (!atmosphere?.render(time)) moonlight();
  // Quiet windblown motes, confined to the landscape.
  for (let i = 0; i < 24; i++) {
    const x = (random() * w + time * (5 + random() * 8)) % (w + 20),
      y = h * (0.6 + random() * 0.32);
    ctx.fillStyle = `rgba(230,203,234,${0.12 + random() * 0.35})`;
    ctx.fillRect(x, y, 1.5 + random(), 0.8);
  }
  const shade = ctx.createLinearGradient(0, 0, w, 0);
  shade.addColorStop(0, '#15152838');
  shade.addColorStop(0.5, '#211b3300');
  shade.addColorStop(1, '#211b3310');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);
}
// Translucent light and mist move across the fixed low-poly landscape.
function moonlight() {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  // Stretched radial gradients form soft banks of mist, with no hard edges.
  for (let i = 0; i < 3; i++) {
    const x = w * (0.25 + i * 0.26) + Math.sin(time * 0.065 + i * 2) * 110;
    const y = h * (0.64 + i * 0.07) + Math.sin(time * 0.09 + i) * 12;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.13);
    const mist = ctx.createRadialGradient(0, 0, 0, 0, 0, 470);
    mist.addColorStop(0, `rgba(162,178,215,${0.065 + 0.02 * Math.sin(time * 0.13 + i)})`);
    mist.addColorStop(0.45, 'rgba(151,165,205,.025)');
    mist.addColorStop(1, 'rgba(151,165,205,0)');
    ctx.fillStyle = mist;
    ctx.fillRect(-470, -470, 940, 940);
    ctx.restore();
  }
  // A soft pool of moonlight slowly crosses the dunes and the path.
  ctx.translate(w * (0.66 + 0.065 * Math.sin(time * 0.085)), h * 0.83);
  ctx.scale(1, 0.48);
  const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, 420);
  pool.addColorStop(0, `rgba(182,199,244,${0.09 + 0.025 * Math.sin(time * 0.17)})`);
  pool.addColorStop(0.5, 'rgba(157,177,225,.035)');
  pool.addColorStop(1, 'rgba(157,177,225,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(-420, -420, 840, 840);
  ctx.restore();
}
function resize() {
  const viewportWidth = innerWidth,
    viewportHeight = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(viewportWidth * dpr);
  canvas.height = Math.round(viewportHeight * dpr);
  // Cover the viewport without stretching. Keep the distant passage in view when cropped.
  const scale = Math.max(viewportWidth / w, viewportHeight / h);
  const offsetX = (viewportWidth - w * scale) * 0.68;
  const offsetY = (viewportHeight - h * scale) * 0.45;
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, offsetX * dpr, offsetY * dpr);
  draw();
}
function animate(timestamp) {
  if (!motionEnabled) return;
  // Keep the motion gentle when returning from a background tab.
  if (lastTimestamp !== null) time += Math.min((timestamp - lastTimestamp) / 1000, 0.05);
  lastTimestamp = timestamp;
  draw();
  requestAnimationFrame(animate);
}
addEventListener('resize', resize);
resize();
if (motionEnabled) requestAnimationFrame(animate);
const dialog = document.querySelector('#about');
for (const id of ['about-open', 'explore'])
  document.getElementById(id).addEventListener('click', () => dialog.showModal());
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  }
});
document.querySelector('#year').textContent = new Date().getFullYear();
