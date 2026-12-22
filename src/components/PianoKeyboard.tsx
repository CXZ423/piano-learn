import { useMemo, useRef } from 'react'
import type { LabelMode } from '../types'
import { countWhiteKeys, isBlackKey, labelFor, whiteKeyIndex } from '../theory/notes'
import { pressVirtual, releaseVirtual } from '../hooks/useNoteBus'

interface PianoKeyboardProps {
  low: number
  high: number
  pressed: ReadonlySet<number>
  expected: ReadonlySet<number>
  wrongMidi: number | null
  labelMode: LabelMode
  expectedHands?: ReadonlyMap<number, 'L' | 'R'>
}

export function PianoKeyboard({
  low,
  high,
  pressed,
  expected,
  wrongMidi,
  labelMode,
  expectedHands,
}: PianoKeyboardProps) {
  const active = useRef(new Map<number, number>())
  const whiteCount = useMemo(() => countWhiteKeys(low, high), [low, high])
  const keys = useMemo(() => {
    const list: number[] = []
    for (let midi = low; midi <= high; midi += 1) list.push(midi)
    return list
  }, [low, high])

  const whiteWidth = 100 / Math.max(1, whiteCount)
  const compact = whiteCount > 28

  function down(midi: number, pointerId: number) {
    active.current.set(pointerId, midi)
    pressVirtual(midi, '触控琴键')
  }

  function up(pointerId: number) {
    const midi = active.current.get(pointerId)
    if (midi === undefined) return
    active.current.delete(pointerId)
    releaseVirtual(midi, '触控琴键')
  }

  return (
    <div className="keyboard" role="group" aria-label="虚拟钢琴键盘">
      {keys.filter((midi) => !isBlackKey(midi)).map((midi) => {
        const index = whiteKeyIndex(midi) - whiteKeyIndex(low)
        return (
          <button
            key={midi}
            type="button"
            className={keyClass(midi, false, pressed, expected, wrongMidi, expectedHands)}
            style={{ left: `${index * whiteWidth}%`, width: `${whiteWidth}%` }}
            onPointerDown={(event) => {
              event.preventDefault()
              event.currentTarget.setPointerCapture(event.pointerId)
              down(midi, event.pointerId)
            }}
            onPointerUp={(event) => up(event.pointerId)}
            onPointerCancel={(event) => up(event.pointerId)}
          >
            <span>{whiteLabel(midi, labelMode, compact)}</span>
          </button>
        )
      })}
      {keys.filter((midi) => isBlackKey(midi)).map((midi) => {
        const leftWhite = whiteKeyIndex(midi) - whiteKeyIndex(low)
        const width = whiteWidth * 0.62
        const left = leftWhite * whiteWidth - width / 2
        return (
          <button
            key={midi}
            type="button"
            className={keyClass(midi, true, pressed, expected, wrongMidi, expectedHands)}
            style={{ left: `${left}%`, width: `${width}%` }}
            onPointerDown={(event) => {
              event.preventDefault()
              event.stopPropagation()
              event.currentTarget.setPointerCapture(event.pointerId)
              down(midi, event.pointerId)
            }}
            onPointerUp={(event) => up(event.pointerId)}
            onPointerCancel={(event) => up(event.pointerId)}
          >
            <span>{compact ? '' : labelFor(midi, labelMode)}</span>
          </button>
        )
      })}
    </div>
  )
}

function whiteLabel(midi: number, labelMode: LabelMode, compact: boolean): string {
  if (labelMode === 'off') return ''
  if (compact && midi % 12 !== 0) return ''
  return labelFor(midi, labelMode)
}

function keyClass(
  midi: number,
  black: boolean,
  pressed: ReadonlySet<number>,
  expected: ReadonlySet<number>,
  wrongMidi: number | null,
  expectedHands?: ReadonlyMap<number, 'L' | 'R'>,
): string {
  const parts = ['key', black ? 'black' : 'white']
  if (pressed.has(midi)) parts.push('pressed')
  if (expected.has(midi)) {
    parts.push('expected')
    const hand = expectedHands?.get(midi)
    if (hand === 'L') parts.push('expected-left')
    if (hand === 'R') parts.push('expected-right')
  }
  if (wrongMidi === midi) parts.push('wrong')
  return parts.join(' ')
}
