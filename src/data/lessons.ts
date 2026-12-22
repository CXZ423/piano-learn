import type { Lesson, Song } from '../types'
import { buildSong, type NoteDraft } from './buildSong'

function taps(id: string, title: string, names: string[], hand: 'L' | 'R', finger: number[]): Song {
  const drafts: NoteDraft[] = names.map((name, index) => ({
    n: name,
    b: index,
    d: 0.9,
    h: hand,
    f: finger[index] ?? finger[finger.length - 1],
  }))
  return buildSong(id, title, '跟着高亮琴键，弹对再继续', 72, drafts, 'lesson')
}

function chordSteps(id: string, title: string, chords: { notes: string[]; hand: 'L' | 'R'; fingers: number[] }[]): Song {
  const drafts: NoteDraft[] = []
  chords.forEach((chord, index) => {
    chord.notes.forEach((name, noteIndex) => {
      drafts.push({
        n: name,
        b: index * 2,
        d: 1.6,
        h: chord.hand,
        f: chord.fingers[noteIndex],
      })
    })
  })
  return buildSong(id, title, '同时按下的音要一起完成', 72, drafts, 'lesson')
}

export const LESSONS: Lesson[] = [
  {
    id: 'lesson-1',
    order: 1,
    title: '认识中央 C',
    summary: '找到琴键正中间的 C4，认识左右相邻的白键。',
    exercises: [
      taps('lesson-1-c', '只弹中央 C', ['C4', 'C4', 'C4', 'C4'], 'R', [1, 1, 1, 1]),
      taps('lesson-1-cde', '中央 C 旁边的白键', ['C4', 'D4', 'E4', 'D4', 'C4'], 'R', [1, 2, 3, 2, 1]),
      taps('lesson-1-find', '上下找一找', ['C4', 'G4', 'C4', 'E4', 'C4'], 'R', [1, 5, 1, 3, 1]),
    ],
  },
  {
    id: 'lesson-2',
    order: 2,
    title: '右手五指基础',
    summary: '右手 1 指放在 C4，依次弹 C D E F G，再走一句小旋律。',
    exercises: [
      taps('lesson-2-up', '上行 C 到 G', ['C4', 'D4', 'E4', 'F4', 'G4'], 'R', [1, 2, 3, 4, 5]),
      taps('lesson-2-down', '下行 G 到 C', ['G4', 'F4', 'E4', 'D4', 'C4'], 'R', [5, 4, 3, 2, 1]),
      taps('lesson-2-phrase', '小乐句', ['C4', 'E4', 'G4', 'E4', 'C4', 'D4', 'E4', 'C4'], 'R', [1, 3, 5, 3, 1, 2, 3, 1]),
    ],
  },
  {
    id: 'lesson-3',
    order: 3,
    title: '左手基础伴奏',
    summary: '左手在 C3 到 G3 活动，再试简单的三度和五度。',
    exercises: [
      taps('lesson-3-scale', '左手 C3 到 G3', ['C3', 'D3', 'E3', 'F3', 'G3'], 'L', [5, 4, 3, 2, 1]),
      chordSteps('lesson-3-third', '左手三度', [
        { notes: ['C3', 'E3'], hand: 'L', fingers: [5, 3] },
        { notes: ['D3', 'F3'], hand: 'L', fingers: [4, 2] },
        { notes: ['E3', 'G3'], hand: 'L', fingers: [3, 1] },
      ]),
      chordSteps('lesson-3-fifth', '左手五度', [
        { notes: ['C3', 'G3'], hand: 'L', fingers: [5, 1] },
        { notes: ['F3', 'C4'], hand: 'L', fingers: [5, 1] },
        { notes: ['C3', 'G3'], hand: 'L', fingers: [5, 1] },
      ]),
    ],
  },
  {
    id: 'lesson-4',
    order: 4,
    title: '双手交替与配合',
    summary: '先左右手轮流，再尝试左手长音配右手旋律。',
    exercises: [
      taps('lesson-4-alt', '左右手交替', ['C4', 'C3', 'D4', 'D3', 'E4', 'E3', 'C4', 'C3'], 'R', [1, 1, 2, 2, 3, 3, 1, 1]),
      buildSong(
        'lesson-4-together',
        '左手长音，右手旋律',
        '左手按住的同时，右手把旋律弹完',
        72,
        [
          { n: 'C3', b: 0, d: 3.6, h: 'L', f: 5 },
          { n: 'C4', b: 0, d: 0.9, h: 'R', f: 1 },
          { n: 'D4', b: 1, d: 0.9, h: 'R', f: 2 },
          { n: 'E4', b: 2, d: 0.9, h: 'R', f: 3 },
          { n: 'G3', b: 4, d: 3.6, h: 'L', f: 1 },
          { n: 'E4', b: 4, d: 0.9, h: 'R', f: 3 },
          { n: 'D4', b: 5, d: 0.9, h: 'R', f: 2 },
          { n: 'C4', b: 6, d: 1.6, h: 'R', f: 1 },
        ],
        'lesson',
      ),
    ],
  },
]

// Fix lesson 4 alternating hands: the helper marks every note as the same hand.
// Rebuild that exercise with explicit hands.
LESSONS[3].exercises[0] = buildSong(
  'lesson-4-alt',
  '左右手交替',
  '右手、左手轮流，每次只弹一个音',
  72,
  [
    { n: 'C4', b: 0, d: 0.9, h: 'R', f: 1 },
    { n: 'C3', b: 1, d: 0.9, h: 'L', f: 1 },
    { n: 'D4', b: 2, d: 0.9, h: 'R', f: 2 },
    { n: 'D3', b: 3, d: 0.9, h: 'L', f: 2 },
    { n: 'E4', b: 4, d: 0.9, h: 'R', f: 3 },
    { n: 'E3', b: 5, d: 0.9, h: 'L', f: 3 },
    { n: 'C4', b: 6, d: 0.9, h: 'R', f: 1 },
    { n: 'C3', b: 7, d: 0.9, h: 'L', f: 1 },
  ],
  'lesson',
)

export function allExercises(): Song[] {
  return LESSONS.flatMap((lesson) => lesson.exercises)
}

export function findExercise(id: string): Song | undefined {
  return allExercises().find((song) => song.id === id)
}
