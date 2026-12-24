import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Guard } from '../src/logic/guard'
import {
  dayOf, dueMistakes, emptyProgress, judgeDays, levelOf, missOnce, record, starsOf, streakNow, weekly, weekOf, xpFor,
  type Mode, type Outcome, type Progress,
} from '../src/logic/progress'
import { SUBJECT_IDS, type Question, type Subject } from '../src/logic/question'

const DAY = dayOf(new Date(2026, 11, 28).getTime()) // Δευτέρα
const ask = (n: number, subject: Subject = 'ALG'): Question =>
  ({ id: `q${n}`, subject, text: `${n};`, options: [], answer: n, hint: '', solution: '', section: '', ref: '' })
let n = 0
const answer = (p: Progress, outcome: Outcome = 'first', today = DAY, mode: Mode = 'practice', q = ask(++n)) =>
  record(p, q, mode, outcome, today, SUBJECT_IDS)

test('XP: πρώτη 10, δεύτερη 5, λάθος 0, και στο κλείδωμα όσα στην εξάσκηση', () => {
  const p = emptyProgress()
  assert.deepEqual((['first', 'second', 'wrong'] as const).map((o) => answer(p, o).xp), [10, 5, 0])
  assert.equal(answer(p, 'first', DAY, 'quiz').xp, 10)
  assert.equal(p.xp, 25)
})

test('επίπεδα', () => {
  for (let level = 1; level < 60; level++) {
    assert.equal(levelOf(xpFor(level)), level)
    assert.equal(levelOf(xpFor(level + 1) - 1), level)
  }
  const p = emptyProgress()
  const levels = Array.from({ length: 11 }, () => answer(p).level)
  assert.deepEqual(levels.filter(Boolean), [2])
  assert.equal(levels[9], 2)
})

test('το σερί σωστών σπάει με το πρώτο λάθος, ακόμη κι αν βγεις από την άσκηση', () => {
  const p = emptyProgress()
  for (let i = 0; i < 4; i++) answer(p)
  missOnce(p, ask(99), 'practice', 1)
  assert.equal(p.run, 0)
  assert.equal(answer(p, 'second').run, 0)
  assert.equal(answer(p).run, 1)
  assert.equal(p.bestRun, 4)
})

test('ημερήσιο σερί: μία φορά τη μέρα, μόνο με σωστή, σπάει αν χαθεί μέρα', () => {
  const p = emptyProgress()
  assert.equal(answer(p, 'wrong').streak, null)
  assert.equal(answer(p, 'second').streak, 1)
  assert.equal(answer(p).streak, null)
  assert.equal(answer(p, 'first', DAY + 1).streak, 2)
  assert.deepEqual(streakNow(p, DAY + 2), { days: 2, freezes: 0, doneToday: false })
  assert.equal(streakNow(p, DAY + 3).days, 0)
  assert.equal(answer(p, 'first', DAY + 3).streak, 1)
  assert.equal(p.bestDayStreak, 2)
})

test('πάγωμα: ένα κάθε 7 μέρες, σώζει μία μέρα και όχι δύο', () => {
  const make = () => {
    const p = emptyProgress()
    for (let i = 0; i < 7; i++) assert.equal(answer(p, 'first', DAY + i).freezeWon, i === 6)
    return p
  }
  const one = make()
  assert.deepEqual(streakNow(one, DAY + 8), { days: 7, freezes: 0, doneToday: false })
  const saved = answer(one, 'first', DAY + 8)
  assert.deepEqual([saved.streak, saved.freezeUsed, one.freezes], [8, true, 0])
  const two = make()
  assert.equal(streakNow(two, DAY + 9).days, 0)
  assert.deepEqual([answer(two, 'first', DAY + 9).streak, two.freezes], [1, 1])
})

test('το πολύ δύο παγώματα', () => {
  const p = emptyProgress()
  for (let i = 0; i < 40; i++) answer(p, 'first', DAY + i)
  assert.equal(p.freezes, 2)
})

test('αν το ρολόι ήταν μπροστά, το σερί δεν κολλάει ούτε χάνεται', () => {
  const p = emptyProgress()
  answer(p, 'first', DAY + 100)
  answer(p, 'first', DAY)
  assert.equal(answer(p, 'first', DAY + 1).streak, 2)
})

test('πρόκληση: διπλά XP, τρεις ασκήσεις, μετράει μία φορά', () => {
  const p = emptyProgress()
  p.daily = { day: DAY, questions: [ask(1), ask(2), ask(3)], done: 0 }
  missOnce(p, ask(1), 'daily', 7)
  assert.equal(p.daily.rejected, 7)
  const got = [answer(p, 'second', DAY, 'daily'), answer(p, 'wrong', DAY, 'daily'), answer(p, 'first', DAY, 'daily')]
  assert.deepEqual(got.map((r) => [r.xp, r.dailyDone]), [[10, false], [0, false], [20, true]])
  assert.deepEqual([p.daily.rejected, p.counts.daily], [undefined, 1])
})

