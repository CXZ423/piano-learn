import { describe, expect, it } from 'vitest'
import { advanceWithLoop, normalizeLoop, notesInLoop } from '../src/engine/abLoop'
import type { SongNote } from '../src/types'

const notes: SongNote[] = [
  { id: 'a', midi: 60, start: 1, duration: 0.2, hand: 'R' },
  { id: 'b', midi: 62, start: 2, duration: 0.2, hand: 'R' },
  { id: 'c', midi: 64, start: 3, duration: 0.2, hand: 'R' },
]

describe('AB loop boundaries', () => {
  it('includes a note that starts on A and excludes a note that starts on B', () => {
    const loop = normalizeLoop(1, 3, 8)
    expect(loop).toEqual({ a: 1, b: 3 })
    expect(notesInLoop(notes, loop!).map((note) => note.id)).toEqual(['a', 'b'])
  })

  it('swaps reversed points and rejects a loop that is too short', () => {
    expect(normalizeLoop(4, 2, 8)).toEqual({ a: 2, b: 4 })
    expect(normalizeLoop(2, 2.01, 8)).toBeNull()
  })

  it('wraps back to A when playback reaches B', () => {
    const loop = { a: 1, b: 3 }
    const before = advanceWithLoop(2.9, 0.05, loop)
    expect(before.wrapped).toBe(false)
    const wrapped = advanceWithLoop(2.9, 0.2, loop)
    expect(wrapped.wrapped).toBe(true)
    expect(wrapped.time).toBeGreaterThanOrEqual(1)
    expect(wrapped.time).toBeLessThan(3)
  })
})
