/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/** The trigger capture of CM-6 (web/capture.ts), with made-up spectra. Usage: node --test test/capture.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advanceCapture, CAPTURE_LENGTHS, isAboveThreshold, nextCaptureLength, pressTrigger } from '../web/capture.ts';

/** A spectrum of three bands at `time`, with its loudest band at `level` (a byte). */
const row = (time, level) => ({ time, spectrum: [0, level, 0] });
/** Arms at a quiet level, then takes one spectrum each `step` seconds; loud is every level over 100. */
const run = (levels, lengthSeconds, step = 0.1) => levels.reduce(
  (capture, level, position) => advanceCapture(capture, row(position * step, level), level > 100, lengthSeconds),
  pressTrigger({ phase: 'live' }, false));

test('it waits while the level stays below the threshold', () => {
  assert.equal(run([0, 40, 90], 0.5).phase, 'armed');
});

test('a hit starts the capture, which freezes after its length with the hit first', () => {
  const capture = run([0, 250, 200, 160, 120, 80, 40, 0, 0], 0.5);
  assert.equal(capture.phase, 'frozen');
  assert.deepEqual(capture.rows.map((kept) => kept.spectrum[1]), [250, 200, 160, 120, 80, 40]);
});

test('the length is in seconds, whatever the time between two spectra', () => {
  const capture = run([0, ...Array.from({ length: 60 }, () => 200)], 0.5, 1024 / 48000);
  assert.equal(capture.phase, 'frozen');
  assert.ok(Math.abs(capture.rows.at(-1).time - capture.rows[0].time - 0.5) <= 0.022);
});

test('every length is covered in full at the 0.1 second steps of the history', () => {
  for (const lengthSeconds of CAPTURE_LENGTHS) {
    const capture = run([0, ...Array.from({ length: 50 }, () => 200)], lengthSeconds);
    assert.equal(capture.phase, 'frozen');
    assert.ok(capture.rows.at(-1).time - capture.rows[0].time >= lengthSeconds - 0.02, `${lengthSeconds} seconds`);
  }
});

test('a window that comes late still completes the length', () => {
  const times = [0, 0.1, 0.197, 0.299, 0.398, 0.497, 0.597, 0.693, 0.795, 0.896, 0.975, 1.07];
  const capture = times.reduce((state, time) => advanceCapture(state, row(time, 200), true, 1), pressTrigger({ phase: 'live' }, false));
  assert.equal(capture.phase, 'frozen');
  assert.equal(capture.rows.at(-1).time, 1.07);
});

test('a gap in the spectra freezes without the spectrum after it', () => {
  const capture = advanceCapture(run([0, 250, 200], 4), row(3, 90), false, 4);
  assert.equal(capture.phase, 'frozen');
  assert.equal(capture.rows.length, 2);
});

test('a press during a capture goes live, and the lowest band can trigger', () => {
  assert.deepEqual(pressTrigger(run([0, 250], 0.5), true), { phase: 'live' });
  assert.equal(isAboveThreshold({ time: 0, spectrum: [255, 0, 0] }, -1, -96), true);
});

test('a level that is already above must fall before it can trigger', () => {
  let capture = pressTrigger({ phase: 'live' }, true);
  capture = advanceCapture(capture, row(0, 200), true, 0.5);
  assert.equal(capture.phase, 'armed');
  capture = advanceCapture(capture, row(0.1, 10), false, 0.5);
  capture = advanceCapture(capture, row(0.2, 200), true, 0.5);
  assert.equal(capture.phase, 'capturing');
});

test('a frozen capture stays, and a second press goes live', () => {
  const frozen = run([0, 250, 0, 0, 0, 0, 0], 0.5);
  assert.equal(advanceCapture(frozen, row(9, 250), true, 0.5), frozen);
  assert.deepEqual(pressTrigger(frozen, false), { phase: 'live' });
  assert.deepEqual(pressTrigger({ phase: 'armed', wasAbove: false }, false), { phase: 'live' });
});

test('an analysis that starts again during a capture freezes what was kept', () => {
  const capture = advanceCapture(run([0, 250, 200], 0.5), row(0, 90), false, 0.5);
  assert.equal(capture.phase, 'frozen');
  assert.equal(capture.rows.length, 2);
});

test('the threshold is in decibels of the spectrum bytes', () => {
  assert.equal(isAboveThreshold(row(0, 0), -96, -96), false); // silence, with the floor off
  assert.equal(isAboveThreshold(row(0, 255), -1, -96), true);
  assert.equal(isAboveThreshold(row(0, 128), -40, -96), false); // 128 is about -48
});

test('the length key steps round the lengths', () => {
  assert.equal(nextCaptureLength(0.5), 1);
  assert.equal(nextCaptureLength(4), 0.25);
  assert.equal(nextCaptureLength(Number.NaN), 0.5);
});
