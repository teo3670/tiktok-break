import AsyncStorage from '@react-native-async-storage/async-storage'

const KEY = 'state'
let values: Record<string, unknown> = {}
let writing: Promise<void> = Promise.resolve()

/** Διαβάζει ό,τι έχει αποθηκευτεί. Καλείται μία φορά, πριν εμφανιστεί οθόνη. */
export async function loadStorage(): Promise<void> {
  try {
    values = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}')
  } catch (error) {
    console.warn('Δεν διαβάστηκαν τα αποθηκευμένα στοιχεία', error)
  }
}

export const read = (key: string): unknown => values[key]

/** Αλλάζει αμέσως στη μνήμη και γράφει στο κινητό με τη σειρά. undefined σημαίνει διαγραφή. */
export function write(changes: Record<string, unknown>): void {
  values = { ...values, ...changes }
  const snapshot = JSON.stringify(values)
  writing = writing
    .then(() => AsyncStorage.setItem(KEY, snapshot))
    .catch((error) => console.warn('Δεν αποθηκεύτηκε', error))
}
