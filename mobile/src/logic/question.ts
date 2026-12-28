import { generators } from './generators'
import { Random } from './random'

export const SUBJECT_IDS = [
  'ALG', 'GEO', 'PHYS', 'CHEM', 'BIO', 'HIST',
  'ALG2', 'PHYS2', 'CHEM2',
  'MATH3', 'PHYS3', 'CHEM3', 'BIO3', 'ECON3', 'CS3', 'LAT3', 'HIST3',
  'ESSAY', 'ANC', 'ENG', 'ECON', 'JAVA', 'PYTHON',
] as const
export type Subject = (typeof SUBJECT_IDS)[number]

/**
 * book είναι το βιβλίο που γράφει η οθόνη ως πηγή. Η Έκθεση δεν έχει, στα Αγγλικά γράφουμε μόνο το φαινόμενο
 * και η Java και η Python ακολουθούν την ύλη του W3Schools.
 */
export const SUBJECTS: Record<Subject, { title: string; book: string }> = {
  ALG: { title: 'Άλγεβρα Α΄', book: 'Άλγεβρα Α΄ Λυκείου' },
  GEO: { title: 'Γεωμετρία Α΄', book: 'Γεωμετρία Α΄ Λυκείου' },
  PHYS: { title: 'Φυσική Α΄', book: 'Φυσική Α΄ Λυκείου' },
  CHEM: { title: 'Χημεία Α΄', book: 'Χημεία Α΄ Λυκείου' },
  BIO: { title: 'Βιολογία Α΄', book: 'Βιολογία Α΄ Λυκείου' },
  HIST: { title: 'Ιστορία Α΄', book: 'Ιστορία του αρχαίου κόσμου' },
  ALG2: { title: 'Άλγεβρα Β΄', book: 'Άλγεβρα Β΄ Λυκείου' },
  PHYS2: { title: 'Φυσική Β΄', book: 'Φυσική Β΄ Λυκείου' },
  CHEM2: { title: 'Χημεία Β΄', book: 'Χημεία Β΄ Λυκείου' },
  MATH3: { title: 'Μαθηματικά Γ΄', book: 'Μαθηματικά Γ΄ Λυκείου' },
  PHYS3: { title: 'Φυσική Γ΄', book: 'Φυσική Γ΄ Λυκείου' },
  CHEM3: { title: 'Χημεία Γ΄', book: 'Χημεία Γ΄ Λυκείου' },
  BIO3: { title: 'Βιολογία Γ΄', book: 'Βιολογία Γ΄ Λυκείου' },
  ECON3: { title: 'Οικονομία Γ΄', book: 'Αρχές Οικονομικής Θεωρίας' },
  CS3: { title: 'Πληροφορική Γ΄', book: 'Ανάπτυξη Εφαρμογών' },
  LAT3: { title: 'Λατινικά Γ΄', book: 'Λατινικά Γ΄ Λυκείου' },
  HIST3: { title: 'Ιστορία Γ΄', book: 'Θέματα Νεοελληνικής Ιστορίας' },
  ESSAY: { title: 'Έκθεση', book: '' },
  ANC: { title: 'Αρχαία', book: 'Γραμματική και Συντακτικό Αρχαίων' },
  ENG: { title: 'Αγγλικά', book: '' },
  ECON: { title: 'Οικονομικά', book: 'Οικονομικά Γ΄ Γυμνασίου' },
  JAVA: { title: 'Java', book: 'W3Schools' },
  PYTHON: { title: 'Python', book: 'W3Schools' },
}

/** Πώς χωρίζονται τα μαθήματα όταν τα διαλέγεις ένα ένα. */
export const SUBJECT_GROUPS: readonly { title: string; subjects: readonly Subject[] }[] = [
  { title: 'Α΄ Λυκείου', subjects: ['ALG', 'GEO', 'PHYS', 'CHEM', 'BIO', 'HIST'] },
  { title: 'Β΄ Λυκείου', subjects: ['ALG2', 'PHYS2', 'CHEM2'] },
  { title: 'Γ΄ Λυκείου', subjects: ['MATH3', 'PHYS3', 'CHEM3', 'BIO3', 'ECON3', 'CS3', 'LAT3', 'HIST3'] },
  { title: 'Για όλο το Λύκειο', subjects: ['ESSAY', 'ANC', 'ENG'] },
  { title: 'Άλλα', subjects: ['ECON', 'JAVA', 'PYTHON'] },
]

