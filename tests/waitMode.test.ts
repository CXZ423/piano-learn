import { describe, expect, it } from 'vitest'
import { buildWaitSteps, judgeWaitPress } from '../src/engine/waitMode'
import type { SongNote } from '../src/types'

function note(id: string, midi: number, start: number, hand: 'L' | 'R' = 'R'): SongNote {
  return { id, midi, start, duration: 0.4, hand }
}

describe('wait mode judgement', () => {
  it('groups simultaneous notes into one chord step', () => {
    const steps = buildWaitSteps(
      [note('a', 60, 0), note('b', 64, 0.01), note('c', 67, 1)],
      'both',
    )
    expect(steps).toHaveLength(2)
    expect(steps[0].notes.map((item) => item.midi)).toEqual([60, 64])
  })

  it('advances a single note only when the pitch matches', () => {
    const [step] = buildWaitSteps([note('a', 60, 0)], 'both')
    const wrong = judgeWaitPress(step, new Set(), 62)
    expect(wrong.outcome).toBe('wrong')
    expect(wrong.completed).toBe(false)
    const hit = judgeWaitPress(step, new Set(), 60)
    expect(hit.outcome).toBe('hit')
    expect(hit.completed).toBe(true)
  })

  it('requires every chord tone before completing the step', () => {
    const [step] = buildWaitSteps([note('a', 48, 0, 'L'), note('b', 52, 0, 'L')], 'L')
    const first = judgeWaitPress(step, new Set(), 48)
    expect(first.completed).toBe(false)
    expect(first.remaining).toEqual([52])
    const second = judgeWaitPress(step, new Set([48]), 52)
    expect(second.completed).toBe(true)
  })

  it('ignores the other hand when practicing one hand', () => {
    const steps = buildWaitSteps([note('r', 60, 0, 'R'), note('l', 48, 0, 'L')], 'R')
    expect(steps).toHaveLength(1)
    expect(steps[0].notes).toHaveLength(1)
    expect(steps[0].notes[0].midi).toBe(60)
  })
})
