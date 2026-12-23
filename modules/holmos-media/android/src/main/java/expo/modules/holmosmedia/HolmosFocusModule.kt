package expo.modules.holmosmedia

import android.app.ActivityManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Séance en mode focus :
 * - épinglage d'écran Android (startLockTask) : Holmos reste affiché, les autres apps sont bloquées
 *   jusqu'à ce qu'on quitte le focus (bouton dans la séance, ou Retour + Aperçu) ; Android demande confirmation ;
 * - chrono de repos en continu dans la barre de notifications (compte à rebours natif, sans réveiller l'app).
 */
class HolmosFocusModule : Module() {
  private val ctx: Context get() = appContext.reactContext ?: throw IllegalStateException("Contexte indisponible")
  private val CHANNEL = "rest-chrono"
  private val NOTIF_ID = 4711

  override fun definition() = ModuleDefinition {
    Name("HolmosFocus")

    Function("pin") {
      val a = appContext.currentActivity ?: return@Function false
      a.runOnUiThread { try { a.startLockTask() } catch (_: Throwable) {} }
      true
    }

    Function("unpin") {
      val a = appContext.currentActivity ?: return@Function false
      a.runOnUiThread { try { a.stopLockTask() } catch (_: Throwable) {} }
      true
    }

    Function("isPinned") {
      val am = ctx.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
      am.lockTaskModeState != ActivityManager.LOCK_TASK_MODE_NONE
    }

    /** Compte à rebours jusqu'à endMs (horloge murale), titre et texte libres. */
    Function("chrono") { endMs: Double, title: String, body: String ->
      val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      if (nm.getNotificationChannel(CHANNEL) == null) {
        val ch = NotificationChannel(CHANNEL, "Chrono de repos", NotificationManager.IMPORTANCE_LOW)
        ch.description = "Le temps de repos restant, visible hors de l'app."
        ch.setSound(null, null); ch.enableVibration(false); ch.setShowBadge(false)
        ch.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        nm.createNotificationChannel(ch)
      }
      val launch = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)
      val pi = launch?.let { PendingIntent.getActivity(ctx, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT) }
      val b = Notification.Builder(ctx, CHANNEL)
      b.setSmallIcon(R.drawable.ic_holmos_session)
        .setContentTitle(title)
        .setContentText(body)
        .setWhen(endMs.toLong())
        .setShowWhen(true)
        .setUsesChronometer(true)
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setCategory(Notification.CATEGORY_STOPWATCH)
        .setVisibility(Notification.VISIBILITY_PUBLIC)
      b.setChronometerCountDown(true)
      b.setTimeoutAfter((endMs.toLong() - System.currentTimeMillis()).coerceAtLeast(1000L) + 1500L)
      if (pi != null) b.setContentIntent(pi)
      try { nm.notify(NOTIF_ID, b.build()) } catch (_: SecurityException) {}
      true
    }

    Function("clearChrono") {
      (ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(NOTIF_ID)
      true
    }
  }
}
