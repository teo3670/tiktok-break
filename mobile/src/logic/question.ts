import { generators } from './generators'
import { Random } from './random'

export const SUBJECT_IDS = ['ALG', 'GEO', 'PHYS', 'CHEM', 'ECON', 'ESSAY', 'JAVA'] as const
export type Subject = (typeof SUBJECT_IDS)[number]

/** book είναι το σχολικό βιβλίο από το οποίο βγαίνουν οι ασκήσεις. Η Έκθεση δεν έχει, η Java ακολουθεί την ύλη του W3Schools. */
export const SUBJECTS: Record<Subject, { title: string; book: string }> = {
  ALG: { title: 'Άλγεβρα', book: 'Άλγεβρα Α΄ Λυκείου' },
  GEO: { title: 'Γεωμετρία', book: 'Γεωμετρία Α΄ Λυκείου' },
  PHYS: { title: 'Φυσική', book: 'Φυσική Α΄ Λυκείου' },
  CHEM: { title: 'Χημεία', book: 'Χημεία Α΄ Λυκείου' },
  ECON: { title: 'Οικονομικά', book: 'Οικονομικά Γ΄ Γυμνασίου' },
  ESSAY: { title: 'Έκθεση', book: '' },
  JAVA: { title: 'Java', book: 'W3Schools' },
}

export interface Grade {
  title: string
  /** Τα μαθήματα της τάξης που έχουν ερωτήσεις. Κενό όσο δεν έχουμε γράψει. */
  subjects: readonly Subject[]
}

/** Οι τάξεις στην οθόνη ρύθμισης. Η Java δεν ανήκει σε τάξη και διαλέγεται μόνο ως μάθημα. */
export const GRADES: readonly Grade[] = [
  { title: 'Α΄ Γυμνασίου', subjects: [] },
  { title: 'Β΄ Γυμνασίου', subjects: [] },
  { title: 'Γ΄ Γυμνασίου', subjects: ['ECON'] },
  { title: 'Α΄ Λυκείου', subjects: ['ALG', 'GEO', 'PHYS', 'CHEM', 'ESSAY'] },
  { title: 'Β΄ Λυκείου', subjects: [] },
  { title: 'Γ΄ Λυκείου', subjects: [] },
]

/** Η τάξη που έχει ακριβώς αυτά τα μαθήματα, αν υπάρχει. */
export const gradeOf = (on: readonly Subject[]) =>
  GRADES.find((g) => g.subjects.length > 0 && g.subjects.length === on.length && g.subjects.every((s) => on.includes(s)))

/**
 * Μία άσκηση. Αν έχει options είναι πολλαπλής επιλογής και το answer είναι η θέση της σωστής.
 * Αλλιώς ο μαθητής γράφει αριθμό.
 */
export interface Question {
  id: string
  subject: Subject
  text: string
  /** Κώδικας Java κάτω από την ερώτηση. */
  code?: string
  options: string[]
  answer: number
  hint: string
  solution: string
  /** Η ενότητα του βιβλίου, π.χ. "3.3", ή το κεφάλαιο του W3Schools. Κενή μόνο στην Έκθεση. */
  section: string
  /** Ποια άσκηση του βιβλίου είναι. Κενό όταν βγαίνει από τη θεωρία. */
  ref: string
}

/** Μια γραμμή του questions.json ή του java.json. Η σωστή απάντηση είναι πάντα πρώτη στο o. */
export interface RawQuestion {
  s: string
  t: string
  b: string
  q: string
  c?: string
  o: string[]
  h: string
  e: string
}

export const isChoice = (q: Question) => q.options.length > 0

export const isCorrect = (q: Question, given: number) => Math.abs(given - q.answer) < 0.005

/** Τι γράφει η οθόνη για την προέλευση της άσκησης. */
export const sourceOf = (q: Question) =>
  q.subject === 'JAVA' ? `Ύλη: ${SUBJECTS.JAVA.book}, ${q.section}`
  : q.section ? `${SUBJECTS[q.subject].book}, ενότητα ${q.section}, ${q.ref || 'θεωρία'}` : ''

/** Διαβάζει ό,τι έγραψε ο μαθητής: δέχεται κόμμα ή τελεία. Null αν δεν είναι αριθμός. */
export function parseAnswer(input: string): number | null {
  const s = input.replace(/\s/g, '').replace(',', '.').replace(/[−–—]/g, '-')
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null
}

/** Σταθερό id από το κείμενο, ώστε να μην αλλάζει όταν μπαίνουν νέες ασκήσεις στο αρχείο. */
function hash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0
  return h
}

/** Διαλέγει ασκήσεις: μισές από τα αρχεία και μισές με τυχαίους αριθμούς, όπου υπάρχουν. */
export class QuestionBank {
  readonly fixed: Question[]

  constructor(raw: readonly RawQuestion[], private readonly rnd = new Random()) {
    this.fixed = raw.map((r) => {
      const subject = SUBJECT_IDS.find((s) => s === r.s)
      if (!subject) throw new Error(`Άγνωστο μάθημα: ${r.s}`)
      return {
        id: `f${hash(r.q + (r.c ?? '') + r.o[0])}`,
        subject, text: r.q, code: r.c, options: r.o, answer: 0, hint: r.h, solution: r.e, section: r.t, ref: r.b,
      }
    })
  }

  next(subjects: readonly Subject[], recent: readonly string[]): Question {
    const subject = this.rnd.pick(subjects.length ? subjects : SUBJECT_IDS)
    const makers = generators[subject].map((make, i) => ({ make, id: `g${subject}${i}` }))
    if (makers.length && this.rnd.bool()) {
      const { make, id } = this.rnd.pick(preferFresh(makers, recent))
      return { ...make(this.rnd), id }
    }
    const q = this.rnd.pick(preferFresh(this.fixed.filter((f) => f.subject === subject), recent))
    const options = this.rnd.shuffled(q.options)
    return { ...q, options, answer: options.indexOf(q.options[0]) }
  }
}

function preferFresh<T extends { id: string }>(items: T[], recent: readonly string[]): T[] {
  const fresh = items.filter((i) => !recent.includes(i.id))
  return fresh.length ? fresh : items
}
