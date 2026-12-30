import Ionicons from '@expo/vector-icons/Ionicons'
import { Children, useEffect, useState, type ReactNode } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'
import type { Screen } from '../App'
import { DAILY_SIZE, levelOf, streakNow, weekly, weekOf, XP } from '../logic/progress'
import { subjectsLabel } from '../logic/question'
import {
  askPermission, clearUnderNews, dailyDone, dueReviews, guard, lockError, lockSetup, noteDays, openAppInfo, pickApps, progress,
  selectedApps, subjects, testOneMinute, today, underNews, type LockSetup,
} from '../state'
import { LevelRoad } from '../LevelRoad'
import { caps, INTRO, Poster, Ribbons } from '../poster'
import { marker, radius, useColors } from '../theme'
import { Btn, Card, Label, Notice, Page, Tag, Txt } from '../ui'
import { useTick } from '../useTick'

type Go = (screen: Screen) => void

/** Η αρχική οθόνη: κατάσταση, τι μπορείς να λύσεις και οι ρυθμίσεις. */
export function HomeScreen({ go }: { go: Go }) {
  useTick(1_000)
  const phase = guard().phase()
  const setup = lockSetup()
  const error = setup === 'ready' ? lockError() : null
  const news = underNews()
  // Το μήνυμα φεύγει μόλις ανοίξει άλλη οθόνη.
  useEffect(() => clearUnderNews, [])
  // Μόλις ολοκληρωθεί η ρύθμιση, ξεκινά και η παρακολούθηση των ημερών.
  useEffect(() => {
    if (setup === 'ready') noteDays()
  }, [setup])

  return (
    <Page
      bar={
        <>
          <Txt size={18} weight="bold" maxScale={1.3} style={{ flexShrink: 1 }}>Σκρολόμετρο</Txt>
          <Streak go={go} />
        </>
      }
      top={<Status setup={setup} go={go} />}
    >
      {error && <Notice tone="red" title="Το κλείδωμα έχει πρόβλημα.">{error}</Notice>}
      {phase === 'FREE' && (setup === 'permission' || setup === 'apps') &&
        (Platform.OS === 'android' ? <AndroidStep /> : <Steps setup={setup} />)}

      {news && (
        <Notice tone="accent" title={news.days === 1 ? 'Έμεινες μία μέρα κάτω από το όριο!' : `Έμεινες ${news.days} μέρες κάτω από το όριο!`}>
          {[`Κέρδισες ${news.days * XP.under} XP.`, ...news.badges.map((b) => `Νέο παράσημο: ${b.title}.`)].join(' ')}
        </Notice>
      )}
      <Activities go={go} />
      <Settings canChangeApp={phase === 'FREE' && setup === 'ready' && Platform.OS === 'ios'} go={go} />
      {phase === 'FREE' && (__DEV__ || setup === 'unsupported') && <TestTools setup={setup} go={go} />}
    </Page>
  )
}

