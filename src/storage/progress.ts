import type { ItemProgress, RecentPractice, SavedState, Song, UserPrefs } from '../types'

const KEY = 'piano-beginner-v1'

export const DEFAULT_PREFS: UserPrefs = {
  labelMode: 'name',
  webSound: true,
  volume: 0.8,
  speed: 1,
  showStaff: false,
  keyboardView: 'focus',
  metronome: false,
  practiceMode: 'wait',
}

function emptyState(): SavedState {
  return { items: {}, prefs: { ...DEFAULT_PREFS }, recent: [], importedSongs: [] }
}

export function loadState(): SavedState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyState()
    const parsed = JSON.parse(raw) as Partial<SavedState>
    return {
      items: parsed.items ?? {},
      prefs: { ...DEFAULT_PREFS, ...(parsed.prefs ?? {}) },
      recent: Array.isArray(parsed.recent) ? parsed.recent.slice(0, 12) : [],
      importedSongs: Array.isArray(parsed.importedSongs) ? parsed.importedSongs : [],
    }
  } catch {
    return emptyState()
  }
}

export function saveState(state: SavedState): void {
  localStorage.setItem(KEY, JSON.stringify(state))
}

export function savePrefs(prefs: UserPrefs): SavedState {
  const state = loadState()
  state.prefs = prefs
  saveState(state)
  return state
}

export function recordPractice(id: string, title: string, accuracy: number, stars: number): SavedState {
  const state = loadState()
  const prev: ItemProgress = state.items[id] ?? {
    bestAccuracy: 0,
    stars: 0,
    plays: 0,
    lastPlayed: 0,
    lastAccuracy: 0,
  }
  state.items[id] = {
    bestAccuracy: Math.max(prev.bestAccuracy, accuracy),
    stars: Math.max(prev.stars, stars),
    plays: prev.plays + 1,
    lastPlayed: Date.now(),
    lastAccuracy: accuracy,
  }
  const recent: RecentPractice = { id, title, at: Date.now(), accuracy, stars }
  state.recent = [recent, ...state.recent.filter((item) => item.id !== id)].slice(0, 12)
  saveState(state)
  return state
}

export function saveImportedSong(song: Song): SavedState {
  const state = loadState()
  state.importedSongs = [song, ...state.importedSongs.filter((item) => item.id !== song.id)].slice(0, 8)
  saveState(state)
  return state
}
