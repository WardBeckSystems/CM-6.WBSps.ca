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

## Manual

<!-- made:manual -->
The same manual is in the console: put the pointer on the module and press **?**.

### CM-6 Waterfall

#### What it is for

The CM-6 shows the spectrum over time as colours that run down a window. It can also catch one sound with a trigger, and measure how long a room rings.

#### How it works

The page draws one row of colours for each 0.1 s, the newest at the top. The Floor and the Ceiling set which levels it draws, here and on the CM-10. TRIGGER waits for a sound above the Floor and keeps it. For a room, SWEEP plays a tone from low to high on its own flow. The module compares it with the microphone and calculates the decay of each band.

#### On the face

| No. | Control | What it does |
|---|---|---|
| 1 | **Level screen** | Shows the level of the loudest band in dBFS. During a capture or a room measurement, it shows the state, such as ARMED, FROZEN or SWEEP. |
| 2 | **FULL / BASS** | Changes the range: FULL is 30 Hz to 16 kHz, BASS is 20 to 250 Hz. It starts at FULL. |
| 3 | **3D** | Lit: the window shows the rows as a surface, with the newest at the front. |
| 4 | **TRIGGER** | Waits until the level goes above the Floor, captures what follows and freezes it. Push it again to go live. |
| 5 | **Capture length** | Sets the length of the capture. Each push goes to the next: 250 ms, 500 ms, 1 s, 2 s and 4 s. It starts at 500 ms. |
| 6 | **MIC** | Opens the list of flows. Pick the measurement microphone for SWEEP. |
| 7 | **SWEEP** | Plays the sweep on the flow wbs-room-sweep and measures the room. Push it again to stop. |
| 8 | **ROOM** | Shows the measured decay of the room. |
| 9 | **Level scale** | Shows the colours from 0 to −96 dB and holds the two lines below. A double-click puts both lines back. |
| 10 | **Ceiling** | A level above this line is cyan. Drag it, or use the arrow keys for 1 dB and the page keys for 6 dB. It starts at 0 dB. |
| 11 | **Floor** | A level below this line is not drawn. It is also the start level of TRIGGER. It starts at −96 dB. |
| 12 | **Waterfall window** | Shows the spectra over time, low notes at the left. The newest sound is at the top. Turn the wheel, or move one finger, to go back up to five minutes. Hold Ctrl and turn the wheel to zoom. A double-click goes back to now. |

#### How to catch one hit of a drum

1. Hold the key of INPUT 1 and pick the drum.
2. Drag the Floor above the level of the noise.
3. Push Capture length until it shows the time that you want.
4. Push TRIGGER, and wait until the Level screen shows ARMED.
5. Hit the drum one time.
6. Push TRIGGER again to go live.

**Result:** The Level screen shows FROZEN, and the window keeps the hit until you go live.

#### How to measure the decay of a room

1. Send the flow wbs-room-sweep to the loudspeaker of the room.
2. Push MIC and pick the measurement microphone.
3. Make the room quiet.
4. Push SWEEP and wait until the sweep and the calculation are complete.
5. Push ROOM to show the decay.

**Result:** The window shows how long each band continues to sound after the loudspeaker stops.

#### How to look at the bass only

1. Hold the key of INPUT 1 to open the list of inputs.
2. Pick the source that you want to see.
3. Push FULL / BASS until it shows BASS.
4. Push 3D to see the notes as a surface.

**Result:** The full width of the window is 20 to 250 Hz, so close bass notes stand apart.

#### If something is wrong

| What you see or hear | Why | What to do |
|---|---|---|
| TRIGGER stays at ARMED. | The level does not go above the Floor, or it is always above it. | Set the Floor between the noise and the sound. The level must first fall below the line. |
| SWEEP gives NOT HEARD. | The microphone does not get the sweep. The sweep flow has no output of its own. | Send the flow wbs-room-sweep to the loudspeaker, and make sure that MIC is correct. |
| SWEEP gives CLIPS. | The microphone is too loud. | Turn the microphone or the loudspeaker down, then push SWEEP again. |
| SWEEP gives NO TAP or OLD TAP. | The Audio Tap does not run, or it is too old for this measurement. | Start the Ward-Beck Audio Tap, or install the present version. |

