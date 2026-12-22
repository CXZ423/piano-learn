import type { Song } from '../types'
import { findExercise } from './lessons'
import { findSong } from './songs'
import { loadState } from '../storage/progress'

export function findPracticeItem(id: string): Song | undefined {
  return findSong(id) ?? findExercise(id) ?? loadState().importedSongs.find((song) => song.id === id)
}
