package expo.modules.holmosmedia

import android.content.Context
import android.os.Handler
import android.os.Looper
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Pont JavaScript vers la séance au premier plan (voir HolmosSessionService). */
class HolmosSessionModule : Module() {
  private val main = Handler(Looper.getMainLooper())

  override fun definition() = ModuleDefinition {
    Name("HolmosSession")
    Events("onAction")

    OnCreate { HolmosSessionService.listener = { a -> sendEvent("onAction", mapOf("action" to a)) } }
    OnDestroy { HolmosSessionService.listener = null }
    OnActivityEntersForeground {
      HolmosSessionService.visible = true
      main.post { HolmosSessionService.instance?.silence() }
    }
    OnActivityEntersBackground { HolmosSessionService.visible = false }

    Function("update") { title: String, body: String, startMs: Double, endMs: Double, endTitle: String, endBody: String, canDone: Boolean ->
      val ctx: Context = appContext.reactContext ?: return@Function false
      val s = SessionState(title, body, startMs.toLong(), endMs.toLong(), endTitle, endBody, canDone)
      main.post { HolmosSessionService.update(ctx.applicationContext, s) }
      true
    }

    Function("stop") {
      main.post { HolmosSessionService.stop() }
      true
    }
  }
}
