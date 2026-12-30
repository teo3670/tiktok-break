import { memo, useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native'
import Svg, { Text as SvgText } from 'react-native-svg'
import { ribbon, useColors } from './theme'

/** Τα μεγάλα γράμματα της εφαρμογής: κεφαλαία, γεμάτα ή μόνο περίγραμμα. */

/** Κεφαλαία χωρίς τόνους. Τα διαλυτικά μένουν. */
export const caps = (s: string) => s.normalize('NFD').replace(/\u0301/g, '').normalize('NFC').toUpperCase()

/** Το πλάτος κάθε γράμματος του Geologica ExtraBold, σε εκατοστά του μεγέθους. */
const WIDTHS: Record<number, string> = {
  28: ' ', 27: '΄', 29: '’', 31: ':', 34: 'ΙΪ', 47: '1', 54: 'Γ', 58: 'Τ7', 59: 'ΖΣ35', 60: '24', 61: '8', 64: 'ΕΞ9', 65: '6+',
  66: 'ΡΥΫ', 67: 'Β', 69: '0', 70: 'Χ', 72: 'ΔΛ', 74: 'Α', 75: 'Κ', 78: 'ΗΠ', 79: 'Ν', 82: 'ΘΟ', 83: 'Ω', 90: 'ΦΨ', 94: 'Μ', 105: '%',
}
const widthOf = new Map(Object.entries(WIDTHS).flatMap(([w, letters]) => [...letters].map((l) => [l, Number(w) / 100] as const)))
const TRACK = -0.03
const CAP = 0.7

/** Πόσο πλάτος πιάνει το κείμενο, σε πολλαπλάσια του μεγέθους του. */
const measure = (text: string) => [...text].reduce((sum, l) => sum + (widthOf.get(l) ?? 0.75) + TRACK, 0)

interface PosterProps {
  /** Κάθε γραμμή μεγαλώνει μέχρι να πιάσει όλο το πλάτος. */
  lines: readonly { text: string; outline?: boolean }[]
  /** Τι διαβάζει το VoiceOver στη θέση των γραμμών. */
  label: string
  max?: number
  color?: 'ink' | 'red' | 'green'
}

/** Τίτλος σαν αφίσα. */
export function Poster({ lines, label, max = 96, color = 'ink' }: PosterProps) {
  const c = useColors()
  const [width, setWidth] = useState(0)
  return (
    <View
      accessible accessibilityRole="header" accessibilityLabel={label} accessibilityLanguage="el-GR"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ gap: 10, alignSelf: 'stretch' }}
    >
      {width > 0 && lines.map(({ text, outline }, i) => {
        const word = caps(text)
        const size = Math.min((width - 4) / measure(word), max)
        const height = Math.ceil(size * CAP) + 6
        return (
          <Svg key={i} width={width} height={height}>
            {/* Το κενό πριν από το πρώτο γράμμα μεγαλώνει μαζί του. Το αφαιρούμε, ώστε ο τίτλος να ξεκινά εκεί που ξεκινά και το κείμενο. */}
            <Words text={word} x={1 - size * 0.045} y={height - 3} size={size} color={c[color]} outline={outline} />
          </Svg>
        )
      })}
    </View>
  )
}

interface WordsProps { text: string; x: number; y: number; size: number; color: string; outline?: boolean }

/** Κάθε λέξη έχει δική της θέση, γιατί το Android στενεύει το κενό ανάμεσά τους. */
function Words({ text, x, y, size, color, outline }: WordsProps) {
  const words = text.split(' ')
  return words.map((word, i) => (
    <SvgText key={i} x={x + measure(words.slice(0, i).map((w) => `${w} `).join('')) * size} y={y} {...letters(size, color, outline)}>{word}</SvgText>
  ))
}

/** Ο χρόνος που μένει, σε όλο το πλάτος. Κάθε ψηφίο έχει τη δική του σταθερή θέση, ώστε να μη χορεύουν όσο αλλάζουν. */
export function Countdown({ time, label }: { time: string; label: string }) {
  const c = useColors()
  const [width, setWidth] = useState(0)
  const slot = (l: string) => (widthOf.get(l === ':' ? ':' : '0') ?? 0) + TRACK
  const size = Math.min(width / [...time].reduce((sum, l) => sum + slot(l), 0), 170)
  const height = Math.ceil(size * CAP) + 4
  return (
    <View accessible accessibilityRole="timer" accessibilityLabel={label} accessibilityLanguage="el-GR" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ alignSelf: 'stretch' }}>
      {width > 0 && (
        <Svg width={width} height={height}>
          {[...time].map((l, i) => (
            <SvgText
              key={i} textAnchor="middle" y={height - 2} {...letters(size, c.ink)}
              x={([...time].slice(0, i).reduce((sum, before) => sum + slot(before), 0) + slot(l) / 2) * size}
            >
              {l}
            </SvgText>
          ))}
        </Svg>
      )}
    </View>
  )
}

