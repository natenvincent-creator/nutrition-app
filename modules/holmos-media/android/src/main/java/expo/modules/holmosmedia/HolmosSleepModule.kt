package expo.modules.holmosmedia

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Process
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Détection du sommeil sans montre : relit, au réveil, l'historique Android des allumages / extinctions d'écran.
 * Rien ne tourne la nuit (zéro batterie). Aucune donnée ne quitte le téléphone. Nécessite l'accès « données d'utilisation ».
 */
class HolmosSleepModule : Module() {
  private val ctx: Context get() = appContext.reactContext ?: throw IllegalStateException("Contexte indisponible")

  @Suppress("DEPRECATION")
  private fun usageAllowed(): Boolean {
    val ops = ctx.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    val mode = if (Build.VERSION.SDK_INT >= 29) ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.packageName)
    else ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.packageName)
    return mode == AppOpsManager.MODE_ALLOWED
  }

  override fun definition() = ModuleDefinition {
    Name("HolmosSleep")

    Function("hasAccess") {
      usageAllowed()
    }

    Function("openAccessSettings") {
      val i = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      ctx.startActivity(i)
      true
    }

    /** Liste à plat [horodatage ms, 1 = écran allumé / 0 = éteint, ...] depuis sinceMs, dans l'ordre. */
    Function("screenEvents") { sinceMs: Double ->
      val usm = ctx.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
      val ev = usm.queryEvents(sinceMs.toLong(), System.currentTimeMillis())
      val out = ArrayList<Double>()
      val e = UsageEvents.Event()
      while (ev.hasNextEvent()) {
        ev.getNextEvent(e)
        if (e.eventType == 15) { out.add(e.timeStamp.toDouble()); out.add(1.0) }       // SCREEN_INTERACTIVE
        else if (e.eventType == 16) { out.add(e.timeStamp.toDouble()); out.add(0.0) }  // SCREEN_NON_INTERACTIVE
      }
      out
    }
  }
}
