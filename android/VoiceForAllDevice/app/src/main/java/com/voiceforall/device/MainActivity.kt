package com.voiceforall.device

import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.view.LayoutInflater
import android.view.View
import android.view.animation.Animation
import android.view.animation.ScaleAnimation
import android.widget.Button
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import com.voiceforall.device.device.AppController
import com.voiceforall.device.device.FlashlightController
import com.voiceforall.device.network.LiveCommandHub
import com.voiceforall.device.utils.NetworkUtils
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

/**
 * Stark HUD Main Activity for VoiceForAllDevice.
 *
 * Provides a futuristic holographic command center with:
 * - Real-time Arc Reactor status & hardware telemetry (Battery, Wi-Fi, Latency)
 * - 1-Click IP copying & endpoint matrix
 * - Tactical device controls (Flashlight toggle, App Launchers, Server Loopback Ping)
 * - Live real-time incoming command stream feed
 */
class MainActivity : AppCompatActivity() {

    companion object {
        private const val TAG = "VoiceForAll"
        private const val SERVER_PORT = 8080
    }

    private var detectedIp: String? = null
    private var networkCallback: ConnectivityManager.NetworkCallback? = null
    private var batteryReceiver: BroadcastReceiver? = null

    // Controllers
    private lateinit var flashlightController: FlashlightController
    private lateinit var appController: AppController
    private var isFlashlightOn = false

    // UI Elements
    private lateinit var tvServerStatus: TextView
    private lateinit var tvDeviceName: TextView
    private lateinit var tvBatteryStatus: TextView
    private lateinit var tvNetworkType: TextView
    private lateinit var tvDeviceIp: TextView
    private lateinit var tvServerPort: TextView
    private lateinit var tvServerUrl: TextView
    private lateinit var btnCopyIp: Button
    private lateinit var btnToggleFlashlight: Button
    private lateinit var btnTestServer: Button
    private lateinit var ivArcReactor: ImageView
    private lateinit var reactorGlowRing: View

    // Quick App Launchers
    private lateinit var btnLaunchYoutube: Button
    private lateinit var btnLaunchWhatsapp: Button
    private lateinit var btnLaunchChrome: Button
    private lateinit var btnLaunchSettings: Button

    // Command Log Stream Container
    private lateinit var llCommandLogsContainer: LinearLayout
    private lateinit var tvEmptyLogs: TextView
    private lateinit var btnClearLogs: Button

    private val commandHubListener: (LiveCommandHub.CommandLogEntry) -> Unit = { entry ->
        runOnUiThread {
            addCommandLogRow(entry)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        flashlightController = FlashlightController(this)
        appController = AppController(this)

        initViews()
        setupListeners()
        startReactorPulseAnimation()
        startDeviceServer()
        registerBatteryReceiver()
        checkAndRequestPermissions()
    }

    private fun checkAndRequestPermissions() {
        val permissionsToRequest = mutableListOf<String>()

        if (ContextCompat.checkSelfPermission(this, android.Manifest.permission.CALL_PHONE) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            permissionsToRequest.add(android.Manifest.permission.CALL_PHONE)
        }
        if (ContextCompat.checkSelfPermission(this, android.Manifest.permission.READ_CONTACTS) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            permissionsToRequest.add(android.Manifest.permission.READ_CONTACTS)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                permissionsToRequest.add(android.Manifest.permission.POST_NOTIFICATIONS)
            }
        }

        if (permissionsToRequest.isNotEmpty()) {
            androidx.core.app.ActivityCompat.requestPermissions(
                this,
                permissionsToRequest.toTypedArray(),
                101
            )
        }
    }

    override fun onStart() {
        super.onStart()
        registerNetworkCallback()
        LiveCommandHub.subscribe(commandHubListener)
        renderExistingLogs()
    }

    override fun onResume() {
        super.onResume()
        refreshNetworkState(showToast = false)
    }

    override fun onStop() {
        super.onStop()
        unregisterNetworkCallback()
        LiveCommandHub.unsubscribe(commandHubListener)
    }

    override fun onDestroy() {
        super.onDestroy()
        batteryReceiver?.let {
            try {
                unregisterReceiver(it)
            } catch (e: Exception) {}
        }
        Log.i(TAG, "[VoiceForAll] MainActivity onDestroy: Service remains active in background.")
    }

