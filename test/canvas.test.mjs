/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The drawing of CM-6 (web/CM-6.ts) on a canvas that only writes down what is drawn on it: the flat waterfall and the 3D (three-dimensional) view.
 *
 * Usage, from the XTM (Ward-Beck XTM console), where the shared parts of the rack are: node --test "SUB MODULE - Scanalyzers.WBSps.ca/SUB MODULE - CM-6.WBSps.ca/test/canvas.test.mjs"
 * In a clone of this repository alone each test is skipped: CM-6.ts needs the rack.
 */
import { test as nodeTest, mock } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';

const inRack = existsSync(new URL('../../web/engine.ts', import.meta.url)) && existsSync(new URL('../../../src/modules/level-window.ts', import.meta.url));
const test = (name, body) => nodeTest(name, { skip: inRack ? false : 'the rack is not here' }, body);
// The sources import each other without a file extension, as the build of the XTM does. The dot screens of the rack need a whole page, and no canvas uses them.
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.endsWith('/lib/dot-matrix')) return { url: 'data:text/javascript,export const renderDotMatrix = () => "";', shortCircuit: true };
  return nextResolve(specifier.startsWith('.') && context.parentURL?.endsWith('.ts') && !specifier.endsWith('.js') ? `${specifier}.ts` : specifier, context);
} });

let time = 0;
mock.timers.enable({ apis: ['setInterval'] }); // The purge of the history does not run.
performance.now = () => time;
globalThis.Worker = class { postMessage() {} terminate() {} };
/** The pixels of the last flat waterfall, before the canvas makes them larger. */
let image = null;
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createImageData: (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }), putImageData: (pixels) => { image = pixels; } }) }) };
const { drawRidges, drawWaterfall } = inRack ? await import('../web/CM-6.ts') : {};
const { BANDS, FULL_RANGE, BASS_RANGE } = inRack ? await import('../../web/engine.ts') : {};
const { scan } = inRack ? await import('../../web/scan.ts') : {};
const { setLevelLine, resetLevelWindow, ABOVE_CEILING_COLOUR } = inRack ? await import('../../../src/modules/level-window.ts') : {};
const { zoom, ZOOM_START } = inRack ? await import('../../web/kit.ts') : {};

const BACKGROUND = [6, 2, 10];
/** The byte of a level in dBFS (decibels relative to full scale), and a spectrum with some bands at a level. */
const byteOf = (decibels) => Math.round(((decibels + 96) / 96) * 255);
const spectrumOf = (levels, others = -96) => Uint8Array.from({ length: BANDS }, (unused, band) => byteOf(levels[band] ?? others));
/** The band of a frequency in a range. */
const bandOf = (hertz, range) => Math.floor(Math.log(hertz / range.lowestHertz) / Math.log(range.highestHertz / range.lowestHertz) * BANDS);

/** A surface that writes down the filled shapes, the lines and the words. */
function paper(width = 621, height = 454) {
  const fills = [], strokes = [], texts = [], images = [];
  let path = [];
  const context = {
    beginPath() { path = []; }, moveTo(...point) { path.push(point); }, lineTo(...point) { path.push(point); }, closePath() {},
    fill() { fills.push({ points: path, style: this.fillStyle }); }, stroke() { strokes.push({ points: path, style: this.strokeStyle, width: this.lineWidth }); },
    ['fillRect']: () => {}, strokeText() {}, fillText(text, horizontal, vertical) { texts.push({ text, horizontal, vertical, align: this.textAlign }); },
    measureText: (text) => ({ width: text.length * 5.4 }), createLinearGradient: (...line) => ({ line, stops: [], addColorStop(position, colour) { this.stops.push([position, colour]); } }),
    drawImage(...place) { images.push(place.slice(1)); },
  };
  return { surface: { context, width, height, ink: '#fff', mark: '', mark2: '', red: '', ok: '', dim: '' }, fills, strokes, texts, images };
}
const highest = (points) => Math.min(...points.map(([, vertical]) => vertical));
const agesOf = ({ texts }) => texts.filter(({ text }) => /^-?[\d.]+S$/.test(text)).map(({ text }) => text);

/** Plays a block of 0.1 seconds, `seconds` after the last, and gives its window back as the worker does. */
function comes(spectrum, seconds = 0.1) {
  time += seconds * 1000;
  scan.push(new Float32Array(100), new Float32Array(100), 1000);
  scan.worker.onmessage({ data: { analysisWindow: { spectrum, bassSpectrum: Uint8Array.from(spectrum) }, key: null, bpm: 0, beatInBar: -1 } });
}
const newestFirst = () => scan.history.map((analysisWindow) => analysisWindow.spectrum).reverse();
function startAgain() { resetLevelWindow(); Object.assign(zoom, ZOOM_START); scan.stop(); scan.history.length = 0; scan.at.length = 0; scan.start(); }

