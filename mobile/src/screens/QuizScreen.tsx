import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import type { Screen } from '../App'
import { fmt } from '../logic/generators'
import { MAX_ATTEMPTS } from '../logic/guard'
import { isChoice, isCorrect, parseAnswer, sourceOf, SUBJECTS, type Question } from '../logic/question'
import { clearPending, guard, newQuestion, openTikTok, pendingQuestion, rejectedAnswer, setRejectedAnswer } from '../state'
import { radius, useColors } from '../theme'
import { Btn, Card, Eyebrow, IconTile, Notice, Page, Txt } from '../ui'

interface Props {
  /** Απλή εξάσκηση, χωρίς κλείδωμα. */
  practice: boolean
  go: (screen: Screen) => void
}

/** Κρατά το «=» και τις μονάδες, όπως 11 m/s, στην ίδια γραμμή με ό,τι έχουν δίπλα τους. */
const unbroken = (s: string) => s.replaceAll(' = ', '\u00a0=\u00a0').replaceAll('/', '/\u2060').replace(/(\d) (?=[A-Za-zμΩ°])/g, '$1\u00a0')

export function QuizScreen({ practice, go }: Props) {
  const [question, setQuestion] = useState(() => (practice ? newQuestion() : pendingQuestion()))
  // Επιστροφή μετά το πρώτο λάθος: η λάθος επιλογή μένει σβησμένη.
  const [rejected, setRejected] = useState(() => (practice ? null : rejectedAnswer()))
  const [result, setResult] = useState<'right' | 'wrong' | null>(null)

  function submit(given: number) {
    if (result) return
    if (isCorrect(question, given)) {
      if (!practice) guard().correct()
      finish('right')
      return
    }
    const left = practice ? (rejected === null ? MAX_ATTEMPTS - 1 : 0) : guard().wrong()
    if (left > 0) {
      if (!practice) setRejectedAnswer(given)
      setRejected(given)
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
    } else finish('wrong')
  }

  function finish(outcome: 'right' | 'wrong') {
    if (!practice) clearPending()
    Keyboard.dismiss()
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType[outcome === 'right' ? 'Success' : 'Error'])
    setResult(outcome)
  }

  function another() {
    setQuestion(newQuestion())
    setRejected(null)
    setResult(null)
  }

  // Το key ξεκινά κάθε οθόνη από την αρχή της σελίδας.
  return result ? (
    <Result key="result" question={question} right={result === 'right'} practice={practice} go={go} another={another} />
  ) : (
    <Exercise key={question.id + question.text} question={question} practice={practice} rejected={rejected} submit={submit} go={go} />
  )
}

interface ExerciseProps extends Props {
  question: Question
  rejected: number | null
  submit: (given: number) => void
}

const LETTERS = ['Α', 'Β', 'Γ', 'Δ', 'Ε', 'ΣΤ']

function Exercise({ question, practice, rejected, submit, go }: ExerciseProps) {
  const [input, setInput] = useState('')
  // Η επιλογή δεν μετράει μέχρι τον έλεγχο: ένα λάθος άγγιγμα δεν κοστίζει ευκαιρία.
  const [picked, setPicked] = useState<number | null>(null)
  const [note, setNote] = useState<'invalid' | 'repeated' | null>(null)
  const choice = isChoice(question)

  function check(text: string) {
    if (choice) {
      if (picked === null) return
      setPicked(null)
      submit(picked)
      return
    }
    const value = parseAnswer(text)
    if (value === null) return setNote('invalid')
    if (value === rejected) return setNote('repeated')
    setNote(null)
    setInput('')
    submit(value)
  }

  return (
    <Page
      header={<Bar practice={practice} left={rejected === null ? MAX_ATTEMPTS : MAX_ATTEMPTS - 1} close={() => go('home')} />}
      footer={
        <>
          {/* Μαζί με το κουμπί, ώστε να μην κρύβεται ποτέ πίσω από το πληκτρολόγιο. */}
          {!choice && <NumberField value={input} onChange={setInput} onSubmit={check} />}
          <Btn title="Έλεγχος απάντησης" disabled={choice ? picked === null : input === ''} onPress={() => check(input)} />
        </>
      }
    >
      <Card notebook style={{ gap: 10 }}>
        <Eyebrow>{SUBJECTS[question.subject].title}</Eyebrow>
        <Txt size={20} weight="semibold">{unbroken(question.text)}</Txt>
        {question.code && <Code>{question.code}</Code>}
        <Source question={question} />
      </Card>

      {note === 'invalid' && (
        <Notice tone="blue" title="Γράψε έναν αριθμό.">Για παράδειγμα 12 ή −3 ή 2,5. Η ευκαιρία σου δεν χάθηκε.</Notice>
      )}
      {note !== 'invalid' && rejected !== null && (
        <Notice tone="red" title={note === 'repeated' ? 'Αυτό το δοκίμασες ήδη. Μένει 1 ευκαιρία.' : 'Δεν είναι σωστό. Μένει 1 ευκαιρία.'}>
          {`Βοήθεια: ${question.hint}`}
        </Notice>
      )}

      {choice && (
        <View style={{ gap: 10 }} accessibilityRole="radiogroup">
          {question.options.map((option, i) => (
            <Option key={option} letter={LETTERS[i] ?? ''} text={option} picked={picked === i} wrong={rejected === i} onPress={() => setPicked(i)} />
          ))}
        </View>
      )}
    </Page>
  )
}

