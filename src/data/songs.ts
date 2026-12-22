import type { Song } from '../types'
import { buildSong, rhFinger, type NoteDraft } from './buildSong'

function melody(
  names: string[],
  startBeat: number,
  beat: number,
  hand: 'L' | 'R',
  fingerOf: (name: string) => number = rhFinger,
): NoteDraft[] {
  return names.map((name, index) => ({
    n: name,
    b: startBeat + index * beat,
    d: beat * 0.92,
    h: hand,
    f: fingerOf(name),
  }))
}

function bass(name: string, beat: number, duration: number, finger = 5): NoteDraft {
  return { n: name, b: beat, d: duration, h: 'L', f: finger }
}

const twinkleMelody = [
  'C4', 'C4', 'G4', 'G4', 'A4', 'A4', 'G4',
  'F4', 'F4', 'E4', 'E4', 'D4', 'D4', 'C4',
  'G4', 'G4', 'F4', 'F4', 'E4', 'E4', 'D4',
  'G4', 'G4', 'F4', 'F4', 'E4', 'E4', 'D4',
  'C4', 'C4', 'G4', 'G4', 'A4', 'A4', 'G4',
  'F4', 'F4', 'E4', 'E4', 'D4', 'D4', 'C4',
]

function twinkleDrafts(): NoteDraft[] {
  const notes: NoteDraft[] = []
  let beat = 0
  const lengths = [
    1, 1, 1, 1, 1, 1, 2,
    1, 1, 1, 1, 1, 1, 2,
    1, 1, 1, 1, 1, 1, 2,
    1, 1, 1, 1, 1, 1, 2,
    1, 1, 1, 1, 1, 1, 2,
    1, 1, 1, 1, 1, 1, 2,
  ]
  twinkleMelody.forEach((name, index) => {
    notes.push({ n: name, b: beat, d: lengths[index] * 0.92, h: 'R', f: rhFinger(name) })
    beat += lengths[index]
  })
  // Simple left-hand roots, one per bar.
  const roots = ['C3', 'C3', 'F3', 'C3', 'G3', 'C3', 'F3', 'C3', 'G3', 'C3', 'F3', 'C3']
  roots.forEach((name, bar) => {
    notes.push(bass(name, bar * 4, 3.6, name === 'C3' ? 5 : 1))
  })
  return notes
}

function odeDrafts(): NoteDraft[] {
  const line = [
    'E4', 'E4', 'F4', 'G4', 'G4', 'F4', 'E4', 'D4',
    'C4', 'C4', 'D4', 'E4', 'E4', 'D4', 'D4',
    'E4', 'E4', 'F4', 'G4', 'G4', 'F4', 'E4', 'D4',
    'C4', 'C4', 'D4', 'E4', 'D4', 'C4', 'C4',
  ]
  const notes = melody(line, 0, 1, 'R')
  // The second note of the last phrase of each half is a half note in the classic tune.
  // Keep even quarters so beginners can count steadily; the melody stays recognizable.
  const roots = ['C3', 'G3', 'C3', 'G3', 'C3', 'G3', 'G3', 'C3']
  roots.forEach((name, bar) => notes.push(bass(name, bar * 4, 3.6, 5)))
  return notes
}

function maryDrafts(): NoteDraft[] {
  const line = [
    'E4', 'D4', 'C4', 'D4', 'E4', 'E4', 'E4',
    'D4', 'D4', 'D4', 'E4', 'G4', 'G4',
    'E4', 'D4', 'C4', 'D4', 'E4', 'E4', 'E4',
    'E4', 'D4', 'D4', 'E4', 'D4', 'C4',
  ]
  const notes: NoteDraft[] = []
  let beat = 0
  const durs = [
    1, 1, 1, 1, 1, 1, 2,
    1, 1, 2, 1, 1, 2,
    1, 1, 1, 1, 1, 1, 1,
    1, 1, 1, 1, 1, 2,
  ]
  line.forEach((name, index) => {
    notes.push({ n: name, b: beat, d: durs[index] * 0.92, h: 'R', f: rhFinger(name) })
    beat += durs[index]
  })
  ;['C3', 'G3', 'C3', 'G3', 'C3', 'G3', 'C3'].forEach((name, bar) => {
    notes.push(bass(name, bar * 4, 3.5, 5))
  })
  return notes
}

