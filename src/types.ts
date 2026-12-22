export type Hand = 'L' | 'R'

export type HandMode = 'both' | 'R' | 'L'

export type PracticeMode = 'wait' | 'play'

export type LabelMode = 'name' | 'number' | 'solfege' | 'off'

export type KeyboardView = 'focus' | 'full'

export interface SongNote {
  id: string
  midi: number
  /** Seconds from the start of the piece, at 1.0x speed. */
  start: number
  /** Seconds at 1.0x speed. */
  duration: number
  hand: Hand
  finger?: number
}

export interface MidiTrackInfo {
  index: number
  name: string
  noteCount: number
  meanMidi: number
}

export interface Song {
  id: string
  title: string
  subtitle: string
  bpm: number
  beatsPerBar: number
  notes: SongNote[]
  source: 'lesson' | 'song' | 'import'
  tracks?: MidiTrackInfo[]
}

export interface Lesson {
  id: string
  order: number
  title: string
  summary: string
  exercises: Song[]
}

export interface ItemProgress {
  bestAccuracy: number
  stars: number
  plays: number
  lastPlayed: number
  lastAccuracy: number
}

export interface RecentPractice {
  id: string
  title: string
  at: number
  accuracy: number
  stars: number
}

export interface UserPrefs {
  labelMode: LabelMode
  webSound: boolean
  volume: number
  speed: number
  showStaff: boolean
  keyboardView: KeyboardView
  metronome: boolean
  practiceMode: PracticeMode
}

export interface SavedState {
  items: Record<string, ItemProgress>
  prefs: UserPrefs
  recent: RecentPractice[]
  importedSongs: Song[]
}
