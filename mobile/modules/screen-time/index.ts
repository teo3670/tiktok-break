import { requireOptionalNativeModule } from 'expo'

interface ScreenTime {
  get(key: string): number
  put(values: Record<string, number>): void
  /** Το τελευταίο λάθος που συνάντησε κάποιο extension. */
  lastError(): string | null
  sinceBoot(): number
  bootId(): number
  isAuthorized(): boolean
  requestAuthorization(): Promise<void>
  hasSelection(): boolean
  /** Μόνο iPhone: πόσες εφαρμογές διάλεξε, ή 0 αν διάλεξε ολόκληρη κατηγορία. */
  selectedApps?(): number
  /** Ανοίγει τη λίστα εφαρμογών της Apple. Στο Android δεν χρειάζεται. */
  pickApps(): Promise<void>
  /** Κλειδώνει, ξεκλειδώνει ή μετράει, ανάλογα με την αποθηκευμένη φάση. */
  apply(): void
  restartUsage(): void
  /** Μόνο Android: η σελίδα της εφαρμογής στις ρυθμίσεις του κινητού. */
  openAppInfo?(): void
  /** Μόνο Android: ποια από τις εφαρμογές που μετράνε άνοιξε τελευταία. */
  lastApp?(): string | null
  /** Μόνο Android: false αν η εφαρμογή δεν υπάρχει στο κινητό. */
  openApp?(name: string): boolean
}

/** Στο iPhone είναι το Screen Time, στο Android το WatchService. Null στο Expo Go: εκεί φαίνεται μόνο η ροή. */
export default requireOptionalNativeModule<ScreenTime>('ScreenTime')