const letters = (size: number, color: string, outline = false) => ({
  fontFamily: 'Poster', fontSize: size, letterSpacing: size * TRACK,
  fill: outline ? 'none' : color, stroke: outline ? color : 'none', strokeWidth: outline ? Math.max(size / 34, 1.2) : 0,
})

export interface Ribbon {
  /** Τα μισά γράφονται γεμάτα και τα μισά με περίγραμμα, εναλλάξ. */
  words: readonly string[]
  look: keyof typeof ribbon
  /** Κλίση σε μοίρες. */
  tilt: number
  /** Κυλά προς τα δεξιά. */
  reverse?: boolean
}

/** Τι κάνει η εφαρμογή, με δυο λόγια. Στην αρχική, και στη ρύθμιση την πρώτη φορά. */
export const INTRO: readonly Ribbon[] = [
  { words: ['ΠΡΩΤΑ ΑΣΚΗΣΗ', 'ΜΕΤΑ TIKTOK'], look: 'gold', tilt: -3 },
  { words: ['30 ΛΕΠΤΑ', '2 ΕΥΚΑΙΡΙΕΣ', '1 ΩΡΑ ΚΛΕΙΔΩΜΑ', 'ΞΑΝΑ'], look: 'teal', tilt: 2, reverse: true },
]
const BAND = 46
const LETTER = 27
const GAP = 24
/** Σημεία το δευτερόλεπτο. */
const SPEED = 26

/** Λοξές κορδέλες που κυλούν αργά, από άκρη σε άκρη. Διακοσμητικές: το VoiceOver τις προσπερνά. */
export const Ribbons = memo(function Ribbons({ bands }: { bands: readonly Ribbon[] }) {
  return (
    <View style={styles.ribbons} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {bands.map((band, i) => <Band key={i} {...band} />)}
    </View>
  )
})

function Band({ words, look, tilt, reverse }: Ribbon) {
  const screen = useWindowDimensions().width
  const { back, text } = ribbon[look]
  const [shift] = useState(() => new Animated.Value(0))
  // Μία σειρά από τις λέξεις. Τα αντίγραφά της είναι δίπλα δίπλα, οπότε μόλις κυλήσει κατά το πλάτος της ξαναρχίζει χωρίς να φαίνεται.
  const starts: number[] = []
  let run = 0
  for (const word of words) {
    starts.push(run)
    run += measure(word) * LETTER + GAP
  }
  const wide = screen + 120
  const copies = Math.ceil(wide / run) + 1

  useEffect(() => {
    let gone = false
    const roll = Animated.loop(Animated.timing(shift, { toValue: 1, duration: (run / SPEED) * 1000, easing: Easing.linear, useNativeDriver: true }))
    AccessibilityInfo.isReduceMotionEnabled().catch(() => true).then((still) => !still && !gone && roll.start())
    return () => {
      gone = true
      roll.stop()
    }
  }, [shift, run])

  return (
    <View style={[styles.band, { width: wide, backgroundColor: back, transform: [{ rotate: `${tilt}deg` }] }]}>
      <Animated.View style={{ transform: [{ translateX: shift.interpolate({ inputRange: [0, 1], outputRange: reverse ? [-run, 0] : [0, -run] }) }] }}>
        <Svg width={run * copies} height={BAND}>
          {Array.from({ length: copies }, (_, n) => words.map((word, i) => (
            <Words key={`${n}-${i}`} text={word} x={n * run + starts[i]} y={(BAND + LETTER * CAP) / 2} size={LETTER} color={text} outline={i % 2 === 1} />
          )))}
        </Svg>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  // Βγαίνουν έξω από τα περιθώρια της σελίδας, μέχρι τις άκρες της οθόνης.
  ribbons: { alignSelf: 'center', alignItems: 'center', gap: 8, paddingVertical: 14 },
  band: { height: BAND, overflow: 'hidden', justifyContent: 'center' },
})
