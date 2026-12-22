import { useMidi } from '../hooks/useMidi'

interface MidiBarProps {
  route: string
  onNavigate: (route: string) => void
}

export function MidiBar({ route, onNavigate }: MidiBarProps) {
  const midi = useMidi()
  const status = statusText(midi.support, midi.connectedName)
  const tone = midi.support === 'ready' && midi.connectedName ? 'ok' : midi.support === 'unsupported' ? 'warn' : 'idle'

  return (
    <header className="midi-bar">
      <button type="button" className="brand" onClick={() => onNavigate('#/')}>
        琴房小白
      </button>
      <nav className="midi-nav">
        <button type="button" className={route === '#/' ? 'active' : ''} onClick={() => onNavigate('#/')}>首页</button>
        <button type="button" className={route.startsWith('#/course') ? 'active' : ''} onClick={() => onNavigate('#/course')}>课程</button>
        <button type="button" className={route.startsWith('#/songs') ? 'active' : ''} onClick={() => onNavigate('#/songs')}>曲库</button>
      </nav>
      <div className={`midi-status ${tone}`} data-testid="midi-status">
        <span className="dot" />
        <span>{status}</span>
      </div>
      <button
        type="button"
        className="ghost"
        data-testid="open-device"
        onClick={() => onNavigate(route === '#/device' ? '#/' : '#/device')}
      >
        {route === '#/device' ? '返回' : '设备连接与按键测试'}
      </button>
    </header>
  )
}

function statusText(support: string, name: string): string {
  if (support === 'unsupported') return '当前浏览器不支持 Web MIDI'
  if (support === 'denied') return 'MIDI 权限被拒绝'
  if (support === 'idle') return '正在检测 MIDI…'
  if (name) return `已连接 ${name}`
  return '未连接 MIDI 键盘'
}