test('οι χαμένες ξαναβγαίνουν σε 2 μέρες και φεύγουν μόνο με σωστή με την πρώτη', () => {
  const p = emptyProgress()
  const q = ask(1)
  answer(p, 'wrong', DAY, 'quiz', q)
  answer(p, 'wrong', DAY, 'practice', q)
  assert.equal(p.mistakes.length, 1)
  assert.equal(dueMistakes(p, DAY + 1, SUBJECT_IDS).length, 0)
  assert.equal(dueMistakes(p, DAY + 2, SUBJECT_IDS).length, 1)
  assert.equal(dueMistakes(p, DAY + 2, ['GEO']).length, 0)
  missOnce(p, q, 'review', 3)
  assert.equal(p.mistakes[0].rejected, 3)
  assert.equal(answer(p, 'second', DAY + 2, 'review', q).xp, 5)
  assert.deepEqual([p.mistakes[0].due, p.mistakes[0].rejected], [DAY + 4, undefined])
  assert.equal(answer(p, 'first', DAY + 4, 'review', q).xp, 15)
  assert.deepEqual([p.mistakes.length, p.counts.fixed], [0, 1])
})

test('μέρες κάτω από το όριο', () => {
  const p = emptyProgress()
  const judge = (today: number, ready = true, quiz: number | null = null) => judgeDays(p, today, ready, quiz, SUBJECT_IDS).days
  assert.equal(judge(DAY), 0) // η πρώτη μέρα δεν είναι ολόκληρη
  assert.equal(judge(DAY + 1), 0)
  assert.equal(judge(DAY + 2), 1)
  assert.equal(judge(DAY + 2), 0)
  // Έφτασε το όριο στο +2, αλλά η εφαρμογή άνοιξε στο +4: μετράει μόνο το +3.
  assert.equal(judge(DAY + 4, true, DAY + 2), 1)
  assert.equal(p.xp, 40)
  // Η άδεια έλειψε για λίγο την ίδια μέρα: δεν χάνεται τίποτα.
  judge(DAY + 5, false)
  assert.equal(judge(DAY + 5), 1)
  // Έμεινε κλειστό και άλλαξε η μέρα: ξεκινά πάλι από την επόμενη.
  judge(DAY + 6, false)
  assert.equal(judge(DAY + 8), 0)
  assert.equal(judge(DAY + 9), 0)
  assert.equal(judge(DAY + 10), 1)
  assert.equal(judge(DAY + 40), 7) // το πολύ μία εβδομάδα μαζί
  const q = emptyProgress()
  judgeDays(q, DAY, true, null, SUBJECT_IDS)
  assert.deepEqual(judgeDays(q, DAY + 6, true, null, SUBJECT_IDS).badges.map((b) => b.id), ['under5'])
})

test('ο κανόνας των 30 λεπτών γράφει πότε συμπληρώθηκε το όριο', () => {
  const saved: Record<string, number> = {}
  const g = new Guard(
    { get: (k) => saved[k] ?? 0, put: (v) => void Object.assign(saved, v) },
    { wall: () => 777, sinceBoot: () => 0, bootCount: () => 0 },
  )
  g.skipToQuiz()
  g.correct()
  assert.equal(saved.quizAt, 777)
})

test('εβδομαδιαία σύνοψη', () => {
  assert.equal(weekOf(DAY), DAY)
  assert.equal(weekOf(DAY + 6), DAY)
  assert.equal(weekOf(DAY - 1), DAY - 7)
  const p = emptyProgress()
  for (const o of ['first', 'first', 'second'] as const) answer(p, o, DAY, 'practice', ask(++n, 'GEO'))
  for (const o of ['first', 'wrong', 'wrong'] as const) answer(p, o, DAY + 6, 'practice', ask(++n, 'PHYS'))
  answer(p, 'first', DAY + 6, 'practice', ask(++n, 'JAVA')) // μία μόνο δεν αρκεί για δυνατό μάθημα
  answer(p, 'first', DAY + 7)
  const w = weekly(p, DAY)
  assert.deepEqual([w.solved, w.right, w.xp, w.best, w.perDay], [7, 5, 45, 'GEO', [3, 0, 0, 0, 0, 0, 4]])
})

test('αστέρια μαθήματος', () => {
  const p = emptyProgress()
  assert.deepEqual(starsOf(p, 'ALG'), { stars: 0, next: 1 })
  answer(p, 'second')
  assert.equal(starsOf(p, 'ALG').stars, 0)
  answer(p)
  assert.deepEqual(starsOf(p, 'ALG'), { stars: 1, next: 9 })
  for (let i = 0; i < 100; i++) answer(p)
  assert.deepEqual(starsOf(p, 'ALG'), { stars: 5, next: 0 })
})

test('παράσημα: μία φορά το καθένα', () => {
  const p = emptyProgress()
  const ids = (r: ReturnType<typeof answer>) => r.badges.map((b) => b.id)
  assert.deepEqual(ids(answer(p, 'wrong')), [])
  assert.deepEqual(ids(answer(p)), ['start', 'comeback'])
  assert.deepEqual(ids(answer(p)), [])
  const three: Subject[] = ['ALG', 'GEO', 'PHYS']
  record(p, ask(++n, 'GEO'), 'practice', 'first', DAY, three)
  assert.deepEqual(record(p, ask(++n, 'PHYS'), 'practice', 'first', DAY + 7, three).badges, []) // άλλη εβδομάδα
  assert.deepEqual(ids(record(p, ask(++n, 'PHYS'), 'practice', 'first', DAY + 1, three)), ['all'])
})

test('τα παλιά ημερολόγια σβήνονται και η πρόοδος αντέχει το JSON', () => {
  const p = emptyProgress()
  for (let i = 0; i < 100; i++) answer(p, 'first', DAY + i)
  assert.ok(Object.keys(p.days).length <= 36)
  assert.deepEqual(weekly(JSON.parse(JSON.stringify(p)), DAY + 91), weekly(p, DAY + 91))
})
