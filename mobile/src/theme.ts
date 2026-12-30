import { useColorScheme } from 'react-native'

/** Τα χρώματα του Dionysos Youth. Το gold είναι το χρυσό για εικονίδια και γράμματα πάνω στο φόντο. */
const light = {
  page: '#F3F7FB', surface: '#FFFFFF', muted: '#EDF5FB', border: '#E2E8F0', edge: '#74859A',
  ink: '#020618', inkSoft: '#414E5D', accent: '#0E5361', fill: '#187384', onFill: '#F7FBFD',
  track: 'rgba(18,50,96,0.14)', gold: '#744600', grid: '#E4EFF5', margin: '#E79AA6',
  red: '#9A0A20', redSoft: '#FBE3E6', green: '#3F6B1F', greenSoft: '#E8F1DC',
}

const dark: typeof light = {
  page: '#0B1220', surface: '#152033', muted: '#1D2A41', border: '#28374F', edge: '#74859A',
  ink: '#E6EDF5', inkSoft: '#B4C0CF', accent: '#6FC4D8', fill: '#187384', onFill: '#F7FBFD',
  track: 'rgba(230,237,245,0.18)', gold: '#F2C062', grid: '#1D2B42', margin: '#7D454D',
  red: '#FF9AA4', redSoft: '#3F1A21', green: '#8CC66A', greenSoft: '#1E3319',
}

export type Colors = typeof light

export const useColors = (): Colors => (useColorScheme() === 'dark' ? dark : light)

export interface Glow { color: string; opacity: number; /** Κέντρο και ακτίνα, σε μέρη του πλάτους και του ύψους της οθόνης. */ x: number; y: number; r: number }

const TEAL = '#008EA3', VINE = '#7B9027', SUN = '#F2B313', NAVY = '#013357'

/** Τα φώτα του holo, με τις ίδιες τιμές που έχουν στο Dionysos Youth. */
const glowsLight: readonly Glow[] = [
  { color: TEAL, opacity: 0.17, x: 0.05, y: 0.02, r: 0.85 },
  { color: VINE, opacity: 0.14, x: 1, y: 0.12, r: 0.75 },
  { color: SUN, opacity: 0.12, x: 0.85, y: 0.5, r: 0.5 },
  { color: NAVY, opacity: 0.1, x: 0, y: 0.62, r: 0.6 },
  { color: VINE, opacity: 0.27, x: 0.05, y: 1, r: 0.55 },
  { color: SUN, opacity: 0.21, x: 0.5, y: 1.02, r: 0.4 },
  { color: TEAL, opacity: 0.27, x: 0.98, y: 0.97, r: 0.55 },
]
const glowsDark: readonly Glow[] = [
  { color: TEAL, opacity: 0.23, x: 0.05, y: 0, r: 0.9 },
  { color: VINE, opacity: 0.18, x: 1, y: 0.14, r: 0.75 },
  { color: SUN, opacity: 0.14, x: 0.8, y: 0.52, r: 0.45 },
  { color: TEAL, opacity: 0.14, x: 0, y: 0.7, r: 0.55 },
  { color: VINE, opacity: 0.27, x: 0.05, y: 1, r: 0.55 },
  { color: SUN, opacity: 0.18, x: 0.5, y: 1.02, r: 0.4 },
  { color: TEAL, opacity: 0.27, x: 0.98, y: 0.97, r: 0.55 },
]
export const useGlows = () => (useColorScheme() === 'dark' ? glowsDark : glowsLight)

/** Το χρυσό. Μόνο για ό,τι κερδίζει ή μετράει ο μαθητής. */
export const marker = { fill: '#EFAD32', ink: '#3E2104' } as const

/** Οι κορδέλες, ίδιες σε φωτεινό και σκούρο θέμα. */
export const ribbon = { teal: { back: '#187384', text: '#F7FBFD' }, gold: { back: marker.fill, text: marker.ink } } as const

export const radius = { sm: 10, md: 14, pill: 999 } as const

export const fonts = {
  FiraRegular: require('@expo-google-fonts/fira-sans/400Regular/FiraSans_400Regular.ttf'),
  FiraSemiBold: require('@expo-google-fonts/fira-sans/600SemiBold/FiraSans_600SemiBold.ttf'),
  FiraBold: require('@expo-google-fonts/fira-sans/700Bold/FiraSans_700Bold.ttf'),
  // Geologica ExtraBold με ελληνικά και λατινικά. Τα σχήματα κάθε γράμματος είναι ενωμένα, ώστε το περίγραμμα να μη δείχνει γραμμές μέσα στο Μ.
  Poster: require('../assets/fonts/Poster.ttf'),
}
