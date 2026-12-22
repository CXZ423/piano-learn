import { useEffect, useRef } from 'react'
import type { LabelMode, SongNote } from '../types'
import type { NoteJudgement } from '../engine/playAlong'
import { countWhiteKeys, isBlackKey, labelFor, whiteKeyIndex } from '../theory/notes'

interface WaterfallProps {
  notes: SongNote[]
  time: number
  low: number
  high: number
  labelMode: LabelMode
  showFinger: boolean
  judgements: Record<string, NoteJudgement | 'waitHit'>
  handMode: 'both' | 'L' | 'R'
}

const PX_PER_SEC = 140

export function Waterfall({
  notes,
  time,
  low,
  high,
  labelMode,
  showFinger,
  judgements,
  handMode,
}: WaterfallProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const propsRef = useRef({ notes, time, low, high, labelMode, showFinger, judgements, handMode })
  propsRef.current = { notes, time, low, high, labelMode, showFinger, judgements, handMode }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0
    const draw = () => {
      paint(canvas, propsRef.current)
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [])

  return <canvas ref={canvasRef} className="waterfall" aria-label="瀑布流音符" />
}

function paint(
  canvas: HTMLCanvasElement,
  props: {
    notes: SongNote[]
    time: number
    low: number
    high: number
    labelMode: LabelMode
    showFinger: boolean
    judgements: Record<string, NoteJudgement | 'waitHit'>
    handMode: 'both' | 'L' | 'R'
  },
): void {
  const parent = canvas.parentElement
  const width = parent?.clientWidth ?? 800
  const height = parent?.clientHeight ?? 360
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
    canvas.width = Math.floor(width * dpr)
    canvas.height = Math.floor(height * dpr)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)

  const gradient = ctx.createLinearGradient(0, 0, 0, height)
  gradient.addColorStop(0, '#fbf6ee')
  gradient.addColorStop(1, '#f3e6d4')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  const whiteCount = Math.max(1, countWhiteKeys(props.low, props.high))
  const whiteW = width / whiteCount
  const hitY = height - 10

  ctx.strokeStyle = 'rgba(120, 84, 52, 0.08)'
  ctx.lineWidth = 1
  for (let i = 0; i <= whiteCount; i += 1) {
    const x = i * whiteW
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, height)
    ctx.stroke()
  }

  ctx.fillStyle = 'rgba(196, 120, 74, 0.9)'
  ctx.fillRect(0, hitY, width, 3)

  for (const note of props.notes) {
    if (note.midi < props.low || note.midi > props.high) continue
    const dim = props.handMode !== 'both' && note.hand !== props.handMode
    const x = noteX(note.midi, props.low, whiteW)
    const w = isBlackKey(note.midi) ? whiteW * 0.62 : whiteW * 0.86
    const bottom = hitY - (note.start - props.time) * PX_PER_SEC
    const h = Math.max(16, note.duration * PX_PER_SEC - 4)
    const top = bottom - h
    if (bottom < -20 || top > height + 20) continue

    const state = props.judgements[note.id]
    ctx.globalAlpha = dim ? 0.28 : 1
    ctx.fillStyle = colorFor(note.hand, state)
    roundRect(ctx, x, top, w, h, 7)
    ctx.fill()

    if (!dim && h > 18 && w > 16) {
      ctx.fillStyle = '#fffaf4'
      ctx.font = `600 ${Math.min(13, w * 0.42)}px "PingFang SC", sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const label = labelFor(note.midi, props.labelMode === 'off' ? 'name' : props.labelMode)
      const finger = props.showFinger && note.finger ? ` ${note.finger}` : ''
      if (label || finger) ctx.fillText(`${label}${finger}`.trim(), x + w / 2, top + h / 2)
    }
    ctx.globalAlpha = 1
  }
}

function noteX(midi: number, low: number, whiteW: number): number {
  if (!isBlackKey(midi)) {
    const index = whiteKeyIndex(midi) - whiteKeyIndex(low)
    return index * whiteW + whiteW * 0.07
  }
  const leftWhite = whiteKeyIndex(midi) - whiteKeyIndex(low)
  const w = whiteW * 0.62
  return leftWhite * whiteW - w / 2
}

function colorFor(hand: 'L' | 'R', state?: NoteJudgement | 'waitHit'): string {
  if (state === 'waitHit' || state === 'onTime') return hand === 'L' ? '#d4893a' : '#2f9e6b'
  if (state === 'early' || state === 'late') return '#c4a15a'
  if (state === 'miss') return '#c97b7b'
  return hand === 'L' ? '#e08a3c' : '#3b82c4'
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}
