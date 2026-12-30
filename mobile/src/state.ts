import { Linking, PermissionsAndroid, Platform } from 'react-native'
import extra from '../assets/extra.json'
import java from '../assets/java.json'
import lykeioA from '../assets/lykeio-a.json'
import lykeioB from '../assets/lykeio-b.json'
import lykeioC from '../assets/lykeio-c.json'
import python from '../assets/python.json'
import questions from '../assets/questions.json'
import ScreenTime from '../modules/screen-time'
import { Guard, LIMIT_MS, type Clock, type Store } from './logic/guard'
import {
  DAILY_SIZE, dayOf, dueMistakes, emptyProgress, judgeDays, missOnce, record, weekOf,
  type Mode, type Outcome, type Progress, type Reward, type UnderNews,
} from './logic/progress'
import { QuestionBank, SUBJECT_IDS, type Question, type Subject } from './logic/question'
import { read, write } from './storage'

/** Ό,τι μοιράζονται οι οθόνες. Καλείται μόνο αφού τελειώσει το loadStorage(). */

const bank = new QuestionBank([...questions, ...extra, ...lykeioA, ...lykeioB, ...lykeioC, ...java, ...python])
let current: Guard | null = null

/** Τη φάση την αλλάζουν και τα extensions (iPhone) ή η υπηρεσία (Android), γι' αυτό διαβάζεται πάντα από το native μέρος. */
const store: Store = ScreenTime
  ? {
      get: (key) => ScreenTime!.get(key),
      put: (values) => {
        ScreenTime!.put(values)
        if ('phase' in values) syncLock()
      },
    }
  : { get: (key) => Number(read(key) ?? 0), put: write }

/** Χωρίς native κώδικα (Expo Go) η JavaScript δεν ξέρει πότε ξεκίνησε το κινητό και μετράμε με το ρολόι. */
const clock: Clock = ScreenTime
  ? { wall: Date.now, sinceBoot: () => ScreenTime!.sinceBoot(), bootCount: () => ScreenTime!.bootId() }
  : { wall: Date.now, sinceBoot: Date.now, bootCount: () => 0 }

export const guard = (): Guard => (current ??= new Guard(store, clock))

let syncError: string | null = null

/** Ζητά από το κινητό να κλειδώσει, να ξεκλειδώσει ή να μετρήσει, ανάλογα με τη φάση. */
export function syncLock(): void {
  attempt(() => {
    ScreenTime?.put({ limitMinutes: LIMIT_MS / 60_000 })
    ScreenTime?.apply()
  })
}

/** Μόνο για δοκιμή: η επόμενη άσκηση έρχεται μετά από 1 λεπτό χρήσης. */
export function testOneMinute(): void {
  attempt(() => {
    ScreenTime?.put({ testMinutes: 1 })
    ScreenTime?.restartUsage()
  })
}

function attempt(action: () => void): void {
  try {
    action()
    syncError = null
  } catch (error) {
    syncError = error instanceof Error ? error.message : String(error)
  }
}

/** Τι λείπει για να δουλέψει το κλείδωμα. */
export type LockSetup = 'unsupported' | 'permission' | 'apps' | 'ready'

export function lockSetup(): LockSetup {
  if (!ScreenTime) return 'unsupported'
  if (!ScreenTime.isAuthorized()) return 'permission'
  return ScreenTime.hasSelection() ? 'ready' : 'apps'
}

export const lockError = (): string | null => syncError ?? ScreenTime?.lastError() ?? null

export const askPermission = async () => {
  // Η ειδοποίηση είναι προαιρετική: η άσκηση ανοίγει και χωρίς αυτήν.
  if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
    await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS')
  }
  await ScreenTime?.requestAuthorization()
  syncLock()
}

/** Μόνο Android: εκεί επιτρέπονται οι «περιορισμένες ρυθμίσεις». */
export const openAppInfo = () => ScreenTime?.openAppInfo?.()

export const pickApps = async () => {
  await ScreenTime?.pickApps()
  syncLock()
}

/** Πόσες εφαρμογές μετράνε στο iPhone. 0 όταν δεν το ξέρουμε. */
export const selectedApps = () => ScreenTime?.selectedApps?.() ?? 0

/** Τα μαθήματα που υπήρχαν όταν αποθηκεύαμε μόνο όσα ήταν κλειστά (subjectsOff). */
const FIRST_SUBJECTS: readonly Subject[] = ['ALG', 'GEO', 'PHYS', 'CHEM', 'ECON', 'ESSAY', 'JAVA']

/** Όποιος είχε διαλέξει με την παλιά έκδοση κρατά ακριβώς την επιλογή του. Τα νέα μαθήματα δεν ανοίγουν μόνα τους. */
export function subjects(): Subject[] {
  const on = read('subjects') as Subject[] | undefined
  if (on) return SUBJECT_IDS.filter((s) => on.includes(s))
  const off = (read('subjectsOff') ?? []) as Subject[]
  return SUBJECT_IDS.filter((s) => FIRST_SUBJECTS.includes(s) && !off.includes(s))
}

export const setSubjects = (on: readonly Subject[]) => write({ subjects: on })

/** Αν ο μαθητής έχει διαλέξει τάξη ή μαθήματα στην πρώτη οθόνη. */
export const isSetUp = () => read('setupDone') === true

