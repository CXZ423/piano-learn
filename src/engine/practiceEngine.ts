import type { HandMode, PracticeMode, Song, SongNote } from '../types'
import { advanceWithLoop, normalizeLoop, notesInLoop, type LoopRange } from './abLoop'
import { filterNotesByHand } from './hands'
import {
  allJudged,
  createPlayAlong,
  judgePlayPress,
  markMisses,
  resetPendingInRange,
  statsOf,
  type NoteJudgement,
  type PlayAlongState,
} from './playAlong'
import { accuracyOf, starsOf, waitAccuracy, type PlayStats } from './score'
import { buildWaitSteps, judgeWaitPress, type WaitStep } from './waitMode'

export interface PracticeConfig {
  mode: PracticeMode
  handMode: HandMode
  speed: number
  loopA: number | null
  loopB: number | null
}

export interface PracticeResult {
  accuracy: number
  stars: number
  stats: PlayStats
  waitHits: number
  waitWrong: number
}

export interface PracticeSnapshot {
  time: number
  running: boolean
  waiting: boolean
  finished: boolean
  countdown: number | null
  mode: PracticeMode
  handMode: HandMode
  speed: number
  loop: LoopRange | null
  expected: SongNote[]
  hint: string
  wrongMidi: number | null
  hitIds: string[]
  judgements: Record<string, NoteJudgement | 'waitHit'>
  result: PracticeResult | null
  feedback: string
}

const LOOKAHEAD_WAIT = 0.001

export class PracticeEngine {
  readonly song: Song
  private mode: PracticeMode
  private handMode: HandMode
  private speed: number
  private loopA: number | null
  private loopB: number | null
  private time = 0
  private running = false
  private finished = false
  private countdownLeft = 0
  private countdownTotal = 0
  private steps: WaitStep[] = []
  private stepIndex = 0
  private waitHits = new Set<number>()
  private waitHitIds = new Set<string>()
  private waitWrong = 0
  private waitCorrect = 0
  private waiting = false
  private play: PlayAlongState
  private wrongMidi: number | null = null
  private wrongUntil = 0
  private feedback = ''
  private result: PracticeResult | null = null
  private hitFlash = new Map<string, number>()

  constructor(song: Song, config: PracticeConfig) {
    this.song = song
    this.mode = config.mode
    this.handMode = config.handMode
    this.speed = config.speed
    this.loopA = config.loopA
    this.loopB = config.loopB
    this.play = createPlayAlong(song.notes, this.handMode)
    this.rebuildSteps()
    this.time = this.loop()?.a ?? 0
  }

  duration(): number {
    const last = this.song.notes.reduce((max, note) => Math.max(max, note.start + note.duration), 0)
    return Math.max(last, 1)
  }

  configure(partial: Partial<PracticeConfig>): void {
    if (partial.mode) this.mode = partial.mode
    if (partial.handMode) this.handMode = partial.handMode
    if (partial.speed) this.speed = partial.speed
    if (partial.loopA !== undefined) this.loopA = partial.loopA
    if (partial.loopB !== undefined) this.loopB = partial.loopB
    this.restart()
  }

  start(): void {
    if (this.finished) this.restart()
    this.running = true
    if (this.mode === 'play') {
      const beat = 60 / this.song.bpm
      this.countdownTotal = beat * 4
      this.countdownLeft = this.countdownTotal
      this.feedback = '预备拍'
    } else {
      this.countdownLeft = 0
      this.feedback = '弹对当前音符就会继续'
    }
  }

  pause(): void {
    this.running = false
  }

  restart(): void {
    this.play = createPlayAlong(this.song.notes, this.handMode)
    this.rebuildSteps()
    this.time = this.loop()?.a ?? this.firstStepTime()
    this.running = false
    this.finished = false
    this.countdownLeft = 0
    this.stepIndex = this.indexForTime(this.time)
    this.waitHits = new Set()
    this.waitHitIds = new Set()
    this.waitWrong = 0
    this.waitCorrect = 0
    this.waiting = false
    this.wrongMidi = null
    this.feedback = ''
    this.result = null
    this.hitFlash = new Map()
    this.skipStepsBefore(this.time)
  }

