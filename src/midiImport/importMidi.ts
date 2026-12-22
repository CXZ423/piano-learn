import { Midi } from '@tonejs/midi'
import type { Hand, MidiTrackInfo, Song, SongNote } from '../types'
import { assignHandByPitch } from '../engine/hands'

export interface ParsedMidiTrack {
  index: number
  name: string
  notes: { midi: number; time: number; duration: number }[]
}

export interface ParsedMidiFile {
  name: string
  bpm: number
  beatsPerBar: number
  duration: number
  tracks: ParsedMidiTrack[]
}

export function parseMidiFile(data: ArrayBuffer | Uint8Array): ParsedMidiFile {
  const midi = new Midi(data)
  const bpm = midi.header.tempos[0]?.bpm ?? 120
  const signature = midi.header.timeSignatures[0]?.timeSignature
  const beatsPerBar = signature?.[0] ?? 4
  const tracks: ParsedMidiTrack[] = midi.tracks
    .map((track, index) => ({
      index,
      name: track.name || `轨道 ${index + 1}`,
      notes: track.notes.map((note) => ({
        midi: note.midi,
        time: note.time,
        duration: Math.max(0.05, note.duration),
      })),
    }))
    .filter((track) => track.notes.length > 0)

  return {
    name: midi.name || '导入的曲子',
    bpm,
    beatsPerBar,
    duration: midi.duration,
    tracks,
  }
}

export function suggestHands(tracks: ParsedMidiTrack[]): Record<number, Hand | 'split'> {
  const mapping: Record<number, Hand | 'split'> = {}
  if (tracks.length === 1) {
    mapping[tracks[0].index] = 'split'
    return mapping
  }
  const ranked = tracks
    .map((track) => ({
      index: track.index,
      mean: meanMidi(track.notes.map((note) => note.midi)),
    }))
    .sort((a, b) => a.mean - b.mean)
  ranked.forEach((track, order) => {
    mapping[track.index] = order === 0 && ranked.length > 1 ? 'L' : 'R'
  })
  // If more than two tracks, lowest mean is left, the rest right.
  return mapping
}

export function songFromMidi(
  parsed: ParsedMidiFile,
  hands: Record<number, Hand | 'split'>,
  id = `import-${Date.now()}`,
): Song {
  const notes: SongNote[] = []
  let serial = 0
  for (const track of parsed.tracks) {
    const hand = hands[track.index] ?? 'R'
    for (const note of track.notes) {
      const assigned: Hand = hand === 'split' ? assignHandByPitch(note.midi) : hand
      notes.push({
        id: `${id}-${serial}`,
        midi: note.midi,
        start: note.time,
        duration: note.duration,
        hand: assigned,
      })
      serial += 1
    }
  }
  notes.sort((a, b) => a.start - b.start || a.midi - b.midi)
  const tracks: MidiTrackInfo[] = parsed.tracks.map((track) => ({
    index: track.index,
    name: track.name,
    noteCount: track.notes.length,
    meanMidi: meanMidi(track.notes.map((note) => note.midi)),
  }))
  return {
    id,
    title: parsed.name,
    subtitle: '从 MIDI 文件导入',
    bpm: parsed.bpm,
    beatsPerBar: parsed.beatsPerBar,
    notes,
    source: 'import',
    tracks,
  }
}

function meanMidi(values: number[]): number {
  if (values.length === 0) return 60
  return values.reduce((sum, value) => sum + value, 0) / values.length
}
