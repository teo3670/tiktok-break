import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import type { Screen } from '../App'
import { Earned, Rewards } from '../Rewards'
import { fmt } from '../logic/format'
import { MAX_ATTEMPTS } from '../logic/guard'
import { DAILY_SIZE, type Mode, type Outcome, type Reward } from '../logic/progress'
import { isChoice, isCorrect, parseAnswer, sourceOf, SUBJECTS, type Question } from '../logic/question'
import { dailyDone, dueReviews, finishQuestion, firstMiss, guard, hasNext, openApp, questionFor, rejectedFor, returnApps } from '../state'
import { Poster } from '../poster'
import { radius, useColors } from '../theme'
import { Back, Btn, Label, Notice, Page, Sheet, Tag, Txt } from '../ui'

interface Props {
  /** Μόνο στο quiz μετράνε οι απαντήσεις για το κλείδωμα. */
  mode: Mode
  go: (screen: Screen) => void
}

/** Κρατά το «=» και τις μονάδες, όπως 11 m/s, στην ίδια γραμμή με ό,τι έχουν δίπλα τους. */
const unbroken = (s: string) => s.replaceAll(' = ', '\u00a0=\u00a0').replaceAll('/', '/\u2060').replace(/(\d) (?=[A-Za-zμΩ°])/g, '$1\u00a0')

export function QuizScreen({ mode, go }: Props) {
  const [question, setQuestion] = useState(() => questionFor(mode))
  // Επιστροφή μετά το πρώτο λάθος: η λάθος επιλογή μένει σβησμένη.
  const [rejected, setRejected] = useState(() => rejectedFor(mode))
  const [title, setTitle] = useState(() => titleOf(mode))
  const [result, setResult] = useState<{ right: boolean; reward: Reward } | null>(null)

  function submit(given: number) {
    if (result) return
    if (isCorrect(question, given)) {
      if (mode === 'quiz') guard().correct()
      finish(rejected === null ? 'first' : 'second')
      return
    }
    const left = mode === 'quiz' ? guard().wrong() : rejected === null ? MAX_ATTEMPTS - 1 : 0
    if (left > 0) {
      firstMiss(question, mode, given)
      setRejected(given)
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
    } else finish('wrong')
  }

  function finish(outcome: Outcome) {
    const right = outcome !== 'wrong'
    Keyboard.dismiss()
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType[right ? 'Success' : 'Error'])
    setResult({ right, reward: finishQuestion(question, mode, outcome) })
  }

  function another() {
    setQuestion(questionFor(mode))
    setRejected(rejectedFor(mode))
    setTitle(titleOf(mode))
    setResult(null)
  }

  // Το key ξεκινά κάθε οθόνη από την αρχή της σελίδας.
  return result ? (
    <Result key="result" question={question} {...result} mode={mode} go={go} another={another} />
  ) : (
    <Exercise key={question.id + question.text} question={question} title={title} mode={mode} rejected={rejected} submit={submit} go={go} />
  )
}

/** Τι λύνουμε, πάνω από την άσκηση. Κενό στην άσκηση του κλειδώματος και στην απλή εξάσκηση. */
function titleOf(mode: Mode): string {
  if (mode === 'daily') return `Πρόκληση της ημέρας, ${dailyDone() + 1} από ${DAILY_SIZE}`
  if (mode !== 'review') return ''
  const left = dueReviews().length
  return left === 1 ? 'Από τα λάθη σου, η τελευταία' : `Από τα λάθη σου, μένουν ${left}`
}

interface ExerciseProps extends Props {
  title: string
  question: Question
  rejected: number | null
  submit: (given: number) => void
}

const LETTERS = ['Α', 'Β', 'Γ', 'Δ', 'Ε', 'ΣΤ']

