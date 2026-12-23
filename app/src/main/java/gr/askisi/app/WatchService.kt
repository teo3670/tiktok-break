package gr.askisi.app

import android.accessibilityservice.AccessibilityService
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.provider.Settings
import android.view.accessibility.AccessibilityEvent

/**
 * Τρέχει στο παρασκήνιο και ξέρει μόνο ΠΟΙΑ εφαρμογή είναι μπροστά.
 * Όσο είναι το TikTok, μετράει. Όταν πρέπει, ανοίγει από πάνω την άσκηση ή το κλείδωμα.
 */
class WatchService : AccessibilityService() {

    private val handler = Handler(Looper.getMainLooper())
    private val guard by lazy { App.guard(this) }
    private val power by lazy { getSystemService(PowerManager::class.java) }

    private var front = ""
    private var frontSince = 0L
    private var lastTick = 0L
    private var blockTries = 0

    private val tick = object : Runnable {
        override fun run() {
            if (front !in App.TIKTOK) return
            val now = SystemClock.elapsedRealtime()
            // Το όριο των 2 δευτερολέπτων αγνοεί τον χρόνο που το κινητό κοιμόταν.
            val passed = (now - lastTick).coerceIn(0, 2_000)
            lastTick = now
            if (power.isInteractive) {
                if (guard.phase() == Phase.FREE) {
                    if (guard.addUsage(passed)) {
                        notifyQuiz()
                        block()
                    }
                } else block()
            }
            handler.postDelayed(this, 1_000)
        }
    }

    override fun onServiceConnected() {
        getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel(CHANNEL, "Ώρα για άσκηση", NotificationManager.IMPORTANCE_HIGH)
        )
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent) {
        val pkg = event.packageName?.toString() ?: return
        val now = SystemClock.elapsedRealtime()
        if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            // Μπάρα ειδοποιήσεων και πληκτρολόγιο ανοίγουν ΠΑΝΩ από το TikTok, δεν το αντικαθιστούν.
            if (pkg == "com.android.systemui" || pkg == "android" || pkg == keyboard()) return
            setFront(pkg, now)
        } else if (pkg in App.TIKTOK && now - frontSince > 1_500) {
            // Κύλιση ή πάτημα μέσα στο TikTok: είναι σίγουρα μπροστά, ακόμη κι αν χάσαμε την αλλαγή.
            setFront(pkg, now)
        }
    }

    private fun setFront(pkg: String, now: Long) {
        if (pkg == front) return
        front = pkg
        frontSince = now
        blockTries = 0
        handler.removeCallbacks(tick)
        if (pkg in App.TIKTOK) {
            lastTick = now
            tick.run()
        } else guard.save()
    }

    /** Βάζει τη δική μας οθόνη μπροστά. Αν το κινητό δεν το επιτρέψει, πάει στην αρχική οθόνη. */
    private fun block() {
        blockTries++
        if (blockTries % 3 == 0) {
            performGlobalAction(GLOBAL_ACTION_HOME)
            return
        }
        val screen = if (guard.phase() == Phase.LOCKED) LockActivity::class.java else QuizActivity::class.java
        startActivity(Intent(this, screen).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    private fun notifyQuiz() {
        val open = PendingIntent.getActivity(
            this, 0, Intent(this, QuizActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_IMMUTABLE,
        )
        getSystemService(NotificationManager::class.java).notify(
            NOTE_ID,
            Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_note)
                .setContentTitle("Ώρα για άσκηση")
                .setContentText("Πέρασε μισή ώρα στο TikTok. Έχεις 2 ευκαιρίες.")
                .setContentIntent(open).setAutoCancel(true).build(),
        )
    }

    private fun keyboard() = Settings.Secure
        .getString(contentResolver, Settings.Secure.DEFAULT_INPUT_METHOD)?.substringBefore('/')

    override fun onInterrupt() {}

    override fun onDestroy() {
        handler.removeCallbacks(tick)
        guard.save()
        super.onDestroy()
    }

    companion object {
        const val CHANNEL = "quiz"
        const val NOTE_ID = 1
    }
}
