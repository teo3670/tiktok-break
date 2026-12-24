import Ionicons from '@expo/vector-icons/Ionicons'
import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'
import type { Screen } from '../App'
import { SUBJECT_IDS, SUBJECTS, type Subject } from '../logic/question'
import { askPermission, guard, lockError, lockSetup, openAppInfo, pickApps, setSubjects, subjects, testOneMinute, type LockSetup } from '../state'
import { hero, radius, useColors } from '../theme'
import { Btn, Card, Eyebrow, HeroCard, IconTile, Notice, Page, Tag, Txt, type IconName } from '../ui'
import { useTick } from '../useTick'

const SUBJECT_ICONS: Record<Subject, IconName> = {
  ALG: 'calculator', GEO: 'triangle', PHYS: 'magnet', CHEM: 'flask', ECON: 'stats-chart', ESSAY: 'create', JAVA: 'code-slash',
}

type Go = (screen: Screen) => void

/** Η αρχική οθόνη: κατάσταση, εξάσκηση και μαθήματα. */
export function HomeScreen({ go }: { go: Go }) {
  useTick(1_000)
  const phase = guard().phase()
  const setup = lockSetup()
  const error = setup === 'ready' ? lockError() : null

  return (
    <Page>
      <Txt size={28} weight="bold" heading>Άσκηση πρώτα</Txt>
      {error && <Notice tone="red" title="Το κλείδωμα έχει πρόβλημα.">{error}</Notice>}
      <Status setup={setup} go={go} />
      {phase === 'FREE' && (setup === 'permission' || setup === 'apps') &&
        (Platform.OS === 'android' ? <AndroidStep /> : <Steps setup={setup} />)}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Εξάσκηση χωρίς κλείδωμα"
        onPress={() => go('practice')}
        style={({ pressed }) => pressed && { opacity: 0.7 }}
      >
        <Card style={styles.row}>
          <IconTile icon="school" />
          <View style={{ flex: 1 }}>
            <Txt size={17} weight="semibold">Εξάσκηση</Txt>
            <Txt size={14} color="inkSoft">Λύσε όσες θέλεις, χωρίς κλείδωμα</Txt>
          </View>
          <Chevron />
        </Card>
      </Pressable>

      <Subjects />
      {phase === 'FREE' && setup === 'ready' && Platform.OS === 'ios' && <ChangeApp />}
      {phase === 'FREE' && (__DEV__ || setup === 'unsupported') && <TestTools setup={setup} go={go} />}
    </Page>
  )
}

function Chevron() {
  return <Ionicons name="chevron-forward" size={20} color={useColors().inkSoft} />
}

/** Η μεγάλη κάρτα: τι συμβαίνει τώρα και τι μπορείς να κάνεις. */
function Status({ setup, go }: { setup: LockSetup; go: Go }) {
  const phase = guard().phase()
  if (phase === 'QUIZ') {
    return (
      <HeroCard>
        <Tag>Σε περιμένει άσκηση</Tag>
        <Txt size={26} weight="bold" color={hero.on} style={styles.heroTitle}>Λύσε μία και συνεχίζεις</Txt>
        <Txt color={hero.soft} style={styles.heroText}>Μια σωστή απάντηση σου δίνει άλλα 30 λεπτά TikTok.</Txt>
        <Btn kind="light" title="Λύσε την άσκηση" onPress={() => go('quiz')} />
      </HeroCard>
    )
  }
  if (phase === 'LOCKED') {
    const minutes = Math.ceil(guard().lockLeftMs() / 60_000)
    return (
      <HeroCard>
        <Tag>Κλειδωμένο</Tag>
        <Txt size={26} weight="bold" color={hero.on} style={styles.heroTitle}>
          {minutes === 1 ? 'Μένει 1 λεπτό' : `Μένουν ${minutes} λεπτά`}
        </Txt>
        <Txt color={hero.soft} style={styles.heroText}>Το TikTok ανοίγει μόνο του όταν τελειώσει ο χρόνος.</Txt>
        <Btn kind="light" title="Δες τον χρόνο" onPress={() => go('lock')} />
      </HeroCard>
    )
  }
  const tag = { ready: 'Μετράει', unsupported: 'Δοκιμαστική έκδοση', permission: 'Δεν μετράει ακόμη', apps: 'Δεν μετράει ακόμη' }[setup]
  return (
    <HeroCard>
      <Tag>{tag}</Tag>
      <Txt size={26} weight="bold" color={hero.on} style={styles.heroTitle}>30 λεπτά TikTok, μετά μία άσκηση</Txt>
      <View style={styles.rules}>
        <Rule icon="checkmark-circle" text="Σωστή απάντηση: άλλα 30 λεπτά" />
        <Rule icon="lock-closed" text="Δύο λάθη: κλειδώνει για 1 ώρα" />
        {setup === 'unsupported' && <Rule icon="information-circle" text="Εδώ δεν μετράει ούτε κλειδώνει το TikTok" />}
      </View>
    </HeroCard>
  )
}

