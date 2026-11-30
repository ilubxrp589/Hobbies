/* learn-calc.js - pure maths for the "Understanding photography" tab.
   UMD: module.exports under Node, this.LearnCalc (window) in the browser.
   Astronomy uses low-precision formulas (about 1 degree), enough for planning a shoot. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LearnCalc = factory();
})(this, function () {
  'use strict';
  var RAD = Math.PI / 180, DEG = 180 / Math.PI;

  var T7 = { cropFactor: 1.6, sensorWmm: 22.3, sensorHmm: 14.9, pixelPitchUm: 3.72, cocMm: 0.019 };

  // Published maximum-aperture steps: each [up to this focal length in mm, f-number].
  function stepMaxF(steps) {
    return function (focalMm) {
      for (var i = 0; i < steps.length; i++) if (focalMm <= steps[i][0]) return steps[i][1];
      return steps[steps.length - 1][1];
    };
  }

  var LENSES = [
    // isStops 4: Canon's stated image-stabiliser figure for the EF-S 18-55 IS II.
    // isStopsPractical 1.33: Lenstip measured about 1.3 EV for the same lens, so plans use that
    // (http://www.lenstip.com/304.3-Lens_review-Canon_EF-S_18-55_mm_f_3.5-5.6_IS_II_Build_quality_and_image_stabilization.html).
    // Aperture steps: The Digital Picture spec tables (lens 763 and 776). The 28-105 has only its two
    // sourced end points (f/3.5 at 28 mm, f/4.5 at 105 mm); its in-between widest stops are not
    // confirmed for the original version (research U3), so above 28 mm it offers the safe f/4.5,
    // a stop it reaches at every focal length, and never an invented in-between value.
    // minFocusM: Canon specifications (18-55, 75-300) and the Canon Camera Museum (28-105).
    { id: '1855', name: 'EF-S 18–55 IS II', minMm: 18, maxMm: 55, isStops: 4, isStopsPractical: 1.33, minFocusM: 0.25,
      maxF: stepMaxF([[23, 3.5], [28, 4], [38, 4.5], [46, 5], [55, 5.6]]) },
    { id: '28105', name: 'EF 28–105 USM', minMm: 28, maxMm: 105, isStops: 0, isStopsPractical: 0, minFocusM: 0.5,
      maxF: stepMaxF([[28, 3.5], [105, 4.5]]) },
    { id: '75300', name: 'EF 75–300 III', minMm: 75, maxMm: 300, isStops: 0, isStopsPractical: 0, minFocusM: 1.5,
      maxF: stepMaxF([[134, 4], [139, 4.5], [239, 5], [300, 5.6]]) }
  ];

  function log2(x) { return Math.log(x) / Math.LN2; }

  // Positive = brighter than correct.
  function exposureOffsetStops(o) {
    return o.sceneEv100 - (log2(o.fNumber * o.fNumber / o.shutterS) - log2(o.iso / 100));
  }

  function fovDeg(focalMm, sensorMm) {
    if (sensorMm === undefined) sensorMm = T7.sensorWmm;
    return 2 * Math.atan(sensorMm / (2 * focalMm)) * DEG;
  }

  // Canon third-stop shutter speeds, 1/4000 s to 30 s. Nominal values are used as `s`.
  var SHUTTERS = (function () {
    var fr = [4000, 3200, 2500, 2000, 1600, 1250, 1000, 800, 640, 500, 400, 320, 250, 200, 160, 125, 100, 80, 60, 50, 40, 30, 25, 20, 15, 13, 10, 8, 6, 5, 4];
    var sec = [0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.3, 1.6, 2, 2.5, 3.2, 4, 5, 6, 8, 10, 13, 15, 20, 25, 30];
    var out = [];
    fr.forEach(function (d) { out.push({ s: 1 / d, label: '1/' + d }); });
    sec.forEach(function (v) { out.push({ s: v, label: v + '"' }); });
    return out;
  })();

  function handheldLimitS(focalMm, isStops, crop) {
    if (isStops === undefined) isStops = 0;
    if (crop === undefined) crop = T7.cropFactor;
    return Math.pow(2, isStops) / (crop * focalMm);
  }

  // Longest listed speed that is no longer than `seconds` (fastest entry if none qualifies).
  function safeShutter(seconds) {
    var best = SHUTTERS[0];
    for (var i = 0; i < SHUTTERS.length; i++) if (SHUTTERS[i].s <= seconds * (1 + 1e-9)) best = SHUTTERS[i];
    return best;
  }

  function dof(o) {
    var f = o.focalMm, N = o.fNumber, c = o.cocMm === undefined ? T7.cocMm : o.cocMm;
    var s = o.subjectM * 1000;
    var H = f * f / (N * c) + f;
    var near = s * (H - f) / (H + s - 2 * f);
    var far = s >= H ? Infinity : s * (H - f) / (H - s);
    return { nearM: near / 1000, farM: far === Infinity ? Infinity : far / 1000, hyperfocalM: H / 1000 };
  }

  function rule500(focalMm, crop) {
    return 500 / ((crop === undefined ? T7.cropFactor : crop) * focalMm);
  }
  function npf(o) {
    var p = o.pitchUm === undefined ? T7.pixelPitchUm : o.pitchUm;
    return (35 * o.fNumber + 30 * p) / o.focalMm;
  }

  // ---- astronomy ----
  function jd(date) { return date.getTime() / 86400000 + 2440587.5; }
  function norm360(x) { x = x % 360; return x < 0 ? x + 360 : x; }

  function altitude(raDeg, decDeg, date, lat, lon) {
    var gmst = norm360(280.46061837 + 360.98564736629 * (jd(date) - 2451545));
    var H = (gmst + lon - raDeg) * RAD;
    var la = lat * RAD, de = decDeg * RAD;
    return Math.asin(Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H)) * DEG;
  }

  // Ecliptic longitude/latitude (degrees) to equatorial RA/Dec (degrees).
  function eclToEq(lonDeg, latDeg, date) {
    var d = jd(date) - 2451545;
    var eps = (23.439291 - 0.0000004 * d) * RAD;
    var l = lonDeg * RAD, b = latDeg * RAD;
    var ra = Math.atan2(Math.sin(l) * Math.cos(eps) - Math.tan(b) * Math.sin(eps), Math.cos(l)) * DEG;
    var dec = Math.asin(Math.sin(b) * Math.cos(eps) + Math.cos(b) * Math.sin(eps) * Math.sin(l)) * DEG;
    return { ra: norm360(ra), dec: dec };
  }

  function sunEcl(date) {
    var d = jd(date) - 2451545;
    var L = 280.460 + 0.9856474 * d, g = (357.528 + 0.9856003 * d) * RAD;
    return norm360(L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g));
  }

  // Astronomical Almanac low-precision Moon (about 0.3 degrees).
  function moonEcl(date) {
    var T = (jd(date) - 2451545) / 36525;
    function s(a, b) { return Math.sin((a + b * T) * RAD); }
    var lon = 218.32 + 481267.881 * T + 6.29 * s(135.0, 477198.87) - 1.27 * s(259.3, -413335.36) +
      0.66 * s(235.7, 890534.22) + 0.21 * s(269.9, 954397.74) - 0.19 * s(357.5, 35999.05) - 0.11 * s(186.5, 966404.03);
    var lat = 5.13 * s(93.3, 483202.02) + 0.28 * s(228.2, 960400.89) - 0.28 * s(318.3, 6003.15) - 0.17 * s(217.6, -407332.21);
    return { lon: norm360(lon), lat: lat };
  }

  function sunAltDeg(date, lat, lon) {
    var e = eclToEq(sunEcl(date), 0, date);
    return altitude(e.ra, e.dec, date, lat, lon);
  }

  function moonAltDeg(date, lat, lon) {
    var m = moonEcl(date), e = eclToEq(m.lon, m.lat, date);
    var alt = altitude(e.ra, e.dec, date, lat, lon);
    // Topocentric correction for parallax (~57 arcmin at the horizon).
    return alt - 0.95 * Math.cos(alt * RAD);
  }

  // Illuminated fraction 0..1 from the Moon-Sun elongation.
  function moonIllum(date) {
    var m = moonEcl(date), sun = sunEcl(date);
    var cosPsi = Math.cos(m.lat * RAD) * Math.cos((m.lon - sun) * RAD);
    return (1 - cosPsi) / 2;
  }

  // Galactic centre, J2000.
  function coreAltDeg(date, lat, lon) { return altitude(266.405, -28.936, date, lat, lon); }

  // ---- time zones (Intl, so the device zone never matters) ----
  function tzOffsetMs(date, tz) {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(date).forEach(function (x) { p[x.type] = +x.value; });
    var asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    return asUtc - Math.floor(date.getTime() / 1000) * 1000;
  }
  // Local noon on a calendar date; the day argument may overflow (d + 1 is fine).
  function localNoon(y, m, d, tz) {
    var guess = Date.UTC(y, m - 1, d, 12);
    var t = guess - tzOffsetMs(new Date(guess), tz);
    t = guess - tzOffsetMs(new Date(t), tz);
    return new Date(t);
  }

  // The night that begins on the evening of `ymd` ('YYYY-MM-DD'): local noon to next local noon,
  // longest stretch with the sun below -18 deg and the core above minAlt.
  function coreWindow(ymd, opts) {
    opts = opts || {};
    var lat = opts.lat === undefined ? 33.75 : opts.lat;
    var lon = opts.lon === undefined ? -84.39 : opts.lon;
    var tz = opts.tz || 'America/New_York';
    var minAlt = opts.minAlt === undefined ? 10 : opts.minAlt;
    var step = opts.stepMin || 10;
    var p = ymd.split('-').map(Number);
    var t0 = localNoon(p[0], p[1], p[2], tz).getTime();
    var t1 = localNoon(p[0], p[1], p[2] + 1, tz).getTime();
    var n = Math.floor((t1 - t0) / (step * 60000));
    var bestI = -1, bestN = 0, runI = -1, runN = 0;
    for (var i = 0; i <= n + 1; i++) {
      var ok = false;
      if (i <= n) {
        var d = new Date(t0 + i * step * 60000);
        ok = sunAltDeg(d, lat, lon) < -18 && coreAltDeg(d, lat, lon) > minAlt;
      }
      if (ok) {
        if (runN === 0) runI = i;
        runN++;
      } else {
        if (runN > bestN) { bestN = runN; bestI = runI; }
        runN = 0;
      }
    }
    if (!bestN) return null;
    var start = new Date(t0 + bestI * step * 60000);
    var end = new Date(start.getTime() + bestN * step * 60000);
    var upSteps = 0;
    for (var k = 0; k < bestN; k++) {
      if (moonAltDeg(new Date(start.getTime() + k * step * 60000), lat, lon) > 0) upSteps++;
    }
    var mid = new Date((start.getTime() + end.getTime()) / 2), illum = moonIllum(mid);
    // moon-free minutes: the moon is below the horizon, or under 25% lit (then the whole window counts)
    return { start: start, end: end, minutes: bestN * step, moonIllum: illum, moonUpMinutes: upSteps * step,
      moonFreeMinutes: illum < 0.25 ? bestN * step : (bestN - upSteps) * step };
  }

  // A night counts as dark enough when the moon is under 25% lit, OR it is below the horizon for
  // more than half of the core window. Each month reports the qualifying night with the most
  // moon-free dark minutes (core up, astronomically dark, moon down or under 25% lit); ties go to
  // the longer window, then the dimmer moon. minutes 0 and bestYmd null when no night qualifies.
  function monthGrid(year, opts) {
    var out = [];
    for (var m = 1; m <= 12; m++) {
      var days = new Date(Date.UTC(year, m, 0)).getUTCDate();
      var best = { month: m, bestYmd: null, minutes: 0, moonIllum: 0, moonFreeMinutes: 0 };
      for (var d = 1; d <= days; d++) {
        var ymd = year + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
        var w = coreWindow(ymd, opts);
        if (!w) continue;
        if (!(w.moonIllum < 0.25 || w.moonUpMinutes < w.minutes / 2)) continue;
        var better = !best.bestYmd || w.moonFreeMinutes > best.moonFreeMinutes ||
          (w.moonFreeMinutes === best.moonFreeMinutes && (w.minutes > best.minutes ||
            (w.minutes === best.minutes && w.moonIllum < best.moonIllum)));
        if (better) best = { month: m, bestYmd: ymd, minutes: w.minutes, moonIllum: w.moonIllum, moonFreeMinutes: w.moonFreeMinutes };
      }
      out.push(best);
    }
    return out;
  }

  // Timelapse facts for the T7 (manual): file sizes, battery life, 1080p movie limits.
  var TL = { rawMB: 30.3, jpegMB: 7.5, shotsPerCharge: 600, shotsPerChargeLV: 260, batteries: 4,
             movieMBmin: 340, movieClipMin: 11, utilityMinInterval: 5 };

  var TL_SUBJECTS = [
    { id: 'clouds',  label: 'Clouds',  interval: [2, 3],   def: 3,  shutterNote: 'about half the gap, so motion blurs a little between frames' },
    { id: 'traffic', label: 'Traffic', interval: [2, 3],   def: 2,  shutterNote: 'about half the gap, so headlights draw short trails' },
    { id: 'sunset',  label: 'Sunset',  interval: [3, 5],   def: 4,  shutterNote: 'let the shutter lengthen as the light drops, never past the gap' },
    { id: 'stars',   label: 'Stars',   interval: [20, 30], def: 20, shutterNote: 'under 10 s so the stars stay points' }
  ];

  // Plan a timelapse: frames, clip length, card use and battery use.
  function tlPlan(o) {
    var frames = Math.floor(o.minutes * 60 / o.interval);
    var charges = frames / TL.shotsPerCharge;
    return {
      frames: frames,
      clipS: frames / o.fps,
      realPerClipS: o.interval * o.fps,
      gb: frames * (o.raw ? TL.rawMB : TL.jpegMB) / 1000,
      charges: charges,
      overBatteries: charges > TL.batteries,
      tooSlow: o.shutter >= o.interval,
      utilityOk: o.interval >= TL.utilityMinInterval
    };
  }

  // Shutter for a timelapse: the longest listed speed at or under half the interval.
  function tlHalfShutter(interval) { return safeShutter(interval / 2); }

  // ND strength in stops to go from `fromS` to `toS` seconds, to the nearest 1/3 stop.
  function tlNdStops(fromS, toS) { return Math.round(Math.log(toS / fromS) / Math.LN2 * 3) / 3; }

  // Movie-mode timelapse: clips needed (11 min each), output length, equivalent interval.
  function tlMovie(o) {
    return { clips: Math.ceil(o.minutes / TL.movieClipMin), outS: o.minutes * 60 / o.speed, equivInterval: o.speed / o.fps };
  }

  // Scene EV at `min` minutes from sunset; piecewise linear, clamped outside the anchors.
  var TL_EV = [[-20, 13], [0, 12], [20, 10], [60, 5]];
  function tlSunsetEV(min) {
    if (min <= TL_EV[0][0]) return TL_EV[0][1];
    for (var i = 1; i < TL_EV.length; i++) {
      if (min <= TL_EV[i][0]) {
        var a = TL_EV[i - 1], b = TL_EV[i];
        return a[1] + (b[1] - a[1]) * (min - a[0]) / (b[0] - a[0]);
      }
    }
    return TL_EV[TL_EV.length - 1][1];
  }

  return {
    T7: T7, LENSES: LENSES, SHUTTERS: SHUTTERS,
    exposureOffsetStops: exposureOffsetStops, fovDeg: fovDeg, handheldLimitS: handheldLimitS, safeShutter: safeShutter,
    dof: dof, rule500: rule500, npf: npf,
    sunAltDeg: sunAltDeg, moonAltDeg: moonAltDeg, moonIllum: moonIllum, coreAltDeg: coreAltDeg,
    coreWindow: coreWindow, monthGrid: monthGrid,
    TL: TL, TL_SUBJECTS: TL_SUBJECTS, tlPlan: tlPlan, tlHalfShutter: tlHalfShutter, tlNdStops: tlNdStops,
    tlMovie: tlMovie, tlSunsetEV: tlSunsetEV
  };
});
