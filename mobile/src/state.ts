import { Linking, PermissionsAndroid, Platform } from 'react-native'
import java from '../assets/java.json'
import questions from '../assets/questions.json'
import ScreenTime from '../modules/screen-time'
import { Guard, LIMIT_MS, type Clock, type Store } from './logic/guard'
import { QuestionBank, SUBJECT_IDS, type Question, type Subject } from './logic/question'
import { read, write } from './storage'

/** Ό,τι μοιράζονται οι οθόνες. Καλείται μόνο αφού τελειώσει το loadStorage(). */

const bank = new QuestionBank([...questions, ...java])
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

/** Μόνο για δοκιμή: η επόμενη άσκηση έρχεται μετά από 1 λεπτό TikTok. */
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

export function subjects(): Subject[] {
  const off = (read('subjectsOff') ?? []) as Subject[]
  return SUBJECT_IDS.filter((s) => !off.includes(s))
}

export const setSubjects = (on: readonly Subject[]) =>
  write({ subjectsOff: SUBJECT_IDS.filter((s) => !on.includes(s)) })

/** Αν ο μαθητής έχει διαλέξει τάξη ή μαθήματα στην πρώτη οθόνη. */
export const isSetUp = () => read('setupDone') === true

export function finishSetup(on: readonly Subject[]): void {
  setSubjects(on)
  write({ setupDone: true })
}

export function newQuestion(): Question {
  const recent = (read('recent') ?? []) as string[]
  const q = bank.next(subjects(), recent)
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
export const rejectedAnswer = () => (read('rejected') as number | undefined) ?? null
export const setRejectedAnswer = (given: number) => write({ rejected: given })

export const clearPending = () => write({ question: undefined, rejected: undefined })

/** Ανοίγει το TikTok αν υπάρχει στο κινητό, αλλιώς τη σελίδα του. */
export const openTikTok = () => {
  if (ScreenTime?.openTikTok?.()) return
  Linking.openURL('https://www.tiktok.com/').catch((error) => console.warn('Δεν άνοιξε το TikTok', error))
}
