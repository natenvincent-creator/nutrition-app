package expo.modules.holmosmedia

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.drawable.Icon
import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.widget.RemoteViews

/** Ce que montre la notification de séance. endMs = fin du repos (0 : pas de repos en cours). */
data class SessionState(
  val title: String,
  val body: String,
  val startMs: Long,
  val endMs: Long,
  val endTitle: String,
  val endBody: String,
  val canDone: Boolean,
  /** Détails de la carte dessinée ; null si l'app ne les envoie pas : notification simple. */
  val card: SessionCard? = null
)

/** Contenu de la carte : la série à faire, la dernière fois, l'avancement de la séance. */
data class SessionCard(
  val restLabel: String,
  /** « série 3 sur 4 » */
  val set: String,
  /** « 40 kg × 8 » */
  val aim: String,
  val name: String,
  /** « 37,5 kg × 8 », vide la première fois. */
  val last: String,
  val foot: String,
  val eta: String,
  /** Part faite de chaque exercice, de 0 à 1. */
  val progress: List<Float>
)

/**
 * Séance en cours, au premier plan : le chrono reste visible dans les notifications et la fin du repos sonne à la
 * seconde près, même si Holmos n'est plus à l'écran ou si le téléphone est verrouillé. Le minuteur vit dans ce service :
 * il ne dépend ni des alarmes exactes (refusées par défaut depuis Android 14), ni du JavaScript, en pause hors de l'app.
 */
