import Ionicons from '@expo/vector-icons/Ionicons'
import { useFonts } from 'expo-font'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { AppState, BackHandler, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { Holo } from './Holo'
import { HomeScreen } from './screens/HomeScreen'
import { LockScreen } from './screens/LockScreen'
import { PrivacyScreen } from './screens/PrivacyScreen'
import { ProgressScreen } from './screens/ProgressScreen'
import { QuizScreen } from './screens/QuizScreen'
import { SetupScreen } from './screens/SetupScreen'
import { guard, isSetUp, lockSetup, noteDays, pendingQuestion, syncLock } from './state'
import type { Mode } from './logic/progress'
import { loadStorage } from './storage'
import { fonts, useColors } from './theme'

/** Το summary είναι η πρόοδος, ανοιχτή στην προηγούμενη εβδομάδα. */
export type Screen = 'home' | 'setup' | 'lock' | 'progress' | 'summary' | 'privacy' | Mode

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ ...fonts, ...Ionicons.font })
  const c = useColors()
  const [ready, setReady] = useState(false)
  const [screen, setScreen] = useState<Screen>('home')
  // Αλλάζει μόνο όταν αλλάζει η άσκηση, ώστε να μη χάνεται ό,τι έγραφες αν βγεις για λίγο από την εφαρμογή.
  const [quizKey, setQuizKey] = useState('')

  /** Μέχρι να διαλέξει ο μαθητής τάξη ή μαθήματα, στη θέση της αρχικής ανοίγει η ρύθμιση. */
  const go = (next: Screen) => setScreen(next === 'home' && !isSetUp() ? 'setup' : next)

  useEffect(() => {
    /** Όταν η εφαρμογή έρχεται μπροστά, ανοίγει κατευθείαν ό,τι εκκρεμεί. */
    function open() {
      noteDays()
      // Στην εκκίνηση το iPhone λέει για λίγο ότι λείπει η άδεια.
      setTimeout(noteDays, 3_000)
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
      if (!isSetUp()) setScreen('setup')
      open()
      setReady(true)
      listener = AppState.addEventListener('change', (state) => state === 'active' && open())
    })
    return () => {
      closed = true
      listener?.remove()
    }
  }, [])

  // Το «πίσω» του Android γυρίζει στην αρχική οθόνη της εφαρμογής. Από εκεί βγαίνει κανονικά.
  useEffect(() => {
    if (screen === 'home' || (screen === 'setup' && !isSetUp())) return
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      go('home')
      return true
    })
    return () => back.remove()
  }, [screen])

  // Αν κάτι πάει στραβά με τα γράμματα, η εφαρμογή ανοίγει με του συστήματος.
  if (!ready || !(fontsLoaded || fontError)) return null
  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <View style={{ flex: 1, backgroundColor: c.page }}>
        <Holo />
        {screen === 'home' && <HomeScreen go={go} />}
        {screen === 'setup' && <SetupScreen done={() => go('home')} />}
        {(screen === 'quiz' || screen === 'practice' || screen === 'daily' || screen === 'review') && (
          <QuizScreen key={screen + quizKey} mode={screen} go={go} />
        )}
        {(screen === 'progress' || screen === 'summary') && <ProgressScreen lastWeek={screen === 'summary'} go={go} />}
        {screen === 'privacy' && <PrivacyScreen go={go} />}
        {screen === 'lock' && <LockScreen go={go} />}
      </View>
    </SafeAreaProvider>
  )
}