    private fun initViews() {
        tvServerStatus = findViewById(R.id.tvServerStatus)
        tvDeviceName = findViewById(R.id.tvDeviceName)
        tvBatteryStatus = findViewById(R.id.tvBatteryStatus)
        tvNetworkType = findViewById(R.id.tvNetworkType)
        tvDeviceIp = findViewById(R.id.tvDeviceIp)
        tvServerPort = findViewById(R.id.tvServerPort)
        tvServerUrl = findViewById(R.id.tvServerUrl)
        btnCopyIp = findViewById(R.id.btnCopyIp)
        btnToggleFlashlight = findViewById(R.id.btnToggleFlashlight)
        btnTestServer = findViewById(R.id.btnTestServer)
        ivArcReactor = findViewById(R.id.ivArcReactor)
        reactorGlowRing = findViewById(R.id.reactorGlowRing)

        btnLaunchYoutube = findViewById(R.id.btnLaunchYoutube)
        btnLaunchWhatsapp = findViewById(R.id.btnLaunchWhatsapp)
        btnLaunchChrome = findViewById(R.id.btnLaunchChrome)
        btnLaunchSettings = findViewById(R.id.btnLaunchSettings)

        llCommandLogsContainer = findViewById(R.id.llCommandLogsContainer)
        tvEmptyLogs = findViewById(R.id.tvEmptyLogs)
        btnClearLogs = findViewById(R.id.btnClearLogs)

        val modelName = when {
            Build.MODEL.contains("22041216", ignoreCase = true) -> "Redmi K50i"
            Build.MODEL.contains("Redmi", ignoreCase = true) -> "Redmi K50i"
            Build.MODEL.contains("K50", ignoreCase = true) -> "Redmi K50i"
            else -> Build.MODEL ?: "Redmi K50i"
        }
        tvDeviceName.text = modelName
        tvServerPort.text = SERVER_PORT.toString()
    }

    private fun setupListeners() {
        // Copy IP to Clipboard
        btnCopyIp.setOnClickListener {
            detectedIp?.let { ip ->
                val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                val clip = ClipData.newPlainText("VORA Device IP", ip)
                clipboard.setPrimaryClip(clip)
                Toast.makeText(this, "📋 IP Copied: $ip", Toast.LENGTH_SHORT).show()
            } ?: Toast.makeText(this, "IP not detected yet", Toast.LENGTH_SHORT).show()
        }

        // Tactical Flashlight Toggle
        btnToggleFlashlight.setOnClickListener {
            if (!flashlightController.isAvailable()) {
                Toast.makeText(this, "Flashlight unavailable on this device", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }

            isFlashlightOn = !isFlashlightOn
            val success = if (isFlashlightOn) flashlightController.turnOn() else flashlightController.turnOff()
            if (success) {
                btnToggleFlashlight.text = if (isFlashlightOn) "⚡ FLASHLIGHT: ON" else "⚡ FLASHLIGHT: OFF"
                btnToggleFlashlight.setTextColor(if (isFlashlightOn) getColor(R.color.accent) else getColor(R.color.text_primary))
                LiveCommandHub.post(
                    method = "MANUAL",
                    endpoint = "/local/flashlight",
                    action = if (isFlashlightOn) "MANUAL FLASHLIGHT ON" else "MANUAL FLASHLIGHT OFF",
                    success = true,
                    detail = "Toggled from UI Deck"
                )
            } else {
                isFlashlightOn = !isFlashlightOn
                Toast.makeText(this, "Failed to toggle flashlight", Toast.LENGTH_SHORT).show()
            }
        }

        // Loopback Test Server Ping
        btnTestServer.setOnClickListener {
            testLocalServerEndpoint()
        }

        // Quick App Launchers
        btnLaunchYoutube.setOnClickListener {
            appController.openApp("youtube")
        }
        btnLaunchWhatsapp.setOnClickListener {
            appController.openApp("whatsapp")
        }
        btnLaunchChrome.setOnClickListener {
            appController.openApp("chrome")
        }
        btnLaunchSettings.setOnClickListener {
            appController.openApp("settings")
        }

        // Clear Logs
        btnClearLogs.setOnClickListener {
            LiveCommandHub.clear()
            renderExistingLogs()
            Toast.makeText(this, "Command stream cleared", Toast.LENGTH_SHORT).show()
        }
    }

    private fun startReactorPulseAnimation() {
        val pulse = ScaleAnimation(
            0.92f, 1.08f, 0.92f, 1.08f,
            Animation.RELATIVE_TO_SELF, 0.5f,
            Animation.RELATIVE_TO_SELF, 0.5f
        ).apply {
            duration = 1400
            repeatCount = Animation.INFINITE
            repeatMode = Animation.REVERSE
        }
        reactorGlowRing.startAnimation(pulse)
    }

    private fun registerBatteryReceiver() {
        batteryReceiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context?, intent: Intent?) {
                if (intent?.action == Intent.ACTION_BATTERY_CHANGED) {
                    val level = intent.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
                    val scale = intent.getIntExtra(BatteryManager.EXTRA_SCALE, -1)
                    val status = intent.getIntExtra(BatteryManager.EXTRA_STATUS, -1)
                    val isCharging = status == BatteryManager.BATTERY_STATUS_CHARGING || status == BatteryManager.BATTERY_STATUS_FULL

                    val batteryPct = if (level != -1 && scale != -1) (level * 100 / scale.toFloat()).toInt() else 0
                    tvBatteryStatus.text = "$batteryPct%${if (isCharging) " (⚡)" else ""}"
                }
            }
        }
        registerReceiver(batteryReceiver, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
    }

