import { SUBJECT_IDS, type Question, type Subject } from './question'

// Εδώ αλλάζεις τις επιβραβεύσεις.
export const XP = { first: 10, second: 5, review: 5, under: 20 } as const
export const DAILY_SIZE = 3
export const DAILY_TIMES = 2
/** Ένα πάγωμα κάθε τόσες μέρες σερί, και το πολύ τόσα μαζί. */
export const FREEZE_EVERY = 7
export const MAX_FREEZES = 2
/** Σε πόσες μέρες ξαναβγαίνει μια άσκηση που χάθηκε. */
export const REVIEW_AFTER = 2
const MAX_MISTAKES = 50
const KEEP_DAYS = 35

/** quiz: η άσκηση του κλειδώματος. Δίνει όσο και η εξάσκηση, ώστε να μη συμφέρει το πολύ TikTok. */
export type Mode = 'quiz' | 'practice' | 'daily' | 'review'
export type Outcome = 'first' | 'second' | 'wrong'

interface Tally { right: number; first: number; total: number }

interface DayLog {
  xp: number
  subjects: Partial<Record<Subject, Tally>>
  /** Συμπληρώθηκε το όριο του TikTok. */
  quiz?: boolean
  /** Ολόκληρη μέρα κάτω από το όριο. */
  under?: boolean
}

export interface Mistake { question: Question; due: number; rejected?: number }

/** Η πρόοδος του μαθητή. Μένει μόνο στο κινητό. Οι συναρτήσεις εδώ την αλλάζουν επί τόπου. */
export interface Progress {
  xp: number
  /** Σωστές στη σειρά, με την πρώτη προσπάθεια. */
  run: number
  bestRun: number
  dayStreak: number
  bestDayStreak: number
  /** Η τελευταία μέρα με σωστή απάντηση. */
  lastDay?: number
  freezes: number
  subjects: Partial<Record<Subject, Tally>>
  days: Record<number, DayLog>
  daily?: { day: number; questions: Question[]; done: number; rejected?: number }
  mistakes: Mistake[]
  badges: BadgeId[]
  counts: { daily: number; under: number; fixed: number }
  /** Η προηγούμενη άσκηση χάθηκε. */
  fell: boolean
  comeback: boolean
  /** Η πρώτη μέρα που δεν έχει κριθεί ακόμη για το όριο. */
  watched?: number
  /** Η πρώτη μέρα που το μέτρημα βρέθηκε κλειστό. */
  off?: number
  /** Η τελευταία εβδομάδα που είδε στη σύνοψη. */
  seenWeek?: number
}

export const emptyProgress = (): Progress => ({
  xp: 0, run: 0, bestRun: 0, dayStreak: 0, bestDayStreak: 0, freezes: 0, subjects: {}, days: {}, mistakes: [], badges: [],
  counts: { daily: 0, under: 0, fixed: 0 }, fell: false, comeback: false,
})

// Ημέρες

/** Αύξων αριθμός της ημέρας στο ημερολόγιο του κινητού. Δεν επηρεάζεται από τη θερινή ώρα. */
export const dayOf = (ms: number) => {
  const d = new Date(ms)
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000
}

/** Η Δευτέρα της εβδομάδας. Η μέρα 4 ήταν Δευτέρα, 5/1/1970. */
export const weekOf = (day: number) => day - ((day + 3) % 7)

// Επίπεδα και αστέρια

/** Πόσα XP θέλει ένα επίπεδο: 0, 100, 300, 600, 1000… */
export const xpFor = (level: number) => 50 * level * (level - 1)
export const levelOf = (xp: number) => Math.floor((1 + Math.sqrt(1 + xp / 12.5)) / 2)

const STAR_POINTS = [1, 10, 25, 50, 100]
export const STAR_NAMES = ['Χωρίς αστέρι ακόμη', 'Αρχή', 'Σχεδόν καλώς', 'Καλώς', 'Λίαν καλώς', 'Άριστα']

