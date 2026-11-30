// The words of the "Understanding photography" tab (src/learn-data.js): shape, ids, sources and wording rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../src/learn-data.js', import.meta.url), 'utf8');
const ctx = { window: {} };
vm.runInNewContext(code, ctx);
// copied into this realm (vm arrays fail strict deepEqual), which also proves it is plain data
const L = ctx.window.LEARN && JSON.parse(JSON.stringify(ctx.window.LEARN));

// Task 5's diagram ids (Node has no LearnFigs, so the list is fixed here)
const FIG_IDS = ['expo', 'fov', 'stand', 'dofcalc', 'handheld', 'motion', 'startrail', 'skycal', 'tlsim'];
const CHAPTERS = ['exposure', 'lenses', 'focus', 'motion', 'night', 'scenes', 'timelapse'];
const SECTIONS = [
  'exposure-stops', 'exposure-trade', 'exposure-meter', 'exposure-raw', 'exposure-wb', 'exposure-examples',
  'lenses-focal', 'lenses-crop', 'lenses-perspective', 'lenses-tele', 'lenses-wide',
  'focus-aperture', 'focus-dof', 'focus-hyperfocal', 'focus-diffraction', 'focus-af',
  'motion-handheld', 'motion-is', 'motion-tripod', 'motion-blur', 'motion-long',
  'night-when', 'night-where', 'night-settings', 'night-focus', 'night-trails', 'night-plan',
  'scenes-cards', 'scenes-fix'];
// chapter 7 keeps the short prefix tl-
const TL_SECTIONS = ['tl-what', 'tl-interval', 'tl-shutter', 'tl-flicker', 'tl-t7', 'tl-holygrail', 'tl-drone', 'tl-assemble'];
const PREFIX = { timelapse: 'tl-' };
const BH = 'https://www.bhphotovideo.com/explora/video/tips-and-solutions/how-to-make-smooth-time-lapses';
const FIG_AT = { 'exposure-trade': 'expo', 'lenses-focal': 'fov', 'lenses-perspective': 'stand', 'focus-dof': 'dofcalc',
  'motion-handheld': 'handheld', 'motion-blur': 'motion', 'night-trails': 'startrail', 'night-when': 'skycal', 'tl-what': 'tlsim' };
const READING_URLS = [
  'https://www.markgaler.com/',
  'https://www.photopills.com/articles/milky-way-photography-guide',
  'https://www.cambridgeincolour.com/tutorials/telephoto-lenses.htm',
  'https://www.thewanderinglens.com/',
  'https://alphauniverse.com/stories/best-camera-settings-for-epic-landscape-shots/'];
const SCENE_FIELDS = ['id', 'title', 'when', 'lens', 'mode', 'aperture', 'shutter', 'iso', 'focus', 'wb', 'drive', 'tripod', 'why', 'fixFirst'];

const sections = () => L.chapters.flatMap(c => c.sections.map(s => Object.assign({ ch: c.id }, s)));
function strings(x, out = []) {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) x.forEach(v => strings(v, out));
  else if (x && typeof x === 'object') Object.values(x).forEach(v => strings(v, out));
  return out;
}
const nonEmpty = v => typeof v === 'string' && v.trim().length > 0;

test('seven chapters in route order', () => {
  assert.ok(L && Array.isArray(L.chapters), 'window.LEARN.chapters');
  assert.deepEqual(L.chapters.map(c => c.id), CHAPTERS);
  assert.deepEqual(L.chapters.map(c => c.n), [1, 2, 3, 4, 5, 6, 7]);
  L.chapters.forEach(c => ['title', 'short', 'lede'].forEach(k => assert.ok(nonEmpty(c[k]), c.id + '.' + k)));
});

