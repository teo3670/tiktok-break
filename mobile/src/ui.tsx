import Ionicons from '@expo/vector-icons/Ionicons'
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react'
import {
  AccessibilityInfo, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View,
  type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, Line, Path, Pattern, Rect } from 'react-native-svg'
import { caps } from './poster'
import { marker, radius, useColors, type Colors } from './theme'

export type IconName = ComponentProps<typeof Ionicons>['name']

const STEP = 20

interface PageProps {
  children: ReactNode
  /** Μένει πάντα πάνω. */
  bar: ReactNode
  /** Ο τίτλος και ό,τι τον συνοδεύει. Κυλά μαζί με τη σελίδα. */
  top: ReactNode
  footer?: ReactNode
}

/** Μία οθόνη, διάφανη πάνω στο holo. Το footer μένει πάντα ορατό, και πάνω από το πληκτρολόγιο. */
export function Page({ children, bar, top, footer }: PageProps) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  // Η γραμμή κάτω από τη μπάρα φαίνεται μόνο όταν περνά κάτι από κάτω της.
  const [scrolled, setScrolled] = useState(false)
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingTop: insets.top, borderBottomWidth: 1, borderBottomColor: scrolled ? c.track : 'transparent' }}>
        <View style={styles.bar}>{bar}</View>
      </View>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        // Με ανοιχτό πληκτρολόγιο περισσεύει το κάτω περιθώριο της οθόνης. Κρατάμε 12 από αυτό.
        keyboardVerticalOffset={12 - Math.max(insets.bottom, 12)}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingBottom: footer ? 16 : 24 + insets.bottom }}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={32}
          onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 4)}
        >
          <View style={styles.top}>{top}</View>
          <View style={styles.page}>{children}</View>
        </ScrollView>
        {footer && (
          <View style={{ borderTopWidth: 1, borderTopColor: c.track }}>
            <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>{footer}</View>
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  )
}

/** Φύλλο τετραδίου: τετραγωνάκια και κόκκινο περιθώριο. */
export function Sheet({ children }: { children: ReactNode }) {
  const c = useColors()
  // Το Svg παίρνει το μέγεθος σε αριθμούς, γιατί με height="100%" κρατά το παλιό ύψος όταν μεγαλώνει το φύλλο.
  const [size, setSize] = useState({ width: 0, height: 0 })
  return (
    <View style={[styles.card, styles.sheet, { backgroundColor: c.surface, borderColor: c.border }]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e) => setSize(e.nativeEvent.layout)}>
        {size.width > 0 && (
          <Svg key={`${size.width}x${size.height}`} width={size.width} height={size.height}>
            <Defs>
              <Pattern id="grid" width={STEP} height={STEP} patternUnits="userSpaceOnUse">
                <Path d={`M${STEP} 0H0V${STEP}`} stroke={c.grid} strokeWidth={1} fill="none" />
              </Pattern>
            </Defs>
            <Rect width={size.width} height={size.height} fill="url(#grid)" />
            <Line x1={20} x2={20} y1={0} y2={size.height} stroke={c.margin} strokeWidth={2} />
          </Svg>
        )}
      </View>
      {children}
    </View>
  )
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors()
  return <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }, style]}>{children}</View>
}

interface TxtProps {
  children: ReactNode
  size?: number
  /** Όνομα χρώματος του θέματος ή έτοιμο χρώμα, για κείμενο πάνω στο χρυσό. */
  color?: keyof Colors | `#${string}`
  weight?: 'regular' | 'semibold' | 'bold' | 'poster'
  heading?: boolean
  maxScale?: number
  style?: StyleProp<TextStyle>
}

const FAMILY = { regular: 'FiraRegular', semibold: 'FiraSemiBold', bold: 'FiraBold', poster: 'Poster' } as const

export function Txt({ children, size = 16, color = 'ink', weight = 'regular', heading, maxScale, style }: TxtProps) {
  const c = useColors()
  return (
    <Text
      accessibilityRole={heading ? 'header' : undefined}
      accessibilityLanguage="el-GR"
      maxFontSizeMultiplier={maxScale ?? (size >= 24 ? 1.5 : 2)}
      style={[
        { color: color.startsWith('#') ? color : c[color as keyof Colors], fontSize: size, lineHeight: Math.round(size * 1.35), fontFamily: FAMILY[weight] },
        style,
      ]}
    >
      {children}
    </Text>
  )
}

/** Τίτλος ομάδας, με κεφαλαία χωρίς τόνους. */
export function Heading({ children }: { children: string }) {
  return (
    <Text
      accessibilityRole="header" accessibilityLabel={children} accessibilityLanguage="el-GR" maxFontSizeMultiplier={1.5}
      style={[styles.heading, { color: useColors().ink }]}
    >
      {caps(children)}
    </Text>
  )
}

/** Τι είναι το κείμενο που ακολουθεί. */
export const Label = ({ children }: { children: string }) => <Txt size={14} weight="semibold" color="accent">{children}</Txt>

/** Κίτρινη ετικέτα, σαν υπογράμμιση με μαρκαδόρο. */
export function Tag({ children }: { children: string }) {
  return (
    <View style={styles.tag}>
      <Txt size={13} weight="semibold" color={marker.ink}>{children}</Txt>
    </View>
  )
}

