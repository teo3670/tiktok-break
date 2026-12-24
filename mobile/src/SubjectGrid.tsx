import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { Pressable, StyleSheet, View } from 'react-native'
import { SUBJECT_IDS, SUBJECTS, type Subject } from './logic/question'
import { radius, useColors } from './theme'
import { Txt, type IconName } from './ui'

export const SUBJECT_ICONS: Record<Subject, IconName> = {
  ALG: 'calculator', GEO: 'triangle', PHYS: 'magnet', CHEM: 'flask', ECON: 'stats-chart', ESSAY: 'create', JAVA: 'code-slash',
}

/** Τα μαθήματα σε πλακάκια. Το onChange παίρνει τη νέα επιλογή, που μπορεί να είναι και άδεια. */
export function SubjectGrid({ on, onChange }: { on: readonly Subject[]; onChange: (next: Subject[]) => void }) {
  const c = useColors()
  return (
    <View style={styles.grid}>
      {SUBJECT_IDS.map((s) => {
        const checked = on.includes(s)
        return (
          <Pressable
            key={s}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
            accessibilityLabel={SUBJECTS[s].title}
            onPress={() => {
              void Haptics.selectionAsync()
              onChange(checked ? on.filter((x) => x !== s) : [...on, s])
            }}
            style={({ pressed }) => [
              styles.subject,
              { backgroundColor: checked ? c.surface : 'transparent', borderColor: checked ? c.blue : c.edge, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Ionicons name={SUBJECT_ICONS[s]} size={26} color={checked ? c.blue : c.inkSoft} />
            <Txt size={14} weight="semibold" color={checked ? 'ink' : 'inkSoft'} maxScale={1.25}>{SUBJECTS[s].title}</Txt>
            <View style={styles.check}>
              <Ionicons name={checked ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={checked ? c.blue : c.edge} />
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  subject: {
    flexBasis: '30%', flexGrow: 1, minHeight: 96, alignItems: 'center', justifyContent: 'center', gap: 8,
    borderWidth: 1.5, borderRadius: radius.md, borderCurve: 'continuous', paddingTop: 14, paddingBottom: 10, paddingHorizontal: 4,
  },
  check: { position: 'absolute', top: 6, right: 6 },
})