/** Αστέρια μαθήματος, 0 έως 5. Η σωστή με τη δεύτερη μετράει μισή. next: πόσες σωστές με την πρώτη λείπουν για το επόμενο. */
export function starsOf(p: Progress, subject: Subject): { stars: number; next: number } {
  const t = p.subjects[subject]
  const points = t ? (t.first + t.right) / 2 : 0
  const stars = STAR_POINTS.filter((x) => points >= x).length
  return { stars, next: stars < STAR_POINTS.length ? Math.ceil(STAR_POINTS[stars] - points) : 0 }
}

// Ημερήσιο σερί

/** Το σερί όπως είναι σήμερα. Χαμένες μέρες που καλύπτονται από παγώματα δεν το σπάνε. */
export function streakNow(p: Progress, today: number): { days: number; freezes: number; doneToday: boolean } {
  if (p.lastDay === undefined) return { days: 0, freezes: p.freezes, doneToday: false }
  const missed = Math.max(today - p.lastDay - 1, 0)
  return missed <= p.freezes
    ? { days: p.dayStreak, freezes: p.freezes - missed, doneToday: p.lastDay >= today }
    : { days: 0, freezes: p.freezes, doneToday: false }
}

function solvedToday(p: Progress, today: number): Pick<Reward, 'streak' | 'freezeUsed' | 'freezeWon'> {
  const none = { streak: null, freezeUsed: false, freezeWon: false }
  if (p.lastDay !== undefined && p.lastDay >= today) {
    // Το ρολόι ήταν πολύ μπροστά και διορθώθηκε. Μία μέρα διαφορά είναι απλώς ταξίδι.
    if (p.lastDay - today > 1) p.lastDay = today
    return none
  }
  const now = streakNow(p, today)
  const freezeUsed = now.freezes < p.freezes
  p.dayStreak = now.days + 1
  p.bestDayStreak = Math.max(p.bestDayStreak, p.dayStreak)
  p.freezes = now.freezes
  p.lastDay = today
  const freezeWon = p.dayStreak % FREEZE_EVERY === 0 && p.freezes < MAX_FREEZES
  if (freezeWon) p.freezes++
  return { streak: p.dayStreak, freezeUsed, freezeWon }
}

// Παράσημα

type Check = (p: Progress, today: number, chosen: readonly Subject[]) => boolean
const badge = <I extends string, N extends string>(id: I, icon: N, title: string, text: string, earned: Check) => ({ id, icon, title, text, earned })

export const BADGES = [
  badge('start', 'flag', 'Η αρχή έγινε', 'Λύσε την πρώτη σου άσκηση', (p) => p.xp > 0 && p.lastDay !== undefined),
  badge('run10', 'flash', '10 στη σειρά', '10 σωστές στη σειρά με την πρώτη', (p) => p.bestRun >= 10),
  badge('run25', 'rocket', '25 στη σειρά', '25 σωστές στη σειρά με την πρώτη', (p) => p.bestRun >= 25),
  badge('week', 'flame', 'Μία εβδομάδα', 'Ημερήσιο σερί 7 ημερών', (p) => p.bestDayStreak >= 7),
  badge('month', 'bonfire', 'Ένας μήνας', 'Ημερήσιο σερί 30 ημερών', (p) => p.bestDayStreak >= 30),
  badge('comeback', 'refresh', 'Επιστροφή', 'Σωστή αμέσως μετά από χαμένη άσκηση', (p) => p.comeback),
  badge('all', 'library', 'Απ’ όλα', 'Σωστή σε όλα τα μαθήματά σου σε μία εβδομάδα (από 3 μαθήματα και πάνω)', (p, today, chosen) => {
    const { subjects } = weekly(p, weekOf(today))
    return chosen.length >= 3 && chosen.every((s) => (subjects[s]?.right ?? 0) > 0)
  }),
  badge('daily5', 'trophy', '5 προκλήσεις', 'Τελείωσε 5 προκλήσεις της ημέρας', (p) => p.counts.daily >= 5),
  badge('fixed10', 'construct', 'Μαθαίνω από τα λάθη', 'Διόρθωσε 10 ασκήσεις που είχες χάσει', (p) => p.counts.fixed >= 10),
  badge('under5', 'leaf', 'Εγώ ορίζω τον χρόνο', '5 μέρες κάτω από το όριο του TikTok', (p) => p.counts.under >= 5),
  badge('level5', 'ribbon', 'Επίπεδο 5', 'Φτάσε στο επίπεδο 5', (p) => levelOf(p.xp) >= 5),
] as const
export type Badge = (typeof BADGES)[number]
export type BadgeId = Badge['id']