function tigersDrafts(): NoteDraft[] {
  const line = [
    'C4', 'D4', 'E4', 'C4',
    'C4', 'D4', 'E4', 'C4',
    'E4', 'F4', 'G4',
    'E4', 'F4', 'G4',
    'G4', 'A4', 'G4', 'F4', 'E4', 'C4',
    'G4', 'A4', 'G4', 'F4', 'E4', 'C4',
    'C4', 'G3', 'C4',
    'C4', 'G3', 'C4',
  ]
  const notes: NoteDraft[] = []
  let beat = 0
  const durs = [
    1, 1, 1, 1,
    1, 1, 1, 1,
    1, 1, 2,
    1, 1, 2,
    0.5, 0.5, 0.5, 0.5, 1, 1,
    0.5, 0.5, 0.5, 0.5, 1, 1,
    1, 1, 2,
    1, 1, 2,
  ]
  line.forEach((name, index) => {
    const hand = name === 'G3' ? 'L' : 'R'
    notes.push({
      n: name,
      b: beat,
      d: durs[index] * 0.9,
      h: hand,
      f: hand === 'L' ? 1 : rhFinger(name),
    })
    beat += durs[index]
  })
  return notes
}

function farewellDrafts(): NoteDraft[] {
  // 送别, 1 = C. Public-domain melody.
  const phrases: { n: string; d: number }[] = [
    { n: 'G4', d: 1 }, { n: 'E4', d: 0.5 }, { n: 'G4', d: 0.5 }, { n: 'C5', d: 1 }, { n: 'A4', d: 1 },
    { n: 'G4', d: 1 }, { n: 'C5', d: 1 }, { n: 'E4', d: 1 }, { n: 'D4', d: 1 },
    { n: 'G4', d: 1 }, { n: 'E4', d: 0.5 }, { n: 'G4', d: 0.5 }, { n: 'D4', d: 1 }, { n: 'C4', d: 1 },
    { n: 'A4', d: 1 }, { n: 'C5', d: 1 }, { n: 'G4', d: 2 },
    { n: 'G4', d: 1 }, { n: 'E4', d: 0.5 }, { n: 'G4', d: 0.5 }, { n: 'D4', d: 1 }, { n: 'C4', d: 1 },
    { n: 'A4', d: 1 }, { n: 'C5', d: 1 }, { n: 'G4', d: 2 },
    { n: 'C5', d: 1 }, { n: 'C5', d: 1 }, { n: 'D5', d: 1 }, { n: 'E5', d: 1 },
    { n: 'D5', d: 1 }, { n: 'C5', d: 1 }, { n: 'A4', d: 1 }, { n: 'G4', d: 1 },
    { n: 'C5', d: 1 }, { n: 'C5', d: 1 }, { n: 'A4', d: 1 }, { n: 'G4', d: 1 },
    { n: 'E4', d: 1 }, { n: 'D4', d: 1 }, { n: 'C4', d: 2 },
  ]
  const notes: NoteDraft[] = []
  let beat = 0
  for (const phrase of phrases) {
    notes.push({ n: phrase.n, b: beat, d: phrase.d * 0.92, h: 'R', f: rhFinger(phrase.n) })
    beat += phrase.d
  }
  const bars = Math.ceil(beat / 4)
  for (let bar = 0; bar < bars; bar += 1) {
    const root = bar % 2 === 0 ? 'C3' : 'G3'
    notes.push(bass(root, bar * 4, 3.5, 5))
  }
  return notes
}

