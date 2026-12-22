import type { HandMode, SongNote } from '../types'
import { filterNotesByHand } from './hands'
import { emptyStats, type PlayStats } from './score'

export const ON_TIME_WINDOW = 0.12
export const HIT_WINDOW = 0.28

export type NoteJudgement = 'pending' | 'onTime' | 'early' | 'late' | 'miss'

export interface PlayAlongState {
  notes: SongNote[]
  judgements: NoteJudgement[]
  wrong: number
}

export function createPlayAlong(notes: SongNote[], handMode: HandMode): PlayAlongState {
  const playable = filterNotesByHand(notes, handMode)
  return {
    notes: playable,
    judgements: playable.map(() => 'pending'),
    wrong: 0,
  }
}

export interface PlayPressResult {
  outcome: 'onTime' | 'early' | 'late' | 'wrong'
  noteIndex: number | null
}

export function judgePlayPress(state: PlayAlongState, midi: number, time: number): PlayPressResult {
  let best = -1
  let bestDist = Infinity
  for (let i = 0; i < state.notes.length; i += 1) {
    if (state.judgements[i] !== 'pending') continue
    const note = state.notes[i]
    if (note.midi !== midi) continue
    const dist = Math.abs(time - note.start)
    if (dist <= HIT_WINDOW && dist < bestDist) {
      best = i
      bestDist = dist
    }
  }
  if (best < 0) {
    state.wrong += 1
    return { outcome: 'wrong', noteIndex: null }
  }
  const delta = time - state.notes[best].start
  let outcome: 'onTime' | 'early' | 'late' = 'onTime'
  if (delta < -ON_TIME_WINDOW) outcome = 'early'
  else if (delta > ON_TIME_WINDOW) outcome = 'late'
  state.judgements[best] = outcome
  return { outcome, noteIndex: best }
}

/** Mark pending notes whose late window has passed. Returns how many became misses. */
export function markMisses(state: PlayAlongState, time: number): number {
  let missed = 0
  for (let i = 0; i < state.notes.length; i += 1) {
    if (state.judgements[i] !== 'pending') continue
    if (time > state.notes[i].start + HIT_WINDOW) {
      state.judgements[i] = 'miss'
      missed += 1
    }
  }
  return missed
}

export function resetPendingInRange(state: PlayAlongState, start: number, end: number): void {
  for (let i = 0; i < state.notes.length; i += 1) {
    const noteStart = state.notes[i].start
    if (noteStart >= start && noteStart < end) state.judgements[i] = 'pending'
  }
}

export function statsOf(state: PlayAlongState): PlayStats {
  const stats = emptyStats(state.notes.length)
  stats.wrong = state.wrong
  for (const judgement of state.judgements) {
    if (judgement === 'onTime') {
      stats.onTime += 1
      stats.correct += 1
    } else if (judgement === 'early') {
      stats.early += 1
      stats.correct += 1
    } else if (judgement === 'late') {
      stats.late += 1
      stats.correct += 1
    } else if (judgement === 'miss') {
      stats.missed += 1
    }
  }
  return stats
}

export function allJudged(state: PlayAlongState): boolean {
  return state.judgements.every((judgement) => judgement !== 'pending')
}
