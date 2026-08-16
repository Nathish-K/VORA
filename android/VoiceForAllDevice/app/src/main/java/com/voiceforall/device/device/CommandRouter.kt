package com.voiceforall.device.device

import android.util.Log
import org.json.JSONObject

/**
 * Orchestrates command execution by routing structured JSON commands
 * to the appropriate device controllers.
 */
class CommandRouter(
    private val appController: AppController,
    private val flashlightController: FlashlightController
) {

    private val TAG = "VoiceForAll"

    /**
     * Executes a command based on the provided JSON object.
     * Returns a JSON object containing the result of the execution.
     */
    fun execute(commandJson: JSONObject): JSONObject {
        // 1. Validate and normalize action
        if (!commandJson.has("action")) {
            Log.w(TAG, "[VoiceForAll] [CommandRouter] Missing 'action' field")
            return createErrorResponse(null, "Missing action")
        }

        val rawAction = commandJson.getString("action")
        val action = rawAction.trim().lowercase()

        Log.i(TAG, "[VoiceForAll] [CommandRouter] Routing command: $action")

        // 2. Route to appropriate controller
        return when (action) {
            "open_app" -> handleOpenApp(commandJson)
            "flashlight_on" -> handleFlashlight(true)
            "flashlight_off" -> handleFlashlight(false)
            else -> {
                Log.w(TAG, "[VoiceForAll] [CommandRouter] Unsupported action: $action")
                createErrorResponse(action, "Unsupported action")
            }
        }
    }

    /**
     * Routes the 'open_app' action to AppController.
     */
    private fun handleOpenApp(commandJson: JSONObject): JSONObject {
        if (!commandJson.has("app")) {
            Log.w(TAG, "[VoiceForAll] [CommandRouter] open_app missing 'app' field")
            return createErrorResponse("open_app", "Missing app")
        }

        val appName = commandJson.getString("app")
        val result = appController.openApp(appName)

        return JSONObject().apply {
            put("success", result.success)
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
    }

    /**
     * Routes flashlight actions to FlashlightController.
     */
    private fun handleFlashlight(turnOn: Boolean): JSONObject {
        val action = if (turnOn) "flashlight_on" else "flashlight_off"
        val status = if (turnOn) "on" else "off"

        if (!flashlightController.isAvailable()) {
            Log.w(TAG, "[VoiceForAll] [CommandRouter] Flashlight hardware unavailable")
            return createErrorResponse(action, "Flashlight hardware not available on this device")
        }

        val result = if (turnOn) flashlightController.turnOn() else flashlightController.turnOff()

        return JSONObject().apply {
            put("success", result)
            put("action", action)
            if (result) {
                put("status", status)
            } else {
                put("error", "Failed to toggle flashlight state")
            }
        }
    }

    /**
     * Helper to create standardized error responses.
     */
    private fun createErrorResponse(action: String?, error: String): JSONObject {
        return JSONObject().apply {
            put("success", false)
            if (action != null) {
                put("action", action)
            }
            put("error", error)
        }
    }
}
