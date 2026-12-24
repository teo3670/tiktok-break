import Ionicons from '@expo/vector-icons/Ionicons'
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react'
import {
  AccessibilityInfo, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View,
  type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, Line, LinearGradient, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg'
import { glows, hero, marker, radius, useColors, type Colors } from './theme'

export type IconName = ComponentProps<typeof Ionicons>['name']

const STEP = 20

/** Μια σελίδα με απαλά φώτα. Το footer μένει πάντα ορατό, και πάνω από το πληκτρολόγιο. */
export function Page({ children, header, footer }: { children: ReactNode; header?: ReactNode; footer?: ReactNode }) {
  const c = useColors()
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <Glows />
      <KeyboardAvoidingView
        style={{ flex: 1, paddingTop: insets.top }}
        behavior="padding"
        // Με ανοιχτό πληκτρολόγιο περισσεύει το κάτω περιθώριο της οθόνης. Κρατάμε 12 από αυτό.
        keyboardVerticalOffset={12 - Math.max(insets.bottom, 12)}
      >
        {header}
        <ScrollView
          contentContainerStyle={[styles.page, { paddingBottom: footer ? 16 : 24 + insets.bottom }]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
        {footer && <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>{footer}</View>}
      </KeyboardAvoidingView>
    </View>
  )
}

function Glows() {
  const { width, height } = useWindowDimensions()
  return (
    <Svg style={StyleSheet.absoluteFill} width={width} height={height} pointerEvents="none">
      <Defs>
        {glows.map((g, i) => (
          <RadialGradient
            key={i} id={`glow${i}`} gradientUnits="userSpaceOnUse"
            cx={g.cx * width} cy={g.cy * height} rx={g.r * width} ry={g.r * width}
          >
            <Stop offset="0" stopColor={g.color} stopOpacity={g.opacity} />
            <Stop offset="1" stopColor={g.color} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      {glows.map((_, i) => <Rect key={i} width={width} height={height} fill={`url(#glow${i})`} />)}
    </Svg>
  )
}

/**
 * Σχέδιο που γεμίζει όλη την κάρτα. Παίρνει το μέγεθος σε αριθμούς και ξαναφτιάχνεται όταν αλλάζει,
 * γιατί με width="100%" το Svg κρατά το παλιό ύψος όταν μεγαλώνει η κάρτα.
 */
function Backdrop({ children }: { children: ReactNode }) {
  const [size, setSize] = useState({ width: 0, height: 0 })
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e) => setSize(e.nativeEvent.layout)}>
      {size.width > 0 && <Svg key={`${size.width}x${size.height}`} width={size.width} height={size.height}>{children}</Svg>}
    </View>
  )
}

/** Τα τετραγωνάκια του σχολικού τετραδίου. */
function Grid({ color }: { color: string }) {
  return (
    <>
      <Defs>
        <Pattern id="grid" width={STEP} height={STEP} patternUnits="userSpaceOnUse">
          <Path d={`M${STEP} 0H0V${STEP}`} stroke={color} strokeWidth={1} fill="none" />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#grid)" />
    </>
  )
}

/** Η μπλε διαβάθμιση με τα τετραγωνάκια. Γεμίζει ό,τι την περιέχει. */
export function HeroFill() {
  return (
    <Backdrop>
      <Defs>
        <LinearGradient id="hero" x1="0" y1="0" x2="1" y2="1">
          {hero.stops.map((color, i) => <Stop key={color} offset={i / 2} stopColor={color} />)}
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#hero)" />
      <Grid color="rgba(255,255,255,0.07)" />
    </Backdrop>
  )
}

export function HeroCard({ children }: { children: ReactNode }) {
  return (
    <View style={[styles.card, { padding: 24, borderWidth: 0, backgroundColor: hero.stops[1] }]}>
      <HeroFill />
      {children}
    </View>
  )
}

/** Λευκή κάρτα. Με notebook γίνεται φύλλο τετραδίου. */
export function Card({ children, notebook, style }: { children: ReactNode; notebook?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = useColors()
  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }, notebook && { paddingLeft: 36, paddingVertical: 24 }, style]}>
      {notebook && (
        <Backdrop>
          <Grid color={c.grid} />
          <Line x1={20} x2={20} y1="0" y2="100%" stroke={c.margin} strokeWidth={2} />
        </Backdrop>
      )}
      {children}
    </View>
  )
}

interface TxtProps {
  children: ReactNode
  size?: number
  /** Όνομα χρώματος του θέματος ή έτοιμο χρώμα, για κείμενο πάνω στη διαβάθμιση. */
  color?: keyof Colors | `#${string}`
  weight?: 'regular' | 'semibold' | 'bold'
  heading?: boolean
  maxScale?: number
  style?: StyleProp<TextStyle>
}

