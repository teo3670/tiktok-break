import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { Pressable, StyleSheet, View } from 'react-native'
import { shortTitle, SUBJECT_GROUPS, SUBJECTS, type Subject } from './logic/question'
import { radius, useColors } from './theme'
import { Eyebrow, Txt, type IconName } from './ui'

export const SUBJECT_ICONS: Record<Subject, IconName> = {
  ALG: 'calculator', ALG2: 'calculator', MATH3: 'calculator', GEO: 'triangle',
  PHYS: 'magnet', PHYS2: 'magnet', PHYS3: 'magnet', CHEM: 'flask', CHEM2: 'flask', CHEM3: 'flask',
  BIO: 'fitness', BIO3: 'fitness', HIST: 'hourglass', HIST3: 'hourglass',
  ECON: 'stats-chart', ECON3: 'stats-chart', CS3: 'terminal', JAVA: 'code-slash', PYTHON: 'logo-python',
  ESSAY: 'create', ANC: 'library', LAT3: 'reader', ENG: 'language',
}

/** Τα μαθήματα σε πλακάκια, χωρισμένα ανά τάξη. Το onChange παίρνει τη νέα επιλογή, που μπορεί να είναι και άδεια. */
export function SubjectGrid({ on, onChange }: { on: readonly Subject[]; onChange: (next: Subject[]) => void }) {
  const c = useColors()
  return (
    <View style={{ gap: 20 }}>
      {SUBJECT_GROUPS.map(({ title, subjects }) => (
        <View key={title} style={{ gap: 10 }}>
          <Eyebrow>{title}</Eyebrow>
          <View style={styles.grid}>
            {subjects.map((s) => {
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
                  <Txt size={14} weight="semibold" color={checked ? 'ink' : 'inkSoft'} maxScale={1.25}>{shortTitle(s)}</Txt>
                  <View style={styles.check}>
                    <Ionicons name={checked ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={checked ? c.blue : c.edge} />
                  </View>
                </Pressable>
              )
            })}
          </View>
        </View>
      ))}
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