function award(p: Progress, today: number, chosen: readonly Subject[]): Badge[] {
  const won = BADGES.filter((b) => !p.badges.includes(b.id) && b.earned(p, today, chosen))
  p.badges.push(...won.map((b) => b.id))
  return won
}

// Απαντήσεις

export interface Reward {
  xp: number
  run: number
  /** Το νέο ημερήσιο σερί, μόνο στην πρώτη σωστή της ημέρας. */
  streak: number | null
  freezeUsed: boolean
  freezeWon: boolean
  /** Το νέο επίπεδο, αν ανέβηκε. */
  level: number | null
  badges: Badge[]
  dailyDone: boolean
}

const same = (a: Question, b: Question) => a.id === b.id && a.text === b.text

const logOf = (p: Progress, day: number): DayLog => (p.days[day] ??= { xp: 0, subjects: {} })

function count(where: Partial<Record<Subject, Tally>>, subject: Subject, outcome: Outcome) {
  const t = (where[subject] ??= { right: 0, first: 0, total: 0 })
  t.total++
  if (outcome !== 'wrong') t.right++
  if (outcome === 'first') t.first++
}

function gain(p: Progress, day: number, xp: number) {
  p.xp += xp
  logOf(p, day).xp += xp
}

/** Το πρώτο λάθος. Σπάει αμέσως το σερί και θυμάται την απάντηση, ώστε να μην κερδίζεις βγαίνοντας από την άσκηση. */
export function missOnce(p: Progress, question: Question, mode: Mode, given: number): void {
  p.run = 0
  if (mode === 'daily' && p.daily) p.daily.rejected = given
  const mistake = mode === 'review' && p.mistakes.find((m) => same(m.question, question))
  if (mistake) mistake.rejected = given
}

/** Καταγράφει μια άσκηση που τελείωσε και επιστρέφει τι κέρδισε ο μαθητής. */
export function record(
  p: Progress, question: Question, mode: Mode, outcome: Outcome, today: number, chosen: readonly Subject[],
): Reward {
  const before = levelOf(p.xp)
  const right = outcome !== 'wrong'
  count(p.subjects, question.subject, outcome)
  count(logOf(p, today).subjects, question.subject, outcome)

  let xp: number = right ? XP[outcome] : 0
  if (mode === 'daily') xp *= DAILY_TIMES
  if (mode === 'review' && outcome === 'first') xp += XP.review
  gain(p, today, xp)

  p.run = outcome === 'first' ? p.run + 1 : 0
  p.bestRun = Math.max(p.bestRun, p.run)
  if (right && p.fell) p.comeback = true
  p.fell = !right

  // Μια χαμένη άσκηση φεύγει από τη λίστα μόνο αν λυθεί με την πρώτη όταν ξαναβγεί.
  const known = p.mistakes.some((m) => same(m.question, question))
  if (!right || (mode === 'review' && known)) {
    p.mistakes = p.mistakes.filter((m) => !same(m.question, question))
    if (outcome === 'first') p.counts.fixed++
    else p.mistakes = [...p.mistakes, { question, due: today + REVIEW_AFTER }].slice(-MAX_MISTAKES)
  }

  let dailyDone = false
  if (mode === 'daily' && p.daily && p.daily.done < DAILY_SIZE) {
    p.daily.done++
    delete p.daily.rejected
    dailyDone = p.daily.done === DAILY_SIZE
    if (dailyDone) p.counts.daily++
  }

  const day = right ? solvedToday(p, today) : { streak: null, freezeUsed: false, freezeWon: false }
  prune(p, today)
  const after = levelOf(p.xp)
  return { xp, run: p.run, ...day, level: after > before ? after : null, badges: award(p, today, chosen), dailyDone }
}

