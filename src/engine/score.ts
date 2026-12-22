export interface PlayStats {
  correct: number
  missed: number
  wrong: number
  early: number
  late: number
  onTime: number
  expected: number
}

export function emptyStats(expected = 0): PlayStats {
  return { correct: 0, missed: 0, wrong: 0, early: 0, late: 0, onTime: 0, expected }
}

/** Accuracy uses expected notes as the base, and extra wrong presses reduce it. */
export function accuracyOf(stats: PlayStats): number {
  const denom = stats.expected + stats.wrong
  if (denom <= 0) return 1
  return Math.max(0, Math.min(1, stats.correct / denom))
}

export function starsOf(accuracy: number): number {
  if (accuracy >= 0.9) return 3
  if (accuracy >= 0.7) return 2
  if (accuracy >= 0.4) return 1
  return 0
}

export function waitAccuracy(hits: number, wrong: number): number {
  const denom = hits + wrong
  if (denom <= 0) return 1
  return hits / denom
}
