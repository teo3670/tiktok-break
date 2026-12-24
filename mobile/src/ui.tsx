import type { ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View, type TextStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, Line, Path, Pattern, Rect } from 'react-native-svg'
import { useColors, type Colors } from './theme'

const STEP = 20
const MARGIN_X = 32

/** Σελίδα από μπλε σχολικό τετράδιο: τετραγωνάκια και κόκκινο περιθώριο. */
export function NotebookPage({ children }: { children: ReactNode }) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1, backgroundColor: c.paper, paddingTop: insets.top }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
          <Defs>
            <Pattern id="grid" width={STEP} height={STEP} patternUnits="userSpaceOnUse">
              <Path d={`M${STEP} 0H0V${STEP}`} stroke={c.grid} strokeWidth={1} fill="none" />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#grid)" />
          <Line x1={MARGIN_X} x2={MARGIN_X} y1="0" y2="100%" stroke={c.margin} strokeWidth={2} />
        </Svg>
        <View style={{ paddingLeft: 48, paddingRight: 20, paddingTop: 28, paddingBottom: 32 + insets.bottom }}>
          {children}
        </View>
      </ScrollView>
    </View>
  )
}

interface TxtProps {
  children: ReactNode
  size?: number
  color?: keyof Colors
  bold?: boolean
  top?: number
  heading?: boolean
  /** Το διαβάζει το VoiceOver μόλις αλλάξει. */
  live?: boolean
  style?: TextStyle
}

export function Txt({ children, size = 16, color = 'ink', bold, top = 0, heading, live, style }: TxtProps) {
  const c = useColors()
  return (
    <Text
      accessibilityRole={heading ? 'header' : undefined}
      accessibilityLiveRegion={live ? 'polite' : undefined}
      style={[
        { color: c[color], fontSize: size, lineHeight: size * 1.35, fontWeight: bold ? '600' : '400', marginTop: top },
        style,
      ]}
    >
      {children}
    </Text>
  )
}

interface BtnProps {
  title: string
  onPress: () => void
  primary?: boolean
  top?: number
  disabled?: boolean
}

export function Btn({ title, onPress, primary = true, top = 12, disabled = false }: BtnProps) {
  const c = useColors()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary ? { backgroundColor: c.blue, borderColor: c.blue } : { backgroundColor: c.field, borderColor: c.edge },
        { marginTop: top, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
      ]}
    >
      <Text style={{ color: primary ? c.onBlue : c.ink, fontSize: 16, textAlign: primary ? 'center' : 'left' }}>{title}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: { minHeight: 52, justifyContent: 'center', borderRadius: 6, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 12 },
})