const FAMILY = { regular: 'FiraRegular', semibold: 'FiraSemiBold', bold: 'FiraBold' } as const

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

/** Μικρή επικεφαλίδα ομάδας, με κεφαλαία χωρίς τόνους. */
export function Eyebrow({ children }: { children: string }) {
  const upper = children.normalize('NFD').replace(/\u0301/g, '').normalize('NFC').toUpperCase()
  return (
    <Text accessibilityRole="header" accessibilityLabel={children} maxFontSizeMultiplier={2} style={[styles.eyebrow, { color: useColors().eyebrow }]}>
      {upper}
    </Text>
  )
}

/** Κίτρινη ετικέτα, σαν υπογράμμιση με μαρκαδόρο. */
export function Tag({ children }: { children: string }) {
  return (
    <View style={styles.tag}>
      <Txt size={13} weight="semibold" color={marker.ink}>{children}</Txt>
    </View>
  )
}

export function IconTile({ icon, tone = 'blue', size = 44 }: { icon: IconName; tone?: 'blue' | 'red' | 'green' | 'yellow'; size?: number }) {
  const c = useColors()
  const back = { blue: c.muted, red: c.redSoft, green: c.greenSoft, yellow: marker.fill }[tone]
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.32, backgroundColor: back }]}>
      <Ionicons name={icon} size={size * 0.5} color={tone === 'yellow' ? marker.ink : c[tone]} />
    </View>
  )
}

/** Οριζόντια μπάρα. Το value είναι από 0 έως 1. */
export function Meter({ value, label }: { value: number; label: string }) {
  const c = useColors()
  return (
    <View
      accessible accessibilityRole="progressbar" accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={[styles.meter, { backgroundColor: c.muted }]}
    >
      <View style={{ width: `${Math.min(Math.max(value, 0), 1) * 100}%`, borderRadius: radius.pill, backgroundColor: c.blue }} />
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
          style={[styles.tab, value === id && { backgroundColor: c.blue }]}
        >
          <Txt size={15} weight="semibold" color={value === id ? 'onBlue' : 'blue'} maxScale={1.3} style={{ textAlign: 'center' }}>{title}</Txt>
        </Pressable>
      ))}
    </View>
  )
}

/** Επιστροφή, πάνω αριστερά. */
export function Back({ title, label = title, onPress }: { title: string; label?: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8}
      style={({ pressed }) => [styles.back, pressed && { opacity: 0.6 }]}
    >
      <Ionicons name="chevron-back" size={22} color={useColors().blue} />
      <Txt weight="semibold" color="blue" maxScale={1.4}>{title}</Txt>
    </Pressable>
  )
}

interface BtnProps {
  title: string
  onPress: () => void
  /** light και outline: πάνω στη διαβάθμιση. */
  kind?: 'primary' | 'secondary' | 'light' | 'outline'
  icon?: IconName
  disabled?: boolean
}

export function Btn({ title, onPress, kind = 'primary', icon, disabled = false }: BtnProps) {
  const c = useColors()
  const look = {
    primary: { back: c.blue, edge: c.blue, text: c.onBlue },
    secondary: { back: c.surface, edge: c.edge, text: c.blue },
    light: { back: hero.on, edge: hero.on, text: hero.ink },
    outline: { back: 'transparent', edge: 'rgba(255,255,255,0.6)', text: hero.on },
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
export function Notice({ tone, title, children }: { tone: 'red' | 'blue'; title: string; children?: string }) {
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

const styles = StyleSheet.create({
  page: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 12, gap: 16, width: '100%', maxWidth: 620, alignSelf: 'center' },
  footer: { paddingHorizontal: 20, paddingTop: 8, gap: 10, width: '100%', maxWidth: 620, alignSelf: 'center' },
  card: { borderRadius: radius.lg, borderCurve: 'continuous', borderWidth: 1, padding: 18, overflow: 'hidden' },
  eyebrow: { fontFamily: 'FiraSemiBold', fontSize: 12, lineHeight: 17, letterSpacing: 1.2 },
  tag: { alignSelf: 'flex-start', backgroundColor: marker.fill, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 4 },
  tile: { alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' },
  meter: { height: 10, borderRadius: radius.pill, overflow: 'hidden', flexDirection: 'row' },
  tabs: { flexDirection: 'row', borderRadius: radius.pill, padding: 4 },
  tab: { flex: 1, minHeight: 44, justifyContent: 'center', borderRadius: radius.pill, paddingHorizontal: 8 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  button: {
    minHeight: 52, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: 22, paddingVertical: 12,
  },
  buttonText: { fontFamily: 'FiraSemiBold', fontSize: 16, textAlign: 'center', flexShrink: 1 },
  notice: { flexDirection: 'row', gap: 10, borderRadius: radius.md, borderCurve: 'continuous', padding: 14 },
})
