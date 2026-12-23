package gr.askisi.app

import android.app.Activity
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

/** Το «κλειστό τετράδιο»: δείχνει πόση ώρα μένει μέχρι να ανοίξει το TikTok. */
class LockActivity : Activity() {

    private val guard by lazy { App.guard(this) }
    private val handler = Handler(Looper.getMainLooper())
    private lateinit var title: TextView
    private lateinit var time: TextView
    private lateinit var action: Button

    private val refresh = object : Runnable {
        override fun run() {
            if (guard.phase() == Phase.LOCKED) {
                val sec = (guard.lockLeftMs() + 999) / 1000
                time.text = "%02d:%02d".format(sec / 60, sec % 60)
                handler.postDelayed(this, 500)
            } else {
                title.text = "Το TikTok ξεκλείδωσε"
                time.text = "00:00"
                action.text = "Άνοιγμα TikTok"
                action.setOnClickListener {
                    App.tiktokIntent(this@LockActivity)?.let(::startActivity)
                    finish()
                }
            }
        }
    }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(32), dp(32), dp(32), dp(32))
        }
        // Η λευκή ετικέτα του τετραδίου μένει λευκή και στο σκούρο θέμα.
        val label = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(24), dp(20), dp(24))
            setBackgroundColor(0xFFFFFFFF.toInt())
        }
        root.addView(label, root.params())
        title = label.text("Το TikTok είναι κλειδωμένο", 18f, bold = true)
        time = label.text("", 60f, bold = true, top = 4)
        time.fontFeatureSettings = "tnum"
        val note = label.text("Έκανες δύο λάθη. Ανοίγει ξανά όταν μηδενίσει ο χρόνος.", 15f, top = 4)
        for (v in listOf(title, time, note)) {
            v.gravity = Gravity.CENTER
            v.setTextColor(0xFF17233F.toInt())
        }
        action = root.button("Πίσω στην αρχική οθόνη", primary = false, top = 28) { leave() }
        action.gravity = Gravity.CENTER
        setContentView(root)
    }

    override fun onResume() {
        super.onResume()
        handler.removeCallbacks(refresh)
        refresh.run()
    }

    override fun onPause() {
        handler.removeCallbacks(refresh)
        super.onPause()
    }

    private fun leave() {
        App.goHome(this)
        finish()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() = leave()
}
