export type ParsedMidiEvent =
  | { kind: 'noteOn'; note: number; velocity: number; channel: number }
  | { kind: 'noteOff'; note: number; velocity: number; channel: number }
  | { kind: 'control'; controller: number; value: number; channel: number }
  | { kind: 'other'; status: number }

/**
 * Parse a Web MIDI message.
 * Note On with velocity 0 is treated as Note Off, which many keyboards
 * (including fixed-velocity instruments) use.
 * Velocity is preserved for logging only; judgement never depends on it.
 */
export function parseMidiMessage(data: ArrayLike<number>): ParsedMidiEvent | null {
  if (!data || data.length < 1) return null
  const status = data[0] & 0xff
  if (status < 0x80) return null
  const command = status & 0xf0
  const channel = status & 0x0f
  const note = data.length > 1 ? data[1] & 0x7f : 0
  const velocity = data.length > 2 ? data[2] & 0x7f : 0

  if (command === 0x90) {
    if (velocity === 0) return { kind: 'noteOff', note, velocity: 0, channel }
    return { kind: 'noteOn', note, velocity, channel }
  }
  if (command === 0x80) {
    return { kind: 'noteOff', note, velocity, channel }
  }
  if (command === 0xb0) {
    return { kind: 'control', controller: note, value: velocity, channel }
  }
  return { kind: 'other', status }
}

export function formatMidiEvent(event: ParsedMidiEvent): string {
  if (event.kind === 'noteOn') return `按下 ${event.note} 力度 ${event.velocity}`
  if (event.kind === 'noteOff') return `抬起 ${event.note}`
  if (event.kind === 'control') return `控制 ${event.controller}=${event.value}`
  return `其他 0x${event.status.toString(16)}`
}
