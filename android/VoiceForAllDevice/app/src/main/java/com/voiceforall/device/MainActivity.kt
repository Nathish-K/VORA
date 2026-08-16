package com.voiceforall.device

import android.os.Build
import android.os.Bundle
import android.util.Log
import android.widget.Button
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import com.voiceforall.device.network.LocalHttpServer
import com.voiceforall.device.utils.NetworkUtils
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

/**
 * Main Activity for VoiceForAllDevice (Phase 12 Stage 1).
 *
 * Displays device identity, discovered local IP address, embedded NanoHTTPD
 * server status on port 8080, and provides manual server verification.
 */
class MainActivity : AppCompatActivity() {

    companion object {
        private const val TAG = "VoiceForAll"
        private const val SERVER_PORT = 8080
    }

    private var httpServer: LocalHttpServer? = null
    private var detectedIp: String? = null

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
            refreshNetworkState()
        }
    }

    /**
     * Initializes and starts the embedded NanoHTTPD server.
     */
    private fun startDeviceServer() {
        Log.i(TAG, "[VoiceForAll] Server starting...")

        thread {
            detectedIp = NetworkUtils.getLocalIPv4Address()
            httpServer = LocalHttpServer(this@MainActivity, SERVER_PORT)
            val isStarted = httpServer?.startServer() ?: false

            runOnUiThread {
                if (isStarted) {
                    tvServerStatus.text = "🟢 SERVER ONLINE"
                    tvServerStatus.setTextColor(getColor(R.color.status_online))
                    updateNetworkUi()
                    Log.i(TAG, "[VoiceForAll] Server started on port $SERVER_PORT")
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
    }

    private fun refreshNetworkState() {
        thread {
            detectedIp = NetworkUtils.getLocalIPv4Address()
            runOnUiThread {
                updateNetworkUi()
                Toast.makeText(this, "Network refreshed: ${detectedIp ?: "Offline"}", Toast.LENGTH_SHORT).show()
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
        Log.i(TAG, "[VoiceForAll] Activity onDestroy: Stopping server...")
        httpServer?.stopServer()
        httpServer = null
    }
}
