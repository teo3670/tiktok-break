import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fmt } from '../src/logic/format'
import { generators } from '../src/logic/generators'
import { Guard, LOCK_MS, type Clock, type Store } from '../src/logic/guard'
import {
  isChoice, isCorrect, gradeOf, GRADES, parseAnswer, QuestionBank, sourceOf, SUBJECT_GROUPS, SUBJECT_IDS, SUBJECTS, subjectsLabel, type RawQuestion,
} from '../src/logic/question'
import { Random } from '../src/logic/random'

const jsonPath = new URL('../assets/questions.json', import.meta.url)
const files = ['questions', 'extra', 'lykeio-a', 'lykeio-b', 'lykeio-c', 'java', 'python']
const raw: RawQuestion[] = files.flatMap((name) => JSON.parse(readFileSync(new URL(`../assets/${name}.json`, import.meta.url), 'utf8')))

/** Ίδιοι «τυχαίοι» αριθμοί σε κάθε εκτέλεση (mulberry32). */
function seeded(seed: number): Random {
  let a = seed
  return new Random(() => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  })
}

class Fake implements Store, Clock {
  map: Record<string, number> = {}
  wallMs = 1_000_000
  up = 5_000
  boot = 1
  get(key: string) { return this.map[key] ?? 0 }
  put(values: Record<string, number>) { Object.assign(this.map, values) }
  wall() { return this.wallMs }
  sinceBoot() { return this.up }
  bootCount() { return this.boot }
  pass(ms: number) { this.wallMs += ms; this.up += ms }
}

function inQuiz() {
  const f = new Fake()
  const g = new Guard(f, f)
  g.skipToQuiz()
  assert.equal(g.phase(), 'QUIZ')
  return { f, g }
}

test('άσκηση μετά από 30 λεπτά', () => {
  const f = new Fake()
  const g = new Guard(f, f)
  for (let i = 0; i < 1799; i++) assert.equal(g.addUsage(1_000), false)
  assert.equal(g.addUsage(1_000), true)
  assert.equal(g.phase(), 'QUIZ')
})

test('η σωστή απάντηση δίνει άλλη μισή ώρα', () => {
  const { g } = inQuiz()
  assert.equal(g.wrong(), 1)
  g.correct()
  assert.deepEqual([g.phase(), g.usageMs, g.attemptsUsed], ['FREE', 0, 0])
})

test('δύο λάθη κλειδώνουν για μία ώρα', () => {
  const { f, g } = inQuiz()
  g.wrong()
  assert.equal(g.phase(), 'QUIZ')
  assert.equal(g.wrong(), 0)
  assert.equal(g.phase(), 'LOCKED')
  f.pass(LOCK_MS - 1)
  assert.equal(g.phase(), 'LOCKED')
  f.pass(1)
  assert.deepEqual([g.phase(), g.usageMs], ['FREE', 0])
})

test('η αλλαγή ώρας δεν ξεκλειδώνει', () => {
  const { f, g } = inQuiz()
  g.wrong()
  g.wrong()
  f.wallMs += 10 * LOCK_MS
  assert.equal(g.phase(), 'LOCKED')
})

test('η επανεκκίνηση κρατά ευκαιρίες και κλείδωμα', () => {
  const { f, g } = inQuiz()
  g.wrong()
  const second = new Guard(f, f)
  assert.equal(second.attemptsUsed, 1)
  second.wrong()
  f.pass(20 * 60_000)
  f.boot++
  f.up = 1_000
  const third = new Guard(f, f)
  assert.equal(third.lockLeftMs(), 40 * 60_000)
  f.pass(40 * 60_000)
  assert.equal(third.phase(), 'FREE')
})

test('το αρχείο ασκήσεων είναι σωστό και το ανακάτεμα κρατά τη σωστή απάντηση', () => {
  const bank = new QuestionBank(raw, seeded(1))
  assert.equal(new Set(bank.fixed.map((q) => q.id)).size, bank.fixed.length)
  for (const q of bank.fixed) {
    assert.equal(new Set(q.options).size, 4, q.text)
    assert.ok(q.hint.trim() && q.solution.trim(), q.text)
  }
  const right = new Map(bank.fixed.map((q) => [q.id, q.options[0]]))
  for (let i = 0; i < 5_000; i++) {
    const q = bank.next(SUBJECT_IDS, [])
    if (isChoice(q)) assert.equal(q.options[q.answer], right.get(q.id))
  }
})

