package gr.askisi.app

/** Πού αποθηκεύονται οι τιμές. Στο κινητό είναι SharedPreferences, στα τεστ ένα απλό Map. */
interface Store {
    fun get(key: String): Long
    fun put(vararg values: Pair<String, Long>)
}

/** Οι ώρες που χρειαζόμαστε από το σύστημα. */
interface Clock {
    /** Η ώρα του ρολογιού. Ο χρήστης μπορεί να την αλλάξει. */
    fun wall(): Long
    /** Χρόνος από την εκκίνηση του κινητού. Δεν αλλάζει από τις ρυθμίσεις. */
    fun sinceBoot(): Long
    /** Πόσες φορές έχει ξεκινήσει το κινητό. */
    fun bootCount(): Long
}

enum class Phase { FREE, QUIZ, LOCKED }

/**
 * Οι κανόνες της εφαρμογής, χωρίς τίποτα από Android.
 * FREE  : το TikTok παίζει και μετράμε χρόνο.
 * QUIZ  : πέρασε το μισάωρο και περιμένουμε απάντηση.
 * LOCKED: δύο λάθη, το TikTok μένει κλειστό για μία ώρα.
 */
class Guard(private val store: Store, private val clock: Clock) {

    var usageMs = store.get(USAGE)
        private set
    private var savedUsage = usageMs

    val attemptsUsed get() = store.get(ATTEMPTS).toInt()

    fun phase(): Phase {
        val saved = Phase.entries[store.get(PHASE).toInt()]
        if (saved == Phase.LOCKED && lockLeftMs() <= 0) {
            reset()
            return Phase.FREE
        }
        return saved
    }

    /** Προσθέτει χρόνο χρήσης. Επιστρέφει true τη στιγμή που συμπληρώνεται το μισάωρο. */
    fun addUsage(ms: Long): Boolean {
        if (phase() != Phase.FREE) return false
        usageMs += ms
        if (usageMs >= LIMIT_MS) {
            store.put(PHASE to Phase.QUIZ.ordinal.toLong(), ATTEMPTS to 0L)
            save()
            return true
        }
        if (usageMs - savedUsage >= 5_000) save()
        return false
    }

    fun save() {
        if (usageMs == savedUsage) return
        store.put(USAGE to usageMs)
        savedUsage = usageMs
    }

    fun correct() {
        if (phase() == Phase.QUIZ) reset()
    }

    /** Επιστρέφει πόσες ευκαιρίες μένουν. Στο μηδέν ξεκινά το κλείδωμα. */
    fun wrong(): Int {
        if (phase() != Phase.QUIZ) return 0
        val used = attemptsUsed + 1
        store.put(ATTEMPTS to used.toLong())
        if (used >= MAX_ATTEMPTS) {
            store.put(
                PHASE to Phase.LOCKED.ordinal.toLong(),
                END_WALL to clock.wall() + LOCK_MS,
                END_BOOT to clock.sinceBoot() + LOCK_MS,
                BOOT to clock.bootCount(),
            )
        }
        return (MAX_ATTEMPTS - used).coerceAtLeast(0)
    }

    /**
     * Όσο το κινητό δεν έχει κάνει επανεκκίνηση, μετράμε με τον εσωτερικό χρόνο,
     * ώστε το κλείδωμα να μη λύνεται αλλάζοντας την ώρα στις ρυθμίσεις.
     */
    fun lockLeftMs(): Long {
        val left = if (store.get(BOOT) == clock.bootCount()) store.get(END_BOOT) - clock.sinceBoot()
        else store.get(END_WALL) - clock.wall()
        return left.coerceIn(0, LOCK_MS)
    }

    /** Για δοκιμή: αφήνει ένα λεπτό TikTok μέχρι την επόμενη άσκηση. */
    fun skipToLastMinute() {
        if (phase() != Phase.FREE) return
        usageMs = maxOf(usageMs, LIMIT_MS - 60_000)
        save()
    }

    private fun reset() {
        usageMs = 0
        savedUsage = 0
        store.put(PHASE to 0L, USAGE to 0L, ATTEMPTS to 0L)
    }

    companion object {
        // Εδώ αλλάζεις τους κανόνες.
        const val LIMIT_MS = 30 * 60_000L
        const val LOCK_MS = 60 * 60_000L
        const val MAX_ATTEMPTS = 2

        private const val PHASE = "phase"
        private const val USAGE = "usage"
        private const val ATTEMPTS = "attempts"
        private const val END_WALL = "endWall"
        private const val END_BOOT = "endBoot"
        private const val BOOT = "boot"
    }
}