/** Έξοδος αριστερά, ευκαιρίες δεξιά. */
function Bar({ practice, left, close }: { practice: boolean; left: number; close: () => void }) {
  const c = useColors()
  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={practice ? 'Τέλος εξάσκησης' : 'Αργότερα'}
        onPress={close}
        hitSlop={8}
        style={({ pressed }) => [styles.close, pressed && { opacity: 0.6 }]}
      >
        <Ionicons name="chevron-back" size={22} color={c.blue} />
        <Txt weight="semibold" color="blue" maxScale={1.4}>{practice ? 'Τέλος' : 'Αργότερα'}</Txt>
      </Pressable>
      <View style={styles.close} accessible accessibilityLabel={left === 1 ? 'Μένει 1 ευκαιρία' : `Έχεις ${left} ευκαιρίες`}>
        <Txt size={14} color="inkSoft" maxScale={1.4}>{left === 1 ? '1 ευκαιρία' : `${left} ευκαιρίες`}</Txt>
        {Array.from({ length: MAX_ATTEMPTS }, (_, i) => (
          <Ionicons key={i} name={i < left ? 'heart' : 'heart-outline'} size={20} color={c.red} />
        ))}
      </View>
    </View>
  )
}

/** Κώδικας με σταθερό πλάτος. Οι μεγάλες γραμμές κυλούν στο πλάι, δεν σπάνε. */
function Code({ children }: { children: string }) {
  const c = useColors()
  return (
    <ScrollView horizontal style={[styles.code, { backgroundColor: c.muted }]} contentContainerStyle={{ padding: 12 }}>
      <Text accessibilityLanguage="en" maxFontSizeMultiplier={1.5} style={[styles.codeText, { color: c.ink }]}>{children}</Text>
    </ScrollView>
  )
}

function Source({ question }: { question: Question }) {
  const source = sourceOf(question)
  return source === '' ? null : <Txt size={13} color="inkSoft">{source}</Txt>
}

interface OptionProps {
  letter: string
  text: string
  picked: boolean
  wrong: boolean
  onPress: () => void
}

