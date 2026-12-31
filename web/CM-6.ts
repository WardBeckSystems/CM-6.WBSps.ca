/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * CM-6 WATERFALL: the spectra down the window in the Sunset colours; 3D (three-dimensional) shows them as a surface coloured by level.
 *
 * Why: one module, one repository (CM = Code Module, software only). Used by: SUB MODULE - Scanalyzers.WBSps.ca/web/index.ts (the rack), where this repository is mounted as `SUB MODULE - CM-6.WBSps.ca/`.
 */
import { BANDS, DECIBEL_FLOOR, FULL_RANGE, BASS_RANGE, HOP_SECONDS, type AnalysisWindow } from '../../web/engine';
import { SLICES, FINEST_SLICE_SECONDS, slicesOf, newestNumberOf } from './slices';
import { zoom, octaveMarks, LABEL, type Surface } from '../../web/kit';
import { scan } from '../../web/scan';
import { ABOVE_CEILING_COLOUR, isAboveCeiling, isBelowFloor, levelWindow } from '../../../src/modules/level-window';
import { runsKept } from './level-bands';

/** The Scanalyzer's Sunset colour table (Sonic Visualiser): black, violet, red, orange, yellow, white. Why: the waterfall uses the Scanalyzer's colours. */
const SUNSET: [number, number, number, number][] = [[0, 6, 2, 10], [0.3, 60, 15, 90], [0.55, 179, 32, 74], [0.75, 240, 96, 42], [0.9, 251, 192, 64], [1, 255, 251, 224]];
/** The Sunset table as 256 red, green and blue entries. Why: the waterfall looks up each pixel. */
const LOOKUP_TABLE = (() => {
  const table = new Uint8Array(256 * 3);
  for (let entry = 0; entry < 256; entry++) {
    const level = entry / 255;
    let stopIndex = 0;
    while (stopIndex < SUNSET.length - 2 && level > SUNSET[stopIndex + 1]![0]) stopIndex++;
    const [position0, red0, green0, blue0] = SUNSET[stopIndex]!, [position1, red1, green1, blue1] = SUNSET[stopIndex + 1]!;
    const fraction = (level - position0) / (position1 - position0);
    table[entry * 3] = red0 + (red1 - red0) * fraction; table[entry * 3 + 1] = green0 + (green1 - green0) * fraction; table[entry * 3 + 2] = blue0 + (blue1 - blue0) * fraction;
  }
  return table;
})();
/** Gives the table index of a band's byte. The bottom 30 decibels of the range is dark (the Scanalyzer's −80 decibel floor). */
const shade = (level: number) => Math.max(0, Math.min(255, Math.round(((level / 255) * -DECIBEL_FLOOR - (-DECIBEL_FLOOR - 80)) / 80 * 255)));

/** Gives the level of a band's byte in dBFS (decibels relative to full scale). Why: the floor and the ceiling are in dBFS. */
const decibelsOf = (level: number) => DECIBEL_FLOOR - (level / 255) * DECIBEL_FLOOR;
/** Gives the table index of the ceiling. Why: a ridge above the ceiling is clipped flat there. */
const ceilingShade = () => shade(((levelWindow().ceiling - DECIBEL_FLOOR) / -DECIBEL_FLOOR) * 255);
/** The red, green and blue of a band above the ceiling in the flat waterfall. */
const ABOVE_CEILING = [1, 3, 5].map((start) => parseInt(ABOVE_CEILING_COLOUR.slice(start, start + 2), 16));

/** The off-screen canvas of the waterfall image, made once. Why: drawImage scales it to the window. */
let waterfallCanvas: HTMLCanvasElement | null = null;
/**
 * Draws the waterfall in Sunset: the newest at the top, one row each 0.1 seconds (the zoom's row height). Why: the history of CM-6.
 * `frozen` (a trigger capture) stretches its few rows over the whole window.
 */
