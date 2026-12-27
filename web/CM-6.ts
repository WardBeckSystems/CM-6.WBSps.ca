/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * CM-6 WATERFALL: the spectra down the window in the Sunset colours; 3D (three-dimensional) shows them as a surface coloured by level.
 *
 * Why: one module, one repository (CM = Code Module, software only). Used by: Scanalyzers.WBSps.ca/web/index.ts (the rack), where this repository is mounted as `CM-6.WBSps.ca/`.
 */
import { BANDS, DECIBEL_FLOOR, type AnalysisWindow } from '../../web/engine';
import { zoom, octaveMarks, type Surface } from '../../web/kit';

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

/** The off-screen canvas of the waterfall image, made once. Why: drawImage scales it to the window. */
let waterfallCanvas: HTMLCanvasElement | null = null;
/** Draws the waterfall in Sunset: the newest at the top, one row each 0.1 seconds (the zoom's row height). Why: the history of CM-6. */
export function drawWaterfall(surface: Surface, rows: AnalysisWindow[]): void {
  const { context, width, height } = surface;
  const rowCount = Math.min(rows.length, Math.ceil(height / zoom.row));
  context.fillStyle = `rgb(${SUNSET[0]![1]}, ${SUNSET[0]![2]}, ${SUNSET[0]![3]})`; context.fillRect(0, 0, width, height);
  if (rowCount) {
    waterfallCanvas ??= document.createElement('canvas');
    if (waterfallCanvas.width !== BANDS || waterfallCanvas.height !== rowCount) { waterfallCanvas.width = BANDS; waterfallCanvas.height = rowCount; }
    const offscreenContext = waterfallCanvas.getContext('2d')!;
    const image = offscreenContext.createImageData(BANDS, rowCount);
    for (let rowIndex = 0; rowIndex < rowCount; rowIndex++) {
      const spectrum = rows[rowIndex]!.spectrum;
      for (let band = 0; band < BANDS; band++) {
        const pixel = (rowIndex * BANDS + band) * 4, colour = shade(spectrum[band]!) * 3;
        image.data[pixel] = LOOKUP_TABLE[colour]!; image.data[pixel + 1] = LOOKUP_TABLE[colour + 1]!; image.data[pixel + 2] = LOOKUP_TABLE[colour + 2]!; image.data[pixel + 3] = 255;
      }
    }
    offscreenContext.putImageData(image, 0, 0);
    context.imageSmoothingEnabled = true;
    context.drawImage(waterfallCanvas, 0, 0, BANDS, rowCount, 0, 0, width, rowCount * zoom.row);
  }
  context.globalAlpha = 0.5; octaveMarks({ ...surface, dim: 'rgba(255,255,255,0.25)', ink: '#fff' }, 0, height - 11); context.globalAlpha = 1;
}

/**
 * The colour of each height of a 3D slice, as a position 0 … 1 of the drawing range (−80 … 0 decibels) and a colour: blue at the floor, green, yellow, red at the peaks.
 * Why: the colour shows the level, so the same level has the same colour in each slice. Red starts at about −18 decibels relative to full scale, where the loud peaks are.
 */
const LEVEL_COLOURS: [number, string][] = [[0, '#1b3fc4'], [0.36, '#12a150'], [0.6, '#f2d21b'], [0.78, '#ee2a12'], [1, '#ff4a2a']];

/** Draws 3D: the spectra as a surface of slices (the Scanalyzer's 3D spectrum), the newest at the front (bottom). Each slice is coloured by level, has a thin dark line on top and hides what is behind it. Why: CM-6 with 3D on. */
export function drawRidges(surface: Surface, rows: AnalysisWindow[]): void {
  const { context, width, height } = surface;
  context.fillStyle = `rgb(${SUNSET[0]![1]}, ${SUNSET[0]![2]}, ${SUNSET[0]![3]})`; context.fillRect(0, 0, width, height);
  const LINES = 32, step = Math.max(1, Math.round(4 / Math.max(0.5, zoom.row / 2)));
  const depth = (height - 30) / LINES, amplitude = height * 0.32;
  context.lineJoin = 'round';
  for (let lineIndex = LINES - 1; lineIndex >= 0; lineIndex--) {
    const row = rows[lineIndex * step];
    if (!row) continue;
    const base = height - 14 - lineIndex * depth, inset = (lineIndex / LINES) * width * 0.12;
    const horizontal = (band: number) => inset + ((band + 0.5) / BANDS) * (width - 2 * inset);
    const traceTop = () => {
      for (let band = 0; band < BANDS; band++) context.lineTo(horizontal(band), base - (shade(row.spectrum[band]!) / 255) * amplitude);
    };
    const gradient = context.createLinearGradient(0, base, 0, base - amplitude);
    for (const [position, colour] of LEVEL_COLOURS) gradient.addColorStop(position, colour);
    context.beginPath(); context.moveTo(inset, base); traceTop(); context.lineTo(width - inset, base); context.closePath();
    context.fillStyle = gradient; context.fill();
    context.beginPath(); context.moveTo(horizontal(0), base - (shade(row.spectrum[0]!) / 255) * amplitude); traceTop();
    context.strokeStyle = 'rgba(0, 0, 0, 0.75)'; context.lineWidth = 1; context.stroke();
  }
  context.globalAlpha = 0.5; octaveMarks({ ...surface, dim: 'rgba(255,255,255,0)', ink: '#fff' }, height - 12, height - 11); context.globalAlpha = 1;
}
