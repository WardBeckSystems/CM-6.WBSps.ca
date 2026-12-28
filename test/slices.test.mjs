// Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
// The slices of the 3D (three-dimensional) view of CM-6. Run: node --test test/slices.test.mjs (Node 22.18 or later: it reads the .ts file itself).
import test from 'node:test';
import assert from 'node:assert/strict';

const { slicesOf, newestNumberOf, SLICES, FINEST_SLICE_SECONDS } = await import('../web/slices.ts');

/** A spectrum of 120 bands, all at `level`. */
const flat = (level) => new Uint8Array(120).fill(level);

test('one spectrum for each slice', () => {
  const slices = slicesOf([flat(10), flat(20), flat(30)], 0.02, 0.02);
  assert.deepEqual(slices.map((slice) => slice[0]), [10, 20, 30]);
});

test('a slice over more spectra takes the loudest, so a short hit stays', () => {
  const slices = slicesOf([flat(10), flat(200), flat(30), flat(40)], 0.02, 0.04);
  assert.deepEqual(slices.map((slice) => slice[0]), [200, 40]);
});

test('between windows 0.1 seconds apart, the slices are interpolated', () => {
  const slices = slicesOf([flat(100), flat(200), flat(0)], 0.1, 0.025);
  assert.deepEqual(slices.map((slice) => slice[0]), [100, 125, 150, 175, 200, 150, 100, 50, 0]);
});

test('at most the slices of the view', () => {
  assert.equal(slicesOf(Array.from({ length: 1000 }, () => flat(1)), 0.02, 0.02).length, SLICES);
  assert.equal(slicesOf([], 0.02, 0.02).length, 0);
});

test('the view has 96 slices, the finest one display spectrum at 48 kHz long', () => {
  assert.equal(SLICES, 96);
  assert.equal(FINEST_SLICE_SECONDS, 1024 / 48000);
});

test('each band is taken by itself', () => {
  const loud = slicesOf([Uint8Array.of(9, 1), Uint8Array.of(2, 8)], 0.02, 0.04);
  assert.deepEqual(loud.map((slice) => [...slice]), [[9, 8]]);
  const between = slicesOf([Uint8Array.of(0, 100), Uint8Array.of(100, 0)], 0.1, 0.05);
  assert.deepEqual(between.map((slice) => [...slice]), [[0, 100], [50, 50], [100, 0]]);
});

// Each arrival adds one spectrum at the front. A slice that was behind the front must come again, unchanged, at the same place or farther back.
for (const [name, spectrumSeconds, sliceSeconds] of [['2 spectra', 0.02, 0.04], ['8 spectra', 0.02, 0.16], ['1.7 windows', 0.1, 0.17], ['0.92 spectra (44.1 kHz)', 1024 / 44100, 1024 / 48000], ['0.21 windows', 0.1, 1024 / 48000]]) {
  test(`new spectra move the surface and do not change its shape: ${name} for each slice`, () => {
    const spectra = [];
    let earlier = [];
    for (let arrival = 0; arrival < 200; arrival++) {
      spectra.unshift(flat((arrival * 97) % 251));
      const slices = slicesOf(spectra, spectrumSeconds, sliceSeconds, newestNumberOf(spectra)).map((slice) => slice[0]);
      // The oldest slice can change while the history is shorter than one slice more, so it is left out.
      const kept = earlier.slice(1, -1);
      if (kept.length) {
        const places = Array.from({ length: Math.ceil(spectrumSeconds / sliceSeconds) + 2 }, (unused, shift) => 1 + shift);
        assert.ok(places.some((place) => kept.every((level, offset) => place + offset >= slices.length || slices[place + offset] === level)), `arrival ${arrival}`);
      }
      earlier = slices;
    }
  });
}

test('the number of the newest spectrum goes on when old spectra leave the list', () => {
  const spectra = [flat(1), flat(2), flat(3)];
  const first = newestNumberOf(spectra);
  spectra.unshift(flat(4), flat(5));
  spectra.length = 3;
  assert.equal(newestNumberOf(spectra), first + 2);
  assert.equal(newestNumberOf([]), 0);
});
