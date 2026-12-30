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
import { hero, marker, radius, useColors } from '../theme'
import { Btn, Card, Eyebrow, HeroCard, IconTile, Notice, Page, Tag, Txt, type IconName } from '../ui'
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
    <Page>
      <View style={styles.top}>
        <Txt size={28} weight="bold" heading style={{ flexShrink: 1 }}>Άσκηση πρώτα</Txt>
        <ProgressPill go={go} />
      </View>
      {error && <Notice tone="red" title="Το κλείδωμα έχει πρόβλημα.">{error}</Notice>}
      <Status setup={setup} go={go} />
      {phase === 'FREE' && (setup === 'permission' || setup === 'apps') &&
        (Platform.OS === 'android' ? <AndroidStep /> : <Steps setup={setup} />)}

      {news && (
        <Notice tone="blue" title={news.days === 1 ? 'Έμεινες μία μέρα κάτω από το όριο!' : `Έμεινες ${news.days} μέρες κάτω από το όριο!`}>
          {[`Κέρδισες ${news.days * XP.under} XP.`, ...news.badges.map((b) => `Νέο παράσημο: ${b.title}.`)].join(' ')}
        </Notice>
      )}
      <Activities go={go} />
      <Settings canChangeApp={phase === 'FREE' && setup === 'ready' && Platform.OS === 'ios'} go={go} />
      {phase === 'FREE' && (__DEV__ || setup === 'unsupported') && <TestTools setup={setup} go={go} />}
    </Page>
  )
}

