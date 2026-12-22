import type { LabelMode } from '../types'

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
const SOLFEGE = ['Do', '升Do', 'Re', '升Re', 'Mi', 'Fa', '升Fa', 'Sol', '升Sol', 'La', '升La', 'Si'] as const
const NUMBERS = ['1', '#1', '2', '#2', '3', '4', '#4', '5', '#5', '6', '#6', '7'] as const

export const MIDI_MIN = 21
export const MIDI_MAX = 108

export function isBlackKey(midi: number): boolean {
  const pc = ((midi % 12) + 12) % 12
  return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10
}

export function noteName(midi: number): string {
  const pc = ((midi % 12) + 12) % 12
  const octave = Math.floor(midi / 12) - 1
  return `${NAMES[pc]}${octave}`
}

export function solfegeName(midi: number): string {
  const pc = ((midi % 12) + 12) % 12
  return SOLFEGE[pc]
}

export function numberName(midi: number): string {
  const pc = ((midi % 12) + 12) % 12
  return NUMBERS[pc]
}

export function labelFor(midi: number, mode: LabelMode): string {
  if (mode === 'off') return ''
  if (mode === 'name') return noteName(midi)
  if (mode === 'number') return numberName(midi)
  return solfegeName(midi)
}

export function parseNoteName(name: string): number {
  const match = /^([A-Ga-g])([#b]?)(-?\d+)$/.exec(name.trim())
  if (!match) throw new Error(`无法识别音名：${name}`)
  const letter = match[1].toUpperCase()
  const accidental = match[2]
  const octave = Number(match[3])
  const base: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  let pc = base[letter]
  if (accidental === '#') pc += 1
  if (accidental === 'b') pc -= 1
  return (octave + 1) * 12 + pc
}

export function vexKey(midi: number): string {
  const pc = ((midi % 12) + 12) % 12
  const octave = Math.floor(midi / 12) - 1
  const letter = NAMES[pc].replace('#', '#')
  return `${letter.toLowerCase()}/${octave}`
}

export function handLabel(hand: 'L' | 'R'): string {
  return hand === 'L' ? '左手' : '右手'
}

export function fingerLabel(finger?: number): string {
  if (!finger) return ''
  return `${finger}指`
}

/** White-key index from A0, used to lay out the keyboard. */
export function whiteKeyIndex(midi: number): number {
  let count = 0
  for (let n = MIDI_MIN; n < midi; n += 1) {
    if (!isBlackKey(n)) count += 1
  }
  return count
}

export function countWhiteKeys(from: number, to: number): number {
  let count = 0
  for (let n = from; n <= to; n += 1) {
    if (!isBlackKey(n)) count += 1
  }
  return count
}

export function clampMidi(midi: number): number {
  return Math.min(MIDI_MAX, Math.max(MIDI_MIN, midi))
}

export function expandToWhiteKeys(low: number, high: number): { low: number; high: number } {
  let a = clampMidi(low)
  let b = clampMidi(high)
  while (a > MIDI_MIN && isBlackKey(a)) a -= 1
  while (b < MIDI_MAX && isBlackKey(b)) b += 1
  return { low: a, high: b }
}
