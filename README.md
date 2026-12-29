# CM-6.WBSps.ca

<!-- made:top -->
| Module | What it does | Live module | Archive document | Core code |
|---|---|---|---|---|
| **CM-6 Waterfall** | THE SPECTRUM OVER TIME | [#scanalyzers-2](https://xtm.wbsps.ca/#scanalyzers-2) | new module | [web/engine.ts](https://github.com/WardBeckSystems/CM-1-Scanalyzers.WBSps.ca/blob/main/web/engine.ts) |
<!-- /made:top -->

**CM-6 WATERFALL**, a Code Module (software only) of the Ward-Beck XTM's SCANALYZERS bucket, 4 units wide: the loudest band's level, dBFS: the spectra down the window in the Scanalyzer's Sunset colours (its waterfall freq); 3D: the same as a surface of slices coloured by level (blue, green, yellow, red), the newest at the front (its 3d spectrum).

It listens to what the XTM meters: the sound card, a browser tab or a flow from the Ward-Beck Audio Tap. It changes no sound.
It works only while it is on the screen.

To reuse it: the drawing is plain functions (the flat waterfall takes a list of analysed windows, 3D takes a list of spectra and their spacing). The analysis (`ScanEngine`) is in
[Scanalyzers.WBSps.ca](https://github.com/WardBeckSystems/CM-1-Scanalyzers.WBSps.ca) (`web/engine.ts`), so take that repo with its modules.

## Front

<!-- made:front -->
<img src="docs/front.png" alt="The front of the CM-6 Waterfall" height="560">
<!-- /made:front -->

## In its bucket

<!-- made:bucket -->
<img src="docs/bucket.png" alt="The whole bucket: SCANALYZERS in the XTM" width="100%">
<!-- /made:bucket -->

## Its board

<!-- made:board -->
Hold the model number CM-6 for 0.6 s: the board opens.

<img src="docs/pcb.png" alt="The board: IN, GUIDE, CIRCUIT, SETTINGS, OUT" width="100%">
<!-- /made:board -->

## How to use

<!-- made:use -->
Open the XTM at [#scanalyzers-2](https://xtm.wbsps.ca/#scanalyzers-2).

1. HOLD input key 1 to open the list.
2. PICK a source with sound.
3. PUSH 3D to see a sound surface.
4. TURN the wheel to see older sound.
5. SET the floor line above the room noise.
6. PUSH TRIGGER to freeze the next hit.
7. WATCH the screen: the loudest level now.
<!-- /made:use -->

## Controls

| Control | What it does |
|---|---|
| Screen | the level of the loudest frequency from 30 Hz to 16 kHz, dBFS, also in BASS; NO INPUT when no sound comes |
| FULL / BASS | the range across: FULL, 30 Hz to 16 kHz, or BASS, 20 Hz to 250 Hz; the browser remembers it |
| Room response | **MIC** picks the flow of a measurement microphone, **SWEEP** plays a logarithmic sine sweep on the flow `wbs-room-sweep` (send that flow to the loudspeaker yourself: there is no default output) and records, **ROOM** shows the measured decay: the direct sound at the back, the room dying away toward the front, a resonance as a long ridge. SWEEP again stops it. It needs an Audio Tap with `/api/room-response` |
| Floor and ceiling | two lines on the dB scale beside the history. Drag them, or use the arrow keys (1 dB), Page Up and Page Down (6 dB), Home and End. Below the floor nothing is drawn; above the ceiling the level is clipped flat and highlighted. Double click on the scale, or Delete on a line: both back. The browser remembers them, and CM-10 uses the same two |
| 3D | on: the spectra as a surface coloured by level, the newest at the front; off: the flat waterfall, the newest at the top; the browser remembers it |
| TRIGGER | waits until the level rises above the floor line, captures what follows and freezes it, the hit first. The screen says ARMED, CAPTURE, FROZEN. A second press goes live. Set the floor above the room noise first. A 0.1 s window quieter than about -50 dBFS RMS (Root Mean Square) is silence to the analysis: it cannot trigger and it shows as an empty row, also with a lower floor |
| 500 MS | the length of the capture: 250 ms, 500 ms, 1 s, 2 s or 4 s, rounded up to whole 0.1 s steps; the browser remembers it |
| The history | 0.1 s a step, 5 minutes at most. Wheel, or one finger: back in time. Ctrl+wheel, or two fingers: zoom. Double click: back to now |

## Ins and outs

<!-- made:io -->
In: audio; out: nothing.

It runs in the page of the XTM: no engine in the Audio Tap, so no MXL flow of its own.
<!-- /made:io -->

## Hooks and handles

<!-- made:hooks -->
### Face

| Export | File | What it is |
|---|---|---|
| `drawWaterfall(surface, rows, bass, frozen)` | [web/CM-6.ts](web/CM-6.ts) | Draws the waterfall in Sunset: the newest at the top, one row each 0.1 seconds (the zoom's row height). |
| `projection(width, height)` | [web/CM-6.ts](web/CM-6.ts) | Gives the projection of the 3D view: where a point is on the canvas. |
| `drawRidges(surface, spectra, spectrumSeconds, bass, frozen)` | [web/CM-6.ts](web/CM-6.ts) | Draws 3D: the spectra as a surface of slices (the Scanalyzer's 3D spectrum), the newest at the front (bottom). |
| `const SLICES` | [web/slices.ts](web/slices.ts) | The number of slices of the 3D view. |
| `const FINEST_SLICE_SECONDS` | [web/slices.ts](web/slices.ts) | The time of one slice at the finest, in seconds: one display spectrum at 48 kHz. |
| `newestNumberOf(spectra)` | [web/slices.ts](web/slices.ts) | Gives the number of the newest spectrum: a count that goes up by one with each new spectrum, from one draw to the next. |
| `slicesOf(spectra, spectrumSeconds, sliceSeconds, newestNumber)` | [web/slices.ts](web/slices.ts) | Gives the slices of the 3D view from spectra that are `spectrumSeconds` apart, the newest first: at most `SLICES` slices, `sliceSeconds` apart. |
<!-- /made:hooks -->

## Build with it

<!-- made:build -->
The example [docs/example.ts](docs/example.ts):

```ts
// Two seconds of a 440 hertz tone, drawn as CM-6 draws its waterfall.
import { ScanEngine } from '../../web/engine';
import { sized } from '../../web/kit';
import { drawWaterfall } from '../web/CM-6';

const engine = new ScanEngine(); // it needs no page: it runs in a worker or a test too
for (let at = 0; at < 96000; at += 1024) {
  const block = Float32Array.from({ length: 1024 }, (_, sampleIndex) => 0.2 * Math.sin((2 * Math.PI * 440 * (at + sampleIndex)) / 48000));
  engine.push(block, block, 48000); // left, right, the sample rate
}
const surface = sized(document.querySelector('canvas')!); // null while the canvas has no size
if (surface) drawWaterfall(surface, [...engine.history].reverse()); // the newest window first
```

Build and test:

```sh
# the face, in the XTM
git clone --recurse-submodules https://github.com/WardBeckSystems/XTM.WBSps.ca && cd XTM.WBSps.ca
npm install && npx vite
```
<!-- /made:build -->

## Reuse it

<!-- made:reuse -->
- **As a face**: the XTM mounts this repo as `Scanalyzers.WBSps.ca/CM-6.WBSps.ca/`. The face imports the parts that it shares (the module shell, the dot screens) from the `src/` of the XTM, so it runs inside the XTM or a page with that folder.
- **Licence**: Apache 2.0 ([LICENSE](LICENSE), [NOTICE](NOTICE)). Keep the notices. Ward-Beck Systems is a trademark; the licence does not cover the name.
<!-- /made:reuse -->

## Test

<!-- made:test -->
The tests and the procedure by hand: [TEST.md](TEST.md).
<!-- /made:test -->

## Files

| File | Job |
|---|---|
| `module.json` | the card of the module: its board, its steps and its README come from it |
| `docs/example.ts` | the analysis and the drawing, without the bucket |
| `web/level-scale.ts` | the dB scale with the floor and the ceiling lines |
| `web/level-bands.ts` | the islands above the floor |
| `web/capture.ts` | the trigger capture: armed, capturing, frozen |
| `web/CM-6.ts` | the module's face and its drawing, mounted in [Scanalyzers.WBSps.ca](https://github.com/WardBeckSystems/CM-1-Scanalyzers.WBSps.ca) as `CM-6.WBSps.ca/`; it draws from that bucket's shared engine (`Scanalyzers.WBSps.ca/web/`), which the bucket's view runs once for all its modules |
| `web/slices.ts` | the slices of the 3D view: arithmetic with no canvas |
| `test/slices.test.mjs` | the test of the slices |

See [TEST.md](TEST.md) for the test.

## Licence

Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
