import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const C = require('../src/learn-calc.js');

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} got ${a}, want ${b} ±${tol}`);

test('exposureOffsetStops', () => {
  near(C.exposureOffsetStops({ shutterS: 1 / 125, fNumber: 16, iso: 100, sceneEv100: 15 }), 0, 0.05);
  near(C.exposureOffsetStops({ shutterS: 1 / 125, fNumber: 16, iso: 200, sceneEv100: 15 }), 1, 0.05);
});

test('fovDeg', () => {
  near(C.fovDeg(18), 63.6, 0.2);
  near(C.fovDeg(300), 4.26, 0.05);
});

test('handheld limit and safeShutter', () => {
  assert.equal(C.safeShutter(C.handheldLimitS(18)).label, '1/30');
  assert.equal(C.safeShutter(C.handheldLimitS(55)).label, '1/100');
  assert.equal(C.safeShutter(C.handheldLimitS(300)).label, '1/500');
});

test('SHUTTERS shape and labels', () => {
  const L = C.SHUTTERS.map(x => x.label);
  assert.equal(L[0], '1/4000');
  assert.equal(L[L.length - 1], '30"');
  assert.ok(L.includes('0.3"') && L.includes('1"') && L.includes('2.5"') && L.includes('1/100'));
  for (let i = 1; i < C.SHUTTERS.length; i++) assert.ok(C.SHUTTERS[i].s > C.SHUTTERS[i - 1].s);
});

test('lenses', () => {
  assert.equal(C.LENSES.length, 3);
  near(C.LENSES[0].maxF(18), 3.5, 1e-9);
  near(C.LENSES[0].maxF(55), 5.6, 1e-9);
  near(C.LENSES[1].maxF(105), 4.5, 1e-9);
  near(C.LENSES[2].maxF(300), 5.6, 1e-9);
  near(C.LENSES[2].maxF(10), 4, 1e-9);
});

test('lens aperture steps follow the sourced spec bands', () => {
  const a = C.LENSES[0].maxF, t = C.LENSES[2].maxF;
  [[23, 3.5], [24, 4], [28, 4], [29, 4.5], [38, 4.5], [39, 5], [46, 5], [47, 5.6]].forEach(([mm, f]) => near(a(mm), f, 1e-9, mm + ' mm'));
  [[134, 4], [135, 4.5], [139, 4.5], [140, 5], [239, 5], [240, 5.6]].forEach(([mm, f]) => near(t(mm), f, 1e-9, mm + ' mm'));
  near(C.LENSES[1].maxF(28), 3.5, 1e-9);   // the 28-105 keeps its two sourced end points
});

test('28-105 offers only its sourced stops: f/3.5 at 28 mm, else the safe f/4.5', () => {
  const m = C.LENSES[1].maxF;
  assert.equal(m(28), 3.5);
  assert.equal(m(50), 4.5);   // its real widest at 50 mm is unconfirmed (research U3), so no in-between value
  for (let mm = 29; mm <= 105; mm++) assert.equal(m(mm), 4.5, mm + ' mm');
});

test('practical stabilizer figure and minimum focus', () => {
  assert.deepEqual(C.LENSES.map(l => l.isStopsPractical), [1.33, 0, 0]);
  assert.equal(C.safeShutter(C.handheldLimitS(55, C.LENSES[0].isStopsPractical)).label, '1/40');
  assert.equal(C.safeShutter(C.handheldLimitS(55, C.LENSES[0].isStops)).label, '1/6');
  assert.deepEqual(C.LENSES.map(l => l.minFocusM), [0.25, 0.5, 1.5]);
});

test('dof', () => {
  const a = C.dof({ focalMm: 18, fNumber: 8, subjectM: 2.15 });
  near(a.hyperfocalM, 2.15, 0.01);
  near(a.nearM, 1.075, 0.01);
  assert.equal(a.farM, Infinity);
  const b = C.dof({ focalMm: 55, fNumber: 5.6, subjectM: 3 });
  near(b.nearM, 2.72, 0.01);
  near(b.farM, 3.35, 0.01);
});

test('rule500 and npf', () => {
  near(C.rule500(18), 17.36, 0.01);
  near(C.npf({ focalMm: 18, fNumber: 3.5 }), 13.0, 0.05);
});

function peak(fn, startIso, hours, stepMin) {
  const t0 = Date.parse(startIso);
  let m = -90;
  for (let t = 0; t <= hours * 60; t += stepMin) m = Math.max(m, fn(new Date(t0 + t * 60000)));
  return m;
}

test('astronomy peaks', () => {
  const lat = 33.75, lon = -84.39;
  near(peak(d => C.coreAltDeg(d, lat, lon), '2026-07-15T00:00:00Z', 24, 5), 27.3, 0.3);
  near(peak(d => C.sunAltDeg(d, lat, lon), '2026-06-21T00:00:00Z', 24, 5), 79.7, 0.3);
});

test('moonIllum', () => {
  const nm = new Date('2000-01-06T18:14:00Z');
  assert.ok(C.moonIllum(nm) < 0.01);
  assert.ok(C.moonIllum(new Date(nm.getTime() + 14.765 * 86400000)) > 0.98);
});

const hhmm = (d) => new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hour12: false }).format(d);

test('coreWindow', () => {
  assert.equal(C.coreWindow('2026-11-29'), null);
  assert.ok(C.coreWindow('2026-07-15').minutes >= 180);
  const w = C.coreWindow('2027-02-20');
  assert.ok(w);
  assert.ok(hhmm(w.start) > '03:00' && hhmm(w.start) < '07:00', 'start ' + hhmm(w.start));
  assert.ok(w.start instanceof Date && w.end > w.start);
});

test('monthGrid', () => {
  const g = C.monthGrid(2026);
  assert.equal(g.length, 12);
  assert.equal(g[0].month, 1);
  assert.equal(g[11].minutes, 0);
  assert.ok(g[6].minutes >= 180, 'July ' + g[6].minutes);
  for (const r of g) if (r.minutes > 0) assert.match(r.bestYmd, /^2026-\d\d-\d\d$/);
});

// The best night is the one with the most moon-free dark minutes (moon down, or under 25% lit),
// not simply the longest window: June 2027 has long windows under a half moon around the 10th.
test('monthGrid best night favours a moon-free sky (June 2027)', () => {
  const jun = C.monthGrid(2027)[5];
  const w = C.coreWindow(jun.bestYmd);
  const free = w.moonIllum < 0.25 ? w.minutes : w.minutes - w.moonUpMinutes;
  assert.equal(w.moonFreeMinutes, free);
  assert.equal(jun.moonFreeMinutes, free);
  assert.ok(free >= w.minutes * 0.9, `${jun.bestYmd}: moon-free ${free} of ${w.minutes} min, moon ${Math.round(w.moonIllum * 100)}%`);
  assert.ok(w.minutes >= 300, 'June window ' + w.minutes);
});

// Moon phases from timeanddate.com, "Moon phases 2026" for Atlanta (local EDT):
// Full Moon Aug 28 00:18; New Moon Sep 10 23:27. Local midnight EDT = 04:00 UTC.
test('moon altitude at local midnight follows the phase', () => {
  const lat = 33.749, lon = -84.388;
  const fullMidnight = new Date('2026-08-28T04:00:00Z');
  const newMidnight = new Date('2026-09-11T04:00:00Z');
  assert.ok(C.moonAltDeg(fullMidnight, lat, lon) > 20, 'full ' + C.moonAltDeg(fullMidnight, lat, lon));
  assert.ok(C.moonAltDeg(newMidnight, lat, lon) < -20, 'new ' + C.moonAltDeg(newMidnight, lat, lon));
  assert.ok(C.moonIllum(fullMidnight) > 0.98);
  assert.ok(C.moonIllum(newMidnight) < 0.02);
});

test('moonIllum is about half at first quarter', () => {
  const q = new Date(Date.parse('2000-01-06T18:14:00Z') + 7.38 * 86400000);
  near(C.moonIllum(q), 0.5, 0.1);
});

// Method: the core (RA 266.405 deg = 17h 45.6m) transits when local sidereal time equals its RA.
// LST_h = 18.697374558 + 24.06570982441908 * (JD - 2451545) + lon/15 (mod 24), solved for UT.
test('core transit time matches the sidereal-time calculation', () => {
  const lon = -84.39, raH = 266.405 / 15;
  const t0 = Date.parse('2026-07-15T12:00:00Z');
  const lst = (ms) => (((18.697374558 + 24.06570982441908 * (ms / 86400000 + 2440587.5 - 2451545) + lon / 15) % 24) + 24) % 24;
  let diff = raH - lst(t0);
  diff = ((diff % 24) + 24) % 24;
  const expected = t0 + diff / 1.00273790935 * 3600000;
  let bestT = t0, bestA = -90;
  for (let m = 0; m <= 1440; m += 5) {
    const t = t0 + m * 60000, a = C.coreAltDeg(new Date(t), 33.75, lon);
    if (a > bestA) { bestA = a; bestT = t; }
  }
  near(bestT / 60000, expected / 60000, 20, 'transit minutes');
});

// timeanddate.com, Atlanta, Aug 2026: astronomical twilight ends 10:01 pm on Aug 10, starts 5:24 am on Aug 11.
test('sun reaches -18 deg within 10 min of the almanac (2026-08-10)', () => {
  const t0 = Date.parse('2026-08-10T16:00:00Z');
  const mins = (d) => { const [h, m] = hhmm(d).split(':').map(Number); return h * 60 + m; };
  let dusk = null, dawn = null, prev = null;
  for (let i = 0; i < 1440; i++) {
    const d = new Date(t0 + i * 60000), below = C.sunAltDeg(d, 33.749, -84.388) < -18;
    if (prev !== null && below !== prev) { if (below) dusk = mins(d); else dawn = mins(d); }
    prev = below;
  }
  near(dusk, 22 * 60 + 1, 10, 'dusk');
  near(dawn, 5 * 60 + 24, 10, 'dawn');
});

test('tlPlan: 30 min at 3 s, 24 fps, RAW', () => {
  const p = C.tlPlan({interval:3, minutes:30, fps:24, shutter:1.5, raw:true});
  assert.equal(p.frames, 600); assert.equal(p.clipS, 25); assert.equal(p.realPerClipS, 72);
  assert.ok(Math.abs(p.gb - 18.18) < 0.01); assert.equal(p.charges, 1);
  assert.equal(p.overBatteries, false); assert.equal(p.tooSlow, false); assert.equal(p.utilityOk, false);
});
test('tlPlan extremes stay finite', () => {
  const a = C.tlPlan({interval:1, minutes:120, fps:30, shutter:1, raw:false});
  assert.equal(a.frames, 7200); assert.equal(a.overBatteries, true); assert.equal(a.tooSlow, true);
  const b = C.tlPlan({interval:30, minutes:5, fps:24, shutter:15, raw:true});
  assert.equal(b.frames, 10); assert.ok(Number.isFinite(b.clipS) && Number.isFinite(b.gb));
});
test('tlHalfShutter picks the T7 stop at or under half the gap', () => {
  assert.equal(C.tlHalfShutter(6).s, 2.5);   // half is 3 s; the T7's stops go 2.5", 3.2", so 2.5"
  assert.equal(C.tlHalfShutter(2).s, 1);
});
test('tlNdStops and tlMovie', () => {
  assert.equal(C.tlNdStops(1/250, 1), 8);
  assert.deepEqual(C.tlMovie({minutes:10, speed:20, fps:30}), {clips:1, outS:30, equivInterval:20/30});
});
test('tlSunsetEV anchors and clamps', () => {
  assert.equal(C.tlSunsetEV(0), 12); assert.equal(C.tlSunsetEV(-20), 13); assert.equal(C.tlSunsetEV(60), 5);
  assert.equal(C.tlSunsetEV(-90), 13); assert.equal(C.tlSunsetEV(200), 5); assert.equal(C.tlSunsetEV(10), 11);
});
test('TL_SUBJECTS order and defaults inside their ranges', () => {
  assert.deepEqual(C.TL_SUBJECTS.map(s => s.id), ['clouds','traffic','sunset','stars']);
  C.TL_SUBJECTS.forEach(s => assert.ok(s.def >= s.interval[0] && s.def <= s.interval[1], s.id));
});