    private fun registerNetworkCallback() {
        if (networkCallback != null) return

        try {
            val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return
            val callback = object : ConnectivityManager.NetworkCallback() {
                override fun onAvailable(network: Network) {
                    refreshNetworkState(showToast = false)
                }

                override fun onLost(network: Network) {
                    refreshNetworkState(showToast = false)
                }

                override fun onLinkPropertiesChanged(network: Network, linkProperties: android.net.LinkProperties) {
                    refreshNetworkState(showToast = false)
                }
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                cm.registerDefaultNetworkCallback(callback)
            } else {
                val builder = NetworkRequest.Builder().addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                cm.registerNetworkCallback(builder.build(), callback)
            }
            networkCallback = callback
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] Failed to register NetworkCallback: ${e.message}")
        }
    }

    private fun unregisterNetworkCallback() {
        networkCallback?.let { callback ->
            try {
                val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
                cm?.unregisterNetworkCallback(callback)
            } catch (e: Exception) {}
            networkCallback = null
        }
    }

    private fun startDeviceServer() {
        try {
            val serviceIntent = Intent(this, VoiceForAllService::class.java)
            ContextCompat.startForegroundService(this, serviceIntent)
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] Error starting service: ${e.message}")
        }

        thread {
            detectedIp = NetworkUtils.getLocalIPv4Address(this@MainActivity)

            var retries = 15
            while (!VoiceForAllService.isServerRunning && retries > 0) {
                Thread.sleep(100)
                retries--
            }

            val isStarted = VoiceForAllService.isServerRunning

            runOnUiThread {
                if (isStarted) {
                    tvServerStatus.text = "● SERVER ONLINE"
                    tvServerStatus.setTextColor(getColor(R.color.status_online))
                    tvServerStatus.setBackgroundResource(R.drawable.bg_status_pill_online)
                    updateNetworkUi()
                } else {
                    tvServerStatus.text = "● SERVER OFFLINE"
                    tvServerStatus.setTextColor(getColor(R.color.status_offline))
                    tvServerStatus.setBackgroundResource(R.drawable.bg_status_pill_offline)
                    tvServerUrl.text = "Server offline on port $SERVER_PORT"
                }
            }
        }
    }

    private fun updateNetworkUi() {
        if (detectedIp != null) {
            tvDeviceIp.text = detectedIp
            tvServerUrl.text = "http://$detectedIp:$SERVER_PORT/api/status"
            tvNetworkType.text = "Wi-Fi (Online)"
        } else {
            tvDeviceIp.text = "No connection"
            tvServerUrl.text = "Connect Wi-Fi / Hotspot"
            tvNetworkType.text = "Offline"
        }

        if (VoiceForAllService.isServerRunning) {
            tvServerStatus.text = "● SERVER ONLINE"
            tvServerStatus.setTextColor(getColor(R.color.status_online))
            tvServerStatus.setBackgroundResource(R.drawable.bg_status_pill_online)
        } else {
            tvServerStatus.text = "● SERVER OFFLINE"
            tvServerStatus.setTextColor(getColor(R.color.status_offline))
            tvServerStatus.setBackgroundResource(R.drawable.bg_status_pill_offline)
        }
    }

    private fun refreshNetworkState(showToast: Boolean = false) {
        thread {
            detectedIp = NetworkUtils.getLocalIPv4Address(this@MainActivity)
            runOnUiThread {
                updateNetworkUi()
                if (showToast) {
                    Toast.makeText(this, "Network refreshed: ${detectedIp ?: "Offline"}", Toast.LENGTH_SHORT).show()
                }
            }
        }
    }

    private fun testLocalServerEndpoint() {
        btnTestServer.isEnabled = false
        btnTestServer.text = "PINGING..."

        thread {
            var responseText = ""
            var statusCode = -1
            val startTime = System.currentTimeMillis()

            try {
                val url = URL("http://127.0.0.1:$SERVER_PORT/api/status")
                val connection = url.openConnection() as HttpURLConnection
                connection.requestMethod = "GET"
                connection.connectTimeout = 3000
                connection.readTimeout = 3000

                statusCode = connection.responseCode
                val reader = BufferedReader(InputStreamReader(connection.inputStream))
                responseText = reader.readText()
                reader.close()
                connection.disconnect()
            } catch (e: Exception) {
                responseText = "Error: ${e.message}"
            }

            val elapsedMs = System.currentTimeMillis() - startTime

            runOnUiThread {
                btnTestServer.isEnabled = true
                btnTestServer.text = "🔄 PING SERVER"
                if (statusCode == 200) {
                    Toast.makeText(this, "✅ 200 OK (${elapsedMs}ms latency)", Toast.LENGTH_LONG).show()
                } else {
                    Toast.makeText(this, "❌ Failed ($statusCode): $responseText", Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    private fun renderExistingLogs() {
        llCommandLogsContainer.removeAllViews()
        val logs = LiveCommandHub.getLogs()
        if (logs.isEmpty()) {
            llCommandLogsContainer.addView(tvEmptyLogs)
        } else {
            logs.take(15).forEach { entry ->
                createAndAppendLogRow(entry)
            }
        }
    }

    private fun addCommandLogRow(entry: LiveCommandHub.CommandLogEntry) {
        if (llCommandLogsContainer.indexOfChild(tvEmptyLogs) != -1) {
            llCommandLogsContainer.removeView(tvEmptyLogs)
        }
        val row = inflateLogRow(entry)
        llCommandLogsContainer.addView(row, 0)
        if (llCommandLogsContainer.childCount > 15) {
            llCommandLogsContainer.removeViewAt(llCommandLogsContainer.childCount - 1)
        }
    }

    private fun createAndAppendLogRow(entry: LiveCommandHub.CommandLogEntry) {
        val row = inflateLogRow(entry)
        llCommandLogsContainer.addView(row)
    }

    private fun inflateLogRow(entry: LiveCommandHub.CommandLogEntry): View {
        val inflater = LayoutInflater.from(this)
        val view = inflater.inflate(R.layout.item_command_log, llCommandLogsContainer, false)

        val tvMethod = view.findViewById<TextView>(R.id.tvLogMethod)
        val tvAction = view.findViewById<TextView>(R.id.tvLogAction)
        val tvTime = view.findViewById<TextView>(R.id.tvLogTime)
        val tvDetail = view.findViewById<TextView>(R.id.tvLogDetail)

        tvMethod.text = entry.method
        if (entry.success) {
            tvMethod.setBackgroundResource(R.drawable.bg_status_pill_online)
            tvMethod.setTextColor(getColor(R.color.status_online))
        } else {
            tvMethod.setBackgroundResource(R.drawable.bg_status_pill_offline)
            tvMethod.setTextColor(getColor(R.color.status_offline))
        }

        tvAction.text = entry.action
        tvTime.text = entry.timestamp
        tvDetail.text = "${entry.endpoint} ${if (entry.detail.isNotEmpty()) "• ${entry.detail}" else ""}"

        return view
    }
}