test('δεν ξαναβγαίνει πρόσφατη άσκηση όσο υπάρχουν άλλες', () => {
  const bank = new QuestionBank(raw, seeded(2))
  let recent: string[] = []
  for (let i = 0; i < 500; i++) {
    const q = bank.next(['ESSAY'], recent)
    assert.ok(!recent.includes(q.id))
    recent = [...recent, q.id].slice(-15)
  }
})

test('κάθε παραγόμενη απάντηση γίνεται δεκτή και υπάρχει στη λύση', () => {
  for (const s of SUBJECT_IDS) {
    generators[s].forEach((make, i) => {
      for (let seed = 0; seed < 2_000; seed++) {
        const q = make(seeded(seed))
        const at = `${s}${i} ${JSON.stringify(q)}`
        const shown = fmt(q.answer)
        assert.ok(isCorrect(q, parseAnswer(shown) ?? NaN), at)
        assert.ok(q.solution.includes(shown), at)
        assert.ok(!isCorrect(q, q.answer + 0.01), at)
        assert.doesNotMatch(q.text, /--|−−|\+ −/, at)
        assert.doesNotMatch([q.text, q.hint, q.solution].join('\n'), /undefined|NaN|\$|\{|\d\.\d{3}/, at)
      }
    })
  }
})

test('κάθε τάξη αναγνωρίζεται από τα μαθήματά της', () => {
  for (const g of GRADES) {
    assert.ok(g.subjects.length > 0, `${g.title}: τάξη χωρίς ερωτήσεις δεν φαίνεται`)
    assert.equal(gradeOf([...g.subjects].reverse()), g)
  }
  assert.equal(gradeOf([]), undefined)
  assert.equal(gradeOf(SUBJECT_IDS), undefined)
})

test('ανάγνωση αριθμών', () => {
  assert.equal(parseAnswer('2,5'), 2.5)
  assert.equal(parseAnswer('−3'), -3)
  for (const bad of ['', '-', '1,2,3', 'abc']) assert.equal(parseAnswer(bad), null)
})

test('τα δύο αρχεία questions.json (Android και Expo) είναι ίδια', () => {
  const android = new URL('../../app/src/main/assets/questions.json', import.meta.url)
  assert.equal(readFileSync(jsonPath, 'utf8'), readFileSync(android, 'utf8'))
})

/**
 * Οι ενότητες της ύλης 2026-2027. Για Α΄ Λυκείου ίδιες με το RulesTest.kt, για Β΄ από τις οδηγίες διδασκαλίας
 * και για Γ΄ από την απόφαση 90176/Δ2/06-07-2026 του Υπουργείου Παιδείας.
 */
const syllabus: Record<string, string> = {
  ALG: 'Ε.2 2.1 2.2 2.3 2.4 3.1 3.2 3.3 4.1 4.2 5.1 5.2 5.3 6.1 6.2 6.3',
  GEO: '2.16 3.1 3.2 3.3 3.4 3.5 3.6 3.7 3.10 3.11 3.12 3.14 3.15 3.16 3.17 3.18 4.1 4.2 4.4 4.5 4.6 4.8 5.1 5.2 5.3 5.4 5.5 5.6 5.7 5.8 5.9 5.10 5.11',
  PHYS: '1.1.1 1.1.5 1.1.6 1.1.7 1.1.8 1.1.9 1.2.1 1.2.2 1.2.3 1.2.4 1.2.5 1.2.6 1.2.7 1.3.1 1.3.2 1.3.3 1.3.4 1.3.5 1.3.6 1.3.7 1.3.9 2.1.1 2.1.2 2.1.3 2.1.4 2.1.5 2.1.6 2.1.8',
  CHEM: '1.1 1.2 1.3 1.5 2.1 2.2 2.3 2.4 3.3 3.5 3.6 4.1 4.2 4.3',
  ECON: '1.1 1.2.1 1.2.2 1.3 1.4 1.5 1.6 2.1 2.2 2.3 3.1 3.2 3.2.1 3.3 3.4 3.5 3.6 3.6.1 3.6.2 3.6.3 3.6.4 4.1 4.2 4.3.1 4.3.2 4.3.3 5.1 5.2 5.3 5.4 5.5 5.6 5.7 5.7.1 5.8',
  ALG2: '1.1 2.1 2.2 3.1 3.2 3.3 3.4 3.5 4.1 4.2 4.3 4.4 5.1 5.2 5.3',
  PHYS2: '1.1 1.2 1.3 1.4 1.5 2.1 2.2 2.3 2.4 2.5 2.6 2.7 2.8 2.9 2.10 3.1 3.2 3.3 3.4 4.1 4.2 4.3 4.4',
  CHEM2: '1.1 1.2 1.3 1.4 2.1 2.2 2.3 2.4 2.5 2.6 2.8 3.1 3.2 4.1 5.2',
  MATH3: '1.1 1.2 1.3 1.4 1.5 1.6 1.7 1.8 2.1 2.2 2.3 2.4 2.5 2.6 2.7 2.8 2.9 2.10 3.1 3.4 3.5 3.7',
  CHEM3: '1.1 1.2 2.1 2.2 3.1 3.2 3.3 4.1 4.2 4.3 5.1 5.2 5.3 5.4 5.5 5.6 6.1 6.2 6.3 6.4 7.1 7.3 7.4 8.1 8.2',
}

/** Μαθήματα όπου η ενότητα γράφεται με λόγια: τι επιτρέπεται. */
const chapters: Record<string, RegExp> = {
  BIO: /^κεφάλαιο (1|3|9|12)$/,
  PHYS3: /^τεύχος (Γ΄, (5\.[234]|4\.[123478]|1\.[2356]|2\.[234568]|7\.[1-7])|Β΄, (4\.([1-5]|[789]|10|11)|5\.([1-9]|14)))$/,
  BIO3: /^τεύχος (Α΄, κεφάλαιο [1-4]|Β΄, κεφάλαιο [12456789])$/,
  ECON3: /^κεφάλαιο ([1-5]|7|9|10)$/,
  CS3: /^(1\.[1-4]|2\.[1-4]|3\.[1-7]|4\.1|6\.[13457]|7\.([1-9]|10)|8\.[12]|9\.[1-4]|10\.[1-6]|13\.[12]|συμπληρωματικό υλικό, ενότητα [1-5])$/,
  JAVA: /^Java /,
  PYTHON: /^Python /,
  ESSAY: /^$/,
  HIST: /./, ANC: /./, ENG: /./, LAT3: /./, HIST3: /./,
}

test('κάθε άσκηση είναι μέσα στην ύλη', () => {
  const bank = new QuestionBank(raw).fixed
  const generated = SUBJECT_IDS.flatMap((s) => generators[s].map((make) => make(seeded(1))))
  for (const q of [...bank, ...generated]) {
    const known = syllabus[q.subject]?.split(' ').includes(q.section) ?? chapters[q.subject].test(q.section)
    assert.ok(known, `Εκτός ύλης: ${q.subject} ${q.section} ${q.text}`)
  }
  for (const s of SUBJECT_IDS) assert.ok(bank.filter((q) => q.subject === s).length >= 20, s)
})

test('κάθε μάθημα ανήκει σε μία ομάδα και έχει τάξη, πηγή και περιγραφή', () => {
  assert.deepEqual(SUBJECT_GROUPS.flatMap((g) => g.subjects).sort(), [...SUBJECT_IDS].sort())
  const inGrades = new Set(GRADES.flatMap((g) => g.subjects))
  for (const s of SUBJECT_IDS) if (s !== 'JAVA' && s !== 'PYTHON') assert.ok(inGrades.has(s), s)
  assert.equal(new Set(SUBJECT_IDS.map((s) => SUBJECTS[s].title)).size, SUBJECT_IDS.length)

  const source = (subject: string, section: string) => sourceOf(new QuestionBank(raw).fixed.find((q) => q.subject === subject && q.section === section)!)
  assert.equal(source('ALG2', '4.1'), 'Άλγεβρα Β΄ Λυκείου, ενότητα 4.1, θεωρία')
  assert.equal(source('BIO', 'κεφάλαιο 3'), 'Βιολογία Α΄ Λυκείου, κεφάλαιο 3')
  assert.equal(source('ENG', 'Modals'), 'Ύλη: Modals')
  assert.equal(source('JAVA', 'Java Strings'), 'Ύλη: W3Schools, Java Strings')
  assert.equal(source('PYTHON', 'Python Strings'), 'Ύλη: W3Schools, Python Strings')
  assert.equal(source('ESSAY', ''), '')

  assert.equal(subjectsLabel(GRADES.find((g) => g.title === 'Β΄ Λυκείου')!.subjects), 'Β΄ Λυκείου')
  assert.equal(subjectsLabel(['JAVA']), 'Java')
  assert.equal(subjectsLabel(['ALG', 'GEO', 'JAVA', 'ENG']), 'Άλγεβρα Α΄, Γεωμετρία Α΄ και 2 ακόμη')
})
