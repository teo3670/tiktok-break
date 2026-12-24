import { useColorScheme } from 'react-native'

const light = {
  page: '#F3F7FD', surface: '#FFFFFF', muted: '#E9F0FB', border: '#DCE5F2', edge: '#8493AD',
  ink: '#0E1A33', inkSoft: '#46536C', blue: '#1D4FA8', onBlue: '#FFFFFF', eyebrow: '#0E5361',
  grid: '#E6EDF7', margin: '#E9A3A3',
  red: '#A11B24', redSoft: '#FBE5E6', green: '#1B6B3A', greenSoft: '#E1F2E7',
}

const dark: typeof light = {
  page: '#0B1220', surface: '#152033', muted: '#1F2D47', border: '#28374F', edge: '#7185A6',
  ink: '#EAF0FB', inkSoft: '#B4C0D4', blue: '#8FB4FF', onBlue: '#0E1A33', eyebrow: '#6FC4D8',
  grid: '#1C2940', margin: '#7D454D',
  red: '#FF9A9F', redSoft: '#3F1A21', green: '#7FD6A0', greenSoft: '#17321F',
}

export type Colors = typeof light

export const useColors = (): Colors => (useColorScheme() === 'dark' ? dark : light)

/** Η κάρτα κατάστασης και το κλείδωμα, ίδια σε φωτεινό και σκούρο θέμα. Το λευκό διαβάζεται σε όλο το πλάτος. */
export const hero = { stops: ['#152C66', '#1D4FA8', '#187384'], on: '#FFFFFF', soft: '#DCE8FA', ink: '#152C66' } as const

/** Το κίτρινο του μαρκαδόρου. */
export const marker = { fill: '#FFD45C', ink: '#3E2A04' } as const

/** Απαλά φώτα πίσω από κάθε οθόνη. Κέντρο και ακτίνα ως ποσοστό του πλάτους και του ύψους. */
export const glows = [
  { color: '#4C8DF0', opacity: 0.26, cx: 0.05, cy: 0.02, r: 0.9 },
  { color: '#E9A3A3', opacity: 0.24, cx: 1, cy: 0.2, r: 0.7 },
  { color: '#FFD45C', opacity: 0.2, cx: 0.9, cy: 0.62, r: 0.6 },
  { color: '#2AA3B5', opacity: 0.28, cx: 0.05, cy: 0.98, r: 0.75 },
] as const

export const radius = { md: 16, lg: 24, pill: 999 } as const

export const fonts = {
  FiraRegular: require('@expo-google-fonts/fira-sans/400Regular/FiraSans_400Regular.ttf'),
  FiraSemiBold: require('@expo-google-fonts/fira-sans/600SemiBold/FiraSans_600SemiBold.ttf'),
  FiraBold: require('@expo-google-fonts/fira-sans/700Bold/FiraSans_700Bold.ttf'),
}
