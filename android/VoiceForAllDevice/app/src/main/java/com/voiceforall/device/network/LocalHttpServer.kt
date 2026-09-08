package com.voiceforall.device.network

import android.content.Context
import android.os.Build
import android.util.Log
import com.voiceforall.device.device.AppController
import com.voiceforall.device.device.CallController
import com.voiceforall.device.device.CommandRouter
import com.voiceforall.device.device.FlashlightController
import com.voiceforall.device.device.SearchController
import fi.iki.elonen.NanoHTTPD
import org.json.JSONObject

/**
 * Embedded HTTP server for Android powered by NanoHTTPD.
 *
 * Listens on 0.0.0.0:8080 to serve device status and control APIs
 * to the Voice for All Python backend and laptop test clients.
 */
class LocalHttpServer(context: Context, port: Int = 8080) : NanoHTTPD("0.0.0.0", port) {

    companion object {
        private const val TAG = "VoiceForAll"
        const val DEFAULT_PORT = 8080
    }

    private val flashlightController = FlashlightController(context)
    private val appController = AppController(context)
    private val searchController = SearchController(context)
    private val callController = CallController(context)
    private val commandRouter = CommandRouter(appController, flashlightController, searchController, callController)

    private val deviceModel = if (Build.MODEL.contains("Redmi", ignoreCase = true) || Build.MODEL.contains("K50", ignoreCase = true)) {
        "Redmi K50i"
    } else {
        Build.MODEL ?: "Redmi K50i"
    }

    /**
     * Handles incoming HTTP requests and routes them to appropriate endpoints.
     */
    override fun serve(session: IHTTPSession): Response {
        val method = session.method
        val uri = session.uri
        val clientIp = session.remoteIpAddress ?: "unknown"

        Log.i(TAG, "[VoiceForAll] [HTTP] $method $uri (Client: $clientIp)")

        // CORS Preflight Handling
        if (method == Method.OPTIONS) {
            return createJsonResponse(Response.Status.OK, "")
        }

        return when {
            // Stage 1 Endpoint: GET /api/status
            method == Method.GET && uri == "/api/status" -> {
                handleStatusRequest()
            }

            // Stage 2 Endpoint: POST /api/flashlight/on
            method == Method.POST && uri == "/api/flashlight/on" -> {
                handleFlashlightRequest(true)
            }

            // Stage 2 Endpoint: POST /api/flashlight/off
            method == Method.POST && uri == "/api/flashlight/off" -> {
                handleFlashlightRequest(false)
            }

            // Stage 3 Endpoint: POST /api/apps/open
            method == Method.POST && uri == "/api/apps/open" -> {
                handleAppOpenRequest(session)
            }

            // Stage 4 Endpoint: POST /api/command (Unified Entry Point)
            method == Method.POST && uri == "/api/command" -> {
                handleCommandRequest(session)
            }

            // Unknown Endpoints: 404 JSON response
            else -> {
                handleNotFound(uri)
            }
        }
    }

    /**
     * Handles POST /api/command requests by routing them to CommandRouter.
     */
    private fun handleCommandRequest(session: IHTTPSession): Response {
        val files = HashMap<String, String>()
        try {
            session.parseBody(files)
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] [HTTP] Error parsing command body: ${e.message}")
            val errorJson = JSONObject().apply {
                put("success", false)
                put("error", "Invalid JSON request")
            }
            return createJsonResponse(Response.Status.BAD_REQUEST, errorJson.toString(4))
        }

        val jsonBody = files["postData"]
        if (jsonBody.isNullOrEmpty()) {
            val errorJson = JSONObject().apply {
                put("success", false)
                put("error", "Empty request body")
            }
            return createJsonResponse(Response.Status.BAD_REQUEST, errorJson.toString(4))
        }

