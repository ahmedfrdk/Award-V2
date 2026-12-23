package io.github.ahmedfrdk.awrad.core.alarm

import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat
import io.github.ahmedfrdk.awrad.R
import io.github.ahmedfrdk.awrad.feature.prayer.FullScreenAlarmActivity

class AdhanPlaybackService : Service() {

    private var mediaPlayer: MediaPlayer? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP_ADHAN -> {
                stopPlaybackAndSelf()
                return START_NOT_STICKY
            }
            ACTION_START_ADHAN -> {
                val title = intent.getStringExtra(EXTRA_TITLE).orEmpty().ifBlank { "الصلاة" }
                val body = intent.getStringExtra(EXTRA_BODY).orEmpty().ifBlank { "حان الآن موعد الصلاة" }
                val isTest = intent.getBooleanExtra(EXTRA_IS_TEST, false)

                NotificationChannels.ensureAll(this)
                val notification = buildAlarmNotification(title, body, isTest)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    startForeground(
                        NOTIFICATION_ID,
                        notification,
                        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                    )
                } else {
                    startForeground(NOTIFICATION_ID, notification)
                }

                if (isInPhoneCall()) {
                    // Respect active phone call: show notification without blasting audio
                    Log.i(TAG, "Active call detected; suppressing Adhan audio.")
                } else {
                    startAdhanAudio()
                }
            }
        }
        return START_NOT_STICKY
    }

    private fun isInPhoneCall(): Boolean {
        val audioManager = getSystemService(Context.AUDIO_SERVICE) as AudioManager
        return audioManager.mode == AudioManager.MODE_IN_CALL ||
            audioManager.mode == AudioManager.MODE_IN_COMMUNICATION ||
            audioManager.mode == AudioManager.MODE_RINGTONE
    }

    private fun startAdhanAudio() {
        releasePlayer()
        try {
            val uri = Uri.parse("android.resource://$packageName/${R.raw.adhan_default}")
            val player = MediaPlayer().apply {
                setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ALARM)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build()
                )
                setDataSource(this@AdhanPlaybackService, uri)
                isLooping = false
                setOnCompletionListener {
                    stopPlaybackAndSelf()
                }
                setOnErrorListener { _, _, _ ->
                    stopPlaybackAndSelf()
                    true
                }
                prepare()
                start()
            }
            mediaPlayer = player
        } catch (e: Exception) {
            Log.e(TAG, "Failed to play Adhan audio", e)
            stopPlaybackAndSelf()
        }
    }

    private fun buildAlarmNotification(
        title: String,
        body: String,
        isTest: Boolean
    ): Notification {
        val fullScreenIntent = Intent(this, FullScreenAlarmActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(FullScreenAlarmActivity.EXTRA_PRAYER_NAME, title)
            putExtra(FullScreenAlarmActivity.EXTRA_IS_TEST, isTest)
        }
        val fullScreenPi = PendingIntent.getActivity(
            this,
            NOTIFICATION_ID,
            fullScreenIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val stopIntent = Intent(this, AdhanPlaybackService::class.java).apply {
            action = ACTION_STOP_ADHAN
        }
        val stopPi = PendingIntent.getService(
            this,
            NOTIFICATION_ID + 1,
            stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val canFullScreen = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            nm.canUseFullScreenIntent()
        } else {
            true
        }

        return NotificationCompat.Builder(this, NotificationChannels.ADHAN_PLAYBACK)
            .setSmallIcon(R.drawable.ic_notification_mosque)
            .setContentTitle(if (isTest) title else "أذان $title")
            .setContentText(body)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setOngoing(true)
            .setAutoCancel(false)
            .setContentIntent(fullScreenPi)
            .apply {
                if (canFullScreen) {
                    setFullScreenIntent(fullScreenPi, true)
                }
            }
            .addAction(0, "إيقاف", stopPi)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .build()
    }

    private fun releasePlayer() {
        try {
            mediaPlayer?.let {
                if (it.isPlaying) it.stop()
                it.reset()
                it.release()
            }
        } catch (_: Exception) {
        } finally {
            mediaPlayer = null
        }
    }

    private fun stopPlaybackAndSelf() {
        releasePlayer()
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onDestroy() {
        releasePlayer()
        super.onDestroy()
    }

    companion object {
        private const val TAG = "AdhanPlaybackService"
        private const val NOTIFICATION_ID = 4100
        const val ACTION_START_ADHAN = "io.github.ahmedfrdk.awrad.ACTION_START_ADHAN"
        const val ACTION_STOP_ADHAN = "io.github.ahmedfrdk.awrad.ACTION_STOP_ADHAN"
        const val EXTRA_TITLE = "extra_title"
        const val EXTRA_BODY = "extra_body"
        const val EXTRA_IS_TEST = "extra_is_test"
    }
}
