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
  /** Ανοίγει τη λίστα εφαρμογών της Apple. */
  pickApps(): Promise<void>
  /** Κλειδώνει, ξεκλειδώνει ή μετράει, ανάλογα με την αποθηκευμένη φάση. */
  apply(): void
  restartUsage(): void
}

/** Null στο Expo Go και στο Android: εκεί η εφαρμογή δείχνει μόνο τη ροή. */
export default requireOptionalNativeModule<ScreenTime>('ScreenTime')
