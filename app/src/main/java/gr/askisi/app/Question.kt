package gr.askisi.app

import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.abs
import kotlin.random.Random

/** [book] είναι το σχολικό βιβλίο από το οποίο βγαίνουν οι ασκήσεις. Η Έκθεση δεν έχει. */
enum class Subject(val title: String, val book: String) {
    ALG("Άλγεβρα", "Άλγεβρα Α΄ Λυκείου"),
    GEO("Γεωμετρία", "Γεωμετρία Α΄ Λυκείου"),
    PHYS("Φυσική", "Φυσική Α΄ Λυκείου"),
    CHEM("Χημεία", "Χημεία Α΄ Λυκείου"),
    ECON("Οικονομικά", "Οικονομικά Γ΄ Γυμνασίου"),
    ESSAY("Έκθεση", ""),
}

/**
 * Μία άσκηση. Αν έχει [options] είναι πολλαπλής επιλογής και το [answer] είναι η θέση της σωστής.
 * Αλλιώς ο μαθητής γράφει αριθμό.
 */
data class Question(
    val id: String,
    val subject: Subject,
    val text: String,
    val options: List<String>,
    val answer: Double,
    val hint: String,
    val solution: String,
    /** Η ενότητα του βιβλίου, π.χ. "3.3". Κενή μόνο στην Έκθεση. */
    val section: String = "",
    /** Ποια άσκηση του βιβλίου είναι. Κενό όταν βγαίνει από τη θεωρία. */
    val ref: String = "",
) {
    /** Τι γράφει η οθόνη για την προέλευση της άσκησης. */
    val source get() = if (section.isEmpty()) "" else "${subject.book}, ενότητα $section, ${ref.ifEmpty { "θεωρία" }}"

    val isChoice get() = options.isNotEmpty()

    fun isCorrect(given: Double) = abs(given - answer) < 0.005

    fun toJson(): String = JSONObject()
        .put("id", id).put("s", subject.name).put("q", text).put("o", JSONArray(options))
        .put("a", answer).put("h", hint).put("e", solution)
        .put("t", section).put("b", ref).toString()

    companion object {
        fun fromJson(s: String): Question {
            val j = JSONObject(s)
            return Question(
                j.getString("id"), Subject.valueOf(j.getString("s")), j.getString("q"),
                j.getJSONArray("o").strings(), j.getDouble("a"), j.getString("h"), j.getString("e"),
                j.optString("t"), j.optString("b"),
            )
        }

        /** Διαβάζει ό,τι έγραψε ο μαθητής: δέχεται κόμμα ή τελεία. Null αν δεν είναι αριθμός. */
        fun parse(input: String): Double? =
            input.replace(" ", "").replace(',', '.').replace('−', '-').toDoubleOrNull()?.takeIf { it.isFinite() }
    }
}

fun JSONArray.strings() = List(length()) { getString(it) }

/** Διαλέγει ασκήσεις: μισές από το αρχείο questions.json και μισές με τυχαίους αριθμούς. */
class QuestionBank(json: String, private val rnd: Random = Random.Default) {

    val fixed: List<Question> = JSONArray(json).let { arr ->
        List(arr.length()) { i ->
            val j = arr.getJSONObject(i)
            // Στο αρχείο η σωστή απάντηση είναι πάντα πρώτη. Εδώ δεν ανακατεύουμε ακόμη.
            Question(
                "f${(j.getString("q") + j.getJSONArray("o").getString(0)).hashCode()}", Subject.valueOf(j.getString("s")), j.getString("q"),
                j.getJSONArray("o").strings(), 0.0, j.getString("h"), j.getString("e"),
                j.getString("t"), j.getString("b"),
            )
        }
    }

    fun next(subjects: Set<Subject>, recent: Collection<String>): Question {
        val subject = subjects.ifEmpty { Subject.entries.toSet() }.random(rnd)
        val makers = Generators.all[subject].orEmpty()
        if (makers.isNotEmpty() && rnd.nextBoolean()) {
            val fresh = makers.indices.filter { "g$subject$it" !in recent }.ifEmpty { makers.indices.toList() }
            val i = fresh.random(rnd)
            return makers[i](rnd).copy(id = "g$subject$i")
        }
        val pool = fixed.filter { it.subject == subject }
        return shuffled(pool.filter { it.id !in recent }.ifEmpty { pool }.random(rnd))
    }

    private fun shuffled(q: Question): Question {
        val right = q.options[0]
        val mixed = q.options.shuffled(rnd)
        return q.copy(options = mixed, answer = mixed.indexOf(right).toDouble())
    }
}
