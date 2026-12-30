import Ionicons from '@expo/vector-icons/Ionicons'
import { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native'
import type { Reward } from './logic/progress'
import { marker, radius, useColors } from './theme'
import { Card, IconTile, Txt, type IconName } from './ui'

const days = (n: number) => (n === 1 ? '1 ημέρα' : `${n} ημέρες`)

/** Τα νέα της απάντησης: επίπεδο, παγώματα, παράσημα. */
export function Rewards({ reward, right }: { reward: Reward; right: boolean }) {
  const news: { icon: IconName; title: string; text?: string }[] = []
  if (reward.dailyDone) news.push({ icon: 'trophy', title: 'Τελείωσες την πρόκληση της ημέρας', text: 'Αύριο έχει καινούργια.' })
  if (reward.level) news.push({ icon: 'ribbon', title: `Έφτασες στο επίπεδο ${reward.level}` })
  if (reward.freezeUsed) news.push({ icon: 'snow', title: 'Το πάγωμα έσωσε το σερί σου' })
  if (reward.freezeWon) news.push({ icon: 'snow', title: 'Κέρδισες ένα πάγωμα', text: 'Σώζει το σερί σου αν χάσεις μία μέρα.' })
  for (const b of reward.badges) news.push({ icon: b.icon, title: `Νέο παράσημο: ${b.title}`, text: b.text })
  const party = news.length > 0 || (reward.run > 0 && reward.run % 5 === 0)

  return (
    <>
      {right && party && <Confetti />}
      {news.map((item) => (
        <Card key={item.title} style={styles.row}>
          <IconTile icon={item.icon} tone="yellow" />
          <View style={{ flex: 1 }}>
            <Txt weight="semibold">{item.title}</Txt>
            {item.text && <Txt size={14} color="inkSoft">{item.text}</Txt>}
          </View>
        </Card>
      ))}
    </>
  )
}

/** Τα XP και τα σερί της σωστής απάντησης. */
export function Earned({ reward }: { reward: Reward }) {
  return (
    <View style={styles.chips}>
      <Chip icon="star" text={`+${reward.xp} XP`} />
      {reward.streak !== null && <Chip icon="flame" text={`Σερί: ${days(reward.streak)}`} />}
      {reward.run > 1 && <Chip icon="flash" text={`${reward.run} σωστές στη σειρά`} />}
    </View>
  )
}

function Chip({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.chip} accessible accessibilityLabel={text}>
      <Ionicons name={icon} size={16} color={marker.ink} />
      <Txt size={15} weight="semibold" color={marker.ink}>{text}</Txt>
    </View>
  )
}

const PIECES = 22

/** Χαρτάκια που πέφτουν μία φορά. Δεν εμφανίζονται αν ο χρήστης έχει ζητήσει λιγότερη κίνηση. */
function Confetti() {
  const c = useColors()
  const { width, height } = useWindowDimensions()
  const [fall] = useState(() => new Animated.Value(0))
  const [show, setShow] = useState(false)
  const [pieces] = useState(() =>
    Array.from({ length: PIECES }, (_, i) => ({
      x: (i + Math.random()) / PIECES, drift: Math.random() * 80 - 40, start: Math.random() * 0.3, turns: Math.random() * 720 - 360,
    })),
  )

  useEffect(() => {
    let gone = false
    const run = Animated.timing(fall, { toValue: 1, duration: 2_200, easing: Easing.linear, useNativeDriver: true })
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => true)
      .then((still) => {
        if (still || gone) return
        setShow(true)
        run.start(() => !gone && setShow(false))
      })
    return () => {
      gone = true
      run.stop()
    }
  }, [fall])

  if (!show) return null
  const colors = [marker.fill, c.fill, c.green, c.margin]
  return (
    <View style={styles.confetti} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {pieces.map((p, i) => {
        const during = { inputRange: [p.start, p.start + 0.7], extrapolate: 'clamp' as const }
        return (
          <Animated.View
            key={i}
            style={[
              styles.piece,
              {
                left: p.x * width, backgroundColor: colors[i % colors.length],
                opacity: fall.interpolate({ inputRange: [p.start, p.start + 0.5, p.start + 0.7], outputRange: [1, 1, 0], extrapolate: 'clamp' }),
                transform: [
                  { translateY: fall.interpolate({ ...during, outputRange: [-40, height * 0.75] }) },
                  { translateX: fall.interpolate({ ...during, outputRange: [0, p.drift] }) },
                  { rotate: fall.interpolate({ ...during, outputRange: ['0deg', `${p.turns}deg`] }) },
                ],
              },
            ]}
          />
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: marker.fill, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 7 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  confetti: { position: 'absolute', top: 0, left: 0, right: 0, height: 0, zIndex: 1 },
  piece: { position: 'absolute', top: 0, width: 9, height: 14, borderRadius: 2 },
})