test('every section id is present, unique and belongs to its chapter', () => {
  const ids = sections().map(s => s.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate section id');
  assert.deepEqual([...ids].sort(), [...SECTIONS, ...TL_SECTIONS].sort());
  sections().forEach(s => {
    assert.ok(s.id.startsWith((PREFIX[s.ch] || s.ch + '-')), s.id + ' is not in chapter ' + s.ch);
    assert.ok(nonEmpty(s.h) && nonEmpty(s.take), s.id + ' needs h and take');
    assert.ok(Array.isArray(s.body) && s.body.length && s.body.every(nonEmpty), s.id + ' needs body paragraphs');
  });
});

test('every diagram id is a LearnFigs id, each placed once where the plan puts it', () => {
  const used = sections().filter(s => s.fig);
  used.forEach(s => assert.ok(FIG_IDS.includes(s.fig), s.id + ': unknown fig ' + s.fig));
  assert.equal(used.length, FIG_IDS.length);
  Object.entries(FIG_AT).forEach(([sid, fig]) => assert.equal(sections().find(s => s.id === sid).fig, fig, sid));
});

test('every chapter has a source, an On your T7 list and a Try it', () => {
  L.chapters.forEach(c => {
    assert.ok(c.source && /^https:\/\//.test(c.source.url), c.id + ' source.url');
    assert.ok(READING_URLS.includes(c.source.url) || (c.id === 'timelapse' && c.source.url === BH), c.id + ' source is one of the five sites (or B&H for chapter 7)');
    assert.ok(nonEmpty(c.source.name) && nonEmpty(c.source.what), c.id + ' source name/what');
    assert.ok(c.sections.some(s => Array.isArray(s.t7) && s.t7.length && s.t7.every(nonEmpty)), c.id + ' needs a t7 section');
    assert.ok(c.sections.some(s => s.try && nonEmpty(s.try.text)), c.id + ' needs a try section');
  });
  sections().filter(s => s.try && s.try.link).forEach(s => assert.match(s.try.link, /^#level-[1-6]$/, s.id + ' try.link'));
});

test('8 to 10 scenes, every field filled, plain text', () => {
  assert.ok(Array.isArray(L.scenes));
  assert.ok(L.scenes.length >= 8 && L.scenes.length <= 10, 'scenes: ' + L.scenes.length);
  assert.equal(new Set(L.scenes.map(s => s.id)).size, L.scenes.length, 'duplicate scene id');
  L.scenes.forEach(s => {
    SCENE_FIELDS.forEach(k => assert.ok(nonEmpty(s[k]), (s.id || '?') + '.' + k));
    if ('spot' in s) assert.ok(nonEmpty(s.spot), s.id + '.spot');
    strings(s).forEach(t => assert.ok(!/[<>]/.test(t), s.id + ': scene fields are plain text: ' + t));
  });
});

test('further reading: the five sites', () => {
  assert.equal(L.reading.length, 5);
  assert.deepEqual(L.reading.map(r => r.url).sort(), [...READING_URLS].sort());
  L.reading.forEach(r => assert.ok(nonEmpty(r.name) && nonEmpty(r.what), r.url));
});

test('night-when says the core comes back in February', () => {
  const s = sections().find(x => x.id === 'night-when');
  assert.ok(s.body.join(' ').includes('February'));
});

test('no placeholders, unverified markers or personal names', () => {
  strings(L).forEach(t => {
    const word = (...c) => String.fromCharCode(...c); // personal words built from character codes so they never appear in this file
    const names = [word(68, 97, 100), word(74, 97, 109, 101, 115)];
    ['TBD', 'TODO', 'UNVERIFIED', ...names].forEach(w => assert.ok(!t.includes(w), `"${w}" in: ${t}`));
    assert.ok(!new RegExp('\\b(' + names.map(n => n.toLowerCase()).join('|') + '|placeholder)\\b', 'i').test(t), 'name or placeholder in: ' + t);
  });
});

test('claims from the research notes\' unverified register stay off the page', () => {
  const all = strings(L).join('\n');
  [/infinity mark/i,                         // U18
    /clean (up )?to (about )?ISO/i,           // U1
    /days? (of|from|either side of) (a |the )?new moon/i,   // U13
    /\bEV ?8\b/,                              // U15
    /after[- ]hours/i,                        // U7
    /ISO 3200/                                // U12: no "typical" night ISO
  ].forEach(re => assert.ok(!re.test(all), 'found ' + re));
});

test('short paragraphs, and only the allowed inline HTML', () => {
  sections().forEach(s => {
    s.body.forEach(p => assert.ok(p.length <= 600, `${s.id}: ${p.length} chars: ${p.slice(0, 60)}…`));
    (s.t7 || []).forEach(p => assert.ok(p.length <= 600, s.id + ' t7 too long'));
    if (s.try) assert.ok(s.try.text.length <= 600, s.id + ' try too long');
  });
  const html = L.chapters.flatMap(c => [c.title, c.short, c.lede, c.source.what,
    ...c.sections.flatMap(s => [s.h, s.take, ...s.body, ...(s.t7 || []), s.try ? s.try.text : ''])]);
  html.forEach(t => (t.match(/<\/?([a-zA-Z0-9]+)/g) || []).forEach(tag => {
    assert.ok(/^<\/?(b|i|a|br|small)$/.test(tag), `tag ${tag} in: ${t.slice(0, 80)}`);
  }));
});

test('timelapse chapter: eight sections in order, tl-t7 has the T7 list, try links as planned', () => {
  const c = L.chapters.find(x => x.id === 'timelapse');
  assert.ok(c, 'timelapse chapter');
  assert.equal(c.title, 'Timelapse');
  assert.deepEqual(c.sections.map(x => x.id), TL_SECTIONS);
  const t7 = c.sections.find(x => x.id === 'tl-t7');
  assert.ok(Array.isArray(t7.t7) && t7.t7.length && t7.t7.every(nonEmpty), 'tl-t7 has t7');
  const links = { 'tl-t7': '#level-1', 'tl-flicker': '#level-3', 'tl-shutter': '#level-4', 'tl-assemble': '#level-5', 'tl-holygrail': '#level-6' };
  Object.entries(links).forEach(([id, l]) => assert.equal(c.sections.find(x => x.id === id).try.link, l, id));
  assert.ok(!/\$|\bUSD\b|dollar/i.test(strings(c).join('\n')), 'no money in chapter 7');
});
