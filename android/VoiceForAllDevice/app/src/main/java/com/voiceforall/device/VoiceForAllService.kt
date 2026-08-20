package com.voiceforall.device

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat
import com.voiceforall.device.network.LocalHttpServer

/**
 * Foreground Service for VoiceForAllDevice.
 *
 * Keeps the NanoHTTPD server and device controllers alive in the background
 * even when MainActivity is not visible or destroyed by the OS.
 */
class VoiceForAllService : Service() {

    companion object {
        private const val TAG = "VoiceForAll"
        private const val CHANNEL_ID = "voiceforall_service_channel"
        private const val NOTIFICATION_ID = 1001
        const val SERVER_PORT = 8080

        @Volatile
        var isServerRunning: Boolean = false
            private set

        @Volatile
        var serverInstance: LocalHttpServer? = null
            private set
    }

    private var httpServer: LocalHttpServer? = null

    override fun onCreate() {
        super.onCreate()
        Log.i(TAG, "[VoiceForAll] Foreground service starting")
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Log.i(TAG, "[VoiceForAll] Foreground service onStartCommand")

        val notification = createNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            try {
                startForeground(
                    NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE
                )
            } catch (e: Exception) {
                Log.e(TAG, "[VoiceForAll] Error starting foreground service with type: ${e.message}", e)
                try {
                    startForeground(NOTIFICATION_ID, notification)
                } catch (e2: Exception) {
                    Log.e(TAG, "[VoiceForAll] Fallback startForeground error: ${e2.message}", e2)
                }
            }
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }

        startServerIfNeeded()

        return START_STICKY
    }

    @Synchronized
    private fun startServerIfNeeded() {
        if (httpServer == null || !isServerRunning) {
            Log.i(TAG, "[VoiceForAll] Starting HTTP server...")
            val server = LocalHttpServer(applicationContext, SERVER_PORT)
            val success = server.startServer()
            if (success) {
                httpServer = server
                serverInstance = server
                isServerRunning = true
                Log.i(TAG, "[VoiceForAll] HTTP server started on port $SERVER_PORT")
            } else {
                Log.e(TAG, "[VoiceForAll] Failed to start HTTP server on port $SERVER_PORT")
                isServerRunning = false
            }
        }
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "VoiceForAll Device Controller",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Keeps the VoiceForAll local HTTP device server active in the background"
            }
            val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.createNotificationChannel(channel)
        }
    }

    private fun createNotification(): Notification {
        val notificationIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val pendingIntentFlags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        } else {
            PendingIntent.FLAG_UPDATE_CURRENT
        }
        val pendingIntent = PendingIntent.getActivity(this, 0, notificationIntent, pendingIntentFlags)

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("VoiceForAll Device Controller")
            .setContentText("Local HTTP server running on port $SERVER_PORT")
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build()
    }

    override fun onDestroy() {
        Log.i(TAG, "[VoiceForAll] Foreground service stopping")
        httpServer?.stopServer()
        httpServer = null
        serverInstance = null
        isServerRunning = false
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
