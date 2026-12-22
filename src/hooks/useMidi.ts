import { useEffect, useState } from 'react'
import { midiHub, type MidiDeviceInfo, type MidiLogItem, type MidiSupport } from '../midi/webMidi'

export interface MidiView {
  support: MidiSupport
  devices: MidiDeviceInfo[]
  error: string
  log: MidiLogItem[]
  connectedName: string
}

function read(): MidiView {
  return {
    support: midiHub.support,
    devices: midiHub.devices,
    error: midiHub.error,
    log: midiHub.log,
    connectedName: midiHub.devices[0]?.name ?? '',
  }
}

export function useMidi(): MidiView {
  const [view, setView] = useState<MidiView>(read)
  useEffect(() => midiHub.onStatus(() => setView(read())), [])
  return view
}
