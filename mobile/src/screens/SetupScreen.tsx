import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { gradeOf, GRADES, SUBJECTS, type Grade, type Subject } from '../logic/question'
import { finishSetup, isSetUp, subjects } from '../state'
import { SubjectGrid } from '../SubjectGrid'
import { radius, useColors } from '../theme'
import { Btn, Page, Txt } from '../ui'

/** Η πρώτη οθόνη: η τάξη ή τα μαθήματα του μαθητή. Ανοίγει ξανά από την αρχική. */
export function SetupScreen({ done }: { done: () => void }) {
  const [again] = useState(isSetUp)
  const [grade, setGrade] = useState(() => (again ? gradeOf(subjects()) : undefined))
  const [picked, setPicked] = useState<Subject[]>(() => (again ? subjects() : []))
  const [mode, setMode] = useState<'grade' | 'subjects'>(again && !grade ? 'subjects' : 'grade')
  const chosen = mode === 'grade' ? (grade?.subjects ?? []) : picked

  return (
    <Page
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
      <View style={{ gap: 6 }}>
        <Txt size={28} weight="bold" heading>Τι να σε ρωτάμε;</Txt>
        <Txt color="inkSoft">Διάλεξε την τάξη σου ή μόνο τα μαθήματα που θέλεις. Το αλλάζεις όποτε θέλεις.</Txt>
      </View>

      <Switch mode={mode} onChange={setMode} />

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

const MODES = [['grade', 'Με την τάξη μου'], ['subjects', 'Διαλέγω μαθήματα']] as const

function Switch({ mode, onChange }: { mode: 'grade' | 'subjects'; onChange: (mode: 'grade' | 'subjects') => void }) {
  const c = useColors()
  return (
    <View style={[styles.switch, { backgroundColor: c.muted }]} accessibilityRole="tablist">
      {MODES.map(([id, title]) => (
        <Pressable
          key={id}
          accessibilityRole="tab"
          accessibilityLabel={title}
          accessibilityState={{ selected: mode === id }}
          onPress={() => onChange(id)}
          style={[styles.tab, mode === id && { backgroundColor: c.blue }]}
        >
          <Txt size={15} weight="semibold" color={mode === id ? 'onBlue' : 'blue'} maxScale={1.3} style={{ textAlign: 'center' }}>{title}</Txt>
        </Pressable>
      ))}
    </View>
  )
}

function GradeRow({ grade, picked, onPress }: { grade: Grade; picked: boolean; onPress: () => void }) {
  const c = useColors()
  const empty = grade.subjects.length === 0
  const about = empty ? 'Δεν έχει ακόμη ερωτήσεις' : grade.subjects.map((s) => SUBJECTS[s].title).join(', ')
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
        { backgroundColor: empty ? 'transparent' : c.surface, borderColor: picked ? c.blue : c.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Txt size={17} weight="semibold" color={empty ? 'inkSoft' : 'ink'}>{grade.title}</Txt>
        <Txt size={14} color="inkSoft">{about}</Txt>
      </View>
      {!empty && <Ionicons name={picked ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={picked ? c.blue : c.edge} />}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  switch: { flexDirection: 'row', borderRadius: radius.pill, padding: 4 },
  tab: { flex: 1, minHeight: 44, justifyContent: 'center', borderRadius: radius.pill, paddingHorizontal: 8 },
  grade: {
    minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10,
    borderWidth: 1.5, borderRadius: radius.md, borderCurve: 'continuous',
  },
})
