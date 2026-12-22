import { LESSONS } from '../data/lessons'
import { SONGS } from '../data/songs'
import type { SavedState } from '../types'

interface HomePageProps {
  saved: SavedState
  onNavigate: (route: string) => void
}

export function HomePage({ saved, onNavigate }: HomePageProps) {
  const recent = saved.recent[0]
  return (
    <div className="page home-page">
      <section className="hero-card">
        <div>
          <p className="eyebrow">给第一次坐到琴前的你</p>
          <h1>先找到琴键，再弹出第一首曲子</h1>
          <p className="lede">
            等待模式会停下来等你弹对。没有琴时，也可以点屏幕上的琴键，或用电脑键盘试弹。
            连上特伦斯 V10 后，请在 MIDIWeb Browser 里打开本页。
          </p>
          <div className="hero-actions">
            <button type="button" className="primary" onClick={() => onNavigate('#/course')}>开始零基础课程</button>
            <button type="button" className="secondary" onClick={() => onNavigate('#/device')}>先测试琴是否连上</button>
          </div>
        </div>
        <aside className="hero-side">
          <h2>今天从这里开始</h2>
          <ol>
            {LESSONS.map((lesson) => (
              <li key={lesson.id}>
                <button type="button" onClick={() => onNavigate('#/course')}>
                  <strong>{lesson.order}. {lesson.title}</strong>
                  <span>{lesson.summary}</span>
                </button>
              </li>
            ))}
          </ol>
          {recent && (
            <p className="recent">最近练习：{recent.title} · {Math.round(recent.accuracy * 100)}%</p>
          )}
        </aside>
      </section>
      <section className="song-strip">
        <div className="section-head">
          <h2>入门曲</h2>
          <button type="button" className="text-btn" onClick={() => onNavigate('#/songs')}>全部曲目与导入</button>
        </div>
        <div className="song-row">
          {SONGS.slice(0, 4).map((song) => {
            const progress = saved.items[song.id]
            return (
              <button key={song.id} type="button" className="song-card" onClick={() => onNavigate(`#/practice/${song.id}`)}>
                <strong>{song.title}</strong>
                <span>{song.subtitle}</span>
                <em>{progress ? `${'★'.repeat(progress.stars)}${'☆'.repeat(3 - progress.stars)}` : '尚未练习'}</em>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
