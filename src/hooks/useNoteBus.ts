import { useEffect } from 'react'
import { noteOff, noteOn, unlockAudio } from '../audio/piano'
import { midiHub } from '../midi/webMidi'

/** Plays the built-in piano and forwards every note to the page. */
export function useNoteBus(
  onNote: (type: 'on' | 'off', midi: number) => void,
): void {
  useEffect(() => {
    return midiHub.onNote((event) => {
      if (event.type === 'on') noteOn(event.midi)
      else noteOff(event.midi)
      onNote(event.type, event.midi)
    })
  }, [onNote])
}

export function pressVirtual(midi: number, source: string): void {
  void unlockAudio()
  midiHub.emitLocal('on', midi, source)
}

export function releaseVirtual(midi: number, source: string): void {
  midiHub.emitLocal('off', midi, source)
}
