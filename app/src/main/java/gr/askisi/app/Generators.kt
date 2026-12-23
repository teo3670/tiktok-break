package gr.askisi.app

import java.math.BigDecimal
import java.math.RoundingMode
import kotlin.random.Random

/** Ασκήσεις με τυχαίους αριθμούς, ώστε να μην τελειώνουν ποτέ. */
object Generators {

    /** 2.50 → "2,5", 3.0 → "3", −4 → "−4" */
    fun fmt(v: Double): String =
        BigDecimal(v).setScale(2, RoundingMode.HALF_UP).stripTrailingZeros().toPlainString()
            .replace('.', ',').replace('-', '−')

    fun fmt(v: Int) = fmt(v.toDouble())

    /** Προσθετέος με το πρόσημό του: " + 3" ή " − 3" */
    private fun signed(v: Int, tail: String = "") = if (v < 0) " − ${-v}$tail" else " + $v$tail"

    /** Συντελεστής μπροστά από μεταβλητή: 1x → x */
    private fun coef(v: Int) = if (v == 1) "" else fmt(v)

    private fun paren(v: Int) = if (v < 0) "(${fmt(v)})" else "$v"

    private fun Random.nonZero(from: Int, to: Int): Int {
        while (true) nextInt(from, to + 1).let { if (it != 0) return it }
    }

    private fun q(s: Subject, section: String, text: String, answer: Double, hint: String, solution: String) =
        Question("", s, text, emptyList(), answer, hint, solution, section, "με δικούς μας αριθμούς")

    private fun Double.r2() = BigDecimal(this).setScale(2, RoundingMode.HALF_UP).toDouble()

    private data class Compound(val name: String, val formula: String, val mr: Int, val ar: String, val calc: String)

    private val compounds = listOf(
        Compound("νερό", "H₂O", 18, "H = 1, O = 16", "2·1 + 16"),
        Compound("διοξείδιο του άνθρακα", "CO₂", 44, "C = 12, O = 16", "12 + 2·16"),
        Compound("αμμωνία", "NH₃", 17, "N = 14, H = 1", "14 + 3·1"),
        Compound("υδροξείδιο του νατρίου", "NaOH", 40, "Na = 23, O = 16, H = 1", "23 + 16 + 1"),
        Compound("θειικό οξύ", "H₂SO₄", 98, "H = 1, S = 32, O = 16", "2·1 + 32 + 4·16"),
        Compound("νιτρικό οξύ", "HNO₃", 63, "H = 1, N = 14, O = 16", "1 + 14 + 3·16"),
        Compound("ανθρακικό ασβέστιο", "CaCO₃", 100, "Ca = 40, C = 12, O = 16", "40 + 12 + 3·16"),
        Compound("υδροξείδιο του ασβεστίου", "Ca(OH)₂", 74, "Ca = 40, O = 16, H = 1", "40 + 2·(16 + 1)"),
        Compound("μεθάνιο", "CH₄", 16, "C = 12, H = 1", "12 + 4·1"),
    )

    /** Σύμβολο, Z, A */
    private val atoms = listOf(
        Triple("Na", 11, 23), Triple("Cl", 17, 35), Triple("Cl", 17, 37), Triple("C", 6, 14),
        Triple("K", 19, 39), Triple("Ca", 20, 40), Triple("Al", 13, 27), Triple("P", 15, 31),
        Triple("S", 16, 32), Triple("Fe", 26, 56), Triple("O", 8, 18), Triple("F", 9, 19),
    )

