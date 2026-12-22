import { useCallback, useState } from 'react'

export function usePressedNotes(): {
  pressed: Set<number>
  track: (type: 'on' | 'off', midi: number) => void
} {
  const [pressed, setPressed] = useState<Set<number>>(new Set())
  const track = useCallback((type: 'on' | 'off', midi: number) => {
    setPressed((prev) => {
      const next = new Set(prev)
      if (type === 'on') next.add(midi)
      else next.delete(midi)
      return next
    })
  }, [])
  return { pressed, track }
}
