import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { gradeOf, GRADES, shortTitle, type Grade, type Subject } from '../logic/question'
import { finishSetup, isSetUp, subjects } from '../state'
import { SubjectGrid } from '../SubjectGrid'
import { Poster, Ribbons, type Ribbon } from '../poster'
import { radius, useColors } from '../theme'
import { Btn, Page, Tabs, Txt } from '../ui'

/** Η πρώτη οθόνη: η τάξη ή τα μαθήματα του μαθητή. Ανοίγει ξανά από την αρχική. */
export function SetupScreen({ done }: { done: () => void }) {
  const [again] = useState(isSetUp)
  const [grade, setGrade] = useState(() => (again ? gradeOf(subjects()) : undefined))
  const [picked, setPicked] = useState<Subject[]>(() => (again ? subjects() : []))
  const [mode, setMode] = useState<'grade' | 'subjects'>(again && !grade ? 'subjects' : 'grade')
  const chosen = mode === 'grade' ? (grade?.subjects ?? []) : picked

  return (
    <Page
      bar={<Txt size={18} weight="bold" maxScale={1.3}>{again ? 'Μαθήματα' : 'Άσκηση πρώτα'}</Txt>}
      top={
        <>
          <Poster max={72} label="Τι να σε ρωτάμε;" lines={[{ text: 'Τι να σε' }, { text: 'ρωτάμε', outline: true }]} />
          {!again && <Ribbons bands={WELCOME} />}
          <Txt size={17} color="inkSoft">Διάλεξε την τάξη σου ή μόνο τα μαθήματα που θέλεις. Το αλλάζεις όποτε θέλεις.</Txt>
        </>
      }
      footer={
        <>
          <Btn
            title={again ? 'Αποθήκευση' : 'Ξεκινάμε'}
            disabled={chosen.length === 0}
            onPress={() => {
              finishSetup(chosen)
              done()
            }}
          />
          {again && <Btn kind="secondary" title="Άκυρο" onPress={done} />}
        </>
      }
    >
      <Tabs tabs={MODES} value={mode} onChange={setMode} />

      {mode === 'grade' ? (
        <View style={{ gap: 10 }} accessibilityRole="radiogroup">
          {GRADES.map((g) => <GradeRow key={g.title} grade={g} picked={g === grade} onPress={() => setGrade(g)} />)}
        </View>
      ) : (
        <SubjectGrid on={picked} onChange={setPicked} />
      )}
    </Page>
  )
}

/** Μόνο την πρώτη φορά: τι κάνει η εφαρμογή, με δυο λόγια. */
const WELCOME: readonly Ribbon[] = [
  { words: ['ΠΡΩΤΑ ΑΣΚΗΣΗ', 'ΜΕΤΑ TIKTOK'], look: 'gold', tilt: -3 },
  { words: ['30 ΛΕΠΤΑ', '2 ΕΥΚΑΙΡΙΕΣ', '1 ΩΡΑ ΚΛΕΙΔΩΜΑ', 'ΞΑΝΑ'], look: 'teal', tilt: 2, reverse: true },
]

const MODES = [['grade', 'Με την τάξη μου'], ['subjects', 'Διαλέγω μαθήματα']] as const

function GradeRow({ grade, picked, onPress }: { grade: Grade; picked: boolean; onPress: () => void }) {
  const c = useColors()
  const empty = grade.subjects.length === 0
  const about = empty ? 'Δεν έχει ακόμη ερωτήσεις' : grade.subjects.map(shortTitle).join(', ')
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${grade.title}. ${about}`}
      accessibilityState={{ checked: picked, disabled: empty }}
      disabled={empty}
      onPress={() => {
        void Haptics.selectionAsync()
        onPress()
      }}
      style={({ pressed }) => [
        styles.grade,
        { backgroundColor: empty ? 'transparent' : c.surface, borderColor: picked ? c.accent : c.edge, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Txt size={17} weight="semibold" color={empty ? 'inkSoft' : 'ink'}>{grade.title}</Txt>
        <Txt size={14} color="inkSoft">{about}</Txt>
      </View>
      {!empty && <Ionicons name={picked ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={picked ? c.accent : c.edge} />}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  grade: {
    minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10,
    borderWidth: 1.5, borderRadius: radius.md, borderCurve: 'continuous',
  },
})
