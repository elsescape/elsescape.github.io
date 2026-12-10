// The painting, as a program run for every pixel (SkSL, Skia's shading
// language), drawn with CanvasKit. Nothing in it is a drawn outline: the
// picture is laid on as strokes of a brush, short and thick, each turned
// the way the paint flows there — round the swirls of the sky, round the
// moon and the stars, along the hills, up the cypress, through the wheat.
//
// The picture is measured as 1600 by 1000, whatever size it is shown at.
// Strokes are found on a grid of cells, one stroke to a cell, placed a
// little at random; of the strokes over a pixel the one laid last is seen.
// Each stroke is one colour — what the picture is at its middle — with the
// hairs of the brush and the ridge of the paint on it. Three sets of strokes
// go one over another, large under small, over a ground of thinned paint.
//
// The strokes stay where they were laid; what moves is the light through
// them: the swirls turn, the halos breathe, the wind goes through the wheat
// and the cypress sways.
window.PAINTING_SKSL = `
uniform float2 origin;
uniform float unit;
uniform float time;
uniform float2 pointer;
uniform float pull;
uniform float crescent;
uniform float3 skyTop;
uniform float3 skyMid;
uniform float3 skyLow;
uniform float3 swirl;
uniform float3 swirlDeep;
uniform float3 orb;
uniform float3 orbCore;
uniform float3 halo;
uniform float3 star;
uniform float3 hillFar;
uniform float3 hillNear;
uniform float3 hillDab;
uniform float3 lamp;
uniform float3 field;
uniform float3 fieldLight;
uniform float3 fieldShadow;
uniform float3 cypress;
uniform float3 cypressLight;
// Each swirl: where, how wide, and how hard it turns (its sign, which way).
uniform float4 uSwirls[3];
// Each star: where and how big.
uniform float3 uStars[8];
// The moon (or the sun): where and how big.
uniform float3 uMoon;
// The cypress: where it stands across, and how high its tip is; a tip
// below the foot of the picture is no cypress.
uniform float2 uCypress;
// The land: how much lower it lies, how hilly it is, how its hills are
// placed, and how many windows are lit in the village.
uniform float4 uLand;
// How much the stars show: by day hardly at all.
uniform float starry;

float hash1(float2 p) {
  float3 p3 = fract(float3(p.x, p.y, p.x) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float2 hash2(float2 p) {
  float3 p3 = fract(float3(p.x, p.y, p.x) * float3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float noise(float2 p) {
  float2 i = floor(p);
  float2 f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(hash1(i), hash1(i + float2(1., 0.)), f.x),
    mix(hash1(i + float2(0., 1.)), hash1(i + float2(1., 1.)), f.x),
    f.y);
}

float2 perp(float2 v) {
  return float2(-v.y, v.x);
}

// The land: three lines across, each filled down from it.
float farTop(float x) {
  return 612. + uLand.x + uLand.y * (24. * sin(x / 210. + 1. + uLand.z) + 11. * sin(x / 83. + 2. + 2. * uLand.z));
}
float nearTop(float x) {
  return 690. + 0.7 * uLand.x + uLand.y * (26. * sin(x / 290. + 2.5 + 1.3 * uLand.z) + 9. * sin(x / 121. + 1. + uLand.z));
}
float fieldTop(float x) {
  return 774. + 0.4 * uLand.x + uLand.y * (20. * sin(x / 360. + 0.3 + 0.7 * uLand.z) + 7. * sin(x / 150. + 2. + 1.7 * uLand.z));
}

// The cypress, a dark flame: how far inside it a point is (1 at its middle,
// 0 at its edge, less outside) and which side of its middle, -1 to 1.
float2 cypressAt(float2 c) {
  float top = uCypress.y;
  if (top > 990.) return float2(-1., 0.);
  // Below the foot of the picture it goes on down, as tall screens see.
  float t = min((c.y - top) / (1010. - top), 1.);
  if (t < 0.) return float2(-1., 0.);
  float sway = 30. * (1. - t) * (1. - t) * sin(time * 0.55) + 5. * sin(time * 1.6 + t * 9.);
  float cx = uCypress.x + sway + 12. * sin(t * 7. + 1.);
  float w = 150. * pow(t, 0.75) * (1. - 0.45 * t * t) + 4.;
  // Tongues of flame up its sides, licking upwards.
  w *= 1. + 0.24 * sin(t * 31. - time * 0.9) + 0.1 * sin(t * 83. + time * 1.7);
  float side = (c.x - cx) / w;
  return float2(1. - abs(side), side);
}

// Which part of the picture a point is in: 0 the sky, 1 the far hills, 2 the
// near hills, 3 the wheat, 4 the cypress, in front of all.
float region(float2 c) {
  if (cypressAt(c).x > 0.) return 4.;
  if (c.y > fieldTop(c.x)) return 3.;
  if (c.y > nearTop(c.x)) return 2.;
  if (c.y > farTop(c.x)) return 1.;
  return 0.;
}

// How the wheat leans now: a slow swell with a quicker one on it, going
// across, so a gust is seen to go through.
float gust(float2 c) {
  return 0.6 * sin(c.x / 150. - time * 1.1 + c.y / 70.) + 0.4 * sin(c.x / 63. - time * 1.9 - c.y / 40.);
}

// A wheel of paint round a point, strongest near it.
float2 wheel(float2 d, float reach) {
  float r = length(d);
  return perp(d) / max(r, 1.) * exp(-(r * r) / (reach * reach));
}

// Which way the paint goes at a point.
float2 flowAt(float2 c, float reg) {
  float2 f;
  if (reg < 0.5) {
    f = float2(1., 0.18 * sin(c.x / 170. + 1.3) + 0.12 * sin(c.x / 71. + c.y / 90.));
    for (int i = 0; i < 3; i++) {
      float4 s = uSwirls[i];
      float2 d = c - s.xy;
      f += s.w * 2.6 * perp(d) / s.z * exp(-dot(d, d) / (s.z * s.z));
    }
    f += 3. * wheel(c - uMoon.xy, uMoon.z * 4.4);
    for (int i = 0; i < 8; i++) {
      f += 2.6 * starry * wheel(c - uStars[i].xy, uStars[i].z * 3.4);
    }
  } else if (reg < 2.5) {
    float top = reg < 1.5 ? farTop(c.x) : nearTop(c.x);
    float slope = reg < 1.5 ? (farTop(c.x + 2.) - farTop(c.x - 2.)) / 4. : (nearTop(c.x + 2.) - nearTop(c.x - 2.)) / 4.;
    float deep = clamp((c.y - top) / 80., 0., 1.);
    f = float2(1., slope * (1. - 0.6 * deep) + 0.25 * (noise(c / 40.) - 0.5));
  } else if (reg < 3.5) {
    float lean = 0.55 * gust(c) + 0.25 * sin(c.x / 40. + c.y / 23.);
    f = float2(lean, -1.);
  } else {
    f = float2(0.55 * sin(c.y / 34. + c.x / 26. + time * 0.8), -1.);
  }
  float2 dp = c - pointer;
  f += pull * 3.2 * perp(dp) / 150. * exp(-dot(dp, dp) / 22500.);
  return normalize(f);
}

// What colour the picture is at a point, under its strokes.

float3 skyColor(float2 c) {
  float t = clamp(c.y / 650., 0., 1.);
  float3 col = mix(skyTop, skyMid, smoothstep(0., 0.65, t));
  col = mix(col, skyLow, smoothstep(0.6, 1., t));

  // Arms of light winding into each swirl, turning with it.
  float band = 0.;
  for (int i = 0; i < 3; i++) {
    float4 s = uSwirls[i];
    float2 d = c - s.xy;
    float r = length(d) / s.z;
    float a = atan(d.y, d.x) * sign(s.w);
    float arm = 0.5 + 0.5 * cos(2. * a - r * 7. - time * 0.42);
    float reach = smoothstep(1.45, 0.3, r) * smoothstep(0.04, 0.28, r);
    band = max(band, arm * reach);
  }
  // A long current of wind across the sky, light running along it.
  float by = 300. + 90. * sin(c.x / 230. + 0.6) + 34. * sin(c.x / 97. + time * 0.12);
  float current = exp(-pow((c.y - by) / 62., 2.)) * (0.55 + 0.45 * sin(c.x / 46. - time * 0.7));
  band = max(band, current * 0.9);
  col = mix(col, swirlDeep, smoothstep(0., 0.5, band) * 0.7);
  col = mix(col, swirl, smoothstep(0.45, 1., band) * 0.8);

  // The moon's halo: rings going out from it, light and dark in turn.
  float2 dm = c - uMoon.xy;
  float rm = length(dm);
  float ring = 0.5 + 0.5 * sin(rm / 13. - time * 0.9);
  float spread = smoothstep(uMoon.z * 5.2, uMoon.z * 1.05, rm);
  col = mix(col, mix(swirlDeep, halo, ring), spread * 0.8);
  col = mix(col, halo, smoothstep(uMoon.z * 1.9, uMoon.z, rm) * 0.75);
  if (rm < uMoon.z * 1.02) {
    float lit = smoothstep(uMoon.z * 0.72, uMoon.z * 0.98, length(dm - float2(uMoon.z * 0.52, -uMoon.z * 0.18)));
    lit = mix(1., lit, crescent);
    float3 disc = mix(orb, orbCore, smoothstep(uMoon.z, 0., rm));
    col = mix(halo * 0.9, disc, lit);
  }

  // The stars, each in its own wheel of light, breathing.
  for (int i = 0; i < 8; i++) {
    float3 s = uStars[i];
    float r = length(c - s.xy);
    float fi = float(i);
    float breathe = 0.86 + 0.14 * sin(time * 1.3 + fi * 2.1);
    float near = smoothstep(s.z * 3.6 * breathe, s.z * 0.8, r);
    float rr = 0.5 + 0.5 * sin(r / (s.z * 0.55) - time * 1.2 - fi);
    col = mix(col, mix(swirl, star, rr), near * 0.8 * starry);
  }
  return col;
}

float3 hillColor(float2 c, float reg) {
  float n = noise(c / 38.);
  if (reg < 1.5) {
    float below = c.y - farTop(c.x);
    float3 col = mix(hillFar, hillDab, 0.35 * n);
    // The moon catches the brow.
    return mix(col, mix(skyLow, swirl, 0.5), 0.6 * smoothstep(30., 0., below));
  }
  float below = c.y - nearTop(c.x);
  float3 col = mix(hillNear, hillDab, (0.25 + 0.5 * n) * smoothstep(50., 0., below));
  // A village along the hill: a lit window here and there.
  float2 cell = floor(float2(c.x / 15., c.y / 11.));
  float lit = step(hash1(cell + 7.), 0.06 * uLand.w) * smoothstep(48., 18., below) * smoothstep(0., 8., below);
  return mix(col, lamp, lit);
}

float3 fieldColor(float2 c) {
  float t = clamp((c.y - fieldTop(c.x)) / (1000. - fieldTop(c.x)), 0., 1.);
  float g = gust(c);
  float n = noise(c / 30.);
  float3 col = mix(field, fieldLight, clamp(0.3 + 0.45 * g + 0.25 * n, 0., 1.));
  float rows = 0.5 + 0.5 * sin(c.y * 0.085 + 0.4 * sin(c.x / 80.));
  col = mix(col, fieldShadow, 0.35 * rows * (1. - 0.5 * t) + 0.25 * (1. - t) * smoothstep(0.5, 0., n));
  // The moon's light lies on the wheat beneath it.
  float under = exp(-pow((c.x - uMoon.x) / 280., 2.));
  return mix(col, fieldLight, 0.3 * under * (0.6 + 0.4 * g));
}

float3 cypressColor(float2 c) {
  float side = cypressAt(c).y * sign(uMoon.x - uCypress.x);
  float n = noise(c / 22. + time * 0.05);
  float lit = smoothstep(0.1, 0.95, side) * 0.85 + 0.25 * smoothstep(0.55, 0.9, n);
  return mix(cypress, cypressLight, clamp(lit, 0., 1.));
}

float3 colorAt(float2 c, float reg) {
  if (reg < 0.5) return skyColor(c);
  if (reg < 2.5) return hillColor(c, reg);
  if (reg < 3.5) return fieldColor(c);
  return cypressColor(c);
}

// One set of strokes: the colour of the stroke over p laid last, and how
// much of p it covers.
float4 strokes(float2 p, float cell, float lenK, float widK, float seed, float aa) {
  float2 g = floor(p / cell);
  float reachMax = cell * lenK * 1.3 * 1.3;
  float bestPri = -1.;
  float2 bc = float2(0.);
  float breg = 0.;
  float2 bh = float2(0.);
  float bu = 0.;
  float bv = 0.;
  float ba = 0.;
  float2 bdir = float2(1., 0.);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      float2 id = g + float2(float(i), float(j));
      float2 h = hash2(id + seed);
      float2 c = (id + 0.1 + 0.8 * h) * cell;
      float2 d = p - c;
      if (dot(d, d) > reachMax * reachMax) continue;
      float pri = fract(h.x * 7.7 + h.y * 3.3);
      if (pri < bestPri) continue;
      float reg = region(c);
      float2 dir = flowAt(c, reg);
      // Strokes in the wheat grow as they come nearer.
      float size = reg > 3.5 ? 1.1 : reg > 2.5 ? mix(0.7, 1.3, clamp((c.y - 770.) / 230., 0., 1.)) : reg > 0.5 ? 0.85 : 1.;
      float hl = cell * lenK * size * (0.75 + 0.5 * h.x);
      float hw = cell * widK * size * (0.8 + 0.4 * h.y);
      float u = dot(d, dir);
      float uu = u / hl;
      if (abs(uu) > 1.) continue;
      // Each stroke curves a little, as the wrist turns.
      float v = dot(d, perp(dir)) - (fract(h.x * 13.1) - 0.5) * 0.7 * u * uu;
      float w = hw * sqrt(max(1. - uu * uu * uu * uu, 0.));
      float a = clamp((w - abs(v)) / aa + 0.5, 0., 1.);
      if (a <= 0.) continue;
      bestPri = pri;
      bc = c;
      breg = reg;
      bh = h;
      bu = uu;
      bv = v / max(w, 0.001);
      ba = a;
      bdir = dir;
    }
  }
  if (ba <= 0.) return float4(0.);
  float3 col = colorAt(bc, breg);
  col *= 0.92 + 0.16 * bh.y;
  col += (fract(bh.x * 5.3) - 0.5) * 0.045;
  // The hairs of the brush, running along the stroke.
  col *= 1. + 0.2 * (noise(float2(bv * 4.5 + bh.x * 17., bu * 1.3)) - 0.5);
  // The ridge of paint, lit from above on the left.
  float facing = dot(perp(bdir), normalize(float2(-0.6, -0.8)));
  col *= 1. + 0.13 * bv * facing - 0.07 * bv * bv;
  // The paint thins where the stroke lifts off.
  col = mix(col, colorAt(bc, breg) * 0.85, 0.25 * smoothstep(0.6, 1., abs(bu)));
  return float4(col, ba);
}

// Paint laid thick in one dab: a star's or the moon's heart.
float dab(float2 p, float2 c, float r, float aa) {
  float2 d = p - c;
  float a = atan(d.y, d.x);
  float edge = r * (1. + 0.12 * sin(a * 5. + c.x) + 0.08 * sin(a * 11. + c.y));
  return clamp((edge - length(d)) / aa + 0.5, 0., 1.);
}

half4 main(float2 xy) {
  float2 p = origin + xy * unit;
  float aa = max(unit, 0.6);

  float reg = region(p);
  float3 col = colorAt(p, reg) * 0.8;

  float4 s;
  if (p.y > 760.) {
    s = strokes(p, 48., 0.9, 0.24, 11.3, aa);
    col = mix(col, s.rgb, s.a);
  }
  s = strokes(p, 34., 0.95, 0.26, 0., aa);
  col = mix(col, s.rgb, s.a);
  s = strokes(p + 11., 22., 0.92, 0.28, 47.1, aa);
  col = mix(col, s.rgb, s.a);

  // The hearts of the stars and the light of the moon, laid on last.
  if (p.y < 640.) {
    for (int i = 0; i < 8; i++) {
      float3 st = uStars[i];
      float twinkle = 0.9 + 0.1 * sin(time * 2.3 + float(i) * 1.7);
      float a = dab(p, st.xy, st.z * 0.7 * twinkle, aa);
      float3 heart = mix(star, orbCore, 0.5 + 0.5 * noise(p / 3.));
      col = mix(col, heart, a * smoothstep(0.35, 0.7, starry));
    }
    float2 dm = p - uMoon.xy;
    float a = dab(p, uMoon.xy, uMoon.z, aa);
    float lit = smoothstep(uMoon.z * 0.72, uMoon.z * 0.98, length(dm - float2(uMoon.z * 0.52, -uMoon.z * 0.18)));
    lit = mix(1., lit, crescent);
    float3 disc = mix(orb, orbCore, smoothstep(uMoon.z, 0., length(dm)) * (0.7 + 0.3 * noise(p / 4.)));
    // The strokes beneath show through, as thick paint keeps their marks.
    col = mix(col, mix(col * 0.55 + halo * 0.45, disc, lit), a * (0.82 + 0.1 * lit));
  }

  // The tooth of the canvas.
  col *= 1. + (noise(p * 0.9) - 0.5) * 0.05 + 0.018 * sin(p.x * 1.9) * sin(p.y * 1.9);
  return half4(half3(clamp(col, 0., 1.)), 1.);
}
`;
