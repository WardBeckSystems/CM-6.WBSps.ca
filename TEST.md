# Test: CM-6 WATERFALL

The bucket's test runs this module's own tests (the slices of the 3D view in `test/slices.test.mjs`, the islands above the floor in
`test/level-bands.test.mjs`, the trigger capture in
`test/capture.test.mjs`, the drawing in `test/canvas.test.mjs`) and checks its face in the SCANALYZERS rack. The floor and ceiling setting is tested in the XTM
(`node tools/check-level-window.mjs`). To run this module's tests from a clone:

```sh
node --test test/*.test.mjs
```

`test/canvas.test.mjs` needs the rack: in a clone alone it is skipped.

## Automated test

Run this command in the XTM ([XTM.WBSps.ca](https://github.com/WardBeckSystems/XTM.WBSps.ca)):

```sh
node tools/module-test.mjs Scanalyzers.WBSps.ca
```

The test of [Scanalyzers.WBSps.ca](https://github.com/WardBeckSystems/CM-1-Scanalyzers.WBSps.ca) (its `TEST.md`) opens the
rack headless, checks for no part out of its module and no script error, presses the keys of CM-6 and compares its pictures.

`npx tsc --noEmit -p .` in the XTM checks the types of `web/CM-6.ts`.

## Test by hand

See the steps in the `TEST.md` of Scanalyzers.WBSps.ca. For the floor and the ceiling:

1. Play quiet noise with a tone. Drag the floor up. Make sure that the noise goes from CM-6 (flat and 3D) and from CM-10.
2. Drag the ceiling below the tone. Make sure that the tone is flat on top and highlighted.
3. Give a line the keyboard and press the arrow keys. Double click the scale: both lines go back.
4. Set the floor above the room noise. Press TRIGGER and clap once. Make sure that the screen says FROZEN and that the
   picture holds the clap and its decay (the part of the decay quieter than about -50 dBFS RMS (Root Mean Square) is empty). Press TRIGGER again: the history runs.

For the room response (a loudspeaker and a measurement microphone in a room, not yet done):

1. In the patch bay, send `wbs-room-sweep` to the loudspeaker. Turn the loudspeaker down.
2. Push MIC and pick the microphone's flow. Push SWEEP: the loudspeaker sweeps and the screen counts.
3. The 3D picture shows the decay. The resonances of the room are long ridges.
4. Push SWEEP again without moving anything: the second picture looks the same as the first.

Last test by hand: no record.
