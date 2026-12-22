import type { Hand, HandMode, SongNote } from '../types'

export function noteMatchesHand(note: SongNote, handMode: HandMode): boolean {
  if (handMode === 'both') return true
  return note.hand === handMode
}

export function filterNotesByHand(notes: SongNote[], handMode: HandMode): SongNote[] {
  return notes.filter((note) => noteMatchesHand(note, handMode))
}

export function assignHandByPitch(midi: number, split = 60): Hand {
  return midi < split ? 'L' : 'R'
}
