import { describe, expect, it } from 'vitest'
import { parseMidiMessage } from '../src/midi/parseMidiMessage'

describe('MIDI message parsing', () => {
  it('reads Note On with a fixed velocity', () => {
    expect(parseMidiMessage([0x90, 60, 64])).toEqual({
      kind: 'noteOn',
      note: 60,
      velocity: 64,
      channel: 0,
    })
  })

  it('treats Note On with velocity 0 as Note Off', () => {
    expect(parseMidiMessage([0x90, 60, 0])).toEqual({
      kind: 'noteOff',
      note: 60,
      velocity: 0,
      channel: 0,
    })
  })

  it('reads a standard Note Off', () => {
    expect(parseMidiMessage([0x81, 64, 40])).toEqual({
      kind: 'noteOff',
      note: 64,
      velocity: 40,
      channel: 1,
    })
  })

  it('ignores empty payloads', () => {
    expect(parseMidiMessage([])).toBeNull()
  })
})
