import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { clickMetronome, setPianoVolume, setWebSound, unlockAudio } from '../audio/piano'
import { PianoKeyboard } from '../components/PianoKeyboard'
import { StaffBar } from '../components/StaffBar'
import { Waterfall } from '../components/Waterfall'
import { findPracticeItem } from '../data/catalog'
import { measureBounds, measureCount } from '../engine/abLoop'
import { PracticeEngine, type PracticeSnapshot } from '../engine/practiceEngine'
import { useComputerKeys } from '../hooks/useComputerKeys'
import { useNoteBus } from '../hooks/useNoteBus'
import { usePressedNotes } from '../hooks/usePressedNotes'
import { recordPractice } from '../storage/progress'
import { expandToWhiteKeys, MIDI_MAX, MIDI_MIN } from '../theory/notes'
import type { HandMode, LabelMode, PracticeMode, SavedState, UserPrefs } from '../types'

interface PracticePageProps {
  id: string
  prefs: UserPrefs
  onPrefs: (prefs: UserPrefs) => void
  onSaved: (saved: SavedState) => void
  onNavigate: (route: string) => void
}

const SPEEDS = [0.5, 0.75, 1, 1.25]

export function PracticePage({ id, prefs, onPrefs, onSaved, onNavigate }: PracticePageProps) {
  const song = useMemo(() => findPracticeItem(id), [id])
  const engineRef = useRef<PracticeEngine | null>(null)
  const [snap, setSnap] = useState<PracticeSnapshot | null>(null)
  const [mode, setMode] = useState<PracticeMode>(prefs.practiceMode)
  const [handMode, setHandMode] = useState<HandMode>('both')
  const [speed, setSpeed] = useState(prefs.speed)
  const [loopA, setLoopA] = useState<number | null>(null)
  const [loopB, setLoopB] = useState<number | null>(null)
  const [measureA, setMeasureA] = useState(0)
  const [measureB, setMeasureB] = useState(0)
  const recorded = useRef(false)
  const lastBeat = useRef(-1)
  const { pressed, track } = usePressedNotes()
  useComputerKeys(true)

  useEffect(() => {
    if (!song) return
    const engine = new PracticeEngine(song, {
      mode,
      handMode,
      speed,
      loopA,
      loopB,
    })
    engineRef.current = engine
    recorded.current = false
    setSnap(engine.snapshot())
  }, [song, mode, handMode, speed, loopA, loopB])

  useEffect(() => {
    let frame = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const engine = engineRef.current
      if (engine) {
        const next = engine.tick(dt)
        setSnap(next)
        if (prefs.metronome && next.running && next.countdown === null && song) {
          const beat = Math.floor(next.time / (60 / song.bpm))
          if (beat !== lastBeat.current) {
            lastBeat.current = beat
            clickMetronome(beat % song.beatsPerBar === 0)
          }
        }
        if (next.countdown !== null && song) {
          const beat = next.countdown
          if (beat !== lastBeat.current) {
            lastBeat.current = beat
            clickMetronome(beat === 1)
          }
        }
        if (next.finished && next.result && !recorded.current && song) {
          recorded.current = true
          onSaved(recordPractice(song.id, song.title, next.result.accuracy, next.result.stars))
        }
      }
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [prefs.metronome, song, onSaved])

  const onNote = useCallback((type: 'on' | 'off', midi: number) => {
    track(type, midi)
    if (type === 'on') engineRef.current?.noteOn(midi)
    else engineRef.current?.noteOff(midi)
  }, [track])
  useNoteBus(onNote)

  const range = useMemo(() => {
    if (!song || prefs.keyboardView === 'full') return { low: MIDI_MIN, high: MIDI_MAX }
    const midis = song.notes.map((note) => note.midi)
    const low = Math.min(...midis) - 2
    const high = Math.max(...midis) + 2
    const expanded = expandToWhiteKeys(low, high)
    // Keep a comfortable span, roughly two to four octaves, without forcing all 88 keys.
    if (expanded.high - expanded.low < 24) {
      return expandToWhiteKeys(expanded.low - 5, expanded.high + 5)
    }
    return expanded
  }, [song, prefs.keyboardView])

  if (!song) {
    return (
      <div className="page">
        <p>找不到这首练习。</p>
        <button type="button" className="primary" onClick={() => onNavigate('#/')}>回到首页</button>
      </div>
    )
  }

  const expected = new Set((snap?.expected ?? []).map((note) => note.midi))
  const expectedHands = new Map((snap?.expected ?? []).map((note) => [note.midi, note.hand]))
  const expectedKey = (snap?.expected ?? []).map((note) => note.id).join(',')
  const expectedIds = useMemo(() => new Set(expectedKey ? expectedKey.split(',') : []), [expectedKey])
  const duration = engineRef.current?.duration() ?? 1
  const bars = measureCount(duration, song.bpm, song.beatsPerBar)

  function updatePrefs(patch: Partial<UserPrefs>) {
    const next = { ...prefs, ...patch }
    onPrefs(next)
    if (patch.webSound !== undefined) setWebSound(next.webSound)
    if (patch.volume !== undefined) setPianoVolume(next.volume)
  }

  return (
    <div className="practice-page" data-testid="practice-page">
      <div className="practice-controls">
        <button type="button" className="ghost" onClick={() => onNavigate(song.source === 'lesson' ? '#/course' : '#/songs')}>返回</button>
        <strong className="practice-title">{song.title}</strong>
        <div className="seg">
          <button type="button" className={mode === 'wait' ? 'on' : ''} onClick={() => setMode('wait')}>等待模式</button>
          <button type="button" className={mode === 'play' ? 'on' : ''} onClick={() => setMode('play')}>跟弹模式</button>
        </div>
        <div className="seg">
          <button type="button" className={handMode === 'R' ? 'on' : ''} onClick={() => setHandMode('R')}>右手</button>
          <button type="button" className={handMode === 'L' ? 'on' : ''} onClick={() => setHandMode('L')}>左手</button>
          <button type="button" className={handMode === 'both' ? 'on' : ''} onClick={() => setHandMode('both')}>双手</button>
        </div>
        {mode === 'play' && (
          <div className="seg">
            {SPEEDS.map((item) => (
              <button
                key={item}
                type="button"
                className={speed === item ? 'on' : ''}
                onClick={() => {
                  setSpeed(item)
                  updatePrefs({ speed: item })
                }}
              >
                {item.toFixed(2).replace(/0$/, '')}x
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          className="primary"
          data-testid="practice-start"
          onClick={() => {
            void unlockAudio()
            engineRef.current?.start()
          }}
        >
          {snap?.running ? '练习中' : '开始'}
        </button>
        <button type="button" className="ghost" onClick={() => engineRef.current?.restart()}>重来</button>
      </div>

      <div className="practice-tools">
        <label>
          标注
          <select
            value={prefs.labelMode}
            onChange={(event) => updatePrefs({ labelMode: event.target.value as LabelMode })}
          >
            <option value="name">音名 C4</option>
            <option value="number">简谱 1 2 3</option>
            <option value="solfege">唱名 Do Re Mi</option>
            <option value="off">关闭</option>
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={prefs.showStaff}
            data-testid="staff-toggle"
            onChange={(event) => updatePrefs({ showStaff: event.target.checked })}
          />
          五线谱
        </label>
        <label>
          <input
            type="checkbox"
            checked={prefs.metronome}
            onChange={(event) => updatePrefs({ metronome: event.target.checked })}
          />
          节拍器
        </label>
        <label>
          <input
            type="checkbox"
            checked={prefs.webSound}
            onChange={(event) => updatePrefs({ webSound: event.target.checked })}
          />
          网页发声
        </label>
        <button
          type="button"
          className="ghost"
          onClick={() => updatePrefs({ keyboardView: prefs.keyboardView === 'full' ? 'focus' : 'full' })}
        >
          {prefs.keyboardView === 'full' ? '聚焦当前音域' : '显示 88 键'}
        </button>
        <button type="button" className="ghost" onClick={() => setLoopA(snap?.time ?? 0)}>设 A 点</button>
        <button type="button" className="ghost" onClick={() => setLoopB(snap?.time ?? 0)}>设 B 点</button>
        <button type="button" className="ghost" onClick={() => { setLoopA(null); setLoopB(null) }}>清除循环</button>
        <label>
          小节
          <select value={measureA} onChange={(event) => setMeasureA(Number(event.target.value))}>
            {Array.from({ length: bars }, (_, index) => (
              <option key={index} value={index}>{index + 1}</option>
            ))}
          </select>
          –
          <select value={measureB} onChange={(event) => setMeasureB(Number(event.target.value))}>
            {Array.from({ length: bars }, (_, index) => (
              <option key={index} value={index}>{index + 1}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="ghost"
          onClick={() => {
            const start = measureBounds(Math.min(measureA, measureB), song.bpm, song.beatsPerBar)
            const end = measureBounds(Math.max(measureA, measureB), song.bpm, song.beatsPerBar)
            setLoopA(start.a)
            setLoopB(end.b)
          }}
        >
          按小节循环
        </button>
      </div>

      <div className="progress-wrap">
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${Math.min(100, ((snap?.time ?? 0) / duration) * 100)}%` }} />
          {loopA !== null && <i className="loop-mark" style={{ left: `${(loopA / duration) * 100}%` }} />}
          {loopB !== null && <i className="loop-mark b" style={{ left: `${(loopB / duration) * 100}%` }} />}
        </div>
        <span>{snap?.loop ? `循环 ${snap.loop.a.toFixed(1)}s – ${snap.loop.b.toFixed(1)}s` : '未设循环'}</span>
      </div>

      {prefs.showStaff && snap && (
        <StaffBar notes={song.notes} time={snap.time} expectedIds={expectedIds} />
      )}

      <div className="waterfall-wrap">
        {snap && (
          <Waterfall
            notes={song.notes}
            time={snap.time}
            low={range.low}
            high={range.high}
            labelMode={prefs.labelMode}
            showFinger
            judgements={snap.judgements}
            handMode={handMode}
          />
        )}
        {snap?.countdown !== null && snap?.countdown !== undefined && (
          <div className="countdown">{snap.countdown}</div>
        )}
        <div className="hint-banner" data-testid="practice-hint">
          <span>{snap?.hint}</span>
          {snap?.feedback && <em>{snap.feedback}</em>}
        </div>
      </div>

      <PianoKeyboard
        low={range.low}
        high={range.high}
        pressed={pressed}
        expected={expected}
        wrongMidi={snap?.wrongMidi ?? null}
        labelMode={prefs.labelMode}
        expectedHands={expectedHands}
      />

      {snap?.result && (
        <div className="result-card" data-testid="result-card">
          <h2>这一遍完成了</h2>
          <p className="stars">{'★'.repeat(snap.result.stars)}{'☆'.repeat(3 - snap.result.stars)}</p>
          <p>准确率 {Math.round(snap.result.accuracy * 100)}%</p>
          <ul>
            <li>正确 {snap.result.stats.correct}</li>
            <li>漏弹 {snap.result.stats.missed}</li>
            <li>错弹 {snap.result.stats.wrong}</li>
            {mode === 'play' && <li>偏早 {snap.result.stats.early} · 偏晚 {snap.result.stats.late}</li>}
          </ul>
          <button
            type="button"
            className="primary"
            onClick={() => {
              recorded.current = false
              engineRef.current?.restart()
              engineRef.current?.start()
            }}
          >
            再练一遍
          </button>
        </div>
      )}
    </div>
  )
}
