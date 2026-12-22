import type { SongNote } from '../types'

export interface LoopRange {
  a: number
  b: number
}

const MIN_LOOP = 0.05

/** Keep A before B and inside the piece. Returns null when the loop is unusable. */
export function normalizeLoop(
  a: number | null,
  b: number | null,
  duration: number,
): LoopRange | null {
  if (a === null || b === null) return null
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(duration)) return null
  const start = Math.max(0, Math.min(a, b))
  const end = Math.min(duration, Math.max(a, b))
  if (end - start < MIN_LOOP) return null
  return { a: start, b: end }
}

/** Notes whose start lies in [a, b). A note starting exactly at B belongs to the next span. */
export function notesInLoop(notes: SongNote[], loop: LoopRange): SongNote[] {
  return notes.filter((note) => note.start >= loop.a && note.start < loop.b)
}

export function isInsideLoop(time: number, loop: LoopRange): boolean {
  return time >= loop.a && time < loop.b
}

/**
 * Advance playback time. When the next time reaches or passes B, wrap back to A
 * and report that a loop restart happened.
 */
export function advanceWithLoop(
  time: number,
  dt: number,
  loop: LoopRange | null,
): { time: number; wrapped: boolean } {
  const next = time + dt
  if (!loop) return { time: next, wrapped: false }
  if (next >= loop.b) {
    const span = loop.b - loop.a
    const overflow = next - loop.b
    const wrappedTime = loop.a + (overflow % span)
    return { time: wrappedTime, wrapped: true }
  }
  return { time: next, wrapped: false }
}

export function measureBounds(
  measureIndex: number,
  bpm: number,
  beatsPerBar: number,
): LoopRange {
  const secondsPerBeat = 60 / bpm
  const bar = beatsPerBar * secondsPerBeat
  const a = Math.max(0, measureIndex) * bar
  return { a, b: a + bar }
}

export function measureCount(duration: number, bpm: number, beatsPerBar: number): number {
  const bar = beatsPerBar * (60 / bpm)
  if (bar <= 0) return 1
  return Math.max(1, Math.ceil(duration / bar - 1e-6))
}
