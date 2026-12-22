import { Midi } from '@tonejs/midi'
import { describe, expect, it } from 'vitest'
import { parseMidiFile, songFromMidi, suggestHands } from '../src/midiImport/importMidi'

function buildMidi(): ArrayBuffer {
  const midi = new Midi()
  midi.header.setTempo(100)
  const right = midi.addTrack()
  right.name = 'Right'
  right.addNote({ midi: 60, time: 0, duration: 0.5 })
  right.addNote({ midi: 64, time: 0.5, duration: 0.5 })
  const left = midi.addTrack()
  left.name = 'Left'
  left.addNote({ midi: 48, time: 0, duration: 1 })
  const bytes = midi.toArray()
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
}

describe('MIDI file import', () => {
  it('parses tracks and assigns the lower track to the left hand', () => {
    const parsed = parseMidiFile(buildMidi())
    expect(parsed.tracks).toHaveLength(2)
    expect(parsed.bpm).toBeCloseTo(100, 0)
    const hands = suggestHands(parsed.tracks)
    const leftTrack = parsed.tracks.find((track) => track.notes.some((note) => note.midi === 48))
    const rightTrack = parsed.tracks.find((track) => track.notes.some((note) => note.midi === 60))
    expect(leftTrack).toBeTruthy()
    expect(rightTrack).toBeTruthy()
    expect(hands[leftTrack!.index]).toBe('L')
    expect(hands[rightTrack!.index]).toBe('R')

    const song = songFromMidi(parsed, hands, 'import-test')
    expect(song.notes).toHaveLength(3)
    expect(song.notes.find((note) => note.midi === 48)?.hand).toBe('L')
    expect(song.notes.find((note) => note.midi === 60)?.hand).toBe('R')
  })

  it('splits a single track at middle C when asked', () => {
    const midi = new Midi()
    const track = midi.addTrack()
    track.addNote({ midi: 55, time: 0, duration: 0.4 })
    track.addNote({ midi: 67, time: 0.4, duration: 0.4 })
    const bytes = midi.toArray()
    const parsed = parseMidiFile(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
    expect(suggestHands(parsed.tracks)[parsed.tracks[0].index]).toBe('split')
    const song = songFromMidi(parsed, { [parsed.tracks[0].index]: 'split' }, 'split-test')
    expect(song.notes.find((note) => note.midi === 55)?.hand).toBe('L')
    expect(song.notes.find((note) => note.midi === 67)?.hand).toBe('R')
  })
})
