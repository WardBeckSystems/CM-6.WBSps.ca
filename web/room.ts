/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The measured decay of a room on CM-6 WATERFALL: the client of the Audio Tap's /api/room-response.
 *
 * Why a separate file: CM-6.ts draws; this file asks the Tap to play the sweep and keeps what it measured (issue 346
 * of the XTM (Ward-Beck XTM console)). The Tap has no default input or output: the microphone key names its flow,
 * SWEEP starts, and the sweep sounds only where the operator sends the flow `wbs-room-sweep`. Used by:
 * SUB MODULE - Scanalyzers.WBSps.ca/web/index.ts.
 */
import { tapBase } from '../../../src/core/tap-base';

/** GET /api/room-response. */
export interface RoomReply {
  input: string;
  level_decibels: number;
  sweep_flow: string;
  state: 'idle' | 'running' | 'computing' | 'done' | 'failed';
  progress: number;
  error: string;
  flows: { id: string; label: string }[];
  /** slices from the direct sound on, `slice_seconds` apart, in the two ranges of the spectrum */
  result: { slice_seconds: number; full: number[][]; bass: number[][] } | null;
}

/** What is measured, ready to draw: the latest slice first, as the 3D view takes them (the front is the latest). */
export interface RoomSlices {
  sliceSeconds: number;
  full: Uint8Array[];
  bass: Uint8Array[];
}

/** Gives the slices of a reply ready to draw, or null when it holds no measurement. */
export function slicesOfReply(reply: RoomReply | null): RoomSlices | null {
  const result = reply?.result;
  if (!result?.full.length) return null;
  const ready = (slices: number[][]) => slices.map((slice) => Uint8Array.from(slice)).reverse();
  return { sliceSeconds: result.slice_seconds, full: ready(result.full), bass: ready(result.bass) };
}

/** The words of the red screen while a measurement runs or has failed (9 characters), or null. */
export function roomWords(reply: RoomReply | null, refused: string): string | null {
  if (refused) return refused;
  if (reply?.state === 'running') return `SWEEP ${Math.round(reply.progress * 100)}%`;
  if (reply?.state === 'computing') return 'COMPUTING';
  if (reply?.state !== 'failed') return null;
  return /clips/.test(reply.error) ? 'CLIPS' : /heard|sound/.test(reply.error) ? 'NOT HEARD' : 'FAILED';
}

/** How often the Tap is asked while a measurement runs, in milliseconds. */
const POLL_MILLISECONDS = 300;

/** The client. Why: one for the one CM-6 of the page. */
export class RoomClient {
  reply: RoomReply | null = null;
  /** why the last request came to nothing, in screen words ("" none) */
  refused = '';
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private changed: () => void) {}

  get running(): boolean { return this.reply?.state === 'running' || this.reply?.state === 'computing'; }

  /** Reads the state; asks again while a measurement runs. */
  async read(): Promise<void> {
    await this.ask();
  }

  /** Sends one change and keeps the new state. */
  async send(body: Record<string, unknown>): Promise<void> {
    await this.ask(body);
  }

  private async ask(body?: Record<string, unknown>): Promise<void> {
    clearTimeout(this.timer);
    try {
      const response = await fetch(`${tapBase()}/api/room-response`, body
        ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
        : { cache: 'no-store' });
      if (response.ok) { this.reply = await response.json(); this.refused = ''; }
      else this.refused = response.status === 404 ? 'OLD TAP' : 'REFUSED';
    } catch {
      this.refused = 'NO TAP';
    }
    if (this.running) this.timer = setTimeout(() => void this.ask(), POLL_MILLISECONDS);
    this.changed();
  }
}