/** Το σερί, πάνω δεξιά. Ανοίγει όλη την πρόοδο. Η κουκκίδα λέει ότι περιμένει η εβδομάδα που πέρασε. */
function Streak({ go }: { go: Go }) {
  const c = useColors()
  const p = progress()
  const streak = streakNow(p, today())
  const monday = weekOf(today())
  const news = p.seenWeek !== monday && weekly(p, monday - 7).solved > 0
  const days = streak.days === 1 ? 'Σερί 1 ημέρας' : `Σερί ${streak.days} ημερών`
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${days}, επίπεδο ${levelOf(p.xp)}. Άνοιγμα προόδου${news ? '. Έτοιμη η εβδομάδα που πέρασε' : ''}`}
      hitSlop={6}
      onPress={() => go(news ? 'summary' : 'progress')}
      style={({ pressed }) => [styles.pill, pressed && { opacity: 0.6 }]}
    >
      <Ionicons name={streak.doneToday ? 'flame' : 'flame-outline'} size={18} color={streak.doneToday ? c.gold : c.ink} />
      <Txt size={15} weight="semibold" maxScale={1.3}>{days}</Txt>
      <Ionicons name="chevron-forward" size={16} color={c.ink} />
      {news && <View style={styles.dot} />}
    </Pressable>
  )
}

/** Ό,τι μπορεί να λύσει ο μαθητής όποτε θέλει, σαν περιεχόμενα με μεγάλα γράμματα. */
function Activities({ go }: { go: Go }) {
  const done = dailyDone()
  const reviews = dueReviews().length
  const streak = streakNow(progress(), today())
  const saves = streak.days > 0 && !streak.doneToday
  return (
    <Rows>
      {done < DAILY_SIZE ? (
        <Row
          big title="Πρόκληση" badge={done ? `${done}/${DAILY_SIZE}` : 'x2 XP'}
          hint={done ? 'Συνέχισε από εκεί που σταμάτησες' : saves ? 'Μία σωστή κρατά και το σερί σου' : `${DAILY_SIZE} ασκήσεις τη μέρα με διπλά XP`}
          onPress={() => go('daily')}
        />
      ) : (
        <Row big title="Πρόκληση" hint="Έγινε! Αύριο έχει καινούργια" />
      )}
      {reviews > 0 && <Row big title="Λάθη" badge={String(reviews)} hint="Ξαναδοκίμασέ τα για έξτρα XP" onPress={() => go('review')} />}
      <Row big title="Εξάσκηση" hint="Όσες θέλεις, χωρίς κλείδωμα" onPress={() => go('practice')} />
    </Rows>
  )
}

/** Μαθήματα, στο iPhone ποιες εφαρμογές μετράνε, και η πολιτική απορρήτου. */
function Settings({ canChangeApp, go }: { canChangeApp: boolean; go: Go }) {
  const [failed, setFailed] = useState(false)
  const count = canChangeApp ? selectedApps() : 0
  return (
    <>
      <Rows>
        <Row title="Μαθήματα" hint={subjectsLabel(subjects())} onPress={() => go('setup')} />
        {canChangeApp && (
          <Row
            title="Εφαρμογές που μετράνε"
            hint={count === 1 ? 'Μόνο μία. Βάλε TikTok και Instagram μαζί' : count ? `${count} εφαρμογές στο ίδιο μισάωρο` : 'Άλλαξε την επιλογή σου'}
            onPress={() => {
              setFailed(false)
              pickApps().catch((error) => {
                console.warn('Screen Time', error)
                setFailed(true)
              })
            }}
          />
        )}
        <Row title="Απόρρητο" hint="Τι μένει στο κινητό σου και επικοινωνία" onPress={() => go('privacy')} />
      </Rows>
      {failed && <Notice tone="red" title="Η επιλογή δεν αποθηκεύτηκε.">Δοκίμασε ξανά.</Notice>}
    </>
  )
}

/** Γραμμές με λεπτή γραμμή ανάμεσα, κατευθείαν πάνω στο χαρτί. */
function Rows({ children }: { children: ReactNode }) {
  const c = useColors()
  return (
    <View>
      {Children.toArray(children).map((row, i) => (
        <View key={i} style={i > 0 && { borderTopWidth: 1, borderTopColor: c.track }}>{row}</View>
      ))}
    </View>
  )
}

interface RowProps {
  /** Με τα γράμματα της αφίσας. */
  big?: boolean
  title: string
  hint: string
  badge?: string
  /** Χωρίς αυτό η γραμμή δεν πατιέται. */
  onPress?: () => void
}

function Row({ big, title, hint, badge, onPress }: RowProps) {
  const c = useColors()
  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={[title, badge, hint].filter(Boolean).join('. ')}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.5 }]}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <View style={styles.title}>
          <Txt size={big ? 28 : 17} weight={big ? 'poster' : 'semibold'} color={onPress ? 'ink' : 'inkSoft'} maxScale={big ? 1.3 : 2} style={big && styles.big}>
            {big ? caps(title) : title}
          </Txt>
          {badge && (
            <View style={styles.badge}>
              <Txt size={14} weight="bold" color={marker.ink} maxScale={1.3}>{badge}</Txt>
            </View>
          )}
        </View>
        <Txt size={15} color="inkSoft">{hint}</Txt>
      </View>
      {onPress ? <Ionicons name="chevron-forward" size={big ? 28 : 20} color={c.accent} /> : <Ionicons name="checkmark-circle" size={28} color={c.green} />}
    </Pressable>
  )
}

/** Το πάνω μέρος: τι συμβαίνει τώρα και τι μπορείς να κάνεις. */
function Status({ setup, go }: { setup: LockSetup; go: Go }) {
  const phase = guard().phase()
  if (phase === 'QUIZ') {
    return (
      <>
        <Tag>Σε περιμένει άσκηση</Tag>
        <Poster label="Λύσε μία και συνεχίζεις" lines={[{ text: 'Λύσε μία' }, { text: 'και συνεχίζεις', outline: true }]} />
        <Ribbons bands={INTRO} />
        <Txt size={17} color="inkSoft">Μια σωστή απάντηση σου δίνει άλλα 30 λεπτά.</Txt>
        <Btn title="Λύσε την άσκηση" onPress={() => go('quiz')} />
      </>
    )
  }
  if (phase === 'LOCKED') {
    const minutes = Math.ceil(guard().lockLeftMs() / 60_000)
    const time = minutes === 1 ? '1 λεπτό' : `${minutes} λεπτά`
    const word = minutes === 1 ? 'Μένει' : 'Μένουν'
    return (
      <>
        <Tag>Κλειδωμένο</Tag>
        <Poster label={`${word} ${time}`} max={72} lines={[{ text: word, outline: true }, { text: time }]} />
        <Ribbons bands={INTRO} />
        <Txt size={17} color="inkSoft">Οι εφαρμογές ξεκλειδώνουν μόνες τους όταν τελειώσει ο χρόνος.</Txt>
        <Btn title="Δες τον χρόνο" onPress={() => go('lock')} />
      </>
    )
  }
  const tag = { ready: 'Μετράει', unsupported: 'Δοκιμαστική έκδοση', permission: 'Δεν μετράει ακόμη', apps: 'Δεν μετράει ακόμη' }[setup]
  return (
    <>
      <Tag>{tag}</Tag>
      <Poster label="Μία άσκηση κάθε 30 λεπτά" lines={[{ text: 'Μία άσκηση' }, { text: 'κάθε 30 λεπτά', outline: true }]} />
      <Ribbons bands={INTRO} />
      <View style={styles.rules}>
        <Rule title="Σωστή απάντηση" text="Άλλα 30 λεπτά" />
        <Rule title="Δύο λάθη" text="Κλείδωμα 1 ώρα" />
      </View>
      {Platform.OS === 'android' && <Txt size={15} color="inkSoft">TikTok και Instagram μετράνε μαζί.</Txt>}
      {setup === 'unsupported' && <Txt size={15} color="inkSoft">Εδώ δεν μετράει ούτε κλειδώνει εφαρμογές.</Txt>}
      {(setup === 'ready' || setup === 'unsupported') && <LevelRoad />}
    </>
  )
}

function Rule({ title, text }: { title: string; text: string }) {
  return (
    <View style={{ flex: 1 }} accessible accessibilityLabel={`${title}: ${text}`}>
      <Txt size={14} color="inkSoft">{title}</Txt>
      <Txt size={18} weight="semibold">{text}</Txt>
    </View>
  )
}

/** Στο Android χρειάζεται μόνο να ανάψει η υπηρεσία προσβασιμότητας. */
function AndroidStep() {
  const [failed, setFailed] = useState(false)
  return (
    <Card style={{ gap: 14 }}>
      <Label>Ενεργοποίηση</Label>
      <Step
        done={false} now title="Άναψε το «Σκρολόμετρο»"
        hint="Στις ρυθμίσεις προσβασιμότητας, συχνά μέσα στις «Εγκατεστημένες εφαρμογές»."
      />
      {/* Το ζητά το Google Play: τι βλέπει η άδεια και γιατί, πριν συμφωνήσει ο χρήστης. */}
      <Notice tone="accent" title="Γιατί ζητάει την Προσβασιμότητα">
        Η εφαρμογή χρησιμοποιεί την υπηρεσία Προσβασιμότητας για να βλέπει ποια εφαρμογή είναι ανοιχτή. Έτσι μετράει τον χρόνο σου στο TikTok και το Instagram και τα κλειδώνει. Δεν διαβάζει τι γράφει η οθόνη. Ο χρόνος μένει στο κινητό σου και δεν στέλνεται πουθενά.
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
      <Label>{first ? 'Βήμα 1 από 2' : 'Βήμα 2 από 2'}</Label>
      <Step done={!first} now={first} title="Δώσε άδεια" hint="Για τον Χρόνο επί οθόνης, ώστε να μετράει και να κλειδώνει." />
      <Step done={false} now={!first} title="Διάλεξε TikTok και Instagram" hint="Από τη λίστα του iPhone. Μετράνε μαζί στο ίδιο μισάωρο." />
      <Btn title={first ? 'Δώσε άδεια' : 'Διάλεξε εφαρμογές'} onPress={() => run(first ? askPermission : pickApps)} />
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
      <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={done ? c.green : now ? c.accent : c.edge} />
      <View style={{ flex: 1 }}>
        <Txt size={16} weight="semibold" color={done ? 'inkSoft' : 'ink'}>{title}</Txt>
        {!done && <Txt size={14} color="inkSoft">{hint}</Txt>}
      </View>
    </View>
  )
}

/** Συντομεύσεις που δεν υπάρχουν στην τελική έκδοση για iPhone. */
function TestTools({ setup, go }: { setup: LockSetup; go: Go }) {
  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <Label>Για δοκιμή</Label>
      {setup === 'ready' && <Btn kind="secondary" title="Άσκηση μετά από 1 λεπτό χρήσης" onPress={testOneMinute} />}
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
  rules: { flexDirection: 'row', gap: 16 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  dot: { position: 'absolute', top: 6, right: -8, width: 10, height: 10, borderRadius: 5, backgroundColor: marker.fill },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 14 },
  title: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10 },
  big: { letterSpacing: -0.8 },
  badge: { backgroundColor: marker.fill, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 2 },
  step: { flexDirection: 'row', gap: 12 },
})
