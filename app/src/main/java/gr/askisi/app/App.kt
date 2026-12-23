package gr.askisi.app

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.provider.Settings

/** Ό,τι μοιράζονται οι οθόνες και η υπηρεσία. */
object App {
    val TIKTOK = listOf(
        "com.zhiliaoapp.musically", "com.ss.android.ugc.trill",
        "com.zhiliaoapp.musically.go", "com.ss.android.ugc.trill.go", "com.tiktok.lite.go",
    )

    private var guard: Guard? = null
    private var bank: QuestionBank? = null

    fun prefs(c: Context) = c.applicationContext.getSharedPreferences("state", Context.MODE_PRIVATE)!!

    fun guard(c: Context): Guard = guard ?: run {
        val app = c.applicationContext
        val prefs = prefs(app)
        Guard(
            object : Store {
                override fun get(key: String) = prefs.getLong(key, 0)
                override fun put(vararg values: Pair<String, Long>) =
                    prefs.edit().apply { values.forEach { putLong(it.first, it.second) } }.apply()
            },
            object : Clock {
                override fun wall() = System.currentTimeMillis()
                override fun sinceBoot() = SystemClock.elapsedRealtime()
                override fun bootCount() =
                    Settings.Global.getInt(app.contentResolver, Settings.Global.BOOT_COUNT, 0).toLong()
            },
        ).also { guard = it }
    }

    fun subjects(c: Context): Set<Subject> =
        Subject.entries.filter { prefs(c).getBoolean("subject_$it", true) }.toSet()

    fun setSubject(c: Context, s: Subject, on: Boolean) =
        prefs(c).edit().putBoolean("subject_$s", on).apply()

    fun newQuestion(c: Context): Question {
        val b = bank ?: QuestionBank(c.assets.open("questions.json").bufferedReader().use { it.readText() })
            .also { bank = it }
        val recent = prefs(c).getString("recent", "")!!.split(',').filter { it.isNotEmpty() }
        val q = b.next(subjects(c), recent)
        prefs(c).edit().putString("recent", (recent + q.id).takeLast(25).joinToString(",")).apply()
        return q
    }

    /** Η άσκηση που εκκρεμεί. Αποθηκεύεται, ώστε να μην αλλάζει αν κλείσεις την οθόνη. */
    fun pendingQuestion(c: Context): Question {
        prefs(c).getString("question", null)?.let { saved ->
            runCatching { return Question.fromJson(saved) }
        }
        return newQuestion(c).also { prefs(c).edit().putString("question", it.toJson()).apply() }
    }

    fun clearPending(c: Context) = prefs(c).edit().remove("question").remove("rejected").apply()

    fun serviceOn(c: Context): Boolean {
        val on = Settings.Secure.getString(c.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES).orEmpty()
        val me = ComponentName(c, WatchService::class.java)
        return on.split(':').any { ComponentName.unflattenFromString(it) == me }
    }

    fun tiktokIntent(c: Context): Intent? =
        TIKTOK.firstNotNullOfOrNull { c.packageManager.getLaunchIntentForPackage(it) }

    fun goHome(c: Context) = c.startActivity(
        Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    )
}
