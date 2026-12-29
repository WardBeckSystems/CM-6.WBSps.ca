/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The trigger capture of CM-6: wait for the level to cross a threshold, keep the spectra of the next moment, freeze them.
 *
 * TRIGGER arms it. The first spectrum whose loudest band rises above the threshold starts the capture, and the capture
 * holds that spectrum and those that follow it until they cover the chosen length (a length that falls between two
 * spectra is rounded up to the next one). A second press goes live again.
 * Why: a clap then leaves a steady picture of its own decay (issue 345). Each step is a pure function of the state and one
 * spectrum, and the length is measured with the spectra's own times, so it works for any time between two spectra. This
 * file imports nothing, so that test/capture.test.mjs tests it in Node. Used by: SUB MODULE - Scanalyzers.WBSps.ca/web/index.ts.
 */

/** What the capture reads of one analysis window. */
export interface CaptureRow {
  /** The analysis clock, in seconds. */
  time: number;
  /** The level of each band as a byte: 0 is the bottom decibel value, 255 is 0 dBFS (decibels relative to full scale). */
  spectrum: ArrayLike<number>;
}

/** The state of the capture. The rows are the oldest first. */
export type Capture<Row extends CaptureRow> =
  | { phase: 'live' }
  | { phase: 'armed'; wasAbove: boolean }
  | { phase: 'capturing'; rows: Row[] }
  | { phase: 'frozen'; rows: Row[] };

/** The lengths that the length key steps through, in seconds. */
export const CAPTURE_LENGTHS = [0.25, 0.5, 1, 2, 4];
/** The length at the start, in seconds. */
export const CAPTURE_LENGTH_START = 0.5;
/** How far two times may differ and count as the same, in seconds. Why: the times are sums of blocks of samples. */
const TIME_TOLERANCE_SECONDS = 0.02;
/** A longer step than this between two spectra is a gap, in seconds. Why: the spectra come 0.1 seconds apart or less. */
const LONGEST_STEP_SECONDS = 0.25;

/** Gives the length after `seconds` in the key's cycle (the start length for a value that is not in it). */
export function nextCaptureLength(seconds: number): number {
  const position = CAPTURE_LENGTHS.indexOf(seconds);
  return position < 0 ? CAPTURE_LENGTH_START : CAPTURE_LENGTHS[(position + 1) % CAPTURE_LENGTHS.length]!;
}

/** True when the loudest band of a spectrum is above the threshold, in dBFS; `bottomDecibels` is what a byte of 0 means. */
export function isAboveThreshold(row: CaptureRow, thresholdDecibels: number, bottomDecibels: number): boolean {
  let loudest = 0;
  for (let band = 0; band < row.spectrum.length; band++) if (row.spectrum[band]! > loudest) loudest = row.spectrum[band]!;
  return bottomDecibels - (loudest / 255) * bottomDecibels > thresholdDecibels;
}

/** A press of TRIGGER: arms a live capture, and takes any other back to live. `above` says whether the level is above the threshold now. */
export function pressTrigger<Row extends CaptureRow>(capture: Capture<Row>, above: boolean): Capture<Row> {
  return capture.phase === 'live' ? { phase: 'armed', wasAbove: above } : { phase: 'live' };
}

/**
 * Takes the next spectrum into the capture, and gives the new state. `above` says whether this spectrum is above the
 * threshold: an armed capture starts where the level crosses it, so a level that is already above must fall first.
 */
export function advanceCapture<Row extends CaptureRow>(capture: Capture<Row>, row: Row, above: boolean, lengthSeconds: number): Capture<Row> {
  if (capture.phase === 'armed') {
    if (!above || capture.wasAbove) return { phase: 'armed', wasAbove: above };
    return { phase: 'capturing', rows: [row] };
  }
  if (capture.phase !== 'capturing') return capture;
  const elapsed = row.time - capture.rows[0]!.time, stepSeconds = row.time - capture.rows.at(-1)!.time;
  // A gap, or the analysis started again (its clock went back): the capture is what it holds.
  if (stepSeconds < 0 || stepSeconds > LONGEST_STEP_SECONDS) return { phase: 'frozen', rows: capture.rows };
  const rows = [...capture.rows, row];
  return elapsed >= lengthSeconds - TIME_TOLERANCE_SECONDS ? { phase: 'frozen', rows } : { phase: 'capturing', rows };
}
