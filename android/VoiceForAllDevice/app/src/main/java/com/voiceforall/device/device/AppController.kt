package com.voiceforall.device.device

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.provider.MediaStore
import android.util.Log

/**
 * Controller for resolving and launching Android applications.
 * Maps friendly names and aliases to package names and handles camera intents.
 */
class AppController(private val context: Context) {

    private val TAG = "VoiceForAll"

    /**
     * Map of supported application aliases to their canonical app keys.
     */
    private val appAliases = mapOf(
        "spotify" to "spotify",
        "youtube" to "youtube",
        "yt" to "youtube",
        "chrome" to "chrome",
        "google chrome" to "chrome",
        "whatsapp" to "whatsapp",
        "whats app" to "whatsapp",
        "maps" to "maps",
        "google maps" to "maps",
        "settings" to "settings",
        "camera" to "camera"
    )

    /**
     * Map of canonical app keys to their Android package names.
     */
    private val packageRegistry = mapOf(
        "spotify" to "com.spotify.music",
        "youtube" to "com.google.android.youtube",
        "chrome" to "com.android.chrome",
        "whatsapp" to "com.whatsapp",
        "maps" to "com.google.android.apps.maps",
        "settings" to "com.android.settings"
    )

    /**
     * Result of an app launch attempt.
     */
    data class AppLaunchResult(
        val success: Boolean,
        val status: String? = null,
        val packageName: String? = null,
        val error: String? = null
    )

    /**
     * Resolves the requested app name and launches it if supported and installed.
     *
     * @param appName The friendly name or alias of the application (e.g., "yt", "google maps").
     * @return AppLaunchResult containing success status and error details if any.
     */
    fun openApp(appName: String): AppLaunchResult {
        // 1. Normalization: lowercase and trim whitespace
        val normalizedInput = appName.trim().lowercase()

        if (normalizedInput.isEmpty()) {
            Log.w(TAG, "[VoiceForAll] [AppController] Received empty app name")
            return AppLaunchResult(false, error = "Invalid/empty app name")
        }

        Log.i(TAG, "[VoiceForAll] [AppController] App request: $normalizedInput")

        // 2. Alias resolution: find canonical key
        val canonicalKey = appAliases[normalizedInput]
        if (canonicalKey == null) {
            Log.w(TAG, "[VoiceForAll] [AppController] Unsupported application: $normalizedInput")
            return AppLaunchResult(false, error = "Unsupported application")
        }

        Log.i(TAG, "[VoiceForAll] [AppController] Resolved app: $canonicalKey")

        // 3. Special case handling
        if (canonicalKey == "camera") {
            return launchCamera()
        }

        // 4. Package resolution
        val packageName = packageRegistry[canonicalKey]
        if (packageName == null) {
            Log.e(TAG, "[VoiceForAll] [AppController] Canonical key $canonicalKey found in aliases but missing in package registry")
            return AppLaunchResult(false, error = "Unsupported application")
        }

        Log.i(TAG, "[VoiceForAll] [AppController] Package: $packageName")
        return launchByPackage(packageName, canonicalKey)
    }

    /**
     * Verifies package installation and launches the application.
     */
    private fun launchByPackage(packageName: String, canonicalName: String): AppLaunchResult {
        val pm = context.packageManager

        // 1. Check if the application is installed/visible
        val isInstalled = try {
            pm.getPackageInfo(packageName, 0)
            true
        } catch (e: PackageManager.NameNotFoundException) {
            false
        }

        Log.i(TAG, "[VoiceForAll] [AppController] Application installed ($packageName): $isInstalled")

        if (!isInstalled) {
            Log.w(TAG, "[VoiceForAll] [AppController] Application not installed: $packageName")
            return AppLaunchResult(false, error = "Application is not installed", packageName = packageName)
        }

        // 2. Resolve launch intent
        val intent = pm.getLaunchIntentForPackage(packageName)
        if (intent == null) {
            Log.w(TAG, "[VoiceForAll] [AppController] Could not resolve launch intent for $packageName")
            return AppLaunchResult(false, error = "Application cannot be launched", packageName = packageName)
        }

        // 3. Launch the activity safely
        return try {
            // CRITICAL: Must use FLAG_ACTIVITY_NEW_TASK when launching from a non-Activity context
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
            Log.i(TAG, "[VoiceForAll] [AppController] Application launched successfully: $packageName")
            AppLaunchResult(true, status = "launched", packageName = packageName)
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] [AppController] Unexpected error launching $packageName: ${e.message}")
            AppLaunchResult(false, error = "Failed to launch application", packageName = packageName)
        }
    }

    /**
     * Launches the system camera application using a generic intent.
     */
    private fun launchCamera(): AppLaunchResult {
        return try {
            val intent = Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA)
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
            Log.i(TAG, "[VoiceForAll] [AppController] Application launched successfully: camera")
            AppLaunchResult(true, status = "launched")
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] [AppController] Failed to launch Camera: ${e.message}")
            AppLaunchResult(false, error = "Failed to launch application")
        }
    }
}