function Rule({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.rule} accessible accessibilityLabel={text}>
      <Ionicons name={icon} size={20} color={hero.on} />
      <Txt color={hero.on} style={{ flex: 1 }}>{text}</Txt>
    </View>
  )
}

/** Στο Android χρειάζεται μόνο να ανάψει η υπηρεσία προσβασιμότητας. */
function AndroidStep() {
  const [failed, setFailed] = useState(false)
  return (
    <Card style={{ gap: 14 }}>
      <Eyebrow>Ενεργοποίηση</Eyebrow>
      <Step
        done={false} now title="Άναψε την «Άσκηση πρώτα»"
        hint="Στις ρυθμίσεις προσβασιμότητας, συχνά μέσα στις «Εγκατεστημένες εφαρμογές»."
      />
      {/* Το ζητά το Google Play: τι βλέπει η άδεια και γιατί, πριν συμφωνήσει ο χρήστης. */}
      <Notice tone="blue" title="Γιατί ζητάει την Προσβασιμότητα">
        Η εφαρμογή χρησιμοποιεί την υπηρεσία Προσβασιμότητας για να βλέπει ποια εφαρμογή είναι ανοιχτή. Έτσι μετράει τον χρόνο σου στο TikTok και το κλειδώνει. Δεν διαβάζει τι γράφει η οθόνη. Ο χρόνος μένει στο κινητό σου και δεν στέλνεται πουθενά.
      </Notice>
      <Btn
        title="Συμφωνώ, άνοιξε τις ρυθμίσεις"
        onPress={() => {
          setFailed(false)
          askPermission().catch((error) => {
            console.warn('Προσβασιμότητα', error)
            setFailed(true)
          })
        }}
      />
      {failed && <Notice tone="red" title="Δεν άνοιξαν οι ρυθμίσεις.">Βρες την «Προσβασιμότητα» στις ρυθμίσεις του κινητού.</Notice>}
      {Number(Platform.Version) >= 33 && (
        <>
          <Txt size={14} color="inkSoft">
            Αν γράφει «Περιορισμένη ρύθμιση», άνοιξε τις πληροφορίες εφαρμογής, πάτησε τις τρεις τελείες πάνω δεξιά και «Να επιτρέπονται οι περιορισμένες ρυθμίσεις». Μετά δοκίμασε ξανά.
          </Txt>
          <Btn kind="secondary" title="Πληροφορίες εφαρμογής" onPress={openAppInfo} />
        </>
      )}
    </Card>
  )
}

