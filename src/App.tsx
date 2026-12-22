import { useEffect, useMemo, useState } from 'react'
import { setPianoVolume, setWebSound, unlockAudio } from './audio/piano'
import { MidiBar } from './components/MidiBar'
import { midiHub } from './midi/webMidi'
import { CoursePage } from './pages/CoursePage'
import { DevicePage } from './pages/DevicePage'
import { HomePage } from './pages/HomePage'
import { PracticePage } from './pages/PracticePage'
import { SongsPage } from './pages/SongsPage'
import { loadState, savePrefs } from './storage/progress'
import type { SavedState, UserPrefs } from './types'
import './styles.css'

function currentRoute(): string {
  return window.location.hash || '#/'
}

export default function App() {
  const [route, setRoute] = useState(currentRoute)
  const [saved, setSaved] = useState<SavedState>(() => loadState())

  useEffect(() => {
    const onHash = () => setRoute(currentRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    setWebSound(saved.prefs.webSound)
    setPianoVolume(saved.prefs.volume)
    void midiHub.connect()
    const unlock = () => {
      void unlockAudio()
    }
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [saved.prefs.webSound, saved.prefs.volume])

  const navigate = (next: string) => {
    window.location.hash = next
    setRoute(next)
  }

  const onPrefs = (prefs: UserPrefs) => {
    setSaved(savePrefs(prefs))
  }

  const page = useMemo(() => {
    if (route.startsWith('#/practice/')) {
      const id = decodeURIComponent(route.slice('#/practice/'.length))
      return (
        <PracticePage
          id={id}
          prefs={saved.prefs}
          onPrefs={onPrefs}
          onSaved={setSaved}
          onNavigate={navigate}
        />
      )
    }
    if (route.startsWith('#/device')) return <DevicePage prefs={saved.prefs} onPrefs={onPrefs} />
    if (route.startsWith('#/course')) return <CoursePage saved={saved} onNavigate={navigate} />
    if (route.startsWith('#/songs')) return <SongsPage saved={saved} onSaved={setSaved} onNavigate={navigate} />
    return <HomePage saved={saved} onNavigate={navigate} />
  }, [route, saved])

  return (
    <div className="app">
      <MidiBar route={route} onNavigate={navigate} />
      <main className="app-main">{page}</main>
    </div>
  )
}