for (const [width, height] of [[621, 454], [500, 500], [271, 189], [120, 80]]) {
  test(`full-scale peaks stay on a canvas of ${width}x${height}, at the back too`, () => {
    startAgain();
    const drawn = paper(width, height);
    drawRidges(drawn.surface, Array.from({ length: 300 }, () => spectrumOf({}, 0)), 1024 / 48000);
    assert.equal(drawn.fills.length, 96, 'one shape for each slice');
    for (const { points } of [...drawn.fills, ...drawn.strokes]) for (const [horizontal, vertical] of points) {
      assert.ok(horizontal >= 0 && horizontal <= width && vertical >= 5.999 && vertical <= height, `${horizontal}, ${vertical}`);
    }
    assert.ok(highest(drawn.fills[0].points) < highest(drawn.fills.at(-1).points), 'the back is drawn first, and higher');
  });
}

test('the surface has the newest slice at the front, and each peak at its frequency', () => {
  startAgain();
  for (const [bass, range, hertz, name] of [[false, FULL_RANGE, 1000, '1K'], [true, BASS_RANGE, 100, '100']]) {
    const band = bandOf(hertz, range), newest = spectrumOf({ [band]: -10 }), old = spectrumOf({ [band]: -50 });
    const drawn = paper();
    drawRidges(drawn.surface, [newest, newest, ...Array.from({ length: 100 }, () => old)], 1024 / 48000, bass);
    const peakOf = ({ points }) => points.reduce((best, point) => (point[1] < best[1] ? point : best));
    const front = peakOf(drawn.fills.at(-1)), label = drawn.texts.find(({ text }) => text === name);
    assert.ok(Math.abs(front[0] - label.horizontal) < 6, `${name}: the peak at ${front[0]}, the word at ${label.horizontal}`);
    const { fills } = drawn, tall = ({ points }) => Math.max(...points.map(([, vertical]) => vertical)) - highest(points);
    assert.ok(tall(fills.at(-1)) > 1.8 * tall(fills[0]), 'the louder newest spectrum is taller');
  }
});