export function drawWaterfall(surface: Surface, rows: AnalysisWindow[], bass = false, frozen = false): void {
  const { context, width, height } = surface;
  const rowHeight = frozen ? height / Math.max(1, rows.length) : zoom.row;
  const rowCount = Math.min(rows.length, Math.ceil(height / rowHeight));
  context.fillStyle = `rgb(${SUNSET[0]![1]}, ${SUNSET[0]![2]}, ${SUNSET[0]![3]})`; context.fillRect(0, 0, width, height);
  if (rowCount) {
    waterfallCanvas ??= document.createElement('canvas');
    if (waterfallCanvas.width !== BANDS || waterfallCanvas.height !== rowCount) { waterfallCanvas.width = BANDS; waterfallCanvas.height = rowCount; }
    const offscreenContext = waterfallCanvas.getContext('2d')!;
    const image = offscreenContext.createImageData(BANDS, rowCount);
    for (let rowIndex = 0; rowIndex < rowCount; rowIndex++) {
      const spectrum = bass ? rows[rowIndex]!.bassSpectrum : rows[rowIndex]!.spectrum;
      for (let band = 0; band < BANDS; band++) {
        const pixel = (rowIndex * BANDS + band) * 4, decibels = decibelsOf(spectrum[band]!);
        const colour = isBelowFloor(decibels) ? 0 : shade(spectrum[band]!) * 3; // Below the floor: the background.
        const highlight = isAboveCeiling(decibels);
        image.data[pixel] = highlight ? ABOVE_CEILING[0]! : LOOKUP_TABLE[colour]!; image.data[pixel + 1] = highlight ? ABOVE_CEILING[1]! : LOOKUP_TABLE[colour + 1]!; image.data[pixel + 2] = highlight ? ABOVE_CEILING[2]! : LOOKUP_TABLE[colour + 2]!; image.data[pixel + 3] = 255;
      }
    }
    offscreenContext.putImageData(image, 0, 0);
    context.imageSmoothingEnabled = true;
    context.drawImage(waterfallCanvas, 0, 0, BANDS, rowCount, 0, 0, width, rowCount * rowHeight);
  }
  context.globalAlpha = 0.5;
  if (bass) bassMarks(surface);
  else octaveMarks({ ...surface, dim: 'rgba(255,255,255,0.25)', ink: '#fff' }, 0, height - 11);
  context.globalAlpha = 1;
}

/** Draws the lines and names of the BASS range on the flat waterfall. Why: the octave marks of the FULL range are not right for it. */
function bassMarks({ context, width, height }: Surface): void {
  context.font = LABEL; context.textAlign = 'center';
  for (const [hertz, name] of BASS_LINES) {
    const horizontal = acrossOf(hertz, BASS_RANGE) * width;
    context.fillStyle = 'rgba(255,255,255,0.25)'; context.fillRect(Math.min(width - 1, Math.round(horizontal)), 0, 1, height - 11);
    context.fillStyle = '#fff'; context.fillText(name, Math.max(7, Math.min(width - 9, horizontal)), height - 2);
  }
}

/**
 * The colour of each height of a 3D slice, as a position 0 … 1 of the drawing range (−80 … 0 decibels) and a colour: blue at the floor, green, yellow, red at the peaks.
 * Why: the colour shows the level, so the same level has the same colour in each slice. Red starts at about −18 decibels relative to full scale, where the loud peaks are.
 */
const LEVEL_COLOURS: [number, string][] = [[0, '#1b3fc4'], [0.36, '#12a150'], [0.6, '#f2d21b'], [0.78, '#ee2a12'], [1, '#ff4a2a']];

/** The room that the 3D view leaves for its labels, in pixels: the decibels on the left, the time on the right, the hertz below. */
const MARGIN_LEFT = 24, MARGIN_RIGHT = 28, MARGIN_TOP = 6, MARGIN_BOTTOM = 14;
/** The decibel lines of the back wall and the left wall, relative to full scale. The floor is −80 decibels. */
const DECIBEL_LINES = [-80, -60, -40, -20, 0];
/** The frequency lines of the floor, in hertz, and their names. */
const HERTZ_LINES: [number, string][] = [[50, '50'], [100, '100'], [200, '200'], [500, '500'], [1000, '1K'], [2000, '2K'], [5000, '5K'], [10000, '10K']];
/** The same for the BASS range. */
const BASS_LINES: [number, string][] = [[20, '20'], [30, '30'], [50, '50'], [70, '70'], [100, '100'], [150, '150'], [250, '250']];
/** Gives the position (0 … 1) of a frequency across a range: the frequency axis is logarithmic. */
const acrossOf = (hertz: number, range: typeof FULL_RANGE) => Math.log(hertz / range.lowestHertz) / Math.log(range.highestHertz / range.lowestHertz);

