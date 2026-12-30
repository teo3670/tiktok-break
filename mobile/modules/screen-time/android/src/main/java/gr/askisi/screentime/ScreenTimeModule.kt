package gr.askisi.screentime

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Η ίδια διεπαφή με το ScreenTimeModule.swift. Εδώ μετράει και κλειδώνει το WatchService. */
class ScreenTimeModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val state: WatchState
    get() = WatchState.of(context)

  override fun definition() = ModuleDefinition {
    Name("ScreenTime")

    Function("get") { key: String -> state.get(key).toDouble() }
    Function("put") { values: Map<String, Double> -> state.put(values.mapValues { it.value.toLong() }) }
    Function("lastError") { null as String? }
    Function("sinceBoot") { state.sinceBoot().toDouble() }
    Function("bootId") { state.bootCount().toDouble() }

    Function("isAuthorized") { serviceOn(context) }
    AsyncFunction("requestAuthorization") { open(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) }

    // Στο Android ξέρουμε ήδη ποιες εφαρμογές μετράνε.
    Function("hasSelection") { true }
    AsyncFunction("pickApps") { }

    // Την κατάσταση τη διαβάζει μόνη της η υπηρεσία. Καλείται όταν η εφαρμογή έρχεται μπροστά,
    // οπότε η ειδοποίηση δεν χρειάζεται πια και θα σκέπαζε την άσκηση.
    Function("apply") {
      context.getSystemService(NotificationManager::class.java).cancel(WatchService.NOTE_ID)
    }
    Function("restartUsage") { state.skipToLastMinute() }

    Function("openAppInfo") {
      open(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${context.packageName}")))
    }
    Function("lastApp") { state.lastApp }
    Function("openApp") { name: String ->
      val intent = watchedIntent(context, name)
      intent?.let(::open)
      intent != null
    }
  }

  private fun open(intent: Intent) {
    context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  }
}
