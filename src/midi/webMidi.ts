import { parseMidiMessage, type ParsedMidiEvent } from './parseMidiMessage'

export type MidiSupport = 'unsupported' | 'idle' | 'ready' | 'denied'

export interface MidiDeviceInfo {
  id: string
  name: string
  manufacturer: string
  state: string
}

export interface MidiLogItem {
  at: number
  text: string
  device: string
}

type NoteListener = (event: { type: 'on' | 'off'; midi: number; velocity: number; source: string }) => void
type StatusListener = () => void

class MidiHub {
  support: MidiSupport = typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function'
    ? 'idle'
    : 'unsupported'
  devices: MidiDeviceInfo[] = []
  error = ''
  log: MidiLogItem[] = []
  private access: MIDIAccess | null = null
  private noteListeners = new Set<NoteListener>()
  private statusListeners = new Set<StatusListener>()
  private boundInputs = new Set<string>()

  onNote(listener: NoteListener): () => void {
    this.noteListeners.add(listener)
    return () => this.noteListeners.delete(listener)
  }

  onStatus(listener: StatusListener): () => void {
    this.statusListeners.add(listener)
    return () => this.statusListeners.delete(listener)
  }

  async connect(): Promise<void> {
    if (this.support === 'unsupported') {
      this.emitStatus()
      return
    }
    try {
      this.access = await navigator.requestMIDIAccess({ sysex: false })
      this.support = 'ready'
      this.error = ''
      this.access.onstatechange = () => this.refreshDevices()
      this.refreshDevices()
    } catch (error) {
      this.support = 'denied'
      this.error = error instanceof Error ? error.message : '无法打开 MIDI'
      this.emitStatus()
    }
  }

  refreshDevices(): void {
    if (!this.access) {
      this.devices = []
      this.emitStatus()
      return
    }
    const next: MidiDeviceInfo[] = []
    this.access.inputs.forEach((input) => {
      next.push({
        id: input.id,
        name: input.name || '未命名 MIDI 设备',
        manufacturer: input.manufacturer || '',
        state: input.state,
      })
      if (!this.boundInputs.has(input.id)) {
        input.onmidimessage = (event) => this.handleMessage(event, input.name || 'MIDI')
        this.boundInputs.add(input.id)
      }
    })
    this.devices = next.filter((device) => device.state === 'connected')
    this.emitStatus()
  }

  /** Virtual keys and computer keyboard share the same note bus. */
  emitLocal(type: 'on' | 'off', midi: number, source: string): void {
    this.pushLog(`${type === 'on' ? '按下' : '抬起'} ${midi}`, source)
    for (const listener of this.noteListeners) {
      listener({ type, midi, velocity: type === 'on' ? 96 : 0, source })
    }
  }

  private handleMessage(event: MIDIMessageEvent, device: string): void {
    if (!event.data) return
    const parsed = parseMidiMessage(event.data)
    if (!parsed) return
    this.recordParsed(parsed, device)
    if (parsed.kind === 'noteOn') {
      for (const listener of this.noteListeners) {
        listener({ type: 'on', midi: parsed.note, velocity: parsed.velocity, source: device })
      }
    } else if (parsed.kind === 'noteOff') {
      for (const listener of this.noteListeners) {
        listener({ type: 'off', midi: parsed.note, velocity: parsed.velocity, source: device })
      }
    }
  }

  private recordParsed(parsed: ParsedMidiEvent, device: string): void {
    if (parsed.kind === 'noteOn') this.pushLog(`NoteOn ${parsed.note} vel ${parsed.velocity}`, device)
    else if (parsed.kind === 'noteOff') this.pushLog(`NoteOff ${parsed.note}`, device)
    else if (parsed.kind === 'control') this.pushLog(`CC ${parsed.controller}=${parsed.value}`, device)
  }

  private pushLog(text: string, device: string): void {
    this.log = [{ at: Date.now(), text, device }, ...this.log].slice(0, 40)
    this.emitStatus()
  }

  private emitStatus(): void {
    for (const listener of this.statusListeners) listener()
  }
}

export const midiHub = new MidiHub()
