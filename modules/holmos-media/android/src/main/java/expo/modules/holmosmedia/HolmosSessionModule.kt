package expo.modules.holmosmedia

import android.content.Context
import android.os.Handler
import android.os.Looper
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject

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

    /** Même état avec la carte dessinée ; tout passe en JSON pour pouvoir ajouter des champs sans casser l'app installée. */
    Function("updateCard") { json: String ->
      val ctx: Context = appContext.reactContext ?: return@Function false
      val o = try { JSONObject(json) } catch (_: Throwable) { return@Function false }
      val a = o.optJSONArray("progress")
      val card = SessionCard(
        o.optString("restLabel"), o.optString("set"), o.optString("aim"), o.optString("name"), o.optString("last"), o.optString("foot"), o.optString("eta"),
        List(a?.length() ?: 0) { a!!.optDouble(it, 0.0).toFloat() }
      )
      val s = SessionState(
        o.optString("title"), o.optString("body"), o.optDouble("startMs", 0.0).toLong(), o.optDouble("endMs", 0.0).toLong(),
        o.optString("endTitle"), o.optString("endBody"), o.optBoolean("canDone"), if (card.name.isEmpty()) null else card
      )
      main.post { HolmosSessionService.update(ctx.applicationContext, s) }
      true
    }

    Function("stop") {
      main.post { HolmosSessionService.stop() }
      true
    }
  }
}
