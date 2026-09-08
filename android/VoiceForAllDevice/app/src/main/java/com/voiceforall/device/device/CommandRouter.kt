package com.voiceforall.device.device

import android.util.Log
import org.json.JSONObject

/**
 * Orchestrates command execution by routing structured JSON commands
 * to the appropriate device controllers.
 */
class CommandRouter(
    private val appController: AppController,
    private val flashlightController: FlashlightController,
    private val searchController: SearchController,
    private val callController: CallController
) {

    private val TAG = "VoiceForAll"

    /**
     * Executes a command based on the provided JSON object.
     * Returns a structured JSON object containing the result of the execution.
     */
    fun execute(commandJson: JSONObject): JSONObject {
        // 1. Validate 'action' field
        if (!commandJson.has("action") || commandJson.optString("action").trim().isEmpty()) {
            Log.w(TAG, "VoiceForAll: Received command missing 'action' field")
            return JSONObject().apply {
                put("success", false)
                put("message", "Missing action")
            }
        }

        val rawAction = commandJson.getString("action")
        val action = rawAction.trim().lowercase()

        Log.i(TAG, "VoiceForAll: Received command: $action")

        // 2. Route to appropriate controller
        return when (action) {
            "flashlight_on" -> handleFlashlight(true)
            "flashlight_off" -> handleFlashlight(false)
            "spotify_play" -> handleSearchCommand(action, commandJson) { searchController.playSpotify(it) }
            "google_search" -> handleSearchCommand(action, commandJson) { searchController.searchGoogle(it) }
            "youtube_play" -> handleSearchCommand(action, commandJson) { searchController.playYouTube(it) }
            "open_app" -> handleOpenApp(commandJson)
            "call_contact" -> handleCallContact(commandJson)
            else -> {
                Log.w(TAG, "VoiceForAll: Unknown command: $action")
                JSONObject().apply {
                    put("success", false)
                    put("action", rawAction)
                    put("message", "Unknown command")
                }
            }
        }
    }

    /**
     * Routes search/media actions (spotify_play, google_search, youtube_play).
     */
    private fun handleSearchCommand(
        action: String,
        commandJson: JSONObject,
        executor: (String) -> SearchController.SearchResult
    ): JSONObject {
        if (!commandJson.has("query") || commandJson.optString("query").trim().isEmpty()) {
            Log.w(TAG, "VoiceForAll: Command '$action' missing 'query' field")
            return JSONObject().apply {
                put("success", false)
                put("action", action)
                put("message", "Missing query field")
            }
        }

        val query = commandJson.getString("query").trim()
        Log.i(TAG, "VoiceForAll: Query: $query")
        Log.i(TAG, "VoiceForAll: Executing $action command")

        val result = executor(query)

        return JSONObject().apply {
            put("success", result.success)
            put("action", action)
            put("query", query)
            put("message", result.message)
        }
    }

    /**
     * Routes flashlight actions to FlashlightController.
     */
    private fun handleFlashlight(turnOn: Boolean): JSONObject {
        val action = if (turnOn) "flashlight_on" else "flashlight_off"
        val statusText = if (turnOn) "turned on" else "turned off"

        Log.i(TAG, "VoiceForAll: Executing $action command")

        if (!flashlightController.isAvailable()) {
            Log.w(TAG, "VoiceForAll: Flashlight hardware unavailable")
            return JSONObject().apply {
                put("success", false)
                put("action", action)
                put("message", "Flashlight hardware not available on this device")
            }
        }

        val result = if (turnOn) flashlightController.turnOn() else flashlightController.turnOff()

        return JSONObject().apply {
            put("success", result)
            put("action", action)
            if (result) {
                put("message", "Flashlight $statusText")
                Log.i(TAG, "VoiceForAll: Command completed successfully ($action)")
            } else {
                put("message", "Failed to toggle flashlight state")
                Log.w(TAG, "VoiceForAll: Command failed to toggle flashlight state")
            }
        }
    }

    /**
     * Routes the 'open_app' action to AppController.
     */
    private fun handleOpenApp(commandJson: JSONObject): JSONObject {
        if (!commandJson.has("app")) {
            Log.w(TAG, "VoiceForAll: open_app missing 'app' field")
            return JSONObject().apply {
                put("success", false)
                put("action", "open_app")
                put("message", "Missing app field")
            }
        }

        val appName = commandJson.getString("app")
        Log.i(TAG, "VoiceForAll: Executing open_app for '$appName'")
        val result = appController.openApp(appName)

        return JSONObject().apply {
            put("success", result.success)
            put("action", "open_app")
            put("app", appName)
            if (result.success) {
                put("status", result.status ?: "launched")
                put("message", "Opening $appName")
                if (result.packageName != null) {
                    put("package", result.packageName)
                }
                Log.i(TAG, "VoiceForAll: Command completed successfully (open_app: $appName)")
            } else {
                put("message", result.error ?: "Failed to launch application")
                if (result.packageName != null) {
                    put("package", result.packageName)
                }
                Log.w(TAG, "VoiceForAll: Command failed to launch app '$appName'")
            }
        }
    }

    /**
     * Routes the 'call_contact' action to CallController.
     */
    private fun handleCallContact(commandJson: JSONObject): JSONObject {
        val contact = when {
            commandJson.has("contact") -> commandJson.optString("contact").trim()
            commandJson.has("query") -> commandJson.optString("query").trim()
            else -> ""
        }

        if (contact.isEmpty()) {
            Log.w(TAG, "VoiceForAll: call_contact missing 'contact' field")
            return JSONObject().apply {
                put("success", false)
                put("action", "call_contact")
                put("message", "Missing contact field")
            }
        }

        Log.i(TAG, "VoiceForAll: Executing call_contact for '$contact'")
        val result = callController.callContact(contact)

        return JSONObject().apply {
            put("success", result.success)
            put("action", "call_contact")
            put("contact", contact)
            if (result.phoneNumber != null) {
                put("phone_number", result.phoneNumber)
            }
            put("message", result.message)
        }
    }
}