function Exercise({ question, title, mode, rejected, submit, go }: ExerciseProps) {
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
      bar={<Bar mode={mode} left={rejected === null ? MAX_ATTEMPTS : MAX_ATTEMPTS - 1} close={() => go('home')} />}
      top={
        <>
          {title !== '' && <Tag>{title}</Tag>}
          <Poster max={44} label={SUBJECTS[question.subject].title} lines={[{ text: SUBJECTS[question.subject].title }]} />
        </>
      }
      footer={
        <>
          {/* Μαζί με το κουμπί, ώστε να μην κρύβεται ποτέ πίσω από το πληκτρολόγιο. */}
          {!choice && <NumberField value={input} onChange={setInput} onSubmit={check} />}
          <Btn title="Έλεγχος απάντησης" disabled={choice ? picked === null : input === ''} onPress={() => check(input)} />
        </>
      }
    >
      <Sheet>
        <Txt size={21} weight="semibold">{unbroken(question.text)}</Txt>
        {question.code && <Code>{question.code}</Code>}
        <Source question={question} />
      </Sheet>

      {note === 'invalid' && (
        <Notice tone="accent" title="Γράψε έναν αριθμό.">Για παράδειγμα 12 ή −3 ή 2,5. Η ευκαιρία σου δεν χάθηκε.</Notice>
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
function Bar({ mode, left, close }: { mode: Mode; left: number; close: () => void }) {
  const c = useColors()
  return (
    <>
      {mode === 'practice' ? <Back title="Τέλος" label="Τέλος εξάσκησης" onPress={close} /> : <Back title="Αργότερα" onPress={close} />}
      <View style={styles.close} accessible accessibilityLabel={left === 1 ? 'Μένει 1 ευκαιρία' : `Έχεις ${left} ευκαιρίες`}>
        <Txt size={15} maxScale={1.4}>{left === 1 ? '1 ευκαιρία' : `${left} ευκαιρίες`}</Txt>
        {Array.from({ length: MAX_ATTEMPTS }, (_, i) => (
          <Ionicons key={i} name={i < left ? 'heart' : 'heart-outline'} size={20} color={c.red} />
        ))}
      </View>
    </>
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
        { backgroundColor: wrong ? c.redSoft : picked ? c.muted : c.surface, borderColor: wrong ? c.red : picked ? c.accent : c.edge, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <View style={[styles.letter, { backgroundColor: picked ? c.fill : c.muted }, wrong && { backgroundColor: 'transparent' }]}>
        {wrong
          ? <Ionicons name="close" size={22} color={c.red} />
          : <Txt size={15} weight="poster" color={picked ? 'onFill' : 'ink'} maxScale={1.3}>{letter}</Txt>}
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
        <Txt size={20} weight="semibold" color="accent" maxScale={1.3}>±</Txt>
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
  reward: Reward
  another: () => void
}

function Result({ question, right, reward, mode, go, another }: ResultProps) {
  const answer = isChoice(question) ? question.options[question.answer] : fmt(question.answer)
  // Υπολογίζεται μία φορά: αν αλλάξει η μέρα όσο διαβάζεις τη λύση, τα κουμπιά δεν αλλάζουν.
  const [more] = useState(() => hasNext(mode))
  const outcome = mode !== 'quiz'
    ? right ? (more ? 'Πάμε για την επόμενη;' : 'Αυτή ήταν η τελευταία.') : 'Δες τη λύση. Θα σε ξαναρωτήσουμε σε 2 μέρες.'
    : right ? 'Έχεις άλλα 30 λεπτά.' : 'Οι εφαρμογές κλείδωσαν για 1 ώρα.'

  return (
    <Page
      bar={<Txt weight="semibold" maxScale={1.4}>{SUBJECTS[question.subject].title}</Txt>}
      top={
        <>
          {right
            ? <Poster color="green" label="Σωστό!" lines={[{ text: 'Σωστό' }]} />
            : <Poster color="red" label="Λάθος και τις δύο φορές" lines={[{ text: 'Λάθος' }, { text: 'και τις δύο φορές', outline: true }]} />}
          <Txt size={18}>{outcome}</Txt>
          {right && <Earned reward={reward} />}
        </>
      }
      footer={mode !== 'quiz' ? (
        <>
          {more && <Btn title={mode === 'practice' ? 'Άλλη άσκηση' : 'Επόμενη άσκηση'} onPress={another} />}
          <Btn title={mode === 'practice' ? 'Τέλος εξάσκησης' : 'Πίσω στην αρχική'} kind={more ? 'secondary' : 'primary'} onPress={() => go('home')} />
        </>
      ) : right ? (
        <>
          {returnApps().map((app) => <Btn key={app} title={`Συνέχεια στο ${app}`} onPress={() => void openApp(app)} />)}
          <Btn title="Αρκετά για τώρα" kind="secondary" onPress={() => go('home')} />
        </>
      ) : (
        <Btn title="Το κατάλαβα" onPress={() => go('lock')} />
      )}
    >
      <Rewards reward={reward} right={right} />
      <Sheet>
        <Txt color="inkSoft">{unbroken(question.text)}</Txt>
        {question.code && <Code>{question.code}</Code>}
        <Label>Σωστή απάντηση</Label>
        <Txt size={26} weight="bold">{answer ?? ''}</Txt>
        <Label>Λύση</Label>
        <Txt size={17}>{question.solution}</Txt>
        <Source question={question} />
      </Sheet>
    </Page>
  )
}

const styles = StyleSheet.create({
  close: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  option: {
    minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12,
    borderWidth: 1.5, borderRadius: radius.md, borderCurve: 'continuous',
  },
  code: { flexGrow: 0, borderRadius: radius.sm, borderCurve: 'continuous' },
  codeText: { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontSize: 14, lineHeight: 21 },
  letter: { width: 36, height: 36, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  field: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: radius.md, borderCurve: 'continuous', padding: 8 },
  sign: { width: 48, height: 48, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minHeight: 48, fontFamily: 'FiraSemiBold', fontSize: 22, paddingHorizontal: 8 },
})
