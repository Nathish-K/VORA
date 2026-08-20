package com.voiceforall.device

import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.widget.Button
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import com.voiceforall.device.utils.NetworkUtils
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

/**
 * Main Activity for VoiceForAllDevice.
 *
 * Displays device identity, discovered local IP address, embedded NanoHTTPD
 * server status on port 8080 (managed by VoiceForAllService), and provides manual server verification.
 */
class MainActivity : AppCompatActivity() {

    companion object {
        private const val TAG = "VoiceForAll"
        private const val SERVER_PORT = 8080
    }

    private var detectedIp: String? = null
    private var networkCallback: ConnectivityManager.NetworkCallback? = null

    // UI elements
    private lateinit var tvDeviceName: TextView
    private lateinit var tvDeviceIp: TextView
    private lateinit var tvServerPort: TextView
    private lateinit var tvServerStatus: TextView
    private lateinit var tvServerUrl: TextView
    private lateinit var btnTestServer: Button
    private lateinit var btnRefreshNetwork: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        initViews()
        setupListeners()
        startDeviceServer()
    }

    override fun onStart() {
        super.onStart()
        registerNetworkCallback()
    }

    override fun onResume() {
        super.onResume()
        refreshNetworkState(showToast = false)
    }

    override fun onStop() {
        super.onStop()
        unregisterNetworkCallback()
    }

    private fun initViews() {
        tvDeviceName = findViewById(R.id.tvDeviceName)
        tvDeviceIp = findViewById(R.id.tvDeviceIp)
        tvServerPort = findViewById(R.id.tvServerPort)
        tvServerStatus = findViewById(R.id.tvServerStatus)
        tvServerUrl = findViewById(R.id.tvServerUrl)
        btnTestServer = findViewById(R.id.btnTestServer)
        btnRefreshNetwork = findViewById(R.id.btnRefreshNetwork)

        val modelName = if (Build.MODEL.contains("Redmi", ignoreCase = true) || Build.MODEL.contains("K50", ignoreCase = true)) {
            "Redmi K50i"
        } else {
            Build.MODEL ?: "Redmi K50i"
        }
        tvDeviceName.text = modelName
        tvServerPort.text = SERVER_PORT.toString()
    }

    private fun setupListeners() {
        btnTestServer.setOnClickListener {
            testLocalServerEndpoint()
        }

        btnRefreshNetwork.setOnClickListener {
            refreshNetworkState(showToast = true)
        }
    }

    private fun registerNetworkCallback() {
        if (networkCallback != null) return

        try {
            val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return
            val callback = object : ConnectivityManager.NetworkCallback() {
                override fun onAvailable(network: Network) {
                    Log.i(TAG, "[VoiceForAll] NetworkCallback: Network available")
                    refreshNetworkState(showToast = false)
                }

                override fun onLost(network: Network) {
                    Log.i(TAG, "[VoiceForAll] NetworkCallback: Network lost")
                    refreshNetworkState(showToast = false)
                }

                override fun onLinkPropertiesChanged(network: Network, linkProperties: android.net.LinkProperties) {
                    Log.i(TAG, "[VoiceForAll] NetworkCallback: Link properties changed")
                    refreshNetworkState(showToast = false)
                }
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                cm.registerDefaultNetworkCallback(callback)
            } else {
                val builder = NetworkRequest.Builder()
                    .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                cm.registerNetworkCallback(builder.build(), callback)
            }
            networkCallback = callback
            Log.i(TAG, "[VoiceForAll] NetworkCallback registered")
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] Failed to register NetworkCallback: ${e.message}")
        }
    }

    private fun unregisterNetworkCallback() {
        networkCallback?.let { callback ->
            try {
                val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
                cm?.unregisterNetworkCallback(callback)
                Log.i(TAG, "[VoiceForAll] NetworkCallback unregistered")
            } catch (e: Exception) {
                Log.e(TAG, "[VoiceForAll] Failed to unregister NetworkCallback: ${e.message}")
            }
            networkCallback = null
        }
    }

    /**
     * Starts the VoiceForAll Foreground Service which owns and manages the embedded NanoHTTPD server.
     */
    private fun startDeviceServer() {
        Log.i(TAG, "[VoiceForAll] Requesting Foreground Service start...")

        try {
            val serviceIntent = Intent(this, VoiceForAllService::class.java)
            ContextCompat.startForegroundService(this, serviceIntent)
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] Error starting service: ${e.message}")
        }

        thread {
            detectedIp = NetworkUtils.getLocalIPv4Address(this@MainActivity)

            // Wait briefly for server startup state if starting fresh
            var retries = 15
            while (!VoiceForAllService.isServerRunning && retries > 0) {
                Thread.sleep(100)
                retries--
            }

            val isStarted = VoiceForAllService.isServerRunning

            runOnUiThread {
                if (isStarted) {
                    tvServerStatus.text = "🟢 SERVER ONLINE"
                    tvServerStatus.setTextColor(getColor(R.color.status_online))
                    updateNetworkUi()
                    Log.i(TAG, "[VoiceForAll] Server status: ONLINE on port $SERVER_PORT")
                    Log.i(TAG, "[VoiceForAll] Device IP: ${detectedIp ?: "Unknown"}")
                } else {
                    tvServerStatus.text = "🔴 SERVER OFFLINE"
                    tvServerStatus.setTextColor(getColor(R.color.status_offline))
                    tvServerUrl.text = "Server failed to start on port $SERVER_PORT"
                    Toast.makeText(this, "Failed to start server on port $SERVER_PORT", Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    private fun updateNetworkUi() {
        if (detectedIp != null) {
            tvDeviceIp.text = detectedIp
            tvServerUrl.text = "http://$detectedIp:$SERVER_PORT/api/status"
        } else {
            tvDeviceIp.text = "No local network connection"
            tvServerUrl.text = "Connect to Hotspot or Wi-Fi"
        }

        if (VoiceForAllService.isServerRunning) {
            tvServerStatus.text = "🟢 SERVER ONLINE"
            tvServerStatus.setTextColor(getColor(R.color.status_online))
        } else {
            tvServerStatus.text = "🔴 SERVER OFFLINE"
            tvServerStatus.setTextColor(getColor(R.color.status_offline))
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

    /**
     * Performs a local loopback HTTP request to test GET /api/status.
     */
    private fun testLocalServerEndpoint() {
        btnTestServer.isEnabled = false
        Toast.makeText(this, "Testing GET /api/status...", Toast.LENGTH_SHORT).show()

        thread {
            var responseText = ""
            var statusCode = -1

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

            runOnUiThread {
                btnTestServer.isEnabled = true
                if (statusCode == 200) {
                    try {
                        val json = JSONObject(responseText)
                        Toast.makeText(this, "✅ 200 OK: ${json.optString("status")}", Toast.LENGTH_LONG).show()
                    } catch (e: Exception) {
                        Toast.makeText(this, "✅ 200 OK: $responseText", Toast.LENGTH_LONG).show()
                    }
                } else {
                    Toast.makeText(this, "❌ Failed ($statusCode): $responseText", Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        Log.i(TAG, "[VoiceForAll] Activity onDestroy: Foreground service remains active in background.")
    }
}
