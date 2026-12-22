import { describe, expect, it } from 'vitest'
import {
  createPlayAlong,
  judgePlayPress,
  markMisses,
  statsOf,
} from '../src/engine/playAlong'
import { accuracyOf, starsOf } from '../src/engine/score'
import type { SongNote } from '../src/types'

const notes: SongNote[] = [
  { id: '1', midi: 60, start: 1, duration: 0.4, hand: 'R' },
  { id: '2', midi: 62, start: 2, duration: 0.4, hand: 'R' },
  { id: '3', midi: 64, start: 3, duration: 0.4, hand: 'R' },
]

describe('play-along scoring', () => {
  it('counts on-time, early, late, miss, and wrong presses', () => {
    const state = createPlayAlong(notes, 'both')
    expect(judgePlayPress(state, 60, 1.02).outcome).toBe('onTime')
    expect(judgePlayPress(state, 62, 1.78).outcome).toBe('early')
    expect(judgePlayPress(state, 67, 2.5).outcome).toBe('wrong')
    markMisses(state, 3.4)
    const stats = statsOf(state)
    expect(stats.correct).toBe(2)
    expect(stats.onTime).toBe(1)
    expect(stats.early).toBe(1)
    expect(stats.missed).toBe(1)
    expect(stats.wrong).toBe(1)
    expect(stats.expected).toBe(3)
    expect(accuracyOf(stats)).toBeCloseTo(2 / 4)
    expect(starsOf(0.95)).toBe(3)
    expect(starsOf(0.75)).toBe(2)
    expect(starsOf(0.5)).toBe(1)
  })

  it('does not judge the resting hand', () => {
    const mixed: SongNote[] = [
      { id: 'r', midi: 60, start: 0, duration: 0.4, hand: 'R' },
      { id: 'l', midi: 48, start: 0, duration: 0.4, hand: 'L' },
    ]
    const state = createPlayAlong(mixed, 'R')
    expect(state.notes).toHaveLength(1)
    expect(judgePlayPress(state, 48, 0).outcome).toBe('wrong')
  })
})
