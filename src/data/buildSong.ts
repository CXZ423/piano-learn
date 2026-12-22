import type { Hand, Song, SongNote } from '../types'
import { parseNoteName } from '../theory/notes'

export interface NoteDraft {
  n: string
  /** Start beat, 0-based. */
  b: number
  /** Duration in beats. */
  d: number
  h: Hand
  f?: number
}

export function beatsToSeconds(beats: number, bpm: number): number {
  return (beats * 60) / bpm
}

export function buildSong(
  id: string,
  title: string,
  subtitle: string,
  bpm: number,
  drafts: NoteDraft[],
  source: Song['source'] = 'song',
  beatsPerBar = 4,
): Song {
  const notes: SongNote[] = drafts.map((draft, index) => ({
    id: `${id}-${index}`,
    midi: parseNoteName(draft.n),
    start: beatsToSeconds(draft.b, bpm),
    duration: beatsToSeconds(draft.d, bpm),
    hand: draft.h,
    finger: draft.f,
  }))
  return { id, title, subtitle, bpm, beatsPerBar, notes, source }
}

/** Right-hand five-finger fingering from C4. */
export function rhFinger(name: string): number {
  const map: Record<string, number> = {
    C4: 1, D4: 2, E4: 3, F4: 4, G4: 5, A4: 5, B4: 5, C5: 5,
    C3: 5, D3: 4, E3: 3, F3: 2, G3: 1,
  }
  return map[name] ?? 3
}