/** Τα δύο βήματα στο iPhone μέχρι να δουλέψει το κλείδωμα. */
function Steps({ setup }: { setup: 'permission' | 'apps' }) {
  const [failed, setFailed] = useState(false)
  const first = setup === 'permission'

  async function run(step: () => Promise<void>) {
    setFailed(false)
    try {
      await step()
    } catch (error) {
      console.warn('Screen Time', error)
      setFailed(true)
    }
  }

  return (
    <Card style={{ gap: 14 }}>
      <Eyebrow>{first ? 'Βήμα 1 από 2' : 'Βήμα 2 από 2'}</Eyebrow>
      <Step done={!first} now={first} title="Δώσε άδεια" hint="Για τον Χρόνο επί οθόνης, ώστε να μετράει και να κλειδώνει." />
      <Step done={false} now={!first} title="Διάλεξε το TikTok" hint="Από τη λίστα του iPhone, για να ξέρει τι να μετράει." />
      <Btn title={first ? 'Δώσε άδεια' : 'Διάλεξε το TikTok'} onPress={() => run(first ? askPermission : pickApps)} />
      {failed && (first
        ? <Notice tone="red" title="Η άδεια δεν δόθηκε.">Δοκίμασε ξανά και πάτησε «Συνέχεια».</Notice>
        : <Notice tone="red" title="Η επιλογή δεν αποθηκεύτηκε.">Δοκίμασε ξανά.</Notice>)}
    </Card>
  )
}

function Step({ done, now, title, hint }: { done: boolean; now: boolean; title: string; hint: string }) {
  const c = useColors()
  return (
    <View style={styles.step} accessible accessibilityLabel={done ? `${title}, έγινε` : `${title}. ${hint}`}>
      <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={done ? c.green : now ? c.blue : c.edge} />
      <View style={{ flex: 1 }}>
        <Txt size={16} weight="semibold" color={done ? 'inkSoft' : 'ink'}>{title}</Txt>
        {!done && <Txt size={14} color="inkSoft">{hint}</Txt>}
      </View>
    </View>
  )
}

function Subjects() {
  const c = useColors()
  const [on, setOn] = useState(subjects)
  const [last, setLast] = useState(false)

  function toggle(s: Subject) {
    const next = on.includes(s) ? on.filter((x) => x !== s) : [...on, s]
    setLast(next.length === 0)
    if (next.length === 0) return // μένει πάντα τουλάχιστον ένα
    void Haptics.selectionAsync()
    setSubjects(next)
    setOn(next)
  }

  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <Eyebrow>Μαθήματα</Eyebrow>
      <View style={styles.grid}>
        {SUBJECT_IDS.map((s) => {
          const checked = on.includes(s)
          return (
            <Pressable
              key={s}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              accessibilityLabel={SUBJECTS[s].title}
              onPress={() => toggle(s)}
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
      {last && <Notice tone="blue" title="Χρειάζεται τουλάχιστον ένα μάθημα." />}
    </View>
  )
}

function ChangeApp() {
  const [failed, setFailed] = useState(false)
  return (
    <>
      <Btn
        kind="secondary"
        title="Άλλαξε εφαρμογή"
        onPress={() => {
          setFailed(false)
          pickApps().catch((error) => {
            console.warn('Screen Time', error)
            setFailed(true)
          })
        }}
      />
      {failed && <Notice tone="red" title="Η επιλογή δεν αποθηκεύτηκε.">Δοκίμασε ξανά.</Notice>}
    </>
  )
}

/** Συντομεύσεις που δεν υπάρχουν στην τελική έκδοση για iPhone. */
function TestTools({ setup, go }: { setup: LockSetup; go: Go }) {
  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <Eyebrow>Για δοκιμή</Eyebrow>
      {setup === 'ready' && <Btn kind="secondary" title="Άσκηση μετά από 1 λεπτό TikTok" onPress={testOneMinute} />}
      <Btn
        kind="secondary"
        title="Σαν να πέρασαν 30 λεπτά"
        onPress={() => {
          guard().skipToQuiz()
          go('quiz')
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  heroTitle: { marginTop: 14 },
  heroText: { marginTop: 6, marginBottom: 20 },
  rules: { gap: 8, marginTop: 14 },
  rule: { flexDirection: 'row', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  step: { flexDirection: 'row', gap: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  subject: {
    flexBasis: '30%', flexGrow: 1, minHeight: 96, alignItems: 'center', justifyContent: 'center', gap: 8,
    borderWidth: 1.5, borderRadius: radius.md, borderCurve: 'continuous', paddingTop: 14, paddingBottom: 10, paddingHorizontal: 4,
  },
  check: { position: 'absolute', top: 6, right: 6 },
})
