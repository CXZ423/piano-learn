/** Computer keyboard → MIDI note, starting at C4. Octave shifts with Z / X. */
export const COMPUTER_KEY_OFFSETS: Record<string, number> = {
  a: 0,
  w: 1,
  s: 2,
  e: 3,
  d: 4,
  f: 5,
  t: 6,
  g: 7,
  y: 8,
  h: 9,
  u: 10,
  j: 11,
  k: 12,
  o: 13,
  l: 14,
  p: 15,
  ';': 16,
  "'": 17,
}

export function computerKeyToMidi(key: string, octaveShift: number): number | null {
  const offset = COMPUTER_KEY_OFFSETS[key.toLowerCase()]
  if (offset === undefined) return null
  const midi = 60 + octaveShift * 12 + offset
  if (midi < 21 || midi > 108) return null
  return midi
}
