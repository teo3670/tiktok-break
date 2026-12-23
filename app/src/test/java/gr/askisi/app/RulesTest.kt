package gr.askisi.app

import org.junit.Assert.*
import org.junit.Test
import java.io.File
import kotlin.random.Random

class RulesTest {
    private class Fake : Store, Clock {
        val map = HashMap<String, Long>()
        var wall = 1_000_000L; var up = 5_000L; var boot = 1L
        override fun get(key: String) = map[key] ?: 0L
        override fun put(vararg values: Pair<String, Long>) { map.putAll(values) }
        override fun wall() = wall
        override fun sinceBoot() = up
        override fun bootCount() = boot
        fun pass(ms: Long) { wall += ms; up += ms }
    }

    private fun toQuiz(g: Guard) { while (!g.addUsage(1_000)) Unit }

    @Test fun quizAfterThirtyMinutes() {
        val g = Guard(Fake(), Fake())
        repeat(1799) { assertFalse(g.addUsage(1_000)) }
        assertTrue(g.addUsage(1_000))
        assertEquals(Phase.QUIZ, g.phase())
    }

    @Test fun correctGivesAnotherHalfHour() {
        val f = Fake(); val g = Guard(f, f)
        toQuiz(g); assertEquals(1, g.wrong()); g.correct()
        assertEquals(Phase.FREE, g.phase()); assertEquals(0, g.usageMs); assertEquals(0, g.attemptsUsed)
    }

    @Test fun twoWrongLockForOneHour() {
        val f = Fake(); val g = Guard(f, f)
        toQuiz(g); g.wrong(); assertEquals(Phase.QUIZ, g.phase()); assertEquals(0, g.wrong())
        assertEquals(Phase.LOCKED, g.phase())
        f.pass(Guard.LOCK_MS - 1); assertEquals(Phase.LOCKED, g.phase())
        f.pass(1); assertEquals(Phase.FREE, g.phase()); assertEquals(0, g.usageMs)
    }

    @Test fun changingTheClockDoesNotUnlock() {
        val f = Fake(); val g = Guard(f, f)
        toQuiz(g); g.wrong(); g.wrong()
        f.wall += 10 * Guard.LOCK_MS
        assertEquals(Phase.LOCKED, g.phase())
    }

    @Test fun rebootKeepsLockAndAttempts() {
        val f = Fake(); var g = Guard(f, f)
        toQuiz(g); g.wrong()
        g = Guard(f, f); assertEquals(1, g.attemptsUsed); g.wrong()
        f.pass(20 * 60_000); f.boot++; f.up = 1_000
        g = Guard(f, f)
        assertEquals(40 * 60_000L, g.lockLeftMs())
        f.pass(40 * 60_000); assertEquals(Phase.FREE, g.phase())
    }

    @Test fun bankIsValid() {
        val bank = QuestionBank(File("src/main/assets/questions.json").readText(), Random(1))
        assertEquals(bank.fixed.size, bank.fixed.map { it.id }.toSet().size)
        for (q in bank.fixed) {
            assertEquals(q.text, 4, q.options.toSet().size)
            assertTrue(q.hint.isNotBlank() && q.solution.isNotBlank())
        }
        val right = bank.fixed.associate { it.id to it.options[0] }
        repeat(5_000) {
            val q = bank.next(Subject.entries.toSet(), emptyList())
            if (q.isChoice) assertEquals(right[q.id], q.options[q.answer.toInt()])
            assertEquals(q, Question.fromJson(q.toJson()))
        }
    }

    /** Ό,τι δείχνουμε ως σωστό πρέπει, αν το γράψει ο μαθητής, να γίνεται δεκτό και να υπάρχει στη λύση. */
    @Test fun generatedAnswersAreAccepted() {
        for ((s, makers) in Generators.all) for ((i, make) in makers.withIndex()) {
            repeat(2_000) { seed ->
                val q = make(Random(seed))
                val shown = Generators.fmt(q.answer)
                assertTrue("$s$i $q", q.isCorrect(Question.parse(shown)!!))
                assertTrue("$s$i $q", shown in q.solution)
                assertFalse("$s$i $q", q.isCorrect(q.answer + 0.01))
                assertFalse("$s$i ${q.text}", "--" in q.text || "−−" in q.text || "+ −" in q.text)
            }
            println("[$s $i] " + make(Random(7)).let { it.text.replace("\n", " / ") + "  =>  " + it.solution })
        }
    }

    @Test fun parsing() {
        assertEquals(2.5, Question.parse("2,5")!!, 0.0)
        assertEquals(-3.0, Question.parse("−3")!!, 0.0)
        assertNull(Question.parse("")); assertNull(Question.parse("-")); assertNull(Question.parse("1,2,3"))
    }

    /**
     * Οι ενότητες που είναι μέσα στην ύλη της Α΄ Λυκείου για το 2026-2027 (υπουργική απόφαση 29-07-2026).
     * Τα Οικονομικά δεν υπάρχουν σε αυτήν την ύλη: εκεί είναι οι ενότητες του βιβλίου της Γ΄ Γυμνασίου.
     */
    private val syllabus = mapOf(
        Subject.ALG to "Ε.2 2.1 2.2 2.3 2.4 3.1 3.2 3.3 4.1 4.2 5.1 5.2 5.3 6.1 6.2 6.3",
        Subject.GEO to "2.16 3.1 3.2 3.3 3.4 3.5 3.6 3.7 3.10 3.11 3.12 3.14 3.15 3.16 3.17 3.18 4.1 4.2 4.4 4.5 4.6 4.8 " +
            "5.1 5.2 5.3 5.4 5.5 5.6 5.7 5.8 5.9 5.10 5.11",
        Subject.PHYS to "1.1.1 1.1.5 1.1.6 1.1.7 1.1.8 1.1.9 1.2.1 1.2.2 1.2.3 1.2.4 1.2.5 1.2.6 1.2.7 " +
            "1.3.1 1.3.2 1.3.3 1.3.4 1.3.5 1.3.6 1.3.7 1.3.9 2.1.1 2.1.2 2.1.3 2.1.4 2.1.5 2.1.6 2.1.8",
        Subject.CHEM to "1.1 1.2 1.3 1.5 2.1 2.2 2.3 2.4 3.3 3.5 3.6 4.1 4.2 4.3",
        Subject.ECON to "1.1 1.2.1 1.2.2 1.3 1.4 1.5 1.6 2.1 2.2 2.3 3.1 3.2 3.2.1 3.3 3.4 3.5 3.6 3.6.1 3.6.2 3.6.3 3.6.4 " +
            "4.1 4.2 4.3.1 4.3.2 4.3.3 5.1 5.2 5.3 5.4 5.5 5.6 5.7 5.7.1 5.8",
    ).mapValues { it.value.split(" ").toSet() }

    @Test fun everyQuestionIsInTheSyllabus() {
        val bank = QuestionBank(File("src/main/assets/questions.json").readText()).fixed
        val generated = Generators.all.values.flatten().map { it(Random(1)) }
        for (q in bank + generated) {
            if (q.subject == Subject.ESSAY) assertEquals("", q.section)
            else assertTrue("Εκτός ύλης: ${q.subject} ${q.section} ${q.text}", q.section in syllabus.getValue(q.subject))
        }
        for (s in Subject.entries) assertTrue("$s", bank.count { it.subject == s } >= 20)
        for (s in syllabus.keys) println("$s λείπουν: " + (syllabus.getValue(s) - (bank + generated).filter { it.subject == s }.map { it.section }.toSet()))
    }
}
