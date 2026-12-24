import { useState } from 'react'
import { Keyboard, StyleSheet, TextInput } from 'react-native'
import type { Screen } from '../App'
import { fmt } from '../logic/generators'
import { MAX_ATTEMPTS } from '../logic/guard'
import { isChoice, isCorrect, parseAnswer, sourceOf, SUBJECTS, type Question } from '../logic/question'
import { clearPending, guard, newQuestion, openTikTok, pendingQuestion, rejectedAnswer, setRejectedAnswer } from '../state'
import { useColors } from '../theme'
import { Btn, NotebookPage, Txt } from '../ui'

interface Props {
  /** Απλή εξάσκηση, χωρίς κλείδωμα. */
  practice: boolean
  go: (screen: Screen) => void
}

/** Κρατά το «=» στην ίδια γραμμή με ό,τι έχει δίπλα του. */
const unbroken = (s: string) => s.replaceAll(' = ', '\u00a0=\u00a0')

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
    } else finish('wrong')
  }

  function finish(outcome: 'right' | 'wrong') {
    if (!practice) clearPending()
    Keyboard.dismiss()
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

function Exercise({ question, practice, rejected, submit, go }: ExerciseProps) {
  const c = useColors()
  const [input, setInput] = useState('')
  const [note, setNote] = useState<'invalid' | 'repeated' | null>(null)
  const source = sourceOf(question)

  function submitField(text: string) {
    const value = parseAnswer(text)
    if (value === null) return setNote('invalid')
    if (value === rejected) return setNote('repeated')
    setNote(null)
    setInput('')
    submit(value)
  }

  const hint = `\n\nΒοήθεια: ${question.hint}`
  let feedback = rejected === null ? 'Έχεις 2 ευκαιρίες.' : `Δεν είναι σωστό. Σου μένει 1 ευκαιρία.${hint}`
  if (note === 'invalid') feedback = 'Γράψε έναν αριθμό, για παράδειγμα 12 ή −3 ή 2,5. Η ευκαιρία σου δεν χάθηκε.'
  if (note === 'repeated') feedback = `Αυτό το δοκίμασες ήδη. Σου μένει ακόμη 1 ευκαιρία.${hint}`

  return (
    <NotebookPage>
      <Txt size={26} color="blue" bold heading>{SUBJECTS[question.subject].title}</Txt>
      <Txt size={14} color="inkSoft" top={2}>
        {practice ? 'Εξάσκηση. Εδώ δεν κλειδώνει τίποτα.' : 'Λύσε την άσκηση για να συνεχίσεις στο TikTok.'}
      </Txt>
      <Txt size={19} top={24}>{unbroken(question.text)}</Txt>
      {source !== '' && <Txt size={13} color="inkSoft" top={12}>{source}</Txt>}

      {isChoice(question) ? (
        question.options.map((option, i) => (
          <Btn key={option} title={option} primary={false} top={i === 0 ? 24 : 10} disabled={rejected === i} onPress={() => submit(i)} />
        ))
      ) : (
        <>
          <TextInput
            accessibilityLabel="Η απάντησή σου"
            value={input}
            onChangeText={(text) => setInput(text.replace(/[^0-9.,\-−–—]/g, ''))}
            // Το κείμενο του συμβάντος, όχι το input: με γρήγορο Enter το input δεν έχει ακόμη το τελευταίο ψηφίο.
            onSubmitEditing={(e) => submitField(e.nativeEvent.text)}
            submitBehavior="submit"
            placeholder="Γράψε αριθμό"
            placeholderTextColor={c.inkSoft}
            // Το αριθμητικό πληκτρολόγιο του iPhone δεν έχει «−».
            keyboardType="numbers-and-punctuation"
            returnKeyType="done"
            autoCorrect={false}
            style={[styles.field, { backgroundColor: c.field, borderColor: c.edge, color: c.ink }]}
          />
          <Btn title="Έλεγχος απάντησης" onPress={() => submitField(input)} />
        </>
      )}

      <Txt top={18} live color={rejected !== null && note !== 'invalid' ? 'red' : 'ink'}>{feedback}</Txt>
      <Btn title={practice ? 'Τέλος εξάσκησης' : 'Αργότερα'} primary={false} top={28} onPress={() => go('home')} />
    </NotebookPage>
  )
}

interface ResultProps extends Props {
  question: Question
  right: boolean
  another: () => void
}

function Result({ question, right, practice, go, another }: ResultProps) {
  const answer = isChoice(question) ? question.options[question.answer] : fmt(question.answer)
  const source = sourceOf(question)
  return (
    <NotebookPage>
      <Txt size={26} bold heading color={right ? 'green' : 'red'}>{right ? 'Σωστό!' : 'Λάθος και τις δύο φορές'}</Txt>
      <Txt color="inkSoft" top={20}>{unbroken(question.text)}</Txt>
      <Txt size={19} bold top={20}>Σωστή απάντηση: {answer}</Txt>
      <Txt size={17} top={10}>{question.solution}</Txt>
      {source !== '' && <Txt size={13} color="inkSoft" top={12}>{source}</Txt>}

      {practice ? (
        <>
          <Btn title="Άλλη άσκηση" top={28} onPress={another} />
          <Btn title="Τέλος εξάσκησης" primary={false} onPress={() => go('home')} />
        </>
      ) : right ? (
        <>
          <Txt color="inkSoft" top={20}>Έχεις άλλα 30 λεπτά TikTok.</Txt>
          <Btn title="Συνέχεια στο TikTok" top={14} onPress={openTikTok} />
          <Btn title="Αρκετά για τώρα" primary={false} onPress={() => go('home')} />
        </>
      ) : (
        <>
          <Txt color="red" top={20}>Το TikTok κλείδωσε για 1 ώρα.</Txt>
          <Btn title="Το κατάλαβα" top={14} onPress={() => go('lock')} />
        </>
      )}
    </NotebookPage>
  )
}

const styles = StyleSheet.create({
  field: { minHeight: 52, borderWidth: 1, borderRadius: 6, paddingHorizontal: 16, paddingVertical: 12, fontSize: 20, marginTop: 24 },
})
