package gr.askisi.app

import android.app.Activity
import android.app.NotificationManager
import android.content.Intent
import android.os.Bundle
import android.text.InputType
import android.text.method.DigitsKeyListener
import android.view.KeyEvent
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView

/** Η οθόνη της άσκησης. Με PRACTICE = true είναι απλή εξάσκηση, χωρίς κλείδωμα. */
class QuizActivity : Activity() {

    private val guard by lazy { App.guard(this) }
    private var practice = false
    private var practiceTries = 0
    private var finished = false
    private lateinit var question: Question
    private lateinit var page: LinearLayout
    private lateinit var feedback: TextView
    private val answerViews = mutableListOf<Button>()
    private var field: EditText? = null
    private var lastWrong: Double? = null

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        start()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        val wantsPractice = intent.getBooleanExtra(PRACTICE, false)
        // Αν είναι ήδη ανοιχτή η ίδια άσκηση, την αφήνουμε όπως είναι.
        if (!finished && !practice && !wantsPractice) return
        setIntent(intent)
        start()
    }

    private fun start() {
        practice = intent.getBooleanExtra(PRACTICE, false)
        if (!practice && guard.phase() != Phase.QUIZ) {
            if (guard.phase() == Phase.LOCKED) startActivity(Intent(this, LockActivity::class.java))
            finish()
            return
        }
        finished = false
        practiceTries = 0
        lastWrong = null
        question = if (practice) App.newQuestion(this) else App.pendingQuestion(this)
        draw()
    }

    private fun draw() {
        val sheet = NotebookPage(this)
        page = sheet.content
        answerViews.clear()
        field = null

        page.text(question.subject.title, 26f, R.color.blue, bold = true)
        page.text(
            if (practice) "Εξάσκηση. Εδώ δεν κλειδώνει τίποτα."
            else "Λύσε την άσκηση για να συνεχίσεις στο TikTok.", 14f, R.color.ink_soft, top = 2,
        )
        page.text(question.text.replace(" = ", "\u00a0=\u00a0"), 19f, top = 24)
        showSource()

        if (question.isChoice) {
            question.options.forEachIndexed { i, option ->
                answerViews += page.button(option, primary = false, top = if (i == 0) 24 else 10) { submit(i.toDouble()) }
            }
        } else {
            field = EditText(this).apply {
                hint = "Γράψε αριθμό"
                textSize = 20f
                inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_SIGNED or InputType.TYPE_NUMBER_FLAG_DECIMAL
                keyListener = DigitsKeyListener.getInstance("0123456789.,-")
                imeOptions = EditorInfo.IME_ACTION_DONE or EditorInfo.IME_FLAG_NO_EXTRACT_UI
                background = box(R.color.field, R.color.edge)
                setPadding(dp(16), dp(14), dp(16), dp(14))
                setTextColor(getColor(R.color.ink))
                setHintTextColor(getColor(R.color.ink_soft))
                setOnEditorActionListener { _, _, key ->
                    // Το Enter στέλνει δύο συμβάντα (πάτημα και άφημα). Κρατάμε μόνο το πρώτο.
                    if (key == null || key.action == KeyEvent.ACTION_DOWN) submitField()
                    true
                }
            }
            page.addView(field, page.params(24))
            answerViews += page.button("Έλεγχος απάντησης") { submitField() }
        }

        feedback = page.text("", 16f, top = 18)
        val tries = if (practice) practiceTries else guard.attemptsUsed
        feedback.text = if (tries == 0) "Έχεις 2 ευκαιρίες." else secondChance()
        if (!practice && tries > 0) {
            // Επιστροφή μετά το πρώτο λάθος: η λάθος επιλογή μένει σβησμένη.
            App.prefs(this).getString("rejected", null)?.toDoubleOrNull()?.let {
                lastWrong = it
                strikeOut(it)
            }
            feedback.setTextColor(getColor(R.color.red))
        }
        setContentView(sheet)
    }

    private fun showSource() {
        if (question.source.isNotEmpty()) page.text(question.source, 13f, R.color.ink_soft, top = 12)
    }

    private fun secondChance() = "Δεν είναι σωστό. Σου μένει 1 ευκαιρία.\n\nΒοήθεια: ${question.hint}"

    private fun strikeOut(given: Double) {
        if (question.isChoice) answerViews.getOrNull(given.toInt())?.apply { isEnabled = false; alpha = 0.4f }
    }

    private fun submitField() {
        val value = Question.parse(field?.text.toString())
        if (value == null) {
            feedback.setTextColor(getColor(R.color.ink))
            feedback.text = "Γράψε έναν αριθμό, για παράδειγμα 12 ή −3 ή 2,5. Η ευκαιρία σου δεν χάθηκε."
        } else if (value == lastWrong) {
            feedback.text = "Αυτό το δοκίμασες ήδη. Σου μένει ακόμη 1 ευκαιρία.\n\nΒοήθεια: ${question.hint}"
        } else submit(value)
    }

    private fun submit(given: Double) {
        if (finished) return
        if (question.isCorrect(given)) {
            if (!practice) {
                guard.correct()
                App.clearPending(this)
            }
            showResult(true)
            return
        }
        val left = if (practice) Guard.MAX_ATTEMPTS - ++practiceTries else guard.wrong()
        if (left > 0) {
            if (!practice) App.prefs(this).edit().putString("rejected", given.toString()).apply()
            lastWrong = given
            strikeOut(given)
            field?.setText("")
            feedback.setTextColor(getColor(R.color.red))
            feedback.text = secondChance()
        } else {
            if (!practice) App.clearPending(this)
            showResult(false)
        }
    }

    private fun showResult(right: Boolean) {
        finished = true
        if (!practice) getSystemService(NotificationManager::class.java).cancel(WatchService.NOTE_ID)
        val sheet = NotebookPage(this)
        page = sheet.content
        page.text(if (right) "Σωστό!" else "Λάθος και τις δύο φορές", 26f, if (right) R.color.green else R.color.red, bold = true)
        page.text(question.text, 16f, R.color.ink_soft, top = 20)
        val answer = if (question.isChoice) question.options[question.answer.toInt()] else Generators.fmt(question.answer)
        page.text("Σωστή απάντηση: $answer", 19f, bold = true, top = 20)
        page.text(question.solution, 17f, top = 10)
        showSource()
        when {
            practice -> {
                page.button("Άλλη άσκηση", top = 28) { start() }
                page.button("Τέλος εξάσκησης", primary = false) { finish() }
            }
            right -> {
                page.text("Έχεις άλλα 30 λεπτά TikTok.", 16f, R.color.ink_soft, top = 20)
                page.button("Συνέχεια στο TikTok", top = 14) {
                    App.tiktokIntent(this)?.let(::startActivity)
                    finish()
                }
                page.button("Αρκετά για τώρα", primary = false) { App.goHome(this); finish() }
            }
            else -> {
                page.text("Το TikTok κλείδωσε για 1 ώρα.", 16f, R.color.red, top = 20)
                page.button("Το κατάλαβα", top = 14) { App.goHome(this); finish() }
            }
        }
        currentFocus?.let {
            getSystemService(InputMethodManager::class.java).hideSoftInputFromWindow(it.windowToken, 0)
        }
        setContentView(sheet)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        // Το «πίσω» δεν επιστρέφει στο TikTok, πάει στην αρχική οθόνη.
        if (!practice) App.goHome(this)
        if (practice || finished) finish()
    }

    companion object { const val PRACTICE = "practice" }
}