export interface Grade {
  title: string
  /** Τα μαθήματα της τάξης που έχουν ερωτήσεις. Κενό όσο δεν έχουμε γράψει. */
  subjects: readonly Subject[]
}

/** Οι τάξεις στην οθόνη ρύθμισης. Η Java και η Python δεν ανήκουν σε τάξη και διαλέγονται μόνο ως μαθήματα. */
export const GRADES: readonly Grade[] = [
  { title: 'Α΄ Γυμνασίου', subjects: [] },
  { title: 'Β΄ Γυμνασίου', subjects: [] },
  { title: 'Γ΄ Γυμνασίου', subjects: ['ECON'] },
  { title: 'Α΄ Λυκείου', subjects: ['ALG', 'GEO', 'PHYS', 'CHEM', 'BIO', 'HIST', 'ANC', 'ENG', 'ESSAY'] },
  { title: 'Β΄ Λυκείου', subjects: ['ALG2', 'PHYS2', 'CHEM2', 'ANC', 'ENG', 'ESSAY'] },
  { title: 'Γ΄ Λυκείου, Ανθρωπιστικές', subjects: ['ANC', 'LAT3', 'HIST3', 'ESSAY'] },
  { title: 'Γ΄ Λυκείου, Θετικές', subjects: ['MATH3', 'PHYS3', 'CHEM3', 'ESSAY'] },
  { title: 'Γ΄ Λυκείου, Υγείας', subjects: ['BIO3', 'PHYS3', 'CHEM3', 'ESSAY'] },
  { title: 'Γ΄ Λυκείου, Οικονομία και Πληροφορική', subjects: ['MATH3', 'ECON3', 'CS3', 'ESSAY'] },
]

/** Χωρίς την τάξη στο τέλος, όταν τη γράφει ήδη η επικεφαλίδα: "Φυσική Β΄" → "Φυσική" */
export const shortTitle = (s: Subject) => SUBJECTS[s].title.replace(/ [ΑΒΓ]΄$/, '')

/** Η τάξη που έχει ακριβώς αυτά τα μαθήματα, αν υπάρχει. */
export const gradeOf = (on: readonly Subject[]) =>
  GRADES.find((g) => g.subjects.length > 0 && g.subjects.length === on.length && g.subjects.every((s) => on.includes(s)))

/** Σύντομη περιγραφή της επιλογής: η τάξη, αλλιώς τα πρώτα μαθήματα. */
export function subjectsLabel(on: readonly Subject[]): string {
  const grade = gradeOf(on)
  if (grade) return grade.title
  const names = on.slice(0, 2).map((s) => SUBJECTS[s].title).join(', ')
  return on.length > 2 ? `${names} και ${on.length - 2} ακόμη` : names
}

/**
 * Μία άσκηση. Αν έχει options είναι πολλαπλής επιλογής και το answer είναι η θέση της σωστής.
 * Αλλιώς ο μαθητής γράφει αριθμό.
 */
export interface Question {
  id: string
  subject: Subject
  text: string
  /** Κώδικας κάτω από την ερώτηση, σε Java, Python ή ΓΛΩΣΣΑ. */
  code?: string
  options: string[]
  answer: number
  hint: string
  solution: string
  /** Η ενότητα του βιβλίου, π.χ. "3.3" ή "κεφάλαιο 3", ή το κεφάλαιο του W3Schools. Κενή μόνο στην Έκθεση. */
  section: string
  /** Ποια άσκηση του βιβλίου είναι. Κενό όταν βγαίνει από τη θεωρία. */
  ref: string
}

/** Μια γραμμή στα αρχεία του assets/. Η σωστή απάντηση είναι πάντα πρώτη στο o. */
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
export function sourceOf(q: Question): string {
  const { book } = SUBJECTS[q.subject]
  if (!q.section) return ''
  if (book === 'W3Schools' || !book) return `Ύλη: ${[book, q.section].filter(Boolean).join(', ')}`
  // Αριθμός παραγράφου, π.χ. "3.3" ή "Ε.2". Τα υπόλοιπα, π.χ. "κεφάλαιο 3", διαβάζονται ήδη μόνα τους.
  return /^(\d|Ε\.)/.test(q.section)
    ? `${book}, ενότητα ${q.section}, ${q.ref || 'θεωρία'}`
    : [book, q.section, q.ref].filter(Boolean).join(', ')
}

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
