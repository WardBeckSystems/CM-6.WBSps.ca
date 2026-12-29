/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The decibel scale of CM-6 with its two lines, the floor and the ceiling (issue 341).
 *
 * Drag a line, or give it the keyboard: arrows move 1 decibel, Page Up and Page Down 6, Home and End go to the ends,
 * Delete puts both lines back. A double click on the scale also puts both back. Each line shows its value.
 * Why: the module's face; the setting itself is the shell's (src/modules/level-window.ts), which CM-10 reads too.
 * Used by: SUB MODULE - Scanalyzers.WBSps.ca/web/index.ts, which draws it beside the history window of CM-6.
 */
import {
  SCALE_BOTTOM_DECIBELS, SCALE_TOP_DECIBELS, levelWindow, onLevelWindowChange, resetLevelWindow, setLevelLine, type LevelLine,
} from '../../../src/modules/level-window';

/** The names of the two lines: on the screen reader and in the tooltip. */
const LINES: { line: LevelLine; name: string; hint: string }[] = [
  { line: 'ceiling', name: 'Ceiling', hint: 'a level above it is clipped and highlighted' },
  { line: 'floor', name: 'Floor', hint: 'a level below it is not drawn, here and on CM-10' },
];
/** The keys that move a line, and by how many decibels. */
const STEPS: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 6, PageDown: -6 };
/** The marks of the scale, in decibels. */
const MARKS = [0, -24, -48, -72, -96];

/** Gives how far down the scale a level is, in percent. */
const percentDown = (decibels: number) => ((SCALE_TOP_DECIBELS - decibels) / (SCALE_TOP_DECIBELS - SCALE_BOTTOM_DECIBELS)) * 100;

/** Gives the HTML (HyperText Markup Language) of the scale. Why: the rack puts it beside the history window. */
export function levelScaleHtml(): string {
  const marks = MARKS.map((decibels) => `<i style="top:${percentDown(decibels)}%">${decibels}</i>`).join('');
  const lines = LINES.map(({ line, name, hint }) => `<div class="sz-level-line sz-level-${line}" data-sz-level="${line}" role="slider" tabindex="0" aria-orientation="vertical"
    aria-label="${name}" aria-valuemin="${SCALE_BOTTOM_DECIBELS}" aria-valuemax="${SCALE_TOP_DECIBELS}" title="${name}: ${hint}. Drag, or use the arrow keys. Double click: both lines back"><b></b></div>`).join('');
  return `<div class="sz-level-scale"><div class="sz-level-track" title="dBFS. Double click: the floor and the ceiling back">${marks}${lines}</div></div>`;
}

/** Puts the lines of the scales in `element` where the setting says, and writes their values. */
function showLines(element: HTMLElement): void {
  const lines = levelWindow();
  for (const handle of element.querySelectorAll<HTMLElement>('[data-sz-level]')) {
    const decibels = lines[handle.dataset.szLevel as LevelLine];
    handle.style.top = `${percentDown(decibels)}%`;
    handle.setAttribute('aria-valuenow', String(decibels));
    handle.setAttribute('aria-valuetext', `${decibels} dBFS`);
    handle.querySelector('b')!.textContent = `${decibels} dB`;
  }
}

/** Connects the dragging, the keys and the double click of the scales in `element`, and keeps them current. Why: the rack calls it once. */
export function attachLevelScale(element: HTMLElement): void {
  showLines(element);
  onLevelWindowChange(() => showLines(element));
  const handleOf = (event: Event) => (event.target as HTMLElement).closest<HTMLElement>('[data-sz-level]');
  let dragged: { pointer: number; line: LevelLine; offset: number } | null = null;
  element.addEventListener('pointerdown', (pointerEvent) => {
    const handle = handleOf(pointerEvent);
    // The main button only: the context menu of a right click can take the pointerup, and the line would stay held.
    if (!handle || pointerEvent.button !== 0) return;
    pointerEvent.preventDefault();
    handle.focus();
    handle.setPointerCapture(pointerEvent.pointerId);
    // The label sits beside its line: keep the distance to the line, so that a press alone moves nothing.
    const line = handle.dataset.szLevel as LevelLine, track = handle.parentElement!.getBoundingClientRect();
    const lineAt = track.top + (percentDown(levelWindow()[line]) / 100) * track.height;
    dragged = { pointer: pointerEvent.pointerId, line, offset: pointerEvent.clientY - lineAt };
  });
  element.addEventListener('pointermove', (pointerEvent) => {
    const handle = handleOf(pointerEvent);
    if (!dragged || !handle || pointerEvent.pointerId !== dragged.pointer) return;
    const track = handle.parentElement!.getBoundingClientRect();
    const fraction = (pointerEvent.clientY - dragged.offset - track.top) / (track.height || 1);
    setLevelLine(dragged.line, SCALE_TOP_DECIBELS - fraction * (SCALE_TOP_DECIBELS - SCALE_BOTTOM_DECIBELS));
  });
  const release = (pointerEvent: PointerEvent) => { if (pointerEvent.pointerId === dragged?.pointer) dragged = null; };
  element.addEventListener('pointerup', release);
  element.addEventListener('pointercancel', release);
  element.addEventListener('lostpointercapture', release);
  element.addEventListener('dblclick', (mouseEvent) => { if ((mouseEvent.target as HTMLElement).closest('.sz-level-scale')) resetLevelWindow(); });
  element.addEventListener('keydown', (keyEvent) => {
    const handle = handleOf(keyEvent);
    if (!handle || keyEvent.ctrlKey || keyEvent.metaKey || keyEvent.altKey) return;
    const line = handle.dataset.szLevel as LevelLine, step = STEPS[keyEvent.key];
    if (step !== undefined) setLevelLine(line, levelWindow()[line] + step);
    else if (keyEvent.key === 'Home') setLevelLine(line, SCALE_BOTTOM_DECIBELS);
    else if (keyEvent.key === 'End') setLevelLine(line, SCALE_TOP_DECIBELS);
    else if (keyEvent.key === 'Delete' || keyEvent.key === 'Backspace') resetLevelWindow();
    else return;
    // The XTM (Ward-Beck XTM console) has shortcuts of its own that use the arrow keys too: a key on a line is for the line only.
    keyEvent.preventDefault();
    keyEvent.stopPropagation();
  });
}
