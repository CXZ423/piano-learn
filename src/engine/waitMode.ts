import type { HandMode, SongNote } from '../types'
import { filterNotesByHand } from './hands'

export interface WaitStep {
  index: number
  start: number
  notes: SongNote[]
}

const CHORD_EPS = 0.03

export function buildWaitSteps(notes: SongNote[], handMode: HandMode): WaitStep[] {
  const playable = filterNotesByHand(notes, handMode).slice().sort((a, b) => a.start - b.start || a.midi - b.midi)
  const steps: WaitStep[] = []
  for (const note of playable) {
    const last = steps[steps.length - 1]
    if (last && Math.abs(note.start - last.start) <= CHORD_EPS) {
      last.notes.push(note)
    } else {
      steps.push({ index: steps.length, start: note.start, notes: [note] })
    }
  }
  return steps
}

export interface WaitPressResult {
  outcome: 'hit' | 'wrong' | 'repeat'
  remaining: number[]
  completed: boolean
}

/**
 * Judge one key press against the current wait step.
 * A chord is complete when every required pitch has been pressed,
 * whether or not the keys are held together.
 */
export function judgeWaitPress(step: WaitStep, hitMidis: ReadonlySet<number>, midi: number): WaitPressResult {
  const required = new Set(step.notes.map((note) => note.midi))
  if (!required.has(midi)) {
    return { outcome: 'wrong', remaining: remainingMidis(required, hitMidis), completed: false }
  }
  if (hitMidis.has(midi)) {
    return { outcome: 'repeat', remaining: remainingMidis(required, hitMidis), completed: false }
  }
  const nextHits = new Set(hitMidis)
  nextHits.add(midi)
  const remaining = remainingMidis(required, nextHits)
  return { outcome: 'hit', remaining, completed: remaining.length === 0 }
}

function remainingMidis(required: Set<number>, hitMidis: ReadonlySet<number>): number[] {
  return [...required].filter((midi) => !hitMidis.has(midi)).sort((a, b) => a - b)
}