#### Good to know

- The browser remembers the range, 3D, the capture length and both lines.
<!-- /made:manual -->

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

The steps of each job are in the [Manual](#manual).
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
| The history | 0.1 s a step, 5 minutes at most. Wheel, or one finger: back in time. Ctrl+wheel, or two fingers: zoom. Double click: back to now. The ages count a pause too (no input, or the rack off the screen) |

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
| `const CAPTURE_LENGTHS` | [web/capture.ts](web/capture.ts) | The lengths that the length key steps through, in seconds. |
| `const CAPTURE_LENGTH_START` | [web/capture.ts](web/capture.ts) | The length at the start, in seconds. |
| `nextCaptureLength(seconds)` | [web/capture.ts](web/capture.ts) | Gives the length after `seconds` in the key's cycle (the start length for a value that is not in it). |
| `isAboveThreshold(row, thresholdDecibels, bottomDecibels)` | [web/capture.ts](web/capture.ts) | True when the loudest band of a spectrum is above the threshold, in dBFS; `bottomDecibels` is what a byte of 0 means. |
| `pressTrigger(capture, above)` | [web/capture.ts](web/capture.ts) | A press of TRIGGER: arms a live capture, and takes any other back to live. |
| `advanceCapture(capture, row, above, lengthSeconds)` | [web/capture.ts](web/capture.ts) | Takes the next spectrum into the capture, and gives the new state. |
| `runsKept(count, keeps)` | [web/level-bands.ts](web/level-bands.ts) | Gives each run of neighbouring entries that `keeps` accepts, as its first and last position, in order. |
| `levelScaleHtml()` | [web/level-scale.ts](web/level-scale.ts) | Gives the HTML (HyperText Markup Language) of the scale. |
| `attachLevelScale(element)` | [web/level-scale.ts](web/level-scale.ts) | Connects the dragging, the keys and the double click of the scales in `element`, and keeps them current. |
| `slicesOfReply(reply)` | [web/room.ts](web/room.ts) | Gives the slices of a reply ready to draw, or null when it holds no measurement. |
| `roomWords(reply, refused)` | [web/room.ts](web/room.ts) | The words of the red screen while a measurement runs or has failed (9 characters), or null. |
| `class RoomClient` | [web/room.ts](web/room.ts) | The client. |
| `const SLICES` | [web/slices.ts](web/slices.ts) | The number of slices of the 3D view. |
| `const FINEST_SLICE_SECONDS` | [web/slices.ts](web/slices.ts) | The time of one slice at the finest, in seconds: one display spectrum at 48 kHz. |
| `newestNumberOf(spectra)` | [web/slices.ts](web/slices.ts) | Gives the number of the newest spectrum: a count that goes up by one with each new spectrum, from one draw to the next. |
| `slicesOf(spectra, spectrumSeconds, sliceSeconds, newestNumber)` | [web/slices.ts](web/slices.ts) | Gives the slices of the 3D view from spectra that are `spectrumSeconds` apart, the newest first: at most `SLICES` slices, `sliceSeconds` apart. |

`data-*` handles (the code looks for them): `data-sz-level`.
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
- **As a face**: the XTM mounts this repo as `SUB MODULE - Scanalyzers.WBSps.ca/SUB MODULE - CM-6.WBSps.ca/`. The face imports the parts that it shares (the module shell, the dot screens) from the `src/` of the XTM, so it runs inside the XTM or a page with that folder.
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
| `test/canvas.test.mjs` | the test of the drawing |

See [TEST.md](TEST.md) for the test.

## Licence

Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
