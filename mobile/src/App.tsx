import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { HomeScreen } from './screens/HomeScreen'
import { LockScreen } from './screens/LockScreen'
import { QuizScreen } from './screens/QuizScreen'
import { guard, lockSetup, pendingQuestion, syncLock } from './state'
import { loadStorage } from './storage'

export type Screen = 'home' | 'practice' | 'quiz' | 'lock'

export default function App() {
  const [ready, setReady] = useState(false)
  const [screen, setScreen] = useState<Screen>('home')
  // Αλλάζει μόνο όταν αλλάζει η άσκηση, ώστε να μη χάνεται ό,τι έγραφες αν βγεις για λίγο από την εφαρμογή.
  const [quizKey, setQuizKey] = useState('')

  useEffect(() => {
    /** Όταν η εφαρμογή έρχεται μπροστά, ανοίγει κατευθείαν ό,τι εκκρεμεί. */
    function open() {
      if (lockSetup() === 'unsupported') return
      syncLock()
      const phase = guard().phase()
      if (phase === 'QUIZ') {
        const q = pendingQuestion()
        setQuizKey(q.id + q.text)
        setScreen('quiz')
      }
      if (phase === 'LOCKED') setScreen('lock')
    }
    let listener: { remove(): void } | undefined
    let closed = false
    void loadStorage().then(() => {
      if (closed) return
      open()
      setReady(true)
      listener = AppState.addEventListener('change', (state) => state === 'active' && open())
    })
    return () => {
      closed = true
      listener?.remove()
    }
  }, [])

  if (!ready) return null
  return (
    <SafeAreaProvider>
      <StatusBar style={screen === 'lock' ? 'light' : 'auto'} />
      {screen === 'home' && <HomeScreen go={setScreen} />}
      {(screen === 'quiz' || screen === 'practice') && (
        <QuizScreen key={screen + quizKey} practice={screen === 'practice'} go={setScreen} />
      )}
      {screen === 'lock' && <LockScreen go={setScreen} />}
    </SafeAreaProvider>
  )
}
