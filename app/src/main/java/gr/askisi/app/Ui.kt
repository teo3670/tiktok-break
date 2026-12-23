package gr.askisi.app

import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

fun Context.dp(v: Int) = (v * resources.displayMetrics.density).toInt()

/** Σελίδα από μπλε σχολικό τετράδιο: τετραγωνάκια και κόκκινο περιθώριο. */
class NotebookPage(c: Context) : ScrollView(c) {
    val content = LinearLayout(c).apply {
        orientation = LinearLayout.VERTICAL
        setPadding(c.dp(48), c.dp(28), c.dp(20), c.dp(32))
    }
    private val grid = Paint().apply { color = c.getColor(R.color.grid); strokeWidth = c.dp(1).toFloat() }
    private val margin = Paint().apply { color = c.getColor(R.color.margin); strokeWidth = c.dp(2).toFloat() }

    init {
        isFillViewport = true
        setWillNotDraw(false)
        addView(content, LayoutParams(MATCH_PARENT, WRAP_CONTENT))
    }

    override fun onDraw(canvas: Canvas) {
        val step = context.dp(20)
        val top = scrollY / step * step
        for (y in top..(scrollY + height) step step) canvas.drawLine(0f, y.toFloat(), width.toFloat(), y.toFloat(), grid)
        for (x in 0..width step step) canvas.drawLine(x.toFloat(), scrollY.toFloat(), x.toFloat(), (scrollY + height).toFloat(), grid)
        val m = context.dp(32).toFloat()
        canvas.drawLine(m, scrollY.toFloat(), m, (scrollY + height).toFloat(), margin)
        super.onDraw(canvas)
    }
}

fun LinearLayout.text(
    s: String, size: Float = 16f, color: Int = R.color.ink, bold: Boolean = false, top: Int = 0,
): TextView = TextView(context).also {
    it.text = s
    it.textSize = size
    it.setTextColor(context.getColor(color))
    if (bold) it.typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
    it.setLineSpacing(0f, 1.2f)
    it.roomForAccent()
    addView(it, params(top))
}

/** Αόρατη σκιά: μεγαλώνει την περιοχή σχεδίασης, ώστε να μην κόβεται ο τόνος στο αρχικό «Έ». */
fun TextView.roomForAccent() = setShadowLayer(context.dp(6).toFloat(), 0f, 0f, 0)

fun LinearLayout.params(top: Int = 0) =
    LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = context.dp(top) }

fun Context.box(fill: Int, edge: Int? = null) = GradientDrawable().apply {
    setColor(getColor(fill))
    cornerRadius = dp(6).toFloat()
    if (edge != null) setStroke(dp(1).coerceAtLeast(1), getColor(edge))
}

private fun Context.pressable(d: GradientDrawable) =
    RippleDrawable(ColorStateList.valueOf(0x33808080), d, null)

fun LinearLayout.button(s: String, primary: Boolean = true, top: Int = 12, onClick: (View) -> Unit): Button =
    Button(context).also {
        it.text = s
        it.isAllCaps = false
        it.textSize = 16f
        it.minHeight = context.dp(52)
        it.stateListAnimator = null
        it.setPadding(context.dp(16), context.dp(12), context.dp(16), context.dp(12))
        it.setTextColor(context.getColor(if (primary) R.color.on_blue else R.color.ink))
        it.background = context.pressable(if (primary) context.box(R.color.blue) else context.box(R.color.field, R.color.edge))
        if (!primary) it.gravity = Gravity.START or Gravity.CENTER_VERTICAL
        it.setOnClickListener(onClick)
        addView(it, params(top))
    }
