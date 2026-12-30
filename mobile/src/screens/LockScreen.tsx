import Ionicons from '@expo/vector-icons/Ionicons'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle } from 'react-native-svg'
import type { Screen } from '../App'
import { LOCK_MS } from '../logic/guard'
import { guard, openApp, returnApps } from '../state'
import { hero, marker } from '../theme'
import { Btn, HeroFill, Txt } from '../ui'
import { useTick } from '../useTick'

const two = (n: number) => String(n).padStart(2, '0')
const SIZE = 264
const STROKE = 14
const R = (SIZE - STROKE) / 2
const AROUND = 2 * Math.PI * R

/** Δείχνει πόση ώρα μένει μέχρι να ανοίξουν οι εφαρμογές. Ο κύκλος αδειάζει μαζί με τον χρόνο. */
export function LockScreen({ go }: { go: (screen: Screen) => void }) {
  const refresh = useTick(500)
  const insets = useSafeAreaInsets()
  const locked = guard().phase() === 'LOCKED'
  const left = locked ? guard().lockLeftMs() : 0
  const seconds = Math.ceil(left / 1000)
  const opens = new Date(Date.now() + left)

  return (
    <View style={{ flex: 1, backgroundColor: hero.ink }}>
      <HeroFill />
      <ScrollView contentContainerStyle={[styles.page, { paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.middle}>
          <Txt size={26} weight="bold" heading color={hero.on} style={styles.center}>
            {locked ? 'Οι εφαρμογές κλείδωσαν' : 'Οι εφαρμογές ξεκλείδωσαν'}
          </Txt>
          <View style={styles.ring}>
            <Svg style={StyleSheet.absoluteFill} width={SIZE} height={SIZE}>
              <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke="rgba(255,255,255,0.18)" strokeWidth={STROKE} fill="none" />
              {locked && (
                <Circle
                  cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={marker.fill} strokeWidth={STROKE} strokeLinecap="round" fill="none"
                  strokeDasharray={`${AROUND} ${AROUND}`} strokeDashoffset={AROUND * (1 - left / LOCK_MS)}
                  transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
                />
              )}
            </Svg>
            <Ionicons name={locked ? 'lock-closed' : 'lock-open'} size={locked ? 26 : 72} color={hero.on} />
            {locked && (
              <Txt size={60} weight="bold" color={hero.on} maxScale={1.1} style={styles.time}>
                {`${two(Math.floor(seconds / 60))}:${two(seconds % 60)}`}
              </Txt>
            )}
          </View>
          <Txt size={17} color={hero.soft} style={styles.center}>
            {locked ? `Έκανες δύο λάθη. Ανοίγουν ξανά στις ${two(opens.getHours())}:${two(opens.getMinutes())}.` : 'Έχεις πάλι 30 λεπτά.'}
          </Txt>
        </View>
        <View style={{ gap: 10 }}>
          {locked
            ? <Btn kind="light" title="Κάνε εξάσκηση όσο περιμένεις" onPress={() => go('practice')} />
            : returnApps().map((app) => <Btn key={app} kind="light" title={`Άνοιγμα ${app}`} onPress={() => void openApp(app)} />)}
          <Btn kind="outline" title="Πίσω στην αρχική" onPress={() => go('home')} />
          {__DEV__ && locked && (
            <Btn
              kind="outline"
              title="Δοκιμή: σαν να πέρασε η ώρα"
              onPress={() => {
                guard().skipLock()
                refresh()
              }}
            />
          )}
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, paddingHorizontal: 24, gap: 24, width: '100%', maxWidth: 620, alignSelf: 'center' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28 },
  ring: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  time: { fontVariant: ['tabular-nums'] },
  center: { textAlign: 'center' },
})