function eliseDrafts(): NoteDraft[] {
  const line: { n: string; d: number }[] = [
    { n: 'E5', d: 0.5 }, { n: 'D#5', d: 0.5 }, { n: 'E5', d: 0.5 }, { n: 'D#5', d: 0.5 },
    { n: 'E5', d: 0.5 }, { n: 'B4', d: 0.5 }, { n: 'D5', d: 0.5 }, { n: 'C5', d: 0.5 },
    { n: 'A4', d: 1.5 },
    { n: 'C4', d: 0.5 }, { n: 'E4', d: 0.5 }, { n: 'A4', d: 0.5 },
    { n: 'B4', d: 1.5 },
    { n: 'E4', d: 0.5 }, { n: 'G#4', d: 0.5 }, { n: 'B4', d: 0.5 },
    { n: 'C5', d: 1.5 },
    { n: 'E4', d: 0.5 },
    { n: 'E5', d: 0.5 }, { n: 'D#5', d: 0.5 }, { n: 'E5', d: 0.5 }, { n: 'D#5', d: 0.5 },
    { n: 'E5', d: 0.5 }, { n: 'B4', d: 0.5 }, { n: 'D5', d: 0.5 }, { n: 'C5', d: 0.5 },
    { n: 'A4', d: 2 },
  ]
  const notes: NoteDraft[] = []
  let beat = 0
  for (const item of line) {
    notes.push({ n: item.n, b: beat, d: item.d * 0.9, h: 'R', f: item.n.startsWith('E5') || item.n.startsWith('D#5') ? 5 : rhFinger(item.n.replace('#', '')) })
    beat += item.d
  }
  notes.push(bass('A2', 0, 3.5, 5))
  notes.push(bass('E3', 4, 3.5, 1))
  notes.push(bass('A2', 8, 3.5, 5))
  notes.push(bass('E3', 12, 3.2, 1))
  return notes
}

function canonDrafts(): NoteDraft[] {
  // Simplified Canon in C: left-hand roots, right-hand stepwise line.
  const lh = ['C3', 'G2', 'A2', 'E3', 'F2', 'C3', 'F2', 'G2']
  const rh = [
    ['E4', 'G4'],
    ['D4', 'G4'],
    ['C4', 'E4'],
    ['B3', 'E4'],
    ['A3', 'C4'],
    ['G3', 'C4'],
    ['A3', 'C4'],
    ['B3', 'D4'],
  ]
  const notes: NoteDraft[] = []
  lh.forEach((name, bar) => {
    notes.push({ n: name, b: bar * 4, d: 3.6, h: 'L', f: 5 })
    rh[bar].forEach((pitch, index) => {
      notes.push({ n: pitch, b: bar * 4 + index * 2, d: 1.8, h: 'R', f: rhFinger(pitch) })
    })
  })
  return notes
}

export const SONGS: Song[] = [
  buildSong('song-twinkle', '小星星', '一闪一闪亮晶晶 · 双手简易版', 96, twinkleDrafts()),
  buildSong('song-ode', '欢乐颂', '贝多芬 · 右手主旋律加左手根音', 100, odeDrafts()),
  buildSong('song-mary', '玛丽有只小羊羔', '平稳的级进旋律', 100, maryDrafts()),
  buildSong('song-tigers', '两只老虎', '法国童谣 · 注意中间的八分音符', 108, tigersDrafts()),
  buildSong('song-farewell', '送别', '长亭外，古道边', 80, farewellDrafts()),
  buildSong('song-elise', '致爱丽丝（简化入门版）', '贝多芬 · 只取最熟悉的开头', 84, eliseDrafts(), 'song', 3),
  buildSong('song-canon', '卡农（简化入门版）', '帕赫贝尔 · C 大调简易分解', 72, canonDrafts()),
]

export function findSong(id: string): Song | undefined {
  return SONGS.find((song) => song.id === id)
}
