package gr.askisi.screentime

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.os.SystemClock
import android.provider.Settings

internal val TIKTOK = listOf(
  "com.zhiliaoapp.musically", "com.ss.android.ugc.trill",
  "com.zhiliaoapp.musically.go", "com.ss.android.ugc.trill.go", "com.tiktok.lite.go",
)

internal enum class Phase { FREE, QUIZ, LOCKED }

/**
 * Η κατάσταση που μοιράζονται οι οθόνες και η υπηρεσία, με τα ίδια κλειδιά που γράφει το guard.ts.
 * Τρέχουν στην ίδια διεργασία, άρα υπάρχει ένα αντικείμενο και για τις δύο.
 */
internal class WatchState private constructor(private val app: Context) {
  private val prefs: SharedPreferences = app.getSharedPreferences("watch", Context.MODE_PRIVATE)

  /** Ο χρόνος στο TikTok. Μένει στη μνήμη και γράφεται στο κινητό κάθε 5 δευτερόλεπτα. */
  private var usage = prefs.getLong(USAGE, 0)
  private var savedUsage = usage

  @Synchronized
  fun get(key: String): Long = if (key == USAGE) usage else prefs.getLong(key, 0)

  @Synchronized
  fun put(values: Map<String, Long>) {
    values[USAGE]?.let {
      usage = it
      savedUsage = it
    }
    prefs.edit().apply { values.forEach { (key, value) -> putLong(key, value) } }.apply()
  }

  /** Αν πέρασε η ώρα του κλειδώματος, επιστρέφει στην ελεύθερη κατάσταση. */
  @Synchronized
  fun phase(): Phase {
    val saved = Phase.entries.getOrElse(get("phase").toInt()) { Phase.FREE }
    if (saved != Phase.LOCKED || lockLeftMs() > 0) return saved
    put(mapOf("phase" to 0L, "attempts" to 0L, USAGE to 0L))
    return Phase.FREE
  }

  /** Προσθέτει χρόνο χρήσης. Επιστρέφει true τη στιγμή που συμπληρώνεται το όριο. */
  @Synchronized
  fun addUsage(ms: Long): Boolean {
    if (phase() != Phase.FREE) return false
    usage += ms
    if (usage >= limitMs()) {
      put(mapOf("phase" to Phase.QUIZ.ordinal.toLong(), "attempts" to 0L, "quizAt" to System.currentTimeMillis(), USAGE to usage))
      return true
    }
    if (usage - savedUsage >= 5_000) save()
    return false
  }

  @Synchronized
  fun save() {
    if (usage != savedUsage) put(mapOf(USAGE to usage))
  }

  /** Για δοκιμή: αφήνει ένα λεπτό TikTok μέχρι την επόμενη άσκηση. */
  @Synchronized
  fun skipToLastMinute() {
    if (phase() == Phase.FREE) put(mapOf(USAGE to maxOf(usage, limitMs() - 60_000)))
  }

  fun sinceBoot(): Long = SystemClock.elapsedRealtime()

  fun bootCount(): Long = Settings.Global.getInt(app.contentResolver, Settings.Global.BOOT_COUNT, 0).toLong()

  /** Ίδιος υπολογισμός με το lockLeftMs() του guard.ts: η αλλαγή ώρας στις ρυθμίσεις δεν ξεκλειδώνει. */
  private fun lockLeftMs(): Long =
    if (get("boot") == bootCount()) get("endBoot") - sinceBoot()
    else get("endWall") - System.currentTimeMillis()

  /** Το όριο το γράφει η εφαρμογή από το guard.ts. */
  private fun limitMs(): Long = (get("limitMinutes").takeIf { it > 0 } ?: 30L) * 60_000

  companion object {
    private const val USAGE = "usage"
    private var instance: WatchState? = null

    @Synchronized
    fun of(context: Context): WatchState =
      instance ?: WatchState(context.applicationContext).also { instance = it }
  }
}

internal fun serviceOn(context: Context): Boolean {
  val on = Settings.Secure.getString(context.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES).orEmpty()
  val me = ComponentName(context, WatchService::class.java)
  return on.split(':').any { ComponentName.unflattenFromString(it) == me }
}

internal fun tiktokIntent(context: Context): Intent? =
  TIKTOK.firstNotNullOfOrNull { context.packageManager.getLaunchIntentForPackage(it) }

/** Φέρνει μπροστά την εφαρμογή. Εκείνη δείχνει μόνη της την άσκηση ή το κλείδωμα, ανάλογα με τη φάση. */
internal fun ownIntent(context: Context): Intent? =
  context.packageManager.getLaunchIntentForPackage(context.packageName)?.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
