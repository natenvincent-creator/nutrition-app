package expo.modules.holmosmedia

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.media.AudioManager
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.os.SystemClock
import android.provider.Settings
import android.util.Base64
import android.view.KeyEvent
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream

/**
 * Musique pendant la séance : lit le morceau en cours de n'importe quel lecteur (YouTube Music, Spotify, Deezer…)
 * et envoie lecture / pause / suivant / précédent. Sans l'accès aux notifications, les commandes passent
 * quand même par les touches média du système, mais le titre n'est pas lisible.
 */
class HolmosMediaModule : Module() {
  private val ctx: Context get() = appContext.reactContext ?: throw IllegalStateException("Contexte indisponible")
  private var artKey: String? = null
  private var artData: String? = null

  override fun definition() = ModuleDefinition {
    Name("HolmosMedia")

    Function("hasAccess") { hasAccess() }

    Function("openAccessSettings") {
      val i = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      ctx.startActivity(i)
    }

    Function("isMusicActive") {
      (ctx.getSystemService(Context.AUDIO_SERVICE) as AudioManager).isMusicActive
    }

    Function("nowPlaying") {
      val m = controller() ?: return@Function emptyMap<String, Any?>()
      val md = m.metadata
      val st = m.playbackState
      val title = md?.getString(MediaMetadata.METADATA_KEY_TITLE) ?: md?.getString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE)
      val artist = md?.getString(MediaMetadata.METADATA_KEY_ARTIST) ?: md?.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST) ?: md?.getString(MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE)
      val key = "${m.packageName}|$title|$artist"
      if (key != artKey) {
        artKey = key
        artData = (md?.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART) ?: md?.getBitmap(MediaMetadata.METADATA_KEY_ART) ?: md?.getBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON))?.let { encode(it) }
      }
      var pos = st?.position ?: 0L
      if (st != null && st.state == PlaybackState.STATE_PLAYING && st.lastPositionUpdateTime > 0) {
        pos += ((SystemClock.elapsedRealtime() - st.lastPositionUpdateTime) * st.playbackSpeed).toLong()
      }
      mapOf(
        "title" to title,
        "artist" to artist,
        "app" to m.packageName,
        "playing" to (st?.state == PlaybackState.STATE_PLAYING),
        "positionMs" to pos.toDouble(),
        "durationMs" to (md?.getLong(MediaMetadata.METADATA_KEY_DURATION) ?: 0L).toDouble(),
        "artwork" to artData
      ).filterValues { it != null }
    }

    Function("command") { action: String ->
      val m = controller()
      if (m != null) {
        val t = m.transportControls
        when (action) {
          "play" -> t.play()
          "pause" -> t.pause()
          "toggle" -> if (m.playbackState?.state == PlaybackState.STATE_PLAYING) t.pause() else t.play()
          "next" -> t.skipToNext()
          "previous" -> t.skipToPrevious()
        }
      } else {
        val code = when (action) {
          "play" -> KeyEvent.KEYCODE_MEDIA_PLAY
          "pause" -> KeyEvent.KEYCODE_MEDIA_PAUSE
          "next" -> KeyEvent.KEYCODE_MEDIA_NEXT
          "previous" -> KeyEvent.KEYCODE_MEDIA_PREVIOUS
          else -> KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE
        }
        val am = ctx.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        am.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, code))
        am.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_UP, code))
      }
      true
    }
  }

  private fun hasAccess(): Boolean {
    val flat = Settings.Secure.getString(ctx.contentResolver, "enabled_notification_listeners") ?: return false
    return flat.contains(ctx.packageName)
  }

  private fun controller(): MediaController? {
    if (!hasAccess()) return null
    return try {
      val msm = ctx.getSystemService(Context.MEDIA_SESSION_SERVICE) as MediaSessionManager
      val list = msm.getActiveSessions(ComponentName(ctx, HolmosMediaListener::class.java))
      list.firstOrNull { it.playbackState?.state == PlaybackState.STATE_PLAYING } ?: list.firstOrNull()
    } catch (e: SecurityException) {
      null
    }
  }

  private fun encode(b: Bitmap): String {
    val side = 160
    val scaled = Bitmap.createScaledBitmap(b, side, (side * b.height / b.width.coerceAtLeast(1)).coerceAtLeast(1), true)
    val out = ByteArrayOutputStream()
    scaled.compress(Bitmap.CompressFormat.JPEG, 80, out)
    return "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
  }
}