export function IconTile({ icon, tone = 'accent', size = 44 }: { icon: IconName; tone?: 'accent' | 'red' | 'green' | 'yellow'; size?: number }) {
  const c = useColors()
  const back = { accent: c.muted, red: c.redSoft, green: c.greenSoft, yellow: marker.fill }[tone]
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.32, backgroundColor: back }]}>
      <Ionicons name={icon} size={size * 0.5} color={tone === 'yellow' ? marker.ink : c[tone]} />
    </View>
  )
}

/** Διακόπτης ανάμεσα σε δύο ή περισσότερες όψεις. */
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void }) {
  const c = useColors()
  return (
    <View style={[styles.tabs, { backgroundColor: c.muted }]} accessibilityRole="tablist">
      {tabs.map(([id, title]) => (
        <Pressable
          key={id}
          accessibilityRole="tab"
          accessibilityLabel={title}
          accessibilityState={{ selected: value === id }}
          onPress={() => onChange(id)}
          style={[styles.tab, value === id && { backgroundColor: c.fill }]}
        >
          <Txt size={15} weight="semibold" color={value === id ? 'onFill' : 'ink'} maxScale={1.3} style={{ textAlign: 'center' }}>{title}</Txt>
        </Pressable>
      ))}
    </View>
  )
}

/** Επιστροφή, πάνω αριστερά. */
export function Back({ title, label = title, onPress }: { title: string; label?: string; onPress: () => void }) {
  const c = useColors()
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8}
      style={({ pressed }) => [styles.back, pressed && { opacity: 0.6 }]}
    >
      <Ionicons name="chevron-back" size={22} color={c.ink} />
      <Txt weight="semibold" maxScale={1.4}>{title}</Txt>
    </Pressable>
  )
}

interface BtnProps {
  title: string
  onPress: () => void
  kind?: 'primary' | 'secondary'
  icon?: IconName
  disabled?: boolean
}

export function Btn({ title, onPress, kind = 'primary', icon, disabled = false }: BtnProps) {
  const c = useColors()
  const look = {
    primary: { back: c.fill, edge: c.fill, text: c.onFill },
    secondary: { back: c.surface, edge: c.ink, text: c.ink },
  }[kind]
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: look.back, borderColor: look.edge, opacity: disabled ? 0.45 : pressed ? 0.75 : 1 },
      ]}
    >
      {icon && <Ionicons name={icon} size={19} color={look.text} />}
      <Text maxFontSizeMultiplier={1.8} style={[styles.buttonText, { color: look.text }]}>{title}</Text>
    </Pressable>
  )
}

/** Μήνυμα με χρώμα και εικονίδιο. Το διαβάζει και το VoiceOver μόλις αλλάξει. */
export function Notice({ tone, title, children }: { tone: 'red' | 'accent'; title: string; children?: string }) {
  const c = useColors()
  const spoken = children ? `${title} ${children}` : title
  useEffect(() => {
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(spoken)
  }, [spoken])
  return (
    <View accessible accessibilityLabel={spoken} accessibilityLiveRegion="polite" style={[styles.notice, { backgroundColor: tone === 'red' ? c.redSoft : c.muted }]}>
      <Ionicons name={tone === 'red' ? 'alert-circle' : 'information-circle'} size={22} color={c[tone]} />
      <View style={{ flex: 1, gap: 4 }}>
        <Txt size={15} weight="semibold" color={tone}>{title}</Txt>
        {children && <Txt size={15}>{children}</Txt>}
      </View>
    </View>
  )
}

const WIDE = { width: '100%', maxWidth: 620, alignSelf: 'center' } as const

const styles = StyleSheet.create({
  bar: { ...WIDE, minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 20 },
  top: { ...WIDE, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, gap: 16 },
  page: { ...WIDE, flexGrow: 1, paddingHorizontal: 20, paddingTop: 16, gap: 16 },
  footer: { ...WIDE, paddingHorizontal: 20, paddingTop: 12, gap: 10 },
  card: { borderRadius: radius.md, borderCurve: 'continuous', borderWidth: 1, padding: 18, overflow: 'hidden' },
  sheet: { paddingLeft: 36, paddingVertical: 22, gap: 10 },
  heading: { fontFamily: 'Poster', fontSize: 24, lineHeight: 30, letterSpacing: -0.6, marginTop: 12 },
  tag: { alignSelf: 'flex-start', backgroundColor: marker.fill, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 4 },
  tile: { alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' },
  tabs: { flexDirection: 'row', borderRadius: radius.sm + 4, borderCurve: 'continuous', padding: 4 },
  tab: { flex: 1, minHeight: 44, justifyContent: 'center', borderRadius: radius.sm, borderCurve: 'continuous', paddingHorizontal: 8 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, marginLeft: -6 },
  button: {
    minHeight: 54, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.md, borderCurve: 'continuous', borderWidth: 1.5, paddingHorizontal: 22, paddingVertical: 12,
  },
  buttonText: { fontFamily: 'FiraSemiBold', fontSize: 17, textAlign: 'center', flexShrink: 1 },
  notice: { flexDirection: 'row', gap: 10, borderRadius: radius.md, borderCurve: 'continuous', padding: 14 },
})
