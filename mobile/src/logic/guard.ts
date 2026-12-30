/** Πού αποθηκεύονται οι τιμές. Στο κινητό είναι το storage.ts, στα τεστ ένα απλό Map. */
export interface Store {
  get(key: string): number
  put(values: Record<string, number>): void
}

/** Οι ώρες που χρειαζόμαστε από το σύστημα. */
export interface Clock {
  /** Η ώρα του ρολογιού. Ο χρήστης μπορεί να την αλλάξει. */
  wall(): number
  /** Χρόνος από την εκκίνηση του κινητού. Δεν αλλάζει από τις ρυθμίσεις. */
  sinceBoot(): number
  /** Πόσες φορές έχει ξεκινήσει το κινητό. */
  bootCount(): number
}

export type Phase = 'FREE' | 'QUIZ' | 'LOCKED'
const PHASES: readonly Phase[] = ['FREE', 'QUIZ', 'LOCKED']

// Εδώ αλλάζεις τους κανόνες.
export const LIMIT_MS = 30 * 60_000
export const LOCK_MS = 60 * 60_000
export const MAX_ATTEMPTS = 2

/**
 * Οι κανόνες της εφαρμογής, ίδιοι με το Guard.kt.
 * FREE  : TikTok και Instagram παίζουν και μετράμε τον χρόνο τους μαζί.
 * QUIZ  : πέρασε το μισάωρο και περιμένουμε απάντηση.
 * LOCKED: δύο λάθη, μένουν και τα δύο κλειστά για μία ώρα.
 */
export class Guard {
  private usage: number
  private savedUsage: number

  constructor(private readonly store: Store, private readonly clock: Clock) {
    this.usage = this.savedUsage = store.get('usage')
  }

  get usageMs(): number {
    return this.usage
  }

  get attemptsUsed(): number {
    return this.store.get('attempts')
  }

  phase(): Phase {
    const saved = PHASES[this.store.get('phase')] ?? 'FREE'
    if (saved === 'LOCKED' && this.lockLeftMs() <= 0) {
      this.reset()
      return 'FREE'
    }
    return saved
  }

  /** Προσθέτει χρόνο χρήσης. Επιστρέφει true τη στιγμή που συμπληρώνεται το μισάωρο. */
  addUsage(ms: number): boolean {
    if (this.phase() !== 'FREE') return false
    this.usage += ms
    if (this.usage >= LIMIT_MS) {
      this.store.put({ phase: PHASES.indexOf('QUIZ'), attempts: 0, quizAt: this.clock.wall() })
      this.save()
      return true
    }
    if (this.usage - this.savedUsage >= 5_000) this.save()
    return false
  }

  save(): void {
    if (this.usage === this.savedUsage) return
    this.store.put({ usage: this.usage })
    this.savedUsage = this.usage
  }

  correct(): void {
    if (this.phase() === 'QUIZ') this.reset()
  }

  /** Επιστρέφει πόσες ευκαιρίες μένουν. Στο μηδέν ξεκινά το κλείδωμα. */
  wrong(): number {
    if (this.phase() !== 'QUIZ') return 0
    const used = this.attemptsUsed + 1
    this.store.put({ attempts: used })
    if (used >= MAX_ATTEMPTS) {
      this.store.put({
        phase: PHASES.indexOf('LOCKED'),
        endWall: this.clock.wall() + LOCK_MS,
        endBoot: this.clock.sinceBoot() + LOCK_MS,
        boot: this.clock.bootCount(),
      })
    }
    return Math.max(MAX_ATTEMPTS - used, 0)
  }

  /**
   * Όσο το κινητό δεν έχει κάνει επανεκκίνηση, μετράμε με τον εσωτερικό χρόνο,
   * ώστε το κλείδωμα να μη λύνεται αλλάζοντας την ώρα στις ρυθμίσεις.
   */
  lockLeftMs(): number {
    const left =
      this.store.get('boot') === this.clock.bootCount()
        ? this.store.get('endBoot') - this.clock.sinceBoot()
        : this.store.get('endWall') - this.clock.wall()
    return Math.min(Math.max(left, 0), LOCK_MS)
  }

  /** Μόνο για δοκιμή: σαν να πέρασε τώρα το μισάωρο. */
  skipToQuiz(): void {
    this.addUsage(LIMIT_MS)
  }

  /** Μόνο για δοκιμή: σαν να πέρασε τώρα η ώρα του κλειδώματος. */
  skipLock(): void {
    if (this.phase() === 'LOCKED') this.reset()
  }

  private reset(): void {
    this.usage = this.savedUsage = 0
    this.store.put({ phase: 0, usage: 0, attempts: 0 })
  }
}