class HolmosSessionService : Service() {
  private val handler = Handler(Looper.getMainLooper())
  private var wake: PowerManager.WakeLock? = null
  private var player: MediaPlayer? = null
  private var focus: AudioFocusRequest? = null
  private var orphan = false
  private val onEnd = Runnable { restEnded() }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    instance = this
    val nm = nm()
    // Importance normale mais muette : l'icône reste en haut de l'écran sans jamais sonner à chaque mise à jour.
    val live = NotificationChannel(CH_LIVE, "Séance et chrono de repos", NotificationManager.IMPORTANCE_DEFAULT)
    live.description = "L'exercice en cours et le temps de repos restant, visibles hors de l'app."
    live.setSound(null, null); live.enableVibration(false); live.setShowBadge(false)
    live.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    nm.createNotificationChannel(live)
    // Le son et la vibration sont joués par le service : le canal ne sert qu'à la bannière.
    val end = NotificationChannel(CH_END, "Repos terminé", NotificationManager.IMPORTANCE_HIGH)
    end.description = "La bannière qui s'affiche quand ton repos est fini."
    end.setSound(null, null); end.enableVibration(false); end.setShowBadge(false)
    end.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    nm.createNotificationChannel(end)
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val action = intent?.action
    if (action != null && action != ACTION_START) { emit(action); return START_NOT_STICKY }
    val s = state
    try {
      if (Build.VERSION.SDK_INT >= 34) startForeground(ID, build(s), ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH) else startForeground(ID, build(s))
    } catch (_: Throwable) { stopSelf(); return START_NOT_STICKY }
    if (s == null) stopAll() else apply(s)
    return START_NOT_STICKY
  }

  /** Nouvel état : redessine la notification et recale la fin du repos. */
  fun apply(s: SessionState) {
    handler.removeCallbacks(onEnd)
    val left = s.endMs - System.currentTimeMillis()
    if (left > 0) {
      // écran éteint, le processeur s'endort et le minuteur avec : on le tient éveillé le temps du repos seulement
      hold(left + 15_000L)
      handler.postDelayed(onEnd, left)
      nm().cancel(ID_END)
    } else if (player == null) release()
    try { nm().notify(ID, build(s)) } catch (_: Throwable) {}
  }

  private fun restEnded() {
    val s = state ?: return
    if (!visible) {
      alarm()
      try { nm().notify(ID_END, buildEnd(s)) } catch (_: Throwable) {}
    }
    val next = s.copy(endMs = 0L)
    state = next
    try { nm().notify(ID, build(next)) } catch (_: Throwable) {}
    emit("end")
    if (orphan) handler.postDelayed({ stopAll() }, 6_000L)
  }

  /**
   * Avec un casque : sur le canal de la musique, qui baisse un instant. Sans casque : sur le canal des réveils,
   * audible même quand le téléphone est en silencieux.
   */
  private fun alarm() {
    val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
    val headset = try { am.getDevices(AudioManager.GET_DEVICES_OUTPUTS).any { it.type in HEADSETS } } catch (_: Throwable) { false }
    val attrs = AudioAttributes.Builder()
      .setUsage(if (headset) AudioAttributes.USAGE_MEDIA else AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()
    try {
      val v = getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
      val alarmUse = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build()
      v.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 450, 200, 450, 200, 700), -1), alarmUse)
    } catch (_: Throwable) {}
    try {
      silence()
      val f = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(attrs).build()
      focus = f
      am.requestAudioFocus(f)
      var plays = 0
      val p = MediaPlayer()
      player = p
      p.setAudioAttributes(attrs)
      resources.openRawResourceFd(R.raw.holmos_rest_end).use { p.setDataSource(it.fileDescriptor, it.startOffset, it.length) }
      p.setOnCompletionListener { plays++; if (plays < 2) it.start() else { silence(); release() } }
      p.setOnErrorListener { _, _, _ -> silence(); release(); true }
      p.prepare()
      p.start()
    } catch (_: Throwable) { silence(); release() }
  }

  /** Coupe la sonnerie (fin de lecture, retour dans l'app ou séance fermée). */
  fun silence() {
    player?.let { try { it.release() } catch (_: Throwable) {} }
    player = null
    focus?.let { (getSystemService(Context.AUDIO_SERVICE) as AudioManager).abandonAudioFocusRequest(it) }
    focus = null
  }

  private fun hold(ms: Long) {
    release()
    try {
      val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
      wake = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "holmos:repos").apply { setReferenceCounted(false); acquire(ms) }
    } catch (_: Throwable) {}
  }
  private fun release() { try { wake?.let { if (it.isHeld) it.release() } } catch (_: Throwable) {}; wake = null }

  private fun nm() = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  private fun open(): PendingIntent? = packageManager.getLaunchIntentForPackage(packageName)?.let {
    PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
  }
  private fun button(label: String, action: String): Notification.Action {
    val pi = PendingIntent.getService(this, action.hashCode(), Intent(this, HolmosSessionService::class.java).setAction(action), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    return Notification.Action.Builder(Icon.createWithResource(this, R.drawable.ic_holmos_session), label, pi).build()
  }

  private fun build(s: SessionState?): Notification {
    val now = System.currentTimeMillis()
    val resting = s != null && s.endMs > now
    val b = Notification.Builder(this, CH_LIVE)
      .setSmallIcon(R.drawable.ic_holmos_session)
      .setColor(0xFF9B7BFF.toInt())
      .setContentTitle(s?.title ?: "Séance en cours")
      .setContentText(s?.body ?: "")
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setShowWhen(true)
      .setUsesChronometer(true)
      .setChronometerCountDown(resting)
      .setWhen(if (resting) s!!.endMs else if (s != null && s.startMs > 0) s.startMs else now)
      .setCategory(if (resting) Notification.CATEGORY_ALARM else Notification.CATEGORY_SERVICE)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
    open()?.let { b.setContentIntent(it) }
    if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE)
    val card = s?.card
    if (card != null) {
      // La carte dessinée exclut l'affichage « Live Updates » d'Android 16, qui n'accepte que le modèle standard.
      b.setStyle(Notification.DecoratedCustomViewStyle())
        .setCustomContentView(cardView(s, card, resting, false))
        .setCustomBigContentView(cardView(s, card, resting, true))
        .setShowWhen(false).setUsesChronometer(false)
    }
    if (resting) {
      // Android 16 : demande l'affichage du compte à rebours en haut de l'écran (« Live Updates »), si le téléphone le permet
      if (card == null) b.addExtras(Bundle().apply { putBoolean("android.requestPromotedOngoing", true) })
      if (!orphan) { b.addAction(button("+30 s", "plus")); b.addAction(button("Passer", "skip")) }
    } else if (s?.canDone == true && !orphan) b.addAction(button("Série faite", "done"))
    return b.build()
  }

  /** Repos : chrono en très grand et série suivante. Sinon : la série à faire et la dernière performance. */
  private fun cardView(s: SessionState, c: SessionCard, resting: Boolean, big: Boolean): RemoteViews {
    val v = RemoteViews(packageName, if (resting) (if (big) R.layout.holmos_rest_big else R.layout.holmos_rest_small) else if (big) R.layout.holmos_set_big else R.layout.holmos_set_small)
    if (resting) {
      v.setChronometer(R.id.holmos_chrono, SystemClock.elapsedRealtime() + (s.endMs - System.currentTimeMillis()), null, true)
      v.setChronometerCountDown(R.id.holmos_chrono, true)
    } else v.setTextViewText(R.id.holmos_aim, c.aim)
    v.setTextViewText(R.id.holmos_name, c.name)
    if (!big) {
      v.setTextViewText(R.id.holmos_side, if (resting) c.aim else c.set.replaceFirstChar { it.uppercase() })
      return v
    }
    v.setTextViewText(R.id.holmos_label, if (resting) c.restLabel else "${c.set.replaceFirstChar { it.uppercase() }}, à toi")
    v.setTextViewText(R.id.holmos_side, if (resting) "Ensuite, ${c.set}" else if (c.last.isEmpty()) "" else "La dernière fois")
    v.setTextViewText(R.id.holmos_side_big, if (resting) c.aim else c.last)
    v.setTextViewText(R.id.holmos_foot, c.foot)
    v.setTextViewText(R.id.holmos_eta, c.eta)
    v.setImageViewBitmap(R.id.holmos_bar, bar(c.progress))
    return v
  }

  /** Une barre par exercice : verte quand il est fini, violette pour la part déjà faite. */
  private fun bar(parts: List<Float>): Bitmap {
    val w = 640; val h = 12; val gap = 8f
    val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val n = parts.size.coerceAtLeast(1)
    val cw = ((w - gap * (n - 1)) / n).coerceAtLeast(2f)
    val canvas = Canvas(bmp); val p = Paint(Paint.ANTI_ALIAS_FLAG); val r = h / 2f
    for (i in 0 until n) {
      val x = i * (cw + gap); val f = parts.getOrElse(i) { 0f }.coerceIn(0f, 1f)
      p.color = 0x33FFFFFF
      canvas.drawRoundRect(x, 0f, x + cw, h.toFloat(), r, r, p)
      if (f > 0f) {
        p.color = if (f >= 1f) 0xFF8FD9B6.toInt() else 0xFFC9B8FF.toInt()
        canvas.drawRoundRect(x, 0f, x + (cw * f).coerceAtLeast(h.toFloat().coerceAtMost(cw)), h.toFloat(), r, r, p)
      }
    }
    return bmp
  }

  private fun buildEnd(s: SessionState): Notification = Notification.Builder(this, CH_END)
    .setSmallIcon(R.drawable.ic_holmos_session)
    .setColor(0xFF9B7BFF.toInt())
    .setContentTitle(s.endTitle)
    .setContentText(s.endBody)
    .setCategory(Notification.CATEGORY_ALARM)
    .setVisibility(Notification.VISIBILITY_PUBLIC)
    .setAutoCancel(true)
    .setTimeoutAfter(60_000L)
    .also { b -> open()?.let { b.setContentIntent(it) } }
    .build()

  fun stopAll() {
    handler.removeCallbacksAndMessages(null)
    silence(); release()
    nm().cancel(ID_END)
    stopForeground(STOP_FOREGROUND_REMOVE)
    stopSelf()
  }

  /** App balayée des applis récentes : on garde un repos en cours jusqu'à sa sonnerie, sinon on s'arrête. */
  override fun onTaskRemoved(rootIntent: Intent?) {
    orphan = true; visible = false
    val s = state
    if (s != null && s.endMs > System.currentTimeMillis()) { try { nm().notify(ID, build(s)) } catch (_: Throwable) {} } else stopAll()
  }

  override fun onDestroy() {
    handler.removeCallbacksAndMessages(null)
    silence(); release()
    if (instance === this) instance = null
    super.onDestroy()
  }

  companion object {
    const val ACTION_START = "start"
    private const val CH_LIVE = "session-live"
    private const val CH_END = "session-rest-end"
    private const val ID = 4712
    private const val ID_END = 4713
    private val HEADSETS = setOf(
      AudioDeviceInfo.TYPE_WIRED_HEADSET, AudioDeviceInfo.TYPE_WIRED_HEADPHONES, AudioDeviceInfo.TYPE_BLUETOOTH_A2DP,
      AudioDeviceInfo.TYPE_USB_HEADSET, AudioDeviceInfo.TYPE_HEARING_AID, 26 /* TYPE_BLE_HEADSET */
    )

    @Volatile var instance: HolmosSessionService? = null
    @Volatile var state: SessionState? = null
    /** Holmos est à l'écran : c'est l'app qui sonne, pas le service. */
    @Volatile var visible = true
    var listener: ((String) -> Unit)? = null
    private fun emit(action: String) { try { listener?.invoke(action) } catch (_: Throwable) {} }

    /** À appeler sur le fil principal. Faux si Android refuse de démarrer le service (app en arrière-plan). */
    fun update(ctx: Context, s: SessionState): Boolean {
      state = s
      instance?.let { it.orphan = false; it.apply(s); return true }
      return try {
        ctx.startForegroundService(Intent(ctx, HolmosSessionService::class.java).setAction(ACTION_START)); true
      } catch (_: Throwable) { false }
    }
    fun stop() { state = null; instance?.stopAll() }
  }
}
