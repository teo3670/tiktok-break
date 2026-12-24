import { useColorScheme } from 'react-native'

const light = {
  paper: '#FBFCFE', grid: '#DFE8F3', margin: '#E9A3A3', ink: '#17233F', inkSoft: '#55617C', blue: '#1D4FA8',
  onBlue: '#FFFFFF', field: '#FFFFFF', edge: '#A9B8D0', red: '#B3261E', green: '#1B6B3A', cover: '#1B4790',
}

const dark: typeof light = {
  paper: '#121826', grid: '#1C2538', margin: '#6B3A42', ink: '#EAF0FB', inkSoft: '#A6B3CC', blue: '#8FB4FF',
  onBlue: '#0E1A33', field: '#1A2335', edge: '#4A5A78', red: '#FF9A92', green: '#7FD6A0', cover: '#14325F',
}

export type Colors = typeof light

export const useColors = (): Colors => (useColorScheme() === 'dark' ? dark : light)
