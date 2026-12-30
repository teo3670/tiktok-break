import { ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Screen } from '../App'
import { LOCK_MS } from '../logic/guard'
import { guard, openApp, returnApps } from '../state'
import { Countdown, Ribbons, type Ribbon } from '../poster'
import { marker, radius, useColors } from '../theme'
import { Btn, Txt } from '../ui'
import { useTick } from '../useTick'

const two = (n: number) => String(n).padStart(2, '0')

const LOCKED: readonly Ribbon[] = [
  { words: ['ΚΛΕΙΔΩΜΕΝΟ', 'ΔΥΟ ΛΑΘΗ'], look: 'teal', tilt: -4 },
  { words: ['1 ΩΡΑ ΔΙΑΛΕΙΜΜΑ', 'ΧΩΡΙΣ SCROLL'], look: 'gold', tilt: 2.5, reverse: true },
]
const OPEN: readonly Ribbon[] = [
  { words: ['ΞΕΚΛΕΙΔΩΣΕ', 'ΠΑΛΙ 30 ΛΕΠΤΑ'], look: 'gold', tilt: -4 },
]

/** Δείχνει πόση ώρα μένει μέχρι να ανοίξουν οι εφαρμογές. Η μπάρα αδειάζει μαζί με τον χρόνο. */
export function LockScreen({ go }: { go: (screen: Screen) => void }) {
  const refresh = useTick(500)
  const c = useColors()
  const insets = useSafeAreaInsets()
  const locked = guard().phase() === 'LOCKED'
  const left = locked ? guard().lockLeftMs() : 0
  const seconds = Math.ceil(left / 1000)
  const minutes = Math.ceil(seconds / 60)
  const opens = new Date(Date.now() + left)

  return (
    <ScrollView contentContainerStyle={[styles.page, { paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.middle}>
        <Ribbons bands={locked ? LOCKED : OPEN} />
        <Txt size={24} weight="bold" heading>
          {locked ? 'Ανοίγουν ξανά σε' : 'Οι εφαρμογές ξεκλείδωσαν'}
        </Txt>
        {locked && (
          <>
            <Countdown label={minutes === 1 ? '1 λεπτό' : `${minutes} λεπτά`} time={`${two(Math.floor(seconds / 60))}:${two(seconds % 60)}`} />
            <View style={[styles.track, { backgroundColor: c.track }]}><View style={[styles.left, { width: `${(left / LOCK_MS) * 100}%` }]} /></View>
          </>
        )}
        <Txt size={18}>
          {locked ? `Έκανες δύο λάθη. Ξεκλειδώνουν στις ${two(opens.getHours())}:${two(opens.getMinutes())}.` : 'Έχεις πάλι 30 λεπτά.'}
        </Txt>
      </View>
      <View style={{ gap: 10 }}>
        {locked
          ? <Btn title="Κάνε εξάσκηση όσο περιμένεις" onPress={() => go('practice')} />
          : returnApps().map((app) => <Btn key={app} title={`Άνοιγμα ${app}`} onPress={() => void openApp(app)} />)}
        <Btn kind="secondary" title="Πίσω στην αρχική" onPress={() => go('home')} />
        {__DEV__ && locked && (
          <Btn
            kind="secondary"
            title="Δοκιμή: σαν να πέρασε η ώρα"
            onPress={() => {
              guard().skipLock()
              refresh()
            }}
          />
        )}
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, paddingHorizontal: 20, gap: 24, width: '100%', maxWidth: 620, alignSelf: 'center' },
  middle: { flex: 1, justifyContent: 'center', gap: 18 },
  track: { height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  left: { height: 8, borderRadius: radius.pill, backgroundColor: marker.fill },
})
