import * as Tone from 'tone'

let synth: Tone.PolySynth | null = null
let metronome: Tone.MembraneSynth | null = null
let unlocked = false
let webSound = true
let volume = 0.8

function ensureSynth(): Tone.PolySynth {
  if (!synth) {
    synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.004, decay: 0.35, sustain: 0.18, release: 0.9 },
    }).toDestination()
    synth.maxPolyphony = 24
  }
  if (!metronome) {
    metronome = new Tone.MembraneSynth({
      pitchDecay: 0.008,
      octaves: 2,
      envelope: { attack: 0.001, decay: 0.08, sustain: 0 },
    }).toDestination()
    metronome.volume.value = -8
  }
  applyVolume()
  return synth
}

function applyVolume(): void {
  if (!synth) return
  const db = !webSound || volume <= 0.001 ? -Infinity : Tone.gainToDb(volume)
  synth.volume.value = db
}

/** iPad / iOS requires a user gesture before audio can start. */
export async function unlockAudio(): Promise<void> {
  if (unlocked && Tone.getContext().state === 'running') return
  await Tone.start()
  ensureSynth()
  unlocked = true
}

export function isAudioUnlocked(): boolean {
  return unlocked
}

export function setWebSound(enabled: boolean): void {
  webSound = enabled
  applyVolume()
}

export function setPianoVolume(next: number): void {
  volume = Math.max(0, Math.min(1, next))
  applyVolume()
}

export function noteOn(midi: number): void {
  if (!webSound) return
  if (!unlocked) return
  const voice = ensureSynth()
  // Fixed-velocity keyboards still get a steady, pleasant piano tone.
  voice.triggerAttack(Tone.Frequency(midi, 'midi').toFrequency(), Tone.now(), 0.72)
}

export function noteOff(midi: number): void {
  if (!synth) return
  synth.triggerRelease(Tone.Frequency(midi, 'midi').toFrequency(), Tone.now())
}

export function clickMetronome(accent: boolean): void {
  if (!unlocked || !metronome) {
    if (!unlocked) return
    ensureSynth()
  }
  metronome?.triggerAttackRelease(accent ? 'C5' : 'C4', 0.05, Tone.now(), accent ? 0.7 : 0.4)
}

export function releaseAll(): void {
  synth?.releaseAll()
}
