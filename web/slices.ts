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

/**
 * Gives the slices of the 3D view from spectra that are `spectrumSeconds` apart, the newest first: at most `SLICES` spectra, `sliceSeconds` apart.
 * A slice that covers more than one spectrum takes the loudest of each band, so that a short hit stays. Between two spectra that are farther apart than the slices, a slice is interpolated.
 * Why: the surface flows, live (spectra about 21 milliseconds apart) and after a scroll back (windows 0.1 seconds apart).
 */
export function slicesOf(spectra: readonly Uint8Array[], spectrumSeconds: number, sliceSeconds: number): Uint8Array[] {
  const bands = spectra[0]?.length ?? 0;
  const slices: Uint8Array[] = [], spectraPerSlice = sliceSeconds / spectrumSeconds;
  for (let sliceIndex = 0; sliceIndex < SLICES; sliceIndex++) {
    const position = sliceIndex * spectraPerSlice;
    if (position > spectra.length - 1) break;
    const slice = new Uint8Array(bands);
    if (spectraPerSlice >= 1) {
      const first = Math.floor(position + 1e-6), end = Math.min(spectra.length, Math.max(first + 1, Math.floor(position + spectraPerSlice + 1e-6)));
      for (let spectrumIndex = first; spectrumIndex < end; spectrumIndex++) for (let band = 0; band < bands; band++) slice[band] = Math.max(slice[band]!, spectra[spectrumIndex]![band]!);
    } else {
      const newer = Math.floor(position), older = Math.min(spectra.length - 1, newer + 1), fraction = position - newer;
      for (let band = 0; band < bands; band++) slice[band] = Math.round(spectra[newer]![band]! * (1 - fraction) + spectra[older]![band]! * fraction);
    }
    slices.push(slice);
  }
  return slices;
}
