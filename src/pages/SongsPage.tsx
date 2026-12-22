import { useRef, useState } from 'react'
import { SONGS } from '../data/songs'
import { parseMidiFile, songFromMidi, suggestHands, type ParsedMidiFile } from '../midiImport/importMidi'
import { saveImportedSong } from '../storage/progress'
import type { Hand, SavedState, Song } from '../types'

interface SongsPageProps {
  saved: SavedState
  onSaved: (saved: SavedState) => void
  onNavigate: (route: string) => void
}

export function SongsPage({ saved, onSaved, onNavigate }: SongsPageProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [parsed, setParsed] = useState<ParsedMidiFile | null>(null)
  const [hands, setHands] = useState<Record<number, Hand | 'split'>>({})
  const [error, setError] = useState('')

  async function onFile(file: File) {
    setError('')
    try {
      const buffer = await file.arrayBuffer()
      const next = parseMidiFile(buffer)
      if (next.tracks.length === 0) {
        setError('这个文件里没有找到音符。')
        return
      }
      setParsed(next)
      setHands(suggestHands(next.tracks))
    } catch {
      setError('无法解析这个 MIDI 文件，请确认是标准 .mid 文件。')
    }
  }

  function startImport() {
    if (!parsed) return
    const song = songFromMidi(parsed, hands)
    onSaved(saveImportedSong(song))
    onNavigate(`#/practice/${song.id}`)
  }

  return (
    <div className="page songs-page">
      <header className="page-head">
        <h1>曲库</h1>
        <p>公版入门曲可以直接练。也可以导入自己的 .mid 文件。</p>
      </header>
      <div className="import-bar">
        <button type="button" className="primary" onClick={() => fileRef.current?.click()}>导入 MIDI 文件</button>
        <input
          ref={fileRef}
          type="file"
          accept=".mid,.midi,audio/midi"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void onFile(file)
            event.target.value = ''
          }}
        />
        {error && <span className="error-text">{error}</span>}
      </div>
      {parsed && (
        <section className="import-panel">
          <h2>{parsed.name}</h2>
          <p>已自动分配左右手。如果分反了，可以改每一轨。</p>
          {parsed.tracks.map((track) => (
            <label key={track.index} className="track-row">
              <span>{track.name} · {track.notes.length} 个音</span>
              <select
                value={hands[track.index] ?? 'R'}
                onChange={(event) => {
                  const value = event.target.value as Hand | 'split'
                  setHands((prev) => ({ ...prev, [track.index]: value }))
                }}
              >
                <option value="R">右手</option>
                <option value="L">左手</option>
                <option value="split">按音高分开（中央 C 以下为左手）</option>
              </select>
            </label>
          ))}
          <button type="button" className="primary" onClick={startImport}>用这首开始练习</button>
        </section>
      )}
      <div className="song-grid">
        {[...saved.importedSongs, ...SONGS].map((song) => (
          <SongCard key={song.id} song={song} saved={saved} onNavigate={onNavigate} />
        ))}
      </div>
    </div>
  )
}

function SongCard({ song, saved, onNavigate }: { song: Song; saved: SavedState; onNavigate: (route: string) => void }) {
  const progress = saved.items[song.id]
  return (
    <button type="button" className="song-card" onClick={() => onNavigate(`#/practice/${song.id}`)}>
      <strong>{song.title}</strong>
      <span>{song.subtitle}</span>
      <em>
        {progress
          ? `练习 ${progress.plays} 次 · 最高 ${Math.round(progress.bestAccuracy * 100)}% · ${'★'.repeat(progress.stars)}`
          : '尚未练习'}
      </em>
    </button>
  )
}