/** Gives the drawing height (0 … 1) of a level in decibels relative to full scale: 0 at −80, the floor. */
const decibelHeight = (decibels: number) => (decibels + 80) / 80;

/**
 * Gives the projection of the 3D view: where a point is on the canvas. `across` is 0 (left) … 1 (right) on the frequency axis, `age` is 0 (now, at the front) … 1 (the back wall),
 * and `level` is 0 (the floor) … 1 (full scale). Why: the slices, the walls, the floor grid and the labels must agree.
 */
export function projection(width: number, height: number) {
  const plotWidth = Math.max(1, width - MARGIN_LEFT - MARGIN_RIGHT), plotHeight = Math.max(1, height - MARGIN_TOP - MARGIN_BOTTOM);
  const amplitude = plotHeight * 0.38, floorDepth = plotHeight - amplitude;
  return (across: number, age: number, level: number): [number, number] => {
    const inset = age * plotWidth * 0.12;
    return [MARGIN_LEFT + inset + across * (plotWidth - 2 * inset), height - MARGIN_BOTTOM - age * floorDepth - level * amplitude];
  };
}

/** Gives the time between two marks of the depth axis, in seconds: at most four marks behind the front. */
const timeMarkStep = (span: number) => [0.5, 1, 2, 5, 10, 20, 30, 60].find((seconds) => seconds * 4 >= span) ?? 120;

/** Gives how old the front slice is in seconds, without the gaps: 0 live, more after a scroll back through the history (the count of the windows after it) and for an old frozen capture. Why: the time scale counts from now, as the screens do. */
function frontAge(front: Uint8Array | undefined): number {
  let position = scan.history.length - 1;
  while (position >= 0 && scan.history[position]!.spectrum !== front && scan.history[position]!.bassSpectrum !== front) position--;
  return position < 0 ? scan.soundSince(front) : (scan.history.length - 1 - position) * HOP_SECONDS;
}

/**
 * Gives the age that the time scale writes at `seconds` behind the front. The surface has no room for a gap (the rack off the screen, or no input), so the age of the spectrum there says it.
 * Behind the last spectrum the scale goes on from it. Why: a hit from before a pause of a minute is a minute old, also when it is drawn 2 seconds behind the front.
 */
function ageAt(seconds: number, spectra: readonly Uint8Array[], spectrumSeconds: number, frontSeconds: number): number {
  const spectrumIndex = Math.max(0, Math.min(spectra.length - 1, Math.round(seconds / spectrumSeconds)));
  return Math.floor(frontSeconds + scan.gapsSince(spectra[spectrumIndex])) + seconds;
}

/** Draws one straight line between two places of the 3D view. */
function line(context: CanvasRenderingContext2D, from: [number, number], to: [number, number]): void {
  context.beginPath(); context.moveTo(...from); context.lineTo(...to); context.stroke();
}

/**
 * Draws 3D: the spectra as a surface of slices (the Scanalyzer's 3D spectrum), the newest at the front (bottom). Each slice is coloured by level, has a thin dark line on top and hides what is behind it.
 * Behind and below them: a back wall and a left wall with decibel lines, and a floor with frequency lines. A time scale is on the right of the depth axis. Why: CM-6 with 3D on.
 * `frozen` (a trigger capture) draws each of its spectra as a slice, spread over the whole depth: the hit at the back, its decay coming forward.
 */
