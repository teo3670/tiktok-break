import { StyleSheet, Text, View } from 'react-native'
import type { Screen } from '../App'
import { guard, openTikTok } from '../state'
import { useColors } from '../theme'
import { Btn } from '../ui'
import { useTick } from '../useTick'

const two = (n: number) => String(n).padStart(2, '0')

/** Το «κλειστό τετράδιο»: δείχνει πόση ώρα μένει μέχρι να ανοίξει το TikTok. */
export function LockScreen({ go }: { go: (screen: Screen) => void }) {
  const refresh = useTick(500)
  const c = useColors()
  const locked = guard().phase() === 'LOCKED'
  const seconds = locked ? Math.ceil(guard().lockLeftMs() / 1000) : 0

  return (
    <View style={[styles.cover, { backgroundColor: c.cover }]}>
      {/* Η λευκή ετικέτα του τετραδίου μένει λευκή και στο σκούρο θέμα. */}
      <View style={styles.label}>
        <Text accessibilityRole="header" style={styles.title}>
          {locked ? 'Το TikTok είναι κλειδωμένο' : 'Το TikTok ξεκλείδωσε'}
        </Text>
        <Text style={styles.time} adjustsFontSizeToFit numberOfLines={1}>
          {two(Math.floor(seconds / 60))}:{two(seconds % 60)}
        </Text>
        {locked && <Text style={styles.note}>Έκανες δύο λάθη. Ανοίγει ξανά όταν μηδενίσει ο χρόνος.</Text>}
      </View>
      {!locked && <Btn title="Άνοιγμα TikTok" top={28} onPress={openTikTok} primary={false} />}
      <Btn title="Πίσω στην αρχική" primary={false} top={locked ? 28 : 12} onPress={() => go('home')} />
      {__DEV__ && locked && (
        <Btn
          title="Δοκιμή: κάνε σαν να πέρασε η ώρα"
          primary={false}
          onPress={() => {
            guard().skipLock()
            refresh()
          }}
        />
      )}
    </View>
  )
}

const INK = '#17233F'
const styles = StyleSheet.create({
  cover: { flex: 1, justifyContent: 'center', padding: 32 },
  label: { backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingVertical: 24, alignItems: 'center' },
  title: { color: INK, fontSize: 18, fontWeight: '600', textAlign: 'center' },
  time: { color: INK, fontSize: 60, fontWeight: '600', fontVariant: ['tabular-nums'], marginTop: 4 },
  note: { color: INK, fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: 4 },
})
