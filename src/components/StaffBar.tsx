import { useEffect, useRef } from 'react'
import { Formatter, Renderer, Stave, StaveNote } from 'vexflow'
import type { SongNote } from '../types'
import { vexKey } from '../theory/notes'

interface StaffBarProps {
  notes: SongNote[]
  time: number
  expectedIds: ReadonlySet<string>
}

export function StaffBar({ notes, time, expectedIds }: StaffBarProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const expectedKey = [...expectedIds].sort().join(',')
  const timeBucket = Math.floor(time * 4)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    host.innerHTML = ''
    const width = Math.max(320, host.clientWidth)
    const height = 168
    const renderer = new Renderer(host, Renderer.Backends.SVG)
    renderer.resize(width, height)
    const context = renderer.getContext()
    context.setFont('PingFang SC', 10)

    const treble = new Stave(8, 0, width - 16)
    treble.addClef('treble')
    treble.setContext(context).draw()
    const bass = new Stave(8, 78, width - 16)
    bass.addClef('bass')
    bass.setContext(context).draw()

    const windowNotes = notes
      .filter((note) => note.start >= time - 0.4 && note.start <= time + 4.5)
      .slice(0, 8)

    drawHand(context, treble, windowNotes.filter((note) => note.hand === 'R'), 'treble', expectedIds)
    drawHand(context, bass, windowNotes.filter((note) => note.hand === 'L'), 'bass', expectedIds)
  }, [notes, timeBucket, expectedKey])

  return <div ref={hostRef} className="staff-bar" aria-label="五线谱提示" />
}

function drawHand(
  context: ReturnType<Renderer['getContext']>,
  stave: Stave,
  notes: SongNote[],
  clef: 'treble' | 'bass',
  expectedIds: ReadonlySet<string>,
): void {
  if (notes.length === 0) return
  const staveNotes = notes.map((note) => {
    const staveNote = new StaveNote({
      keys: [vexKey(note.midi)],
      duration: 'q',
      clef,
    })
    const active = expectedIds.has(note.id)
    staveNote.setStyle({
      fillStyle: active ? (note.hand === 'L' ? '#c46b22' : '#1f6fad') : '#5c4a3a',
      strokeStyle: active ? (note.hand === 'L' ? '#c46b22' : '#1f6fad') : '#5c4a3a',
    })
    return staveNote
  })
  try {
    Formatter.FormatAndDraw(context, stave, staveNotes)
  } catch {
    // A hint staff should never break the practice page.
  }
}
