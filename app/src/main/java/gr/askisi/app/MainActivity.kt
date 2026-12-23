package gr.askisi.app

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.widget.CheckBox
import android.widget.LinearLayout
import android.widget.TextView

/** Η αρχική οθόνη: ενεργοποίηση, πρόοδος, μαθήματα και εξάσκηση. */
class MainActivity : Activity() {

    private val handler = Handler(Looper.getMainLooper())
    private lateinit var status: TextView

    private val refresh = object : Runnable {
        override fun run() {
            val guard = App.guard(this@MainActivity)
            status.text = when {
                !App.serviceOn(this@MainActivity) -> "Δεν μετράει ακόμη. Κάνε πρώτα την ενεργοποίηση."
                guard.phase() == Phase.LOCKED -> "Το TikTok είναι κλειδωμένο για ${guard.lockLeftMs() / 60_000 + 1} λεπτά ακόμη."
                guard.phase() == Phase.QUIZ -> "Σε περιμένει μια άσκηση. Άνοιξε το TikTok για να τη λύσεις."
                else -> "Επόμενη άσκηση σε ${(Guard.LIMIT_MS - guard.usageMs + 59_999) / 60_000} λεπτά χρήσης TikTok."
            }
            handler.postDelayed(this, 1_000)
        }
    }

    override fun onResume() {
        super.onResume()
        draw()
        handler.removeCallbacks(refresh)
        refresh.run()
    }

    override fun onPause() {
        handler.removeCallbacks(refresh)
        super.onPause()
    }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
    }

    private fun draw() {
        val sheet = NotebookPage(this)
        val page = sheet.content
        val on = App.serviceOn(this)

        page.text("Άσκηση πρώτα", 28f, R.color.blue, bold = true)
        status = page.text("", 17f, top = 6)

        if (!on) {
            page.text("Ενεργοποίηση", 20f, bold = true, top = 28)
            page.text(
                "Πάτησε το κουμπί, βρες την «Άσκηση πρώτα» (συχνά μέσα στις «Εγκατεστημένες εφαρμογές») και άναψέ την.",
                16f, top = 4,
            )
            page.button("Άνοιγμα ρυθμίσεων προσβασιμότητας") { startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) }
            if (Build.VERSION.SDK_INT >= 33) {
                page.text(
                    "Αν γράφει «Περιορισμένη ρύθμιση»: πάτησε το παρακάτω κουμπί, μετά τις τρεις τελείες πάνω δεξιά και «Να επιτρέπονται οι περιορισμένες ρυθμίσεις». Ύστερα δοκίμασε ξανά.",
                    15f, R.color.ink_soft, top = 18,
                )
                page.button("Πληροφορίες εφαρμογής", primary = false) {
                    startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
                }
            }
        }

        page.text("Μαθήματα", 20f, bold = true, top = 28)
        val boxes = mutableListOf<CheckBox>()
        for (s in Subject.entries) {
            boxes += CheckBox(this).apply {
                text = s.title
                textSize = 17f
                setPadding(dp(8), 0, 0, 0)
                roomForAccent()
                minHeight = dp(48)
                setTextColor(getColor(R.color.ink))
                isChecked = s in App.subjects(this@MainActivity)
                setOnClickListener {
                    if (boxes.none { it.isChecked }) isChecked = true // μένει πάντα τουλάχιστον ένα
                    App.setSubject(this@MainActivity, s, isChecked)
                }
                page.addView(this, page.params())
            }
        }

        page.text("Δοκιμή", 20f, bold = true, top = 24)
        page.button("Κάνε εξάσκηση χωρίς κλείδωμα", primary = on) {
            startActivity(Intent(this, QuizActivity::class.java).putExtra(QuizActivity.PRACTICE, true))
        }
        if (on) page.button("Φέρε την άσκηση σε 1 λεπτό TikTok", primary = false) { App.guard(this).skipToLastMinute() }
        setContentView(sheet)
    }
}