/** Οι χαμένες ασκήσεις που είναι ώρα να ξαναβγούν, από τα μαθήματα που έχει τώρα ο μαθητής. */
export const dueMistakes = (p: Progress, today: number, chosen: readonly Subject[]) =>
  p.mistakes.filter((m) => m.due <= today && chosen.includes(m.question.subject))

function prune(p: Progress, today: number) {
  for (const day of Object.keys(p.days)) if (Number(day) < today - KEEP_DAYS) delete p.days[Number(day)]
}

// Μέρες κάτω από το όριο

export interface UnderNews { days: number; badges: Badge[] }

/**
 * Καλείται όποτε ανοίγει η εφαρμογή. quizDay είναι η μέρα που συμπληρώθηκε τελευταία φορά το όριο. Φτάνει η τελευταία,
 * γιατί για να ξαναμετρήσει το TikTok πρέπει πρώτα να ανοίξει η εφαρμογή. Επιστρέφει πόσες μέρες επιβραβεύτηκαν και τα νέα παράσημα.
 */
export function judgeDays(p: Progress, today: number, ready: boolean, quizDay: number | null, chosen: readonly Subject[]): UnderNews {
  if (quizDay !== null && quizDay <= today && quizDay >= today - KEEP_DAYS) logOf(p, quizDay).quiz = true
  if (!ready) {
    p.off ??= today
    return { days: 0, badges: [] }
  }
  // Το iPhone μπορεί να πει για λίγο ότι λείπει η άδεια. Μετράει ως κλειστό μόνο αν άλλαξε η μέρα.
  const wasOff = p.off !== undefined && p.off < today
  delete p.off
  // Η πρώτη μέρα δεν είναι ολόκληρη, άρα δεν κρίνεται.
  if (p.watched === undefined || wasOff || p.watched > today + 1) {
    p.watched = today + 1
    return { days: 0, badges: [] }
  }
  let days = 0
  for (let day = Math.max(p.watched, today - 7); day < today; day++) {
    if (p.days[day]?.quiz) continue
    logOf(p, day).under = true
    gain(p, day, XP.under)
    p.counts.under++
    days++
  }
  p.watched = Math.max(p.watched, today)
  return { days, badges: award(p, today, chosen) }
}

// Εβδομάδα

export interface Week {
  solved: number
  right: number
  xp: number
  under: number
  /** Ασκήσεις ανά ημέρα, από Δευτέρα. */
  perDay: number[]
  underDays: boolean[]
  subjects: Partial<Record<Subject, Tally>>
  /** Το μάθημα με τις περισσότερες σωστές με την πρώτη, αναλογικά. Θέλει τουλάχιστον 3 ασκήσεις. */
  best: Subject | null
}

export function weekly(p: Progress, monday: number): Week {
  const logs = Array.from({ length: 7 }, (_, i) => p.days[monday + i])
  const subjects: Week['subjects'] = {}
  for (const log of logs) {
    for (const s of SUBJECT_IDS) {
      const t = log?.subjects[s]
      if (!t) continue
      const sum = (subjects[s] ??= { right: 0, first: 0, total: 0 })
      sum.right += t.right
      sum.first += t.first
      sum.total += t.total
    }
  }
  const all = Object.values(subjects)
  const rate = (s: Subject) => subjects[s]!.first / subjects[s]!.total
  const best = SUBJECT_IDS.filter((s) => (subjects[s]?.total ?? 0) >= 3 && subjects[s]!.first > 0)
    .sort((a, b) => rate(b) - rate(a) || subjects[b]!.total - subjects[a]!.total)[0]
  return {
    solved: all.reduce((n, t) => n + t.total, 0),
    right: all.reduce((n, t) => n + t.right, 0),
    xp: logs.reduce((n, log) => n + (log?.xp ?? 0), 0),
    under: logs.filter((log) => log?.under).length,
    perDay: logs.map((log) => Object.values(log?.subjects ?? {}).reduce((n, t) => n + t.total, 0)),
    underDays: logs.map((log) => log?.under === true),
    subjects,
    best: best ?? null,
  }
}
