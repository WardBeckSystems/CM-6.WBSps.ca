// Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
// The slices of the 3D (three-dimensional) view of CM-6. Run: node --test test/slices.test.mjs (Node 22.18 or later: it reads the .ts file itself).
import test from 'node:test';
import assert from 'node:assert/strict';

const { slicesOf, SLICES } = await import('../web/slices.ts');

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