        return try {
            val json = JSONObject(jsonBody)
            val result = commandRouter.execute(json)

            // Inject device information for consistency
            result.put("device", deviceModel)

            val success = result.optBoolean("success", false)
            val httpStatus = if (success) Response.Status.OK else Response.Status.BAD_REQUEST

            LiveCommandHub.post(
                method = "POST",
                endpoint = "/api/command",
                action = json.optString("action", "COMMAND").uppercase(),
                success = success,
                detail = json.optString("app", json.optString("query", ""))
            )

            createJsonResponse(httpStatus, result.toString(4))
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] [HTTP] Command execution error: ${e.message}")
            val errorJson = JSONObject().apply {
                put("success", false)
                put("error", "Invalid JSON request")
            }
            LiveCommandHub.post(
                method = "POST",
                endpoint = "/api/command",
                action = "INVALID_COMMAND",
                success = false,
                detail = e.message ?: "Parsing error"
            )
            createJsonResponse(Response.Status.BAD_REQUEST, errorJson.toString(4))
        }
    }

    /**
     * Handles GET /api/status requests.
     */
    private fun handleStatusRequest(): Response {
        val jsonResponse = JSONObject().apply {
            put("success", true)
            put("project", "Voice for All")
            put("device", deviceModel)
            put("status", "online")
            put("server", "android")
        }

        LiveCommandHub.post(
            method = "GET",
            endpoint = "/api/status",
            action = "HEARTBEAT PING",
            success = true,
            detail = "Status query OK"
        )

        Log.i(TAG, "[VoiceForAll] GET /api/status -> 200 OK")
        return createJsonResponse(Response.Status.OK, jsonResponse.toString(4))
    }

    /**
     * Handles POST /api/flashlight/on and /api/flashlight/off requests.
     */
    private fun handleFlashlightRequest(turnOn: Boolean): Response {
        val action = if (turnOn) "flashlight_on" else "flashlight_off"
        val status = if (turnOn) "on" else "off"

        Log.i(TAG, "[VoiceForAll] [Flashlight] Request to turn $status")

        if (!flashlightController.isAvailable()) {
            val jsonError = JSONObject().apply {
                put("success", false)
                put("device", deviceModel)
                put("action", action)
                put("error", "Flashlight hardware not available on this device")
            }
            Log.w(TAG, "[VoiceForAll] [Flashlight] Hardware unavailable")
            return createJsonResponse(Response.Status.INTERNAL_ERROR, jsonError.toString(4))
        }

        val result = if (turnOn) flashlightController.turnOn() else flashlightController.turnOff()

        val jsonResponse = JSONObject().apply {
            put("success", result)
            put("device", deviceModel)
            put("action", action)
            if (result) {
                put("status", status)
            } else {
                put("error", "Failed to toggle flashlight state")
            }
        }

        val httpStatus = if (result) Response.Status.OK else Response.Status.INTERNAL_ERROR
        LiveCommandHub.post(
            method = "POST",
            endpoint = "/api/flashlight",
            action = if (turnOn) "FLASHLIGHT ON" else "FLASHLIGHT OFF",
            success = result,
            detail = if (result) "Hardware toggled" else "Toggle failed"
        )
        Log.i(TAG, "[VoiceForAll] [Flashlight] $action result: $result")
        return createJsonResponse(httpStatus, jsonResponse.toString(4))
    }

    /**
     * Handles POST /api/apps/open requests.
     */
    private fun handleAppOpenRequest(session: IHTTPSession): Response {
        val files = HashMap<String, String>()
        try {
            // NanoHTTPD requires parseBody for POST requests to access the input stream
            session.parseBody(files)
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] Error parsing POST body: ${e.message}")
            val errorJson = JSONObject().apply {
                put("success", false)
                put("action", "open_app")
                put("error", "Malformed JSON or empty body")
            }
            return createJsonResponse(Response.Status.BAD_REQUEST, errorJson.toString(4))
        }

        val jsonBody = files["postData"]
        if (jsonBody.isNullOrEmpty()) {
            val errorJson = JSONObject().apply {
                put("success", false)
                put("action", "open_app")
                put("error", "Missing app name")
            }
            return createJsonResponse(Response.Status.BAD_REQUEST, errorJson.toString(4))
        }

        return try {
            val json = JSONObject(jsonBody)
            if (!json.has("app")) {
                val errorJson = JSONObject().apply {
                    put("success", false)
                    put("action", "open_app")
                    put("error", "Missing 'app' field in JSON")
                }
                return createJsonResponse(Response.Status.BAD_REQUEST, errorJson.toString(4))
            }

            val appName = json.getString("app")
            val result = appController.openApp(appName)

            val responseJson = JSONObject().apply {
                put("success", result.success)
                put("device", deviceModel)
                put("action", "open_app")
                put("app", appName)

                if (result.success) {
                    put("status", result.status)
                    if (result.packageName != null) {
                        put("package", result.packageName)
                    }
                } else {
                    put("error", result.error)
                    if (result.packageName != null) {
                        put("package", result.packageName)
                    }
                }
            }

            val httpStatus = when {
                result.success -> Response.Status.OK
                result.error == "Unsupported application" -> Response.Status.BAD_REQUEST
                result.error == "Application is not installed" -> Response.Status.NOT_FOUND
                else -> Response.Status.INTERNAL_ERROR
            }

            LiveCommandHub.post(
                method = "POST",
                endpoint = "/api/apps/open",
                action = "LAUNCH ${appName.uppercase()}",
                success = result.success,
                detail = result.packageName ?: (result.error ?: "")
            )

            Log.i(TAG, "[VoiceForAll] [AppController] Launch result for $appName: ${result.success}")
            createJsonResponse(httpStatus, responseJson.toString(4))

        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] App launcher error: ${e.message}")
            val errorJson = JSONObject().apply {
                put("success", false)
                put("action", "open_app")
                put("error", "Invalid JSON format")
            }
            createJsonResponse(Response.Status.BAD_REQUEST, errorJson.toString(4))
        }
    }

    /**
     * Handles unknown routes with HTTP 404 JSON error.
     */
    private fun handleNotFound(uri: String): Response {
        val jsonError = JSONObject().apply {
            put("success", false)
            put("error", "Unknown endpoint: $uri")
        }

        Log.w(TAG, "[VoiceForAll] 404 Not Found: $uri")
        return createJsonResponse(Response.Status.NOT_FOUND, jsonError.toString(4))
    }

    /**
     * Helper to wrap a JSON payload in a standard NanoHTTPD response with CORS headers.
     */
    private fun createJsonResponse(status: Response.IStatus, jsonString: String): Response {
        val response = newFixedLengthResponse(status, "application/json; charset=utf-8", jsonString)
        response.addHeader("Access-Control-Allow-Origin", "*")
        response.addHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        response.addHeader("Access-Control-Allow-Headers", "Content-Type")
        return response
    }

    /**
     * Starts the HTTP server in a non-blocking background thread pool.
     */
    fun startServer(): Boolean {
        return try {
            start(SOCKET_READ_TIMEOUT, false)
            Log.i(TAG, "[VoiceForAll] Server started on port ${getListeningPort()}")
            true
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] Failed to start server on port ${getListeningPort()}: ${e.message}", e)
            false
        }
    }

    /**
     * Stops the HTTP server cleanly and releases bound sockets.
     */
    fun stopServer() {
        try {
            stop()
            Log.i(TAG, "[VoiceForAll] Server stopped cleanly")
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] Error stopping server: ${e.message}", e)
        }
    }
}
