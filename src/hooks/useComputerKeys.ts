import { useEffect, useRef } from 'react'
import { computerKeyToMidi } from '../midi/keyboardMap'
import { pressVirtual, releaseVirtual } from './useNoteBus'

export function useComputerKeys(enabled: boolean): void {
  const octave = useRef(0)
  const held = useRef(new Map<string, number>())

  useEffect(() => {
    if (!enabled) return
    const down = (event: KeyboardEvent) => {
      if (event.repeat) return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
      if (event.key === 'z' || event.key === 'Z') {
        octave.current = Math.max(-2, octave.current - 1)
        return
      }
      if (event.key === 'x' || event.key === 'X') {
        octave.current = Math.min(2, octave.current + 1)
        return
      }
      const midi = computerKeyToMidi(event.key, octave.current)
      if (midi === null) return
      event.preventDefault()
      held.current.set(event.key.toLowerCase(), midi)
      pressVirtual(midi, '电脑键盘')
    }
    const up = (event: KeyboardEvent) => {
      const midi = held.current.get(event.key.toLowerCase())
      if (midi === undefined) return
      held.current.delete(event.key.toLowerCase())
      releaseVirtual(midi, '电脑键盘')
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [enabled])
}
