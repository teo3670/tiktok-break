package gr.askisi.screentime

import android.accessibilityservice.AccessibilityService
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.provider.Settings
import android.view.accessibility.AccessibilityEvent

/**
 * Τρέχει στο παρασκήνιο και ξέρει μόνο ΠΟΙΑ εφαρμογή είναι μπροστά.
 * Όσο είναι το TikTok ή το Instagram, μετράει. Όταν πρέπει, ανοίγει από πάνω την εφαρμογή μας.
 */
class WatchService : AccessibilityService() {
  private val handler = Handler(Looper.getMainLooper())
  private val state by lazy { WatchState.of(this) }
  private val power by lazy { getSystemService(PowerManager::class.java) }
  private val notifications by lazy { getSystemService(NotificationManager::class.java) }

  private var front = ""
  private var frontSince = 0L
  private var lastTick = 0L
  private var blockTries = 0

  private val tick = object : Runnable {
    override fun run() {
      if (watchedName(front) == null) return
      val now = SystemClock.elapsedRealtime()
      // Το όριο των 2 δευτερολέπτων αγνοεί τον χρόνο που το κινητό κοιμόταν.
      val passed = (now - lastTick).coerceIn(0, 2_000)
      lastTick = now
      if (power.isInteractive) {
        if (state.phase() != Phase.FREE) {
          block()
        } else if (state.addUsage(passed)) {
          notifyQuiz()
          block()
        }
      }
      handler.postDelayed(this, 1_000)
    }
  }

  override fun onServiceConnected() {
    notifications.createNotificationChannel(
      NotificationChannel(CHANNEL, "Ώρα για άσκηση", NotificationManager.IMPORTANCE_HIGH)
    )
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent) {
    val pkg = event.packageName?.toString() ?: return
    val now = SystemClock.elapsedRealtime()
    if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
      // Μπάρα ειδοποιήσεων και πληκτρολόγιο ανοίγουν ΠΑΝΩ από την εφαρμογή, δεν την αντικαθιστούν.
      if (pkg == "com.android.systemui" || pkg == "android" || pkg == keyboard()) return
      setFront(pkg, now)
    } else if (watchedName(pkg) != null && now - frontSince > 1_500) {
      // Κύλιση ή πάτημα μέσα στην εφαρμογή: είναι σίγουρα μπροστά, ακόμη κι αν χάσαμε την αλλαγή.
      setFront(pkg, now)
    }
  }

  private fun setFront(pkg: String, now: Long) {
    if (pkg == front) return
    front = pkg
    frontSince = now
    blockTries = 0
    handler.removeCallbacks(tick)
    val name = watchedName(pkg)
    if (name != null) {
      state.lastApp = name
      lastTick = now
      tick.run()
    } else {
      state.save()
    }
  }

  /** Βάζει τη δική μας οθόνη μπροστά. Αν το κινητό δεν το επιτρέψει, πάει στην αρχική οθόνη. */
  private fun block() {
    blockTries++
    val own = ownIntent(this)
    if (own == null || blockTries % 3 == 0) performGlobalAction(GLOBAL_ACTION_HOME) else startActivity(own)
  }

  private fun notifyQuiz() {
    val open = ownIntent(this)?.let { PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_IMMUTABLE) }
    notifications.notify(
      NOTE_ID,
      Notification.Builder(this, CHANNEL)
        .setSmallIcon(R.drawable.askisi_note)
        .setContentTitle("Ώρα για άσκηση")
        .setContentText("Πέρασε ο χρόνος σου σε TikTok και Instagram. Έχεις 2 ευκαιρίες.")
        .setContentIntent(open)
        .setAutoCancel(true)
        .build(),
    )
  }

  private fun keyboard(): String? = Settings.Secure
    .getString(contentResolver, Settings.Secure.DEFAULT_INPUT_METHOD)?.substringBefore('/')

  override fun onInterrupt() {}

  override fun onDestroy() {
    handler.removeCallbacks(tick)
    state.save()
    super.onDestroy()
  }

  companion object {
    private const val CHANNEL = "quiz"
    const val NOTE_ID = 1
  }
}