export function drawRidges(surface: Surface, spectra: readonly Uint8Array[], spectrumSeconds: number, bass = false, frozen = false): void {
  const { context, width, height } = surface;
  context.fillStyle = `rgb(${SUNSET[0]![1]}, ${SUNSET[0]![2]}, ${SUNSET[0]![3]})`; context.fillRect(0, 0, width, height);
  // The time of one slice follows the zoom: 2 display spectra at the start zoom (about 4 seconds in all), 1 zoomed in, 8 zoomed out.
  // A capture is not sliced again: it does not flow, and its own spectra fill the depth.
  const sliceSeconds = frozen ? spectrumSeconds : FINEST_SLICE_SECONDS * Math.max(1, Math.min(8, Math.round(4 / zoom.row)));
  const slices = frozen ? spectra : slicesOf(spectra, spectrumSeconds, sliceSeconds, newestNumberOf(spectra));
  const sliceCount = frozen ? Math.max(1, spectra.length) : SLICES;
  const place = projection(width, height);
  const range = bass ? BASS_RANGE : FULL_RANGE, lines = bass ? BASS_LINES : HERTZ_LINES;
  // The walls and the floor first: the slices hide them where there is sound.
  context.strokeStyle = 'rgba(255, 255, 255, 0.24)'; context.lineWidth = 1;
  for (const decibels of DECIBEL_LINES) {
    const level = decibelHeight(decibels);
    line(context, place(0, 1, level), place(1, 1, level));
    line(context, place(0, 0, level), place(0, 1, level));
  }
  for (const across of [0, 1]) line(context, place(across, 1, 0), place(across, 1, 1));
  line(context, place(0, 0, 0), place(1, 0, 0)); line(context, place(1, 0, 0), place(1, 1, 0));
  for (const [hertz] of lines) line(context, place(acrossOf(hertz, range), 0, 0), place(acrossOf(hertz, range), 1, 0));
  context.lineJoin = 'round';
  for (let sliceIndex = slices.length - 1; sliceIndex >= 0; sliceIndex--) {
    const spectrum = slices[sliceIndex]!;
    const age = sliceIndex / sliceCount;
    const point = (band: number) => place((band + 0.5) / BANDS, age, Math.min(shade(spectrum[band]!), ceilingShade()) / 255);
    const [left, base] = place(0, age, 0), [right] = place(1, age, 0), [, top] = place(0, age, 1);
    const gradient = context.createLinearGradient(0, base, 0, top);
    for (const [position, colour] of LEVEL_COLOURS) gradient.addColorStop(position, colour);
    // Below the floor nothing is drawn: each run of bands above it is an island of its own.
    for (const [first, last] of runsKept(BANDS, (band) => !isBelowFloor(decibelsOf(spectrum[band]!)))) {
      const start = first === 0 ? [left, base] as const : place(first / BANDS, age, 0), end = last === BANDS - 1 ? [right, base] as const : place((last + 1) / BANDS, age, 0);
      const traceTop = () => { for (let band = first; band <= last; band++) context.lineTo(...point(band)); };
      context.beginPath(); context.moveTo(...start); traceTop(); context.lineTo(...end); context.closePath();
      context.fillStyle = gradient; context.fill();
      context.beginPath(); context.moveTo(...point(first)); traceTop();
      context.strokeStyle = 'rgba(0, 0, 0, 0.6)'; context.lineWidth = sliceIndex ? 0.5 : 1; context.stroke();
    }
    // The clipped flat tops, highlighted: half a band past each end, so that one band alone has a line.
    for (const [first, last] of runsKept(BANDS, (band) => isAboveCeiling(decibelsOf(spectrum[band]!)))) {
      const from = place(first / BANDS, age, ceilingShade() / 255), to = place((last + 1) / BANDS, age, ceilingShade() / 255);
      context.strokeStyle = ABOVE_CEILING_COLOUR; context.lineWidth = sliceIndex ? 1 : 2; line(context, from, to);
    }
  }
  // The labels last, with a dark edge: no slice covers them.
  context.font = LABEL; context.fillStyle = '#fff'; context.strokeStyle = 'rgba(0, 0, 0, 0.85)'; context.lineWidth = 3;
  const label = (text: string, horizontal: number, vertical: number, align: CanvasTextAlign) => {
    context.textAlign = align; context.strokeText(text, horizontal, vertical); context.fillText(text, horizontal, vertical);
  };
  for (const decibels of DECIBEL_LINES) {
    const [horizontal, vertical] = place(0, 1, decibelHeight(decibels));
    label(`${decibels}`, horizontal - 3, vertical + 3, 'right');
  }
  for (const [hertz, name] of lines) label(name, place(acrossOf(hertz, range), 0, 0)[0], height - 3, 'center');
  const span = sliceCount * sliceSeconds, frontSeconds = frontAge(spectra[0]);
  for (let seconds = 0, markStep = timeMarkStep(span); seconds <= span; seconds += markStep) {
    const [horizontal, vertical] = place(1, seconds / span, 0);
    const age = ageAt(seconds, spectra, spectrumSeconds, frontSeconds), text = age ? `-${age}S` : '0S';
    // A long age after a scroll back stays on the canvas.
    label(text, Math.min(horizontal + 3, width - context.measureText(text).width - 2), vertical + 3, 'left');
  }
}