export function finishSetup(on: readonly Subject[]): void {
  setSubjects(on)
  write({ setupDone: true })
}

export function newQuestion(from: readonly Subject[] = subjects()): Question {
  const recent = (read('recent') ?? []) as string[]
  const q = bank.next(from, recent)
  write({ recent: [...recent, q.id].slice(-25) })
  return q
}

/** Η άσκηση που εκκρεμεί. Αποθηκεύεται, ώστε να μην αλλάζει αν κλείσεις την εφαρμογή. */
export function pendingQuestion(): Question {
  const saved = read('question') as Question | undefined
  if (saved) return saved
  const q = newQuestion()
  write({ question: q })
  return q
}

/** Η λάθος απάντηση που δόθηκε ήδη στην άσκηση που εκκρεμεί. */
const rejectedAnswer = () => (read('rejected') as number | undefined) ?? null
const setRejectedAnswer = (given: number) => write({ rejected: given })

const clearPending = () => write({ question: undefined, rejected: undefined })

// Πρόοδος

let loaded: Progress | null = null
export const progress = (): Progress => (loaded ??= { ...emptyProgress(), ...(read('progress') as Partial<Progress> | undefined) })
const save = () => write({ progress: progress() })

export const today = () => dayOf(Date.now())

let news: UnderNews | null = null
/** Οι μέρες κάτω από το όριο που μόλις επιβραβεύτηκαν. */
export const underNews = () => news
export const clearUnderNews = () => { news = null }

/** Κρίνει τις μέρες που πέρασαν. Καλείται κάθε φορά που η εφαρμογή έρχεται μπροστά. */
export function noteDays(): void {
  if (!ScreenTime) return
  const quizAt = ScreenTime.get('quizAt')
  const found = judgeDays(progress(), today(), lockSetup() === 'ready', quizAt > 0 ? dayOf(quizAt) : null, subjects())
  if (found.days > 0) news = found
  save()
}

/** Πόσες ασκήσεις της σημερινής πρόκλησης έχουν γίνει. */
export function dailyDone(): number {
  const { daily } = progress()
  return daily?.day === today() ? daily.done : 0
}

export const dueReviews = () => dueMistakes(progress(), today(), subjects())

/** Οι ασκήσεις της πρόκλησης μένουν ίδιες όλη τη μέρα, από διαφορετικά μαθήματα όσο γίνεται. */
function dailyQuestion(): Question {
  const p = progress()
  if (p.daily?.day !== today()) {
    const questions: Question[] = []
    while (questions.length < DAILY_SIZE) {
      const unused = subjects().filter((s) => questions.every((q) => q.subject !== s))
      questions.push(newQuestion(unused.length ? unused : subjects()))
    }
    p.daily = { day: today(), questions, done: 0 }
    save()
  }
  return p.daily!.questions[p.daily!.done] ?? newQuestion()
}

export function questionFor(mode: Mode): Question {
  if (mode === 'quiz') return pendingQuestion()
  if (mode === 'daily') return dailyQuestion()
  return (mode === 'review' && dueReviews()[0]?.question) || newQuestion()
}

/** Η λάθος απάντηση που δόθηκε ήδη, αν ο μαθητής βγήκε από την άσκηση και γύρισε. */
export function rejectedFor(mode: Mode): number | null {
  if (mode === 'quiz') return rejectedAnswer()
  if (mode === 'daily') return progress().daily?.rejected ?? null
  return (mode === 'review' ? dueReviews()[0]?.rejected : null) ?? null
}

export const hasNext = (mode: Mode) =>
  mode === 'practice' || (mode === 'daily' && dailyDone() < DAILY_SIZE) || (mode === 'review' && dueReviews().length > 0)

export function firstMiss(question: Question, mode: Mode, given: number): void {
  if (mode === 'quiz') setRejectedAnswer(given)
  missOnce(progress(), question, mode, given)
  save()
}

export function finishQuestion(question: Question, mode: Mode, outcome: Outcome): Reward {
  if (mode === 'quiz') clearPending()
  const reward = record(progress(), question, mode, outcome, today(), subjects())
  save()
  return reward
}

export const markWeekSeen = () => {
  progress().seenWeek = weekOf(today())
  save()
}

/** Οι εφαρμογές που μετράνε, όλες στο ίδιο μισάωρο. Στο Android τα πακέτα τους είναι στο WatchState.kt. */
const APPS = {
  TikTok: ['https://www.tiktok.com/'],
  Instagram: ['instagram://app', 'https://www.instagram.com/'],
}
export type WatchedApp = keyof typeof APPS

/** Πού μπορεί να γυρίσει ο μαθητής: εκεί που ήταν. Το iPhone δεν μας λέει πού ήταν, οπότε δίνουμε και τις δύο. */
export function returnApps(): WatchedApp[] {
  const all = Object.keys(APPS) as WatchedApp[]
  const last = all.filter((app) => app === ScreenTime?.lastApp?.())
  return last.length ? last : all
}

/** Ανοίγει την εφαρμογή αν υπάρχει στο κινητό, αλλιώς τη σελίδα της. */
export async function openApp(app: WatchedApp): Promise<void> {
  if (ScreenTime?.openApp?.(app)) return
  for (const url of APPS[app]) {
    try {
      await Linking.openURL(url)
      return
    } catch (error) {
      console.warn(`Δεν άνοιξε το ${url}`, error)
    }
  }
}