function Option({ letter, text, picked, wrong, onPress }: OptionProps) {
  const c = useColors()
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={wrong ? `${text}, λάθος` : text}
      accessibilityState={{ checked: picked, disabled: wrong }}
      disabled={wrong}
      onPress={() => {
        void Haptics.selectionAsync()
        onPress()
      }}
      style={({ pressed }) => [
        styles.option,
        { backgroundColor: wrong ? c.redSoft : picked ? c.muted : c.surface, borderColor: wrong ? c.red : picked ? c.blue : c.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <View style={[styles.letter, { backgroundColor: picked ? c.blue : c.muted }, wrong && { backgroundColor: 'transparent' }]}>
        {wrong
          ? <Ionicons name="close" size={22} color={c.red} />
          : <Txt size={15} weight="bold" color={picked ? 'onBlue' : 'blue'} maxScale={1.3}>{letter}</Txt>}
      </View>
      <Txt size={17} color={wrong ? 'red' : 'ink'} style={{ flex: 1 }}>{unbroken(text)}</Txt>
    </Pressable>
  )
}

function NumberField({ value, onChange, onSubmit }: { value: string; onChange: (s: string) => void; onSubmit: (s: string) => void }) {
  const c = useColors()
  const negative = /^[-−–—]/.test(value)
  return (
    <View style={[styles.field, { backgroundColor: c.surface, borderColor: c.edge }]}>
      {/* Το αριθμητικό πληκτρολόγιο του iPhone δεν έχει «−». */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={negative ? 'Κάνε τον αριθμό θετικό' : 'Κάνε τον αριθμό αρνητικό'}
        onPress={() => onChange(negative ? value.slice(1) : `−${value}`)}
        style={({ pressed }) => [styles.sign, { backgroundColor: c.muted, opacity: pressed ? 0.6 : 1 }]}
      >
        <Txt size={20} weight="semibold" color="blue" maxScale={1.3}>±</Txt>
      </Pressable>
      <TextInput
        accessibilityLabel="Η απάντησή σου"
        value={value}
        onChangeText={(text) => onChange(text.replace(/[^0-9.,\-−–—]/g, ''))}
        // Το κείμενο του συμβάντος, όχι το value: με γρήγορο Enter το value δεν έχει ακόμη το τελευταίο ψηφίο.
        onSubmitEditing={(e) => onSubmit(e.nativeEvent.text)}
        submitBehavior="submit"
        placeholder="Η απάντησή σου"
        placeholderTextColor={c.inkSoft}
        keyboardType="decimal-pad"
        autoCorrect={false}
        maxFontSizeMultiplier={1.5}
        style={[styles.input, { color: c.ink }]}
      />
    </View>
  )
}

interface ResultProps extends Props {
  question: Question
  right: boolean
  another: () => void
}

function Result({ question, right, practice, go, another }: ResultProps) {
  const answer = isChoice(question) ? question.options[question.answer] : fmt(question.answer)
  const tone = right ? 'green' : 'red'
  const outcome = practice
    ? right ? 'Πάμε για την επόμενη;' : 'Δες τη λύση και δοκίμασε μια άλλη.'
    : right ? 'Έχεις άλλα 30 λεπτά TikTok.' : 'Το TikTok κλείδωσε για 1 ώρα.'

  return (
    <Page
      footer={practice ? (
        <>
          <Btn title="Άλλη άσκηση" onPress={another} />
          <Btn title="Τέλος εξάσκησης" kind="secondary" onPress={() => go('home')} />
        </>
      ) : right ? (
        <>
          <Btn title="Συνέχεια στο TikTok" onPress={openTikTok} />
          <Btn title="Αρκετά για τώρα" kind="secondary" onPress={() => go('home')} />
        </>
      ) : (
        <Btn title="Το κατάλαβα" onPress={() => go('lock')} />
      )}
    >
      <View style={styles.verdict}>
        <IconTile icon={right ? 'checkmark' : 'close'} tone={tone} size={84} />
        <Txt size={28} weight="bold" heading color={tone} style={styles.center}>{right ? 'Σωστό!' : 'Λάθος και τις δύο φορές'}</Txt>
        <Txt size={17} color="inkSoft" style={styles.center}>{outcome}</Txt>
      </View>
      <Card notebook style={{ gap: 10 }}>
        <Txt color="inkSoft">{unbroken(question.text)}</Txt>
        {question.code && <Code>{question.code}</Code>}
        <Eyebrow>Σωστή απάντηση</Eyebrow>
        <Txt size={22} weight="bold">{answer ?? ''}</Txt>
        <Eyebrow>Λύση</Eyebrow>
        <Txt size={17}>{question.solution}</Txt>
        <Source question={question} />
      </Card>
    </Page>
  )
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 48, paddingLeft: 12, paddingRight: 20 },
  close: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  option: {
    minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12,
    borderWidth: 1.5, borderRadius: radius.md, borderCurve: 'continuous',
  },
  code: { flexGrow: 0, borderRadius: 12, borderCurve: 'continuous' },
  codeText: { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontSize: 14, lineHeight: 21 },
  letter: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  field: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: radius.md, borderCurve: 'continuous', padding: 8 },
  sign: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minHeight: 48, fontFamily: 'FiraSemiBold', fontSize: 22, paddingHorizontal: 8 },
  verdict: { alignItems: 'center', gap: 8, paddingVertical: 16 },
  center: { textAlign: 'center' },
})