    val all: Map<Subject, List<(Random) -> Question>> = mapOf(
        Subject.ALG to listOf(
            { r ->
                val a = r.nextInt(2, 10); val x = r.nonZero(-9, 9); val b = r.nonZero(-15, 15); val c = a * x + b
                q(Subject.ALG, "3.1", "Λύσε την εξίσωση:\n${a}x${signed(b)} = ${fmt(c)}\n\nx = ;", x.toDouble(),
                    "Πέρασε το σταθερό στο δεύτερο μέλος αλλάζοντας πρόσημο και μετά διαίρεσε με το $a.",
                    "${a}x = ${fmt(c)}${signed(-b)} = ${fmt(a * x)}, άρα x = ${fmt(a * x)} : $a = ${fmt(x)}.")
            },
            { r ->
                val a = r.nextInt(1, 5); val b = r.nonZero(-9, 9); val c = r.nonZero(-6, 6)
                val d = b * b - 4 * a * c
                val bx = if (b < 0) " − ${coef(-b)}x" else " + ${coef(b)}x"
                q(Subject.ALG, "3.3", "Βρες τη διακρίνουσα Δ της εξίσωσης:\n${coef(a)}x²$bx${signed(c)} = 0", d.toDouble(),
                    "Ο τύπος είναι Δ = β² − 4αγ. Πρόσεξε τα πρόσημα.",
                    "Δ = ${paren(b)}² − 4·$a·${paren(c)} = ${b * b}${signed(-4 * a * c)} = ${fmt(d)}.")
            },
            { r ->
                val p = r.nextInt(-6, 6); val s = r.nextInt(p + 1, 9)
                val sum = p + s; val prod = p * s
                val bx = when { sum == 0 -> ""; sum > 0 -> " − ${coef(sum)}x"; else -> " + ${coef(-sum)}x" }
                val cx = if (prod == 0) "" else signed(prod)
                q(Subject.ALG, "3.3", "Ποια είναι η μεγαλύτερη ρίζα της εξίσωσης;\nx²$bx$cx = 0", s.toDouble(),
                    "Ψάξε δύο αριθμούς με άθροισμα ${fmt(sum)} και γινόμενο ${fmt(prod)}.",
                    "Οι ρίζες έχουν άθροισμα ${fmt(sum)} και γινόμενο ${fmt(prod)}, άρα είναι ${fmt(p)} και ${fmt(s)}. Μεγαλύτερη είναι η ${fmt(s)}.")
            },
            { r ->
                val a1 = r.nextInt(-5, 11); val w = r.nonZero(-4, 7); val n = r.nextInt(8, 21); val an = a1 + (n - 1) * w
                q(Subject.ALG, "5.2", "Σε αριθμητική πρόοδο ο πρώτος όρος είναι α₁ = ${fmt(a1)} και η διαφορά ω = ${fmt(w)}.\n\nΠοιος είναι ο ${n}ος όρος;", an.toDouble(),
                    "αₙ = α₁ + (n − 1)·ω",
                    "Για n = $n: ${fmt(a1)} + ${n - 1}·${paren(w)} = ${fmt(an)}.")
            },
            { r ->
                val a = r.nextInt(1, 10); val b = r.nextInt(1, 10)
                q(Subject.ALG, "3.1", "Ποια είναι η μεγαλύτερη λύση της εξίσωσης;\n|x − $a| = $b", (a + b).toDouble(),
                    "Η απόλυτη τιμή γίνεται $b όταν το μέσα είναι $b ή −$b.",
                    "x − $a = $b ή x − $a = −$b, άρα x = ${a + b} ή x = ${fmt(a - b)}. Μεγαλύτερη είναι η ${a + b}.")
            },
            { r ->
                val a = r.nonZero(-5, 5); val x1 = r.nextInt(-4, 4); val x2 = x1 + r.nextInt(1, 5); val b = r.nextInt(-5, 6)
                val y1 = a * x1 + b; val y2 = a * x2 + b
                q(Subject.ALG, "6.3", "Βρες την κλίση της ευθείας που περνά από τα σημεία\nΑ(${fmt(x1)}, ${fmt(y1)}) και Β(${fmt(x2)}, ${fmt(y2)}).", a.toDouble(),
                    "Κλίση = (y₂ − y₁) : (x₂ − x₁)",
                    "Διαφορά των y: ${fmt(y2 - y1)}. Διαφορά των x: ${x2 - x1}. Κλίση = ${fmt(y2 - y1)} : ${x2 - x1} = ${fmt(a)}.")
            },
            { r ->
                val a1 = r.nextInt(1, 6); val l = r.nextInt(2, 4); val n = r.nextInt(4, 8)
                var an = a1; repeat(n - 1) { an *= l }
                q(Subject.ALG, "5.3", "Σε γεωμετρική πρόοδο ο πρώτος όρος είναι α₁ = $a1 και ο λόγος λ = $l.\n\nΠοιος είναι ο ${n}ος όρος;", an.toDouble(),
                    "αₙ = α₁ · λ^(n − 1)",
                    "Πολλαπλασιάζουμε το $a1 με το $l συνολικά ${n - 1} φορές: ${fmt(an)}.")
            },
            { r ->
                val x1 = r.nextInt(-5, 6); val y1 = r.nextInt(-5, 6); val (dx, dy, d) = listOf(Triple(3, 4, 5), Triple(4, 3, 5), Triple(6, 8, 10), Triple(5, 12, 13)).random(r)
                q(Subject.ALG, "6.2", "Πόσο απέχουν τα σημεία\nΑ(${fmt(x1)}, ${fmt(y1)}) και Β(${fmt(x1 + dx)}, ${fmt(y1 + dy)});", d.toDouble(),
                    "Βρες πόσο διαφέρουν τα x και τα y και εφάρμοσε το πυθαγόρειο θεώρημα.",
                    "√($dx² + $dy²) = √${dx * dx + dy * dy} = $d.")
            },
        ),
        Subject.GEO to listOf(
            { r ->
                val apex = r.nextInt(10, 80) * 2; val base = (180 - apex) / 2
                q(Subject.GEO, "4.6", "Σε ισοσκελές τρίγωνο η γωνία της κορυφής είναι ${apex}°.\n\nΠόσες μοίρες είναι η κάθε γωνία της βάσης;", base.toDouble(),
                    "Οι γωνίες της βάσης είναι ίσες και το άθροισμα όλων είναι 180°.",
                    "(180° − ${apex}°) : 2 = ${base}°.")
            },
            { r ->
                val n = r.nextInt(5, 13)
                q(Subject.GEO, "4.8", "Πόσες μοίρες είναι το άθροισμα των γωνιών ενός κυρτού πολυγώνου με $n πλευρές;", (n - 2) * 180.0,
                    "Άθροισμα = (ν − 2) · 180°", "($n − 2) · 180° = ${(n - 2) * 180}°.")
            },
            { r ->
                val a = r.nextInt(20, 89)
                q(Subject.GEO, "5.2", "Σε παραλληλόγραμμο ΑΒΓΔ η γωνία Α είναι $a°.\n\nΠόσες μοίρες είναι η γωνία Β;", 180.0 - a,
                    "Οι διαδοχικές γωνίες του παραλληλογράμμου είναι παραπληρωματικές.", "180° − $a° = ${180 - a}°.")
            },
            { r ->
                val a = r.nextInt(3, 41)
                q(Subject.GEO, "5.6", "Τα Δ και Ε είναι τα μέσα των πλευρών ΑΒ και ΑΓ τριγώνου ΑΒΓ και ΒΓ = $a.\n\nΠόσο είναι το ΔΕ;", a / 2.0,
                    "Το τμήμα που ενώνει τα μέσα δύο πλευρών είναι ίσο με το μισό της τρίτης.", "ΔΕ = $a : 2 = ${fmt(a / 2.0)}.")
            },
            { r ->
                val a = r.nextInt(3, 31)
                q(Subject.GEO, "5.9", "Ορθογώνιο τρίγωνο ΑΒΓ έχει Α = 90°, Β = 30° και υποτείνουσα ΒΓ = $a.\n\nΠόσο είναι το ΑΓ;", a / 2.0,
                    "Η πλευρά απέναντι από γωνία 30° είναι το μισό της υποτείνουσας.", "ΑΓ = $a : 2 = ${fmt(a / 2.0)}.")
            },
            { r ->
                val b = r.nextInt(3, 16); val c = b + r.nextInt(1, 13)
                q(Subject.GEO, "5.10", "Οι βάσεις ενός τραπεζίου είναι $b και $c.\n\nΠόση είναι η διάμεσός του;", (b + c) / 2.0,
                    "Η διάμεσος είναι ίση με το μισό του αθροίσματος των βάσεων.", "($b + $c) : 2 = ${fmt((b + c) / 2.0)}.")
            },
            { r ->
                val m = r.nextInt(1, 11) * 3
                q(Subject.GEO, "5.7", "Η διάμεσος ΑΜ ενός τριγώνου είναι $m και Θ είναι το βαρύκεντρό του.\n\nΠόσο είναι το ΑΘ;", m * 2 / 3.0,
                    "Το βαρύκεντρο απέχει από την κορυφή τα 2/3 της διαμέσου.", "ΑΘ = 2/3 · $m = ${m * 2 / 3}.")
            },
        ),
        Subject.PHYS to listOf(
            { r ->
                val v = r.nextInt(5, 31); val t = r.nextInt(3, 21)
                q(Subject.PHYS, "1.1.5", "Ένα κινητό κινείται ευθύγραμμα και ομαλά και διανύει ${v * t} m σε $t s.\n\nΠόση είναι η ταχύτητά του σε m/s;", v.toDouble(),
                    "υ = s : t", "υ = ${v * t} : $t = $v m/s.")
            },
            { r ->
                val a = r.nextInt(1, 6); val t = r.nextInt(2, 13); val v0 = r.nextInt(0, 11)
                q(Subject.PHYS, "1.1.9", "Αυτοκίνητο με αρχική ταχύτητα $v0 m/s επιταχύνεται σταθερά με $a m/s².\n\nΠόση είναι η ταχύτητά του μετά από $t s, σε m/s;", (v0 + a * t).toDouble(),
                    "υ = υ₀ + α · t", "υ = $v0 + $a · $t = ${v0 + a * t} m/s.")
            },
            { r ->
                val a = r.nextInt(1, 6); val t = r.nextInt(2, 13); val s = a * t * t / 2.0
                q(Subject.PHYS, "1.1.9", "Σώμα ξεκινά από την ηρεμία με σταθερή επιτάχυνση $a m/s².\n\nΠόσα m διανύει σε $t s;", s,
                    "s = ½ · α · t²", "s = ½ · $a · $t² = ${fmt(s)} m.")
            },
            { r ->
                val m = r.nextInt(2, 21); val a = r.nextInt(1, 9)
                q(Subject.PHYS, "1.2.4", "Σώμα μάζας $m kg δέχεται συνισταμένη δύναμη ${m * a} N.\n\nΠόση είναι η επιτάχυνσή του σε m/s²;", a.toDouble(),
                    "F = m · α, άρα α = F : m", "α = ${m * a} : $m = $a m/s².")
            },
            { r ->
                val t = r.nextInt(1, 9)
                q(Subject.PHYS, "1.2.7", "Μια πέτρα αφήνεται να πέσει ελεύθερα και φτάνει στο έδαφος σε $t s.\n\nΑπό πόσα m ύψος έπεσε; Δίνεται g = 10 m/s².", 5.0 * t * t,
                    "h = ½ · g · t²", "h = ½ · 10 · $t² = ${5 * t * t} m.")
            },
            { r ->
                val n = r.nextInt(2, 31) * 10; val mu = r.nextInt(1, 9) / 10.0
                q(Subject.PHYS, "1.3.7", "Κιβώτιο βάρους $n N γλιστρά σε οριζόντιο δάπεδο με συντελεστή τριβής μ = ${fmt(mu)}.\n\nΠόσα N είναι η τριβή ολίσθησης;", (n * mu).r2(),
                    "T = μ · N, και σε οριζόντιο δάπεδο N = B.", "T = ${fmt(mu)} · $n = ${fmt(n * mu)} N.")
            },
            { r ->
                val m = r.nextInt(1, 11) * 2; val v = r.nextInt(2, 13)
                q(Subject.PHYS, "2.1.2", "Σώμα μάζας $m kg κινείται με ταχύτητα $v m/s.\n\nΠόσα J είναι η κινητική του ενέργεια;", (m * v * v / 2).toDouble(),
                    "K = ½ · m · υ²", "K = ½ · $m · $v² = ${m * v * v / 2} J.")
            },
            { r ->
                val m = r.nextInt(2, 41); val h = r.nextInt(2, 21); val t = listOf(2, 4, 5, 10).random(r); val p = m * 10.0 * h / t
                q(Subject.PHYS, "2.1.6", "Κινητήρας ανεβάζει με σταθερή ταχύτητα σώμα $m kg σε ύψος $h m μέσα σε $t s.\n\nΠόσα W είναι η ισχύς του; Δίνεται g = 10 m/s².", p,
                    "P = W : t, όπου W = m · g · h", "W = $m · 10 · $h = ${m * 10 * h} J, P = ${m * 10 * h} : $t = ${fmt(p)} W.")
            },
        ),
        Subject.CHEM to listOf(
            { r ->
                val c = compounds.random(r); val n = r.nextInt(1, 11) * 0.5; val m = n * c.mr
                q(Subject.CHEM, "4.1", "Πόσα mol είναι ${fmt(m)} g ${c.formula} (${c.name});\n\nΔίνεται Mr = ${c.mr}", n,
                    "n = m : Mr", "n = ${fmt(m)} : ${c.mr} = ${fmt(n)} mol.")
            },
            { r ->
                val c = compounds.random(r)
                q(Subject.CHEM, "4.1", "Υπολόγισε τη σχετική μοριακή μάζα (Mr) της ένωσης ${c.formula}.\n\nΔίνονται Ar: ${c.ar}", c.mr.toDouble(),
                    "Πολλαπλασίασε κάθε Ar με τον δείκτη του στοιχείου και πρόσθεσε.", "Mr = ${c.calc} = ${c.mr}.")
            },
            { r ->
                val (sym, z, a) = atoms.random(r)
                q(Subject.CHEM, "1.3", "Ένα άτομο $sym έχει ατομικό αριθμό Z = $z και μαζικό αριθμό A = $a.\n\nΠόσα νετρόνια έχει;", (a - z).toDouble(),
                    "Ο μαζικός αριθμός είναι πρωτόνια μαζί με νετρόνια.", "N = A − Z = $a − $z = ${a - z}.")
            },
            { r ->
                val w = r.nextInt(2, 21); val v = r.nextInt(2, 11) * 50; val g = w * v / 100.0
                q(Subject.CHEM, "1.5", "Διάλυμα NaCl έχει περιεκτικότητα $w% w/v.\n\nΠόσα g NaCl περιέχονται σε $v mL διαλύματος;", g,
                    "$w% w/v σημαίνει $w g ουσίας σε κάθε 100 mL διαλύματος.", "$w · $v : 100 = ${fmt(g)} g.")
            },
            { r ->
                val n = r.nextInt(1, 11) * 0.5; val v = (n * 22.4).r2()
                q(Subject.CHEM, "4.1", "Πόσα L καταλαμβάνουν ${fmt(n)} mol αερίου σε STP;\n\nΔίνεται Vm = 22,4 L/mol", v,
                    "V = n · Vm", "V = ${fmt(n)} · 22,4 = ${fmt(v)} L.")
            },
            { r ->
                val c = r.nextInt(1, 11) * 0.2; val v = listOf(0.5, 2.0, 4.0, 5.0).random(r); val n = (c * v).r2()
                q(Subject.CHEM, "4.3", "Διάλυμα όγκου ${fmt(v)} L περιέχει ${fmt(n)} mol NaOH.\n\nΠοια είναι η συγκέντρωσή του σε M;", c.r2(),
                    "c = n : V", "c = ${fmt(n)} : ${fmt(v)} = ${fmt(c)} M.")
            },
            { r ->
                val v1 = r.nextInt(1, 6) * 100; val k = r.nextInt(2, 5); val c2 = r.nextInt(1, 6) * 0.1; val c1 = c2 * k
                q(Subject.CHEM, "4.3", "Σε $v1 mL διαλύματος HCl ${fmt(c1)} M προσθέτουμε νερό μέχρι ο όγκος να γίνει ${v1 * k} mL.\n\nΠοια είναι η νέα συγκέντρωση σε M;", c2.r2(),
                    "Στην αραίωση τα mol μένουν ίδια: c₁·V₁ = c₂·V₂",
                    "c₂ = ${fmt(c1)} · $v1 : ${v1 * k} = ${fmt(c2)} M.")
            },
        ),
        Subject.ECON to listOf(
            { r ->
                val p = r.nextInt(5, 21); val n = r.nextInt(2, 16) * 5
                q(Subject.ECON, "3.2.1", "Σε ένα εργοστάσιο $n εργάτες παράγουν ${p * n} μονάδες προϊόντος τον μήνα.\n\nΠόσες μονάδες ανά εργάτη είναι η παραγωγικότητα της εργασίας;", p.toDouble(),
                    "Παραγωγικότητα = μονάδες προϊόντος : αριθμός εργατών", "${p * n} : $n = $p μονάδες ανά εργάτη.")
            },
            { r ->
                val n = r.nextInt(2, 6) * 5; val h = r.nextInt(6, 13); val p = r.nextInt(3, 13) / 2.0; val total = p * n * h
                q(Subject.ECON, "3.2.1", "$n εργάτες δούλεψαν $h ώρες ο καθένας και παρήγαγαν ${fmt(total)} μονάδες.\n\nΠόσες μονάδες ανά ώρα εργασίας είναι η παραγωγικότητα;", p,
                    "Βρες πρώτα τις συνολικές ώρες: εργάτες · ώρες", "${fmt(total)} : ($n · $h) = ${fmt(total)} : ${n * h} = ${fmt(p)}.")
            },
            { r ->
                val pop = r.nextInt(2, 21); val inc = r.nextInt(8, 41)
                q(Subject.ECON, "5.3", "Μια χώρα έχει ΑΕΠ ${pop * inc} δισεκατομμύρια € και πληθυσμό $pop εκατομμύρια.\n\nΠόσες χιλιάδες € είναι το κατά κεφαλήν εισόδημα;", inc.toDouble(),
                    "Διαίρεσε το ΑΕΠ με τον πληθυσμό. Δισεκατομμύρια : εκατομμύρια = χιλιάδες.", "${pop * inc} : $pop = $inc χιλιάδες €.")
            },
            { r ->
                val rate = r.nextInt(4, 21); val force = r.nextInt(2, 21) * 100; val un = force * rate / 100
                q(Subject.ECON, "5.7.1", "Σε μια πόλη εργάζονται ${force - un} άτομα και $un είναι άνεργοι.\n\nΠόσο τοις εκατό είναι το ποσοστό ανεργίας;", rate.toDouble(),
                    "Διαίρεσε τους ανέργους με το εργατικό δυναμικό, δηλαδή εργαζόμενους και ανέργους μαζί.",
                    "Εργατικό δυναμικό = ${force - un} + $un = $force. Ανεργία = $un : $force · 100 = $rate%.")
            },
            { r ->
                val p = r.nextInt(3, 9); val qty = r.nextInt(5, 21) * 100; val gapD = r.nextInt(1, 5) * 100; val gapS = r.nextInt(1, 5) * 100
                q(Subject.ECON, "4.3.3", "Για ένα αγαθό ισχύουν:\nΤιμή ${p - 1} €: ζήτηση ${qty + gapD}, προσφορά ${qty - gapS}\nΤιμή $p €: ζήτηση $qty, προσφορά $qty\nΤιμή ${p + 1} €: ζήτηση ${qty - gapD}, προσφορά ${qty + gapS}\n\nΠόσες μονάδες είναι το πλεόνασμα στην τιμή των ${p + 1} €;", (gapD + gapS).toDouble(),
                    "Πλεόνασμα = προσφορά − ζήτηση", "${qty + gapS} − ${qty - gapD} = ${gapD + gapS} μονάδες.")
            },
        ),
    )
}