  noteOn(midi: number): void {
    if (!this.running || this.finished || this.countdownLeft > 0) return
    if (this.mode === 'wait') this.handleWait(midi)
    else this.handlePlay(midi)
  }

  noteOff(_midi: number): void {
    // Judgement is pitch and timing only. Releases do not score.
  }

  tick(dtWall: number): PracticeSnapshot {
    if (this.wrongMidi !== null && this.time >= this.wrongUntil) this.wrongMidi = null
    if (!this.running || this.finished) return this.snapshot()

    if (this.countdownLeft > 0) {
      this.countdownLeft = Math.max(0, this.countdownLeft - dtWall)
      if (this.countdownLeft === 0) this.feedback = '开始'
      return this.snapshot()
    }

    const dt = dtWall * this.speed
    if (this.mode === 'wait') this.tickWait(dt)
    else this.tickPlay(dt)
    return this.snapshot()
  }

  snapshot(): PracticeSnapshot {
    const expected = this.expectedNotes()
    const judgements: Record<string, NoteJudgement | 'waitHit'> = {}
    if (this.mode === 'play') {
      this.play.notes.forEach((note, index) => {
        judgements[note.id] = this.play.judgements[index]
      })
    } else {
      for (const id of this.waitHitIds) judgements[id] = 'waitHit'
    }
    return {
      time: this.time,
      running: this.running,
      waiting: this.waiting,
      finished: this.finished,
      countdown: this.countdownLeft > 0 ? this.countdownNumber() : null,
      mode: this.mode,
      handMode: this.handMode,
      speed: this.speed,
      loop: this.loop(),
      expected,
      hint: this.hintText(expected),
      wrongMidi: this.wrongMidi,
      hitIds: [...this.waitHitIds, ...this.hitFlash.keys()],
      judgements,
      result: this.result,
      feedback: this.feedback,
    }
  }

  private rebuildSteps(): void {
    const loop = this.loop()
    const source = loop ? notesInLoop(this.song.notes, loop) : this.song.notes
    this.steps = buildWaitSteps(source, this.handMode)
  }

  private loop(): LoopRange | null {
    return normalizeLoop(this.loopA, this.loopB, this.duration())
  }

  private firstStepTime(): number {
    return this.steps[0]?.start ?? 0
  }

  private indexForTime(time: number): number {
    const index = this.steps.findIndex((step) => step.start + LOOKAHEAD_WAIT >= time)
    return index < 0 ? this.steps.length : index
  }

  private skipStepsBefore(time: number): void {
    while (this.stepIndex < this.steps.length && this.steps[this.stepIndex].start < time - 1e-4) {
      this.stepIndex += 1
    }
  }

  private tickWait(dt: number): void {
    if (this.steps.length === 0) {
      this.finishWait()
      return
    }
    if (this.waiting) return
    const step = this.steps[this.stepIndex]
    if (!step) {
      this.finishOrWrapWait()
      return
    }
    const next = this.time + dt
    if (next >= step.start) {
      this.time = step.start
      this.waiting = true
      this.feedback = '请弹高亮的琴键'
    } else {
      this.time = next
    }
  }

  private handleWait(midi: number): void {
    if (!this.waiting) {
      this.feedback = '看音符落到线上再弹'
      return
    }
    const step = this.steps[this.stepIndex]
    if (!step) return
    const result = judgeWaitPress(step, this.waitHits, midi)
    if (result.outcome === 'wrong') {
      this.waitWrong += 1
      this.markWrong(midi, '不是这个键，看高亮提示')
      return
    }
    if (result.outcome === 'repeat') return
    this.waitHits.add(midi)
    this.waitCorrect += 1
    for (const note of step.notes) {
      if (note.midi === midi) this.waitHitIds.add(note.id)
    }
    this.feedback = result.completed ? '很好' : '继续把这个和弦弹完'
    if (result.completed) {
      this.waitHits = new Set()
      this.waiting = false
      this.stepIndex += 1
      if (this.stepIndex >= this.steps.length) this.finishOrWrapWait()
    }
  }

