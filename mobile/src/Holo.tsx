import { memo, useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native'
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg'
import { useGlows, type Glow } from './theme'

/** Πόσο κρατά ένας γύρος, σε ms. Αργά, ώστε να μη τραβά το μάτι. */
const ROUND = 18_000
/** Σημεία του κύκλου. Ανάμεσά τους η κίνηση είναι ευθεία, οπότε με 24 φαίνεται στρογγυλή. */
const STEPS = Array.from({ length: 25 }, (_, i) => i / 24)

/** Το holo του Dionysos Youth: απαλά φώτα πίσω από όλες τις οθόνες, που κινούνται αργά. */
export const Holo = memo(function Holo() {
  const glows = useGlows()
  const { width, height } = useWindowDimensions()
  const [time] = useState(() => new Animated.Value(0))

  useEffect(() => {
    let gone = false
    const round = Animated.loop(Animated.timing(time, { toValue: 1, duration: ROUND, easing: Easing.linear, useNativeDriver: true }))
    AccessibilityInfo.isReduceMotionEnabled().catch(() => true).then((still) => !still && !gone && round.start())
    return () => {
      gone = true
      round.stop()
    }
  }, [time])

  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {glows.map((glow, i) => <Light key={`${i}-${width}x${height}`} glow={glow} index={i} width={width} height={height} time={time} />)}
    </View>
  )
})

interface LightProps { glow: Glow; index: number; width: number; height: number; time: Animated.Value }

function Light({ glow, index, width, height, time }: LightProps) {
  const rx = glow.r * width
  const ry = rx * 1.15
  // Κάθε φως ξεκινά από άλλο σημείο του κύκλου, και γυρίζουν εναλλάξ δεξιά και αριστερά.
  const angle = (t: number) => 2 * Math.PI * (t + index * 0.37)
  const reach = width * 0.12
  const move = (at: (t: number) => number) => time.interpolate({ inputRange: STEPS, outputRange: STEPS.map(at) })
  const id = `glow-${index}`
  return (
    <Animated.View
      style={{
        position: 'absolute', left: glow.x * width - rx, top: glow.y * height - ry, width: rx * 2, height: ry * 2,
        transform: [
          { translateX: move((t) => Math.sin(angle(t)) * reach * (index % 2 ? -1 : 1)) },
          { translateY: move((t) => Math.cos(angle(t)) * reach * 0.8) },
          { scale: move((t) => 1 + Math.sin(angle(t) * 2) * 0.08) },
        ],
      }}
    >
      <Svg width={rx * 2} height={ry * 2}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor={glow.color} stopOpacity={glow.opacity} />
            <Stop offset="0.5" stopColor={glow.color} stopOpacity={glow.opacity * 0.65} />
            <Stop offset="1" stopColor={glow.color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={rx * 2} height={ry * 2} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  )
}