/** Σερί και επίπεδο δίπλα στον τίτλο. Ανοίγει όλη την πρόοδο. Η κουκκίδα λέει ότι περιμένει η εβδομάδα που πέρασε. */
function ProgressPill({ go }: { go: Go }) {
  const c = useColors()
  const p = progress()
  const streak = streakNow(p, today())
  const level = levelOf(p.xp)
  const monday = weekOf(today())
  const news = p.seenWeek !== monday && weekly(p, monday - 7).solved > 0
  const days = streak.days === 1 ? 'Σερί 1 ημέρας' : `Σερί ${streak.days} ημερών`
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${days}, επίπεδο ${level}. Άνοιγμα προόδου${news ? '. Έτοιμη η εβδομάδα που πέρασε' : ''}`}
      hitSlop={6}
      onPress={() => go(news ? 'summary' : 'progress')}
      style={({ pressed }) => [styles.pill, { backgroundColor: c.surface, borderColor: c.border }, pressed && { opacity: 0.7 }]}
    >
      <Ionicons name={streak.doneToday ? 'flame' : 'flame-outline'} size={18} color={c.blue} />
      <Txt size={15} weight="bold" maxScale={1.3}>{String(streak.days)}</Txt>
      <View style={[styles.split, { backgroundColor: c.border }]} />
      <Txt size={15} weight="semibold" color="inkSoft" maxScale={1.3}>{`Επ. ${level}`}</Txt>
      {news && <View style={[styles.dot, { borderColor: c.page }]} />}
    </Pressable>
  )
}

/** Ό,τι μπορεί να λύσει ο μαθητής όποτε θέλει, σε μία κάρτα. */
function Activities({ go }: { go: Go }) {
  const done = dailyDone()
  const reviews = dueReviews().length
  const streak = streakNow(progress(), today())
  const saves = streak.days > 0 && !streak.doneToday
  return (
    <Rows>
      {done < DAILY_SIZE ? (
        <Row
          icon="trophy" title="Πρόκληση ημέρας" badge={done ? `${done}/${DAILY_SIZE}` : 'x2 XP'}
          hint={done ? 'Συνέχισε από εκεί που σταμάτησες' : saves ? 'Κράτα και το σερί σου' : `${DAILY_SIZE} ασκήσεις με διπλά XP`}
          onPress={() => go('daily')}
        />
      ) : (
        <Row icon="checkmark" tone="green" title="Πρόκληση ημέρας" hint="Έγινε! Αύριο έχει καινούργια" />
      )}
      {reviews > 0 && <Row icon="refresh" title="Τα λάθη σου" badge={String(reviews)} hint="Ξαναδοκίμασέ τα για έξτρα XP" onPress={() => go('review')} />}
      <Row icon="school" title="Εξάσκηση" hint="Όσες θέλεις, χωρίς κλείδωμα" onPress={() => go('practice')} />
    </Rows>
  )
}

/** Μαθήματα και, στο iPhone, ποιες εφαρμογές μετράνε. */
function Settings({ canChangeApp, go }: { canChangeApp: boolean; go: Go }) {
  const [failed, setFailed] = useState(false)
  const count = canChangeApp ? selectedApps() : 0
  return (
    <>
      <Rows>
        <Row icon="book" title="Μαθήματα" hint={subjectsLabel(subjects())} onPress={() => go('setup')} />
        {canChangeApp && (
          <Row
            icon="phone-portrait" title="Εφαρμογές που μετράνε"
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
      </Rows>
      {failed && <Notice tone="red" title="Η επιλογή δεν αποθηκεύτηκε.">Δοκίμασε ξανά.</Notice>}
    </>
  )
}

/** Γραμμές σε μία κάρτα, με λεπτή γραμμή ανάμεσα. */
function Rows({ children }: { children: ReactNode }) {
  const c = useColors()
  return (
    <Card style={{ paddingVertical: 4 }}>
      {Children.toArray(children).map((row, i) => (
        <View key={i} style={i > 0 && { borderTopWidth: 1, borderTopColor: c.border }}>{row}</View>
      ))}
    </Card>
  )
}

interface RowProps {
  icon: IconName
  tone?: 'blue' | 'green'
  title: string
  hint: string
  badge?: string
  /** Χωρίς αυτό η γραμμή δεν πατιέται. */
  onPress?: () => void
}

function Row({ icon, tone, title, hint, badge, onPress }: RowProps) {
  const c = useColors()
  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={[title, badge, hint].filter(Boolean).join('. ')}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
    >
      <IconTile icon={icon} tone={tone} size={40} />
      <View style={{ flex: 1 }}>
        <Txt weight="semibold">{title}</Txt>
        <Txt size={14} color="inkSoft">{hint}</Txt>
      </View>
      {badge && (
        <View style={styles.badge}>
          <Txt size={13} weight="bold" color={marker.ink} maxScale={1.3}>{badge}</Txt>
        </View>
      )}
      {onPress && <Ionicons name="chevron-forward" size={20} color={c.inkSoft} />}
    </Pressable>
  )
}

/** Η μεγάλη κάρτα: τι συμβαίνει τώρα και τι μπορείς να κάνεις. */
function Status({ setup, go }: { setup: LockSetup; go: Go }) {
  const phase = guard().phase()
  if (phase === 'QUIZ') {
    return (
      <HeroCard>
        <Tag>Σε περιμένει άσκηση</Tag>
        <Txt size={26} weight="bold" color={hero.on} style={styles.heroTitle}>Λύσε μία και συνεχίζεις</Txt>
        <Txt color={hero.soft} style={styles.heroText}>Μια σωστή απάντηση σου δίνει άλλα 30 λεπτά.</Txt>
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
        <Txt color={hero.soft} style={styles.heroText}>Οι εφαρμογές ξεκλειδώνουν μόνες τους όταν τελειώσει ο χρόνος.</Txt>
        <Btn kind="light" title="Δες τον χρόνο" onPress={() => go('lock')} />
      </HeroCard>
    )
  }
  const tag = { ready: 'Μετράει', unsupported: 'Δοκιμαστική έκδοση', permission: 'Δεν μετράει ακόμη', apps: 'Δεν μετράει ακόμη' }[setup]
  return (
    <HeroCard>
      <Tag>{tag}</Tag>
      <Txt size={26} weight="bold" color={hero.on} style={styles.heroTitle}>Μία άσκηση κάθε 30 λεπτά</Txt>
      <View style={styles.rules}>
        {Platform.OS === 'android' && <Rule icon="time" text="TikTok και Instagram μετράνε μαζί" />}
        <Rule icon="checkmark-circle" text="Σωστή απάντηση: άλλα 30 λεπτά" />
        <Rule icon="lock-closed" text="Δύο λάθη: κλειδώνει για 1 ώρα" />
        {setup === 'unsupported' && <Rule icon="information-circle" text="Εδώ δεν μετράει ούτε κλειδώνει εφαρμογές" />}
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
      <Eyebrow>{first ? 'Βήμα 1 από 2' : 'Βήμα 2 από 2'}</Eyebrow>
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
      <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={done ? c.green : now ? c.blue : c.edge} />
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
      <Eyebrow>Για δοκιμή</Eyebrow>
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
  heroTitle: { marginTop: 14 },
  heroText: { marginTop: 6, marginBottom: 20 },
  rules: { gap: 8, marginTop: 14 },
  rule: { flexDirection: 'row', gap: 10 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 14 },
  split: { width: 1, height: 16, marginHorizontal: 2 },
  dot: { position: 'absolute', top: -3, right: 2, width: 14, height: 14, borderRadius: 7, borderWidth: 2, backgroundColor: marker.fill },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 10 },
  badge: { backgroundColor: marker.fill, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  step: { flexDirection: 'row', gap: 12 },
})
