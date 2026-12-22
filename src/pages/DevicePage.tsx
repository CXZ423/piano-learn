import { useCallback, useMemo, useState } from 'react'
import { PianoKeyboard } from '../components/PianoKeyboard'
import { useComputerKeys } from '../hooks/useComputerKeys'
import { useMidi } from '../hooks/useMidi'
import { useNoteBus } from '../hooks/useNoteBus'
import { usePressedNotes } from '../hooks/usePressedNotes'
import { midiHub } from '../midi/webMidi'
import { noteName, numberName, solfegeName } from '../theory/notes'
import type { UserPrefs } from '../types'
import { setPianoVolume, setWebSound, unlockAudio } from '../audio/piano'

interface DevicePageProps {
  prefs: UserPrefs
  onPrefs: (prefs: UserPrefs) => void
}

export function DevicePage({ prefs, onPrefs }: DevicePageProps) {
  const midi = useMidi()
  const { pressed, track } = usePressedNotes()
  const [last, setLast] = useState<number | null>(null)
  useComputerKeys(true)

  const onNote = useCallback((type: 'on' | 'off', midiNote: number) => {
    track(type, midiNote)
    if (type === 'on') setLast(midiNote)
  }, [track])
  useNoteBus(onNote)

  const pressedList = useMemo(() => [...pressed].sort((a, b) => a - b), [pressed])

  return (
    <div className="page device-page">
      <div className="device-top">
        <section className="readout" data-testid="device-readout">
          <p className="eyebrow">按键测试</p>
          {last === null ? (
            <h1>按下任意琴键</h1>
          ) : (
            <h1>
              {noteName(last)}
              <small> MIDI {last} · {numberName(last)} · {solfegeName(last)}</small>
            </h1>
          )}
          <p>当前按住：{pressedList.length ? pressedList.map((midiNote) => noteName(midiNote)).join('、') : '无'}</p>
          <div className="sound-row">
            <label>
              <input
                type="checkbox"
                checked={prefs.webSound}
                onChange={(event) => {
                  const webSound = event.target.checked
                  setWebSound(webSound)
                  onPrefs({ ...prefs, webSound })
                }}
              />
              网页发声
            </label>
            <label>
              音量
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={prefs.volume}
                onChange={(event) => {
                  const volume = Number(event.target.value)
                  setPianoVolume(volume)
                  onPrefs({ ...prefs, volume })
                }}
              />
            </label>
            <button type="button" className="secondary" onClick={() => void unlockAudio().then(() => midiHub.connect())}>
              重新扫描设备
            </button>
          </div>
        </section>
        <section className="help-card">
          <h2>连不上时按这几步检查</h2>
          <ul>
            <li>使用能传数据的 USB-C 线，不要用只能充电的线。</li>
            <li>先把特伦斯 V10 开机，再插上 USB-C 转 USB-C 线。</li>
            <li>请在 iPad 的 MIDIWeb Browser 中打开本页。普通 Safari 不支持 Web MIDI。</li>
            <li>仍无反应时，拔掉线再插一次，然后点“重新扫描设备”。</li>
            <li>V10 没有力度感应，也没有琴键灯。本页只看音高是否出现。</li>
          </ul>
          <p className="device-line">
            {midi.support === 'unsupported' && '当前浏览器不支持 Web MIDI，已切换为触控和电脑键盘试弹。'}
            {midi.support !== 'unsupported' && midi.devices.length === 0 && '尚未看到 MIDI 输入设备。'}
            {midi.devices.map((device) => `${device.name}${device.manufacturer ? ` · ${device.manufacturer}` : ''}`).join('；')}
          </p>
        </section>
        <section className="log-card">
          <h2>最近 MIDI 事件</h2>
          <ol data-testid="midi-log">
            {midi.log.length === 0 && <li>还没有事件。按下一个键试试。</li>}
            {midi.log.slice(0, 8).map((item) => (
              <li key={`${item.at}-${item.text}`}>{item.device} · {item.text}</li>
            ))}
          </ol>
          <p className="hint-line">电脑键盘：A 到 L 是白键，W E T Y U 是黑键，Z / X 换八度。</p>
        </section>
      </div>
      <PianoKeyboard
        low={21}
        high={108}
        pressed={pressed}
        expected={EMPTY}
        wrongMidi={null}
        labelMode="name"
      />
    </div>
  )
}

const EMPTY = new Set<number>()
