/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The bands of one spectrum that stand above the floor, as islands.
 *
 * Why: below the floor CM-6 draws nothing, so a ridge breaks into islands (issue 341). This file imports nothing, so
 * that test/level-bands.test.mjs tests it in Node. Used by: CM-6.ts.
 */

/** Gives each run of neighbouring entries that `keeps` accepts, as its first and last position, in order. */
export function runsKept(count: number, keeps: (position: number) => boolean): [number, number][] {
  const runs: [number, number][] = [];
  let first = -1;
  for (let position = 0; position < count; position++) {
    if (keeps(position)) { if (first < 0) first = position; }
    else if (first >= 0) { runs.push([first, position - 1]); first = -1; }
  }
  if (first >= 0) runs.push([first, count - 1]);
  return runs;
}
