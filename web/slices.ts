/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The slices of the 3D (three-dimensional) view of CM-6 WATERFALL: spectra that are some time apart become slices that are another time apart.
 *
 * Why: it is arithmetic with no canvas and no DOM (Document Object Model), so a test runs it by itself. Used by: CM-6.ts.
 */

/** The number of slices of the 3D view. */
export const SLICES = 96;
/** The time of one slice at the finest, in seconds: one display spectrum at 48 kHz. */
export const FINEST_SLICE_SECONDS = 1024 / 48000;

/** The number of each spectrum that was the newest of a draw. */
const numbers = new WeakMap<Uint8Array, number>();

/**
 * Gives the number of the newest spectrum: a count that goes up by one with each new spectrum, from one draw to the next. `spectra` are the newest first.
 * It counts from the newest spectrum of an earlier draw. Why: slicesOf groups the spectra by this number, so that a slice keeps its shape when new spectra come.
 */
export function newestNumberOf(spectra: readonly Uint8Array[]): number {
  const newest = spectra[0];
  if (!newest) return 0;
  let spectrumIndex = 0;
  while (spectrumIndex < spectra.length && !numbers.has(spectra[spectrumIndex]!)) spectrumIndex++;
  const number = spectrumIndex < spectra.length ? numbers.get(spectra[spectrumIndex]!)! + spectrumIndex : spectra.length - 1;
  numbers.set(newest, number);
  return number;
}

/**
 * Gives the slices of the 3D view from spectra that are `spectrumSeconds` apart, the newest first: at most `SLICES` slices, `sliceSeconds` apart. `newestNumber` is the number of the newest spectrum (newestNumberOf).
 * A slice that covers more than one spectrum takes the loudest of each band, so that a short hit stays. Between two spectra that are farther apart than the slices, a slice is interpolated.
 * The slices stay at the same places in the count of spectra: a new spectrum moves the surface back and does not change its shape. The front slice can cover fewer spectra than the others.
 * Why: the surface flows, live (spectra about 21 milliseconds apart) and after a scroll back (windows 0.1 seconds apart).
 */
export function slicesOf(spectra: readonly Uint8Array[], spectrumSeconds: number, sliceSeconds: number, newestNumber = spectra.length - 1): Uint8Array[] {
  const bands = spectra[0]?.length ?? 0;
  const slices: Uint8Array[] = [], spectraPerSlice = sliceSeconds / spectrumSeconds;
  // The slice of the newest spectrum (grouping), or the newest slice time that is not after it (interpolation).
  const newestSlice = Math.floor((newestNumber + 1e-6) / spectraPerSlice);
  for (let sliceIndex = 0; sliceIndex < SLICES; sliceIndex++) {
    // The place of the start of the slice in the count of spectra.
    const start = (newestSlice - sliceIndex) * spectraPerSlice;
    const slice = new Uint8Array(bands);
    if (spectraPerSlice >= 1) {
      const first = Math.max(0, newestNumber - (Math.ceil(start + spectraPerSlice - 1e-6) - 1));
      const end = Math.min(spectra.length, newestNumber - Math.ceil(start - 1e-6) + 1);
      if (first >= end) break;
      for (let spectrumIndex = first; spectrumIndex < end; spectrumIndex++) for (let band = 0; band < bands; band++) slice[band] = Math.max(slice[band]!, spectra[spectrumIndex]![band]!);
    } else {
      const position = Math.max(0, newestNumber - start);
      if (position > spectra.length - 1 + 1e-6) break;
      const newer = Math.min(spectra.length - 1, Math.floor(position)), older = Math.min(spectra.length - 1, newer + 1), fraction = position - newer;
      for (let band = 0; band < bands; band++) slice[band] = Math.round(spectra[newer]![band]! * (1 - fraction) + spectra[older]![band]! * fraction);
    }
    slices.push(slice);
  }
  return slices;
}
