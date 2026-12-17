# CM-6.WBSps.ca

**CM-6 WATERFALL**, a Code Module (software only) of the Ward-Beck XTM's SCANALYZERS bucket, 4 units wide: the loudest band's level, dBFS: the spectra down the window in the Scanalyzer's Sunset colours (its waterfall freq); 3D: the same as ridgelines, the newest at the front (its 3d spectrum).

It listens to what the XTM meters: the sound card, a browser tab or a flow from the Ward-Beck Audio Tap. It changes no sound.
It works only while it is on the screen.

To reuse it: the drawing is a plain function over a list of analysed windows. The analysis (`ScanEngine`) is in
[Scanalyzers.WBSps.ca](https://github.com/WardBeckSystems/Scanalyzers.WBSps.ca) (`web/engine.ts`), so take that repo with its modules.

## Controls

| Control | What it does |
|---|---|
| Screen | the level of the loudest band, dBFS; NO INPUT when no sound comes |
| 3D | on: the spectra as ridges, the newest at the front; off: the flat waterfall, the newest at the top; the browser remembers it |
| The history | 0.1 s a step, 5 minutes at most. Wheel, or one finger: back in time. Ctrl+wheel, or two fingers: zoom. Double click: back to now |

## Files

| File | Job |
|---|---|
| `module.json` | the card of the module: its board, its steps and its README come from it |
| `docs/example.ts` | the analysis and the drawing, without the bucket |
| `web/CM-6.ts` | the module's face and its drawing, mounted in [Scanalyzers.WBSps.ca](https://github.com/WardBeckSystems/Scanalyzers.WBSps.ca) as `CM-6.WBSps.ca/`; it draws from that bucket's shared engine (`Scanalyzers.WBSps.ca/web/`), which the bucket's view runs once for all its modules |

See [TEST.md](TEST.md) for the test.

## Licence

Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
