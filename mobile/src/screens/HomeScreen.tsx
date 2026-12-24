import Ionicons from '@expo/vector-icons/Ionicons'
import { useEffect, useState } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'
import type { Screen } from '../App'
import { DAILY_SIZE, levelOf, streakNow, weekly, weekOf, XP, xpFor } from '../logic/progress'
import type { Subject } from '../logic/question'
import {
  askPermission, clearUnderNews, dailyDone, dueReviews, guard, lockError, lockSetup, noteDays, openAppInfo, pickApps, progress, setSubjects,
  subjects, testOneMinute, today, underNews, type LockSetup,
} from '../state'
import { SubjectGrid } from '../SubjectGrid'
import { hero, marker, radius, useColors } from '../theme'
import { Btn, Card, Eyebrow, HeroCard, IconTile, Meter, Notice, Page, Tag, Txt, type IconName } from '../ui'
import { useTick } from '../useTick'

type Go = (screen: Screen) => void

/** Η αρχική οθόνη: κατάσταση, εξάσκηση και μαθήματα. */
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
      <Txt size={28} weight="bold" heading>Άσκηση πρώτα</Txt>
      {error && <Notice tone="red" title="Το κλείδωμα έχει πρόβλημα.">{error}</Notice>}
      <Status setup={setup} go={go} />
      {phase === 'FREE' && (setup === 'permission' || setup === 'apps') &&
        (Platform.OS === 'android' ? <AndroidStep /> : <Steps setup={setup} />)}

      {news && (
        <Notice tone="blue" title={news.days === 1 ? 'Έμεινες μία μέρα κάτω από το όριο!' : `Έμεινες ${news.days} μέρες κάτω από το όριο!`}>
          {[`Κέρδισες ${news.days * XP.under} XP.`, ...news.badges.map((b) => `Νέο παράσημο: ${b.title}.`)].join(' ')}
        </Notice>
      )}
      <Streak go={go} />
      <Activities go={go} />

      <Subjects go={go} />
      {phase === 'FREE' && setup === 'ready' && Platform.OS === 'ios' && <ChangeApp />}
      {phase === 'FREE' && (__DEV__ || setup === 'unsupported') && <TestTools setup={setup} go={go} />}
    </Page>
  )
}

/** Σερί, επίπεδο και XP. Ανοίγει όλη την πρόοδο. */
function Streak({ go }: { go: Go }) {
  const p = progress()
  const streak = streakNow(p, today())
  const level = levelOf(p.xp)
  const from = xpFor(level)
  const to = xpFor(level + 1)
  const title = streak.days === 1 ? 'Σερί 1 ημέρας' : streak.days ? `Σερί ${streak.days} ημερών` : 'Ξεκίνα το σερί σου'
  const hint = streak.doneToday ? 'Σήμερα το κράτησες' : streak.days ? 'Λύσε μία σήμερα για να μη χαθεί' : 'Μία σωστή απάντηση τη μέρα αρκεί'
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${hint}. Επίπεδο ${level}, ${p.xp} XP. Άνοιγμα προόδου`}
      onPress={() => go('progress')}
      style={({ pressed }) => pressed && { opacity: 0.7 }}
    >
      <Card style={{ gap: 14 }}>
        <View style={styles.row}>
          <IconTile icon={streak.doneToday ? 'flame' : 'flame-outline'} tone={streak.days ? 'yellow' : 'blue'} />
          <View style={{ flex: 1 }}>
            <Txt size={17} weight="semibold">{title}</Txt>
            <Txt size={14} color="inkSoft">{hint}</Txt>
          </View>
          <Chevron />
        </View>
        <View style={{ gap: 6 }}>
          <View style={styles.spread}>
            <Txt size={14} weight="semibold">{`Επίπεδο ${level}`}</Txt>
            <Txt size={14} color="inkSoft">{`${p.xp} / ${to} XP`}</Txt>
          </View>
          <Meter value={(p.xp - from) / (to - from)} label={`Επίπεδο ${level}`} />
        </View>
      </Card>
    </Pressable>
  )
}

/** Ό,τι μπορεί να λύσει ο μαθητής όποτε θέλει. */
function Activities({ go }: { go: Go }) {
  const p = progress()
  const done = dailyDone()
  const reviews = dueReviews().length
  const monday = weekOf(today())
  const last = p.seenWeek === monday ? 0 : weekly(p, monday - 7).solved
  return (
    <View style={{ gap: 10 }}>
      {last > 0 && (
        <Row icon="bar-chart" title="Η εβδομάδα που πέρασε" hint={last === 1 ? 'Έλυσες 1 άσκηση. Δες πώς πήγες' : `Έλυσες ${last} ασκήσεις. Δες πώς πήγες`} onPress={() => go('summary')} />
      )}
      {done < DAILY_SIZE ? (
        <Row
          icon="trophy" title="Πρόκληση ημέρας" badge={done ? `${done}/${DAILY_SIZE}` : 'x2 XP'}
          hint={done ? 'Συνέχισε από εκεί που σταμάτησες' : `${DAILY_SIZE} ασκήσεις με διπλά XP`} onPress={() => go('daily')}
        />
      ) : (
        <Row icon="checkmark" tone="green" title="Πρόκληση ημέρας" hint="Έγινε! Αύριο έχει καινούργια" />
      )}
      {reviews > 0 && (
        <Row
          icon="refresh" title="Ξαναδοκίμασε τα λάθη σου" badge={String(reviews)}
          hint={`+${XP.first + XP.review} XP για κάθε σωστή με την πρώτη`} onPress={() => go('review')}
        />
      )}
      <Row icon="school" title="Εξάσκηση" hint="Λύσε όσες θέλεις, χωρίς κλείδωμα" onPress={() => go('practice')} />
    </View>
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
  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={[title, badge, hint].filter(Boolean).join('. ')}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => pressed && { opacity: 0.7 }}
    >
      <Card style={styles.row}>
        <IconTile icon={icon} tone={tone} />
        <View style={{ flex: 1 }}>
          <Txt size={17} weight="semibold">{title}</Txt>
          <Txt size={14} color="inkSoft">{hint}</Txt>
        </View>
        {badge && (
          <View style={styles.badge}>
            <Txt size={13} weight="bold" color={marker.ink} maxScale={1.3}>{badge}</Txt>
          </View>
        )}
        {onPress && <Chevron />}
      </Card>
    </Pressable>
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

function Subjects({ go }: { go: Go }) {
  const c = useColors()
  const [on, setOn] = useState(subjects)
  const [last, setLast] = useState(false)

  function change(next: Subject[]) {
    setLast(next.length === 0)
    if (next.length === 0) return // μένει πάντα τουλάχιστον ένα
    setSubjects(next)
    setOn(next)
  }

  return (
    <View style={{ gap: 10 }}>
      <View style={styles.heading}>
        <Eyebrow>Μαθήματα</Eyebrow>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Επιλογή με τάξη"
          onPress={() => go('setup')}
          style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}
        >
          <Txt size={15} weight="semibold" color="blue" maxScale={1.4}>Επιλογή με τάξη</Txt>
          <Ionicons name="chevron-forward" size={16} color={c.blue} />
        </Pressable>
      </View>
      <SubjectGrid on={on} onChange={change} />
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
  spread: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  badge: { backgroundColor: marker.fill, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  step: { flexDirection: 'row', gap: 12 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  link: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44 },
})
