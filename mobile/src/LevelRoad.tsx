import { StyleSheet, View } from 'react-native'
import { levelOf, xpFor } from './logic/progress'
import { progress } from './state'
import { marker, radius, useColors } from './theme'
import { Txt } from './ui'

/** Ο δρόμος από το επίπεδο του μαθητή μέχρι το επόμενο. */
export function LevelRoad() {
  const c = useColors()
  const { xp } = progress()
  const level = levelOf(xp)
  const from = xpFor(level)
  const to = xpFor(level + 1)
  const done = (xp - from) / (to - from)
  const left = `Ακόμη ${to - xp} XP για το επίπεδο ${level + 1}`
  return (
    <View
      accessible accessibilityRole="progressbar" accessibilityLabel={`Επίπεδο ${level}. ${left}`}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(done * 100) }}
      style={{ gap: 8 }}
    >
      <View style={styles.road}>
        <Coin level={level} won />
        <View style={[styles.track, { backgroundColor: c.track }]}><View style={[styles.walked, { width: `${done * 100}%` }]} /></View>
        <Coin level={level + 1} />
      </View>
      <Txt size={15} color="inkSoft">{left}</Txt>
    </View>
  )
}

function Coin({ level, won }: { level: number; won?: boolean }) {
  const c = useColors()
  return (
    <View style={[styles.coin, won ? { backgroundColor: marker.fill, borderColor: marker.ink } : { borderColor: c.edge }]}>
      <Txt size={level > 99 ? 12 : 16} weight="poster" color={won ? marker.ink : 'ink'} maxScale={1}>{String(level)}</Txt>
    </View>
  )
}

const styles = StyleSheet.create({
  road: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { flex: 1, height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  walked: { height: 8, borderRadius: radius.pill, backgroundColor: marker.fill },
  coin: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
})
