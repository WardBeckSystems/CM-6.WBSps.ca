/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/** The islands of CM-6 (web/level-bands.ts). Usage: node --test test/level-bands.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runsKept } from '../web/level-bands.ts';

const runsAbove = (levels, floor) => runsKept(levels.length, (position) => levels[position] >= floor);

test('a floor under every level keeps one run', () => {
  assert.deepEqual(runsAbove([5, 9, 7], 0), [[0, 2]]);
});

test('a raised floor breaks the spectrum into islands', () => {
  assert.deepEqual(runsAbove([9, 2, 2, 8, 8, 1, 7], 5), [[0, 0], [3, 4], [6, 6]]);
});

test('a floor over every level keeps nothing', () => {
  assert.deepEqual(runsAbove([1, 2, 3], 5), []);
});