test('each range has its own frequency words, in both views', () => {
  startAgain();
  const wordsOf = (draw) => { const drawn = paper(); draw(drawn.surface); return drawn.texts.map(({ text }) => text); };
  const row = { spectrum: spectrumOf({}), bassSpectrum: spectrumOf({}) }, bassWords = ['20', '30', '50', '70', '100', '150', '250'];
  assert.deepEqual(wordsOf((surface) => drawWaterfall(surface, [row], true)), bassWords);
  assert.deepEqual(wordsOf((surface) => drawWaterfall(surface, [row])), ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9']);
  assert.deepEqual(wordsOf((surface) => drawRidges(surface, [row.bassSpectrum], 0.1, true)).slice(5, 12), bassWords);
  assert.deepEqual(wordsOf((surface) => drawRidges(surface, [row.spectrum], 0.1)).slice(5, 13), ['50', '100', '200', '500', '1K', '2K', '5K', '10K']);
});

test('3D: below the floor nothing is drawn, above the ceiling the top is flat and marked', () => {
  startAgain();
  const spectrum = spectrumOf({ 20: -30, 21: -30, 60: -10, 61: -10, 62: -10 }, -70);
  const whole = paper();
  drawRidges(whole.surface, [spectrum], 0.1, false, true);
  assert.equal(whole.fills.length, 1, 'with the lines at the ends of the scale: one shape');
  assert.equal(whole.strokes.filter(({ style }) => style === ABOVE_CEILING_COLOUR).length, 0);
  setLevelLine('floor', -50); setLevelLine('ceiling', -20);
  const cut = paper();
  drawRidges(cut.surface, [spectrum], 0.1, false, true);
  assert.equal(cut.fills.length, 2, 'two islands');
  const marks = cut.strokes.filter(({ style }) => style === ABOVE_CEILING_COLOUR);
  assert.equal(marks.length, 1);
  assert.ok(highest(cut.fills[1].points) > highest(whole.fills[0].points) + 10, 'the peak is cut');
  assert.equal(highest(cut.fills[1].points), marks[0].points[0][1], 'at the line');
});

test('flat: below the floor is the background, above the ceiling the mark, and BASS reads its own spectrum', () => {
  startAgain();
  const row = { spectrum: spectrumOf({ 20: -30, 60: -10 }, -70), bassSpectrum: spectrumOf({ 5: -30 }, -96) };
  const pixel = (band) => [...image.data.slice(band * 4, band * 4 + 3)];
  drawWaterfall(paper().surface, [row]);
  assert.notDeepEqual(pixel(0), BACKGROUND, 'a level of -70 shows');
  const loud = pixel(60);
  setLevelLine('floor', -50); setLevelLine('ceiling', -20);
  drawWaterfall(paper().surface, [row]);
  assert.deepEqual(pixel(0), BACKGROUND);
  assert.notDeepEqual(pixel(20), BACKGROUND);
  assert.deepEqual(pixel(60), [1, 3, 5].map((start) => parseInt(ABOVE_CEILING_COLOUR.slice(start, start + 2), 16)));
  assert.notDeepEqual(pixel(60), loud);
  drawWaterfall(paper().surface, [row], true);
  assert.notDeepEqual(pixel(5), BACKGROUND);
  assert.deepEqual(pixel(20), BACKGROUND);
});

test('a frozen capture fills the window: its rows in the flat view, one slice for each spectrum in 3D with the hit at the back', () => {
  startAgain();
  const levels = [-60, -50, -40, -30, -20, -10], rows = levels.map((level) => ({ spectrum: spectrumOf({ 60: level }), bassSpectrum: spectrumOf({}) })); // The newest first: the hit is the last.
  const flat = paper(600, 300);
  drawWaterfall(flat.surface, rows, false, true);
  assert.equal(image.height, 6);
  assert.deepEqual(flat.images[0].slice(-4), [0, 0, 600, 300]);
  const live = paper(600, 300);
  drawWaterfall(live.surface, rows);
  assert.deepEqual(live.images[0].slice(-4), [0, 0, 600, 12], 'live: 2 pixels for each row');
  const ridges = paper(600, 300);
  drawRidges(ridges.surface, rows.map((row) => row.spectrum), 0.1, false, true);
  assert.equal(ridges.fills.length, 6);
  const tall = ({ points }) => Math.max(...points.map(([, vertical]) => vertical)) - highest(points);
  assert.ok(tall(ridges.fills[0]) > 3 * tall(ridges.fills.at(-1)), 'the hit is at the back');
});

test('the time scale counts the windows, and adds the gaps between them', () => {
  startAgain();
  for (let count = 0; count < 100; count++) comes(spectrumOf({ 60: -20 }), count % 2 ? 0.08 : 0.12); // Windows never come at exact times.
  const agesNow = (spectra) => { const drawn = paper(); drawRidges(drawn.surface, spectra, 0.1); return agesOf(drawn); };
  assert.deepEqual(agesNow(newestFirst()), ['0S', '-2S', '-4S']);
  assert.deepEqual(agesNow(newestFirst().slice(30)), ['-3S', '-5S', '-7S'], 'after a scroll back of 3 seconds');
  time += 60_100;
  assert.deepEqual(agesNow(newestFirst()), ['-60S', '-62S', '-64S'], 'no input: the ages go up');
  for (let count = 0; count < 30; count++) comes(spectrumOf({ 60: -20 }));
  assert.deepEqual(agesNow(newestFirst()), ['0S', '-2S', '-64S'], 'the gap is between 2 and 4 seconds behind the front');
});

test('the display spectra know a gap too, and a measured room has none', () => {
  startAgain();
  scan.wantDisplay(true);
  const displayed = () => { time += 1000 * 1024 / 48000; scan.push(new Float32Array(1024), new Float32Array(1024), 48000); scan.worker.onmessage({ data: { displaySpectrum: spectrumOf({}), displayBassSpectrum: spectrumOf({}), displaySeconds: 1024 / 48000 } }); };
  for (let count = 0; count < 200; count++) displayed();
  time += 30_100;
  for (let count = 0; count < 140; count++) displayed();
  for (const bass of [false, true]) {
    const drawn = paper();
    drawRidges(drawn.surface, scan.liveSpectra(bass), scan.displaySeconds, bass);
    assert.deepEqual(agesOf(drawn), ['0S', '-2S', '-34S']);
  }
  const room = paper();
  drawRidges(room.surface, Array.from({ length: 21 }, () => spectrumOf({})), 0.1, false, true);
  assert.deepEqual(agesOf(room), ['0S', '-1S', '-2S']);
  scan.wantDisplay(false);
});

test('a frozen capture keeps its age when the history lets go of its windows', () => {
  startAgain();
  for (let count = 0; count < 6; count++) comes(spectrumOf({ 60: -20 }));
  const frozen = newestFirst();
  for (let count = 0; count < 3200; count++) comes(spectrumOf({}));
  assert.ok(!scan.history.some((analysisWindow) => analysisWindow.spectrum === frozen[0]), 'the windows are gone');
  const drawn = paper();
  drawRidges(drawn.surface, frozen, 0.1, false, true);
  assert.equal(agesOf(drawn)[0], '-320S');
  for (const { text, horizontal } of drawn.texts) assert.ok(horizontal + (/S$/.test(text) ? text.length * 5.4 : 0) <= 621, `${text} is on the canvas`);
});

test('a slice keeps the colours of the levels', () => {
  startAgain();
  const drawn = paper();
  drawRidges(drawn.surface, [spectrumOf({}, 0)], 0.1, false, true);
  assert.deepEqual(drawn.fills[0].style.stops, [[0, '#1b3fc4'], [0.36, '#12a150'], [0.6, '#f2d21b'], [0.78, '#ee2a12'], [1, '#ff4a2a']]);
});
