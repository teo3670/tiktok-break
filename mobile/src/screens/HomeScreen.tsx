import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { Screen } from '../App'
import { SUBJECT_IDS, SUBJECTS, type Subject } from '../logic/question'
import { askPermission, guard, lockError, lockSetup, pickApps, setSubjects, subjects, testOneMinute, type LockSetup } from '../state'
import { useColors } from '../theme'
import { Btn, NotebookPage, Txt } from '../ui'
import { useTick } from '../useTick'

/** Η αρχική οθόνη: κατάσταση, μαθήματα και εξάσκηση. */
export function HomeScreen({ go }: { go: (screen: Screen) => void }) {
  useTick(1_000)
  const [on, setOn] = useState(subjects)
  const phase = guard().phase()
  const setup = lockSetup()
  const error = setup === 'ready' ? lockError() : null

  function toggle(s: Subject) {
    const next = on.includes(s) ? on.filter((x) => x !== s) : [...on, s]
    if (next.length === 0) return // μένει πάντα τουλάχιστον ένα
    setSubjects(next)
    setOn(next)
  }

  return (
    <NotebookPage>
      <Txt size={28} color="blue" bold heading>Άσκηση πρώτα</Txt>
      {phase === 'FREE' && <Setup setup={setup} />}
      {error && <Txt color="red" top={12} live>Το κλείδωμα έχει πρόβλημα: {error}</Txt>}
      {phase === 'QUIZ' && (
        <>
          <Txt size={17} top={6}>Σε περιμένει μια άσκηση.</Txt>
          <Btn title="Λύσε την άσκηση" onPress={() => go('quiz')} />
        </>
      )}
      {phase === 'LOCKED' && (
        <>
          <Txt size={17} top={6}>Το TikTok είναι κλειδωμένο. Μένουν {Math.ceil(guard().lockLeftMs() / 60_000)} λεπτά.</Txt>
          <Btn title="Δες τον χρόνο" onPress={() => go('lock')} />
        </>
      )}

      <Txt size={20} bold heading top={28}>Μαθήματα</Txt>
      {SUBJECT_IDS.map((s) => (
        <SubjectRow key={s} title={SUBJECTS[s].title} checked={on.includes(s)} onPress={() => toggle(s)} />
      ))}

      <Txt size={20} bold heading top={24}>Δοκιμή</Txt>
      <Btn title="Κάνε εξάσκηση χωρίς κλείδωμα" primary={phase === 'FREE' && (setup === 'ready' || setup === 'unsupported')} onPress={() => go('practice')} />
      {__DEV__ && phase === 'FREE' && setup === 'ready' && (
        <Btn title="Φέρε την άσκηση σε 1 λεπτό TikTok" primary={false} onPress={testOneMinute} />
      )}
      {(__DEV__ || setup === 'unsupported') && phase === 'FREE' && (
        <Btn
          title="Κάνε σαν να πέρασαν 30 λεπτά TikTok"
          primary={false}
          onPress={() => {
            guard().skipToQuiz()
            go('quiz')
          }}
        />
      )}
    </NotebookPage>
  )
}

/** Τα βήματα μέχρι να δουλέψει το κλείδωμα και, στο τέλος, τι κάνει. */
function Setup({ setup }: { setup: LockSetup }) {
  const [failed, setFailed] = useState(false)

  async function run(step: () => Promise<void>) {
    setFailed(false)
    try {
      await step()
    } catch (error) {
      console.warn('Screen Time', error)
      setFailed(true)
    }
  }

  if (setup === 'unsupported') {
    return <Txt size={17} top={6}>Δοκιμαστική έκδοση: εδώ δεν μετράει ούτε κλειδώνει το TikTok.</Txt>
  }
  if (setup === 'permission') {
    return (
      <>
        <Txt size={17} top={6}>
          Δεν μετράει ακόμη. Δώσε άδεια για τον Χρόνο επί οθόνης, ώστε να μετράει το TikTok και να το κλειδώνει.
        </Txt>
        <Btn title="Δώσε άδεια" onPress={() => run(askPermission)} />
        {failed && <Txt color="red" top={12} live>Η άδεια δεν δόθηκε. Δοκίμασε ξανά και πάτησε «Συνέχεια».</Txt>}
      </>
    )
  }
  return (
    <>
      <Txt size={17} top={6}>
        {setup === 'apps' ? 'Διάλεξε το TikTok από τη λίστα, για να ξέρει τι να μετράει.' : 'Μετράει. Μετά από 30 λεπτά TikTok θα ζητήσει μια άσκηση.'}
      </Txt>
      <Btn title={setup === 'apps' ? 'Διάλεξε το TikTok' : 'Άλλαξε εφαρμογή'} primary={setup === 'apps'} onPress={() => run(pickApps)} />
      {failed && <Txt color="red" top={12} live>Η επιλογή δεν αποθηκεύτηκε. Δοκίμασε ξανά.</Txt>}
    </>
  )
}

function SubjectRow({ title, checked, onPress }: { title: string; checked: boolean; onPress: () => void }) {
  const c = useColors()
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} accessibilityLabel={title} onPress={onPress} style={styles.row}>
      <View style={[styles.box, { borderColor: checked ? c.blue : c.edge, backgroundColor: checked ? c.blue : c.field }]}>
        {checked && <Text style={{ color: c.onBlue, fontSize: 15, lineHeight: 18, fontWeight: '700' }}>✓</Text>}
      </View>
      <Txt size={17}>{title}</Txt>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 },
  box: { width: 24, height: 24, borderRadius: 4, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
})