  private finishOrWrapWait(): void {
    const loop = this.loop()
    if (loop) {
      this.time = loop.a
      this.rebuildSteps()
      this.stepIndex = 0
      this.waitHits = new Set()
      this.waiting = false
      this.feedback = '循环再来一遍'
      return
    }
    this.finishWait()
  }

  private finishWait(): void {
    this.finished = true
    this.running = false
    this.waiting = false
    const accuracy = waitAccuracy(this.waitCorrect, this.waitWrong)
    const stats: PlayStats = {
      correct: this.waitCorrect,
      missed: 0,
      wrong: this.waitWrong,
      early: 0,
      late: 0,
      onTime: this.waitCorrect,
      expected: this.waitCorrect,
    }
    this.result = {
      accuracy,
      stars: starsOf(accuracy),
      stats,
      waitHits: this.waitCorrect,
      waitWrong: this.waitWrong,
    }
    this.feedback = '练习完成'
  }

  private tickPlay(dt: number): void {
    const loop = this.loop()
    const advanced = advanceWithLoop(this.time, dt, loop)
    if (advanced.wrapped && loop) {
      markMisses(this.play, loop.b)
      resetPendingInRange(this.play, loop.a, loop.b)
      this.time = advanced.time
      this.feedback = '循环'
    } else {
      this.time = advanced.time
      markMisses(this.play, this.time)
    }
    const end = loop ? loop.b : this.duration() + 0.35
    if (!loop && (this.time >= end || allJudged(this.play)) && this.time >= this.duration()) {
      markMisses(this.play, this.duration() + HIT_SAFE)
      this.finishPlay()
    }
  }

  private handlePlay(midi: number): void {
    const result = judgePlayPress(this.play, midi, this.time)
    if (result.outcome === 'wrong') {
      this.markWrong(midi, '弹错了')
      return
    }
    const note = result.noteIndex === null ? null : this.play.notes[result.noteIndex]
    if (note) this.hitFlash.set(note.id, this.time)
    if (result.outcome === 'early') this.feedback = '偏早'
    else if (result.outcome === 'late') this.feedback = '偏晚'
    else this.feedback = '命中'
  }

  private finishPlay(): void {
    this.finished = true
    this.running = false
    const stats = statsOf(this.play)
    const accuracy = accuracyOf(stats)
    this.result = {
      accuracy,
      stars: starsOf(accuracy),
      stats,
      waitHits: stats.correct,
      waitWrong: stats.wrong,
    }
    this.feedback = '练习完成'
  }

  private markWrong(midi: number, message: string): void {
    this.wrongMidi = midi
    this.wrongUntil = this.time + 0.45
    this.feedback = message
  }

  private expectedNotes(): SongNote[] {
    if (this.mode === 'wait') {
      const step = this.steps[this.stepIndex]
      if (!step) return []
      return step.notes.filter((note) => !this.waitHits.has(note.midi))
    }
    return filterNotesByHand(this.song.notes, this.handMode).filter((note) => {
      const index = this.play.notes.findIndex((item) => item.id === note.id)
      if (index < 0) return false
      if (this.play.judgements[index] !== 'pending') return false
      return Math.abs(note.start - this.time) <= 0.28 || (note.start >= this.time && note.start - this.time < 0.45)
    })
  }

  private hintText(expected: SongNote[]): string {
    if (this.finished) return '这一遍练完了'
    if (this.countdownLeft > 0) return `预备拍 ${this.countdownNumber()}`
    if (expected.length === 0) {
      return this.mode === 'wait' ? '看音符落下来' : this.feedback || '跟着节奏弹'
    }
    const parts = expected.map((note) => {
      const finger = note.finger ? ` ${note.finger}指` : ''
      return `${note.hand === 'L' ? '左手' : '右手'}${finger}`
    })
    return `请弹 ${parts.join(' + ')}`
  }

  private countdownNumber(): number {
    const beat = 60 / this.song.bpm
    const elapsed = this.countdownTotal - this.countdownLeft
    const index = Math.min(3, Math.floor(elapsed / beat))
    return index + 1
  }
}

const HIT_SAFE = 0.3
