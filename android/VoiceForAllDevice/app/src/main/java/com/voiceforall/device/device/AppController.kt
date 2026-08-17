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
        // Google Search / Google App
        "google" to "google",
        "google app" to "google",
        "googleapp" to "google",
        "google search" to "google",
        "googlesearch" to "google",

        // Google Chrome Browser
        "chrome" to "chrome",
        "google chrome" to "chrome",
        "googlechrome" to "chrome",
        "browser" to "chrome",

        // Spotify
        "spotify" to "spotify",
        "music" to "spotify",

        // YouTube
        "youtube" to "youtube",
        "you tube" to "youtube",
        "yt" to "youtube",

        // WhatsApp
        "whatsapp" to "whatsapp",
        "whats app" to "whatsapp",

        // Google Maps
        "maps" to "maps",
        "map" to "maps",
        "google maps" to "maps",
        "google map" to "maps",
        "googlemap" to "maps",
        "googlemaps" to "maps",
        "gmap" to "maps",
        "gmaps" to "maps",

        // Settings & Camera
        "settings" to "settings",
        "setting" to "settings",
        "camera" to "camera"
    )

    /**
     * Map of canonical app keys to their primary Android package names.
     */
    private val packageRegistry = mapOf(
        "google" to "com.google.android.googlequicksearchbox",
        "chrome" to "com.android.chrome",
        "spotify" to "com.spotify.music",
        "youtube" to "com.google.android.youtube",
        "whatsapp" to "com.whatsapp",
        "maps" to "com.google.android.apps.maps",
        "settings" to "com.android.settings"
    )

    /**
     * Fallback package list in case the primary package is not installed.
     */
    private val packageFallbacks = mapOf(
        "google" to listOf("com.google.android.googlequicksearchbox", "com.android.chrome"),
        "maps" to listOf("com.google.android.apps.maps", "com.google.android.apps.mapslite"),
        "chrome" to listOf("com.android.chrome", "org.chromium.chrome")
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
     * @param appName The friendly name or alias of the application (e.g., "google", "googlemap", "yt").
     * @return AppLaunchResult containing success status and error details if any.
     */
    fun openApp(appName: String): AppLaunchResult {
        // 1. Normalization: lowercase, trim whitespace, and normalize underscores
        val rawInput = appName.trim().lowercase()
        val normalizedInput = rawInput.replace("_", " ").replace(Regex("\\s+"), " ")

        if (normalizedInput.isEmpty()) {
            Log.w(TAG, "[VoiceForAll] [AppController] Received empty app name")
            return AppLaunchResult(false, error = "Invalid/empty app name")
        }

        Log.i(TAG, "[VoiceForAll] [AppController] App request: '$appName' (normalized: '$normalizedInput')")

        // 2. Alias resolution: find canonical key using normalized or raw input
        val canonicalKey = appAliases[normalizedInput] ?: appAliases[rawInput]
        if (canonicalKey == null) {
            // Dynamic fallback: search all installed launchable apps by label
            val dynamicLauncher = AppLauncher(context)
            val dynamicResult = dynamicLauncher.openApp(appName)
            if (dynamicResult.success) {
                return AppLaunchResult(
                    success = true,
                    status = "launched",
                    packageName = dynamicResult.packageName
                )
            }
            Log.w(TAG, "[VoiceForAll] [AppController] Unsupported application: $normalizedInput")
            return AppLaunchResult(false, error = "Unsupported application")
        }

        Log.i(TAG, "[VoiceForAll] [AppController] Resolved app: $canonicalKey")

        // 3. Special case handling
        if (canonicalKey == "camera") {
            return launchCamera()
        }

        // 4. Package resolution with fallback candidates
        val candidates = packageFallbacks[canonicalKey] ?: listOfNotNull(packageRegistry[canonicalKey])
        if (candidates.isEmpty()) {
            Log.e(TAG, "[VoiceForAll] [AppController] Canonical key $canonicalKey missing package entry")
            return AppLaunchResult(false, error = "Unsupported application")
        }

        val pm = context.applicationContext.packageManager
        for (pkg in candidates) {
            val isInstalled = try {
                pm.getPackageInfo(pkg, 0)
                true
            } catch (e: PackageManager.NameNotFoundException) {
                false
            }
            if (isInstalled && pm.getLaunchIntentForPackage(pkg) != null) {
                Log.i(TAG, "[VoiceForAll] [AppController] Package resolved: $pkg for $canonicalKey")
                return launchByPackage(pkg, canonicalKey)
            }
        }

        // Try primary package if fallbacks failed
        val primaryPackage = packageRegistry[canonicalKey] ?: candidates.first()
        return launchByPackage(primaryPackage, canonicalKey)
    }

    /**
     * Verifies package installation and launches the application.
     */
    private fun launchByPackage(packageName: String, canonicalName: String): AppLaunchResult {
        val appContext = context.applicationContext
        val pm = appContext.packageManager

        Log.i(TAG, "[VoiceForAll] Launching app: $canonicalName")
        Log.i(TAG, "[VoiceForAll] Package: $packageName")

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

        Log.i(TAG, "[VoiceForAll] Launch intent: $intent")
        Log.i(TAG, "[VoiceForAll] Launching activity...")

        // 3. Launch the activity with task-reordering flags
        return try {
            // CRITICAL: Must use FLAG_ACTIVITY_NEW_TASK for application context,
            // FLAG_ACTIVITY_REORDER_TO_FRONT to bring existing instances to top,
            // and FLAG_ACTIVITY_RESET_TASK_IF_NEEDED to restore proper task state.
            intent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
            )
            appContext.startActivity(intent)
            Log.i(TAG, "[VoiceForAll] Activity launch successful")
            AppLaunchResult(true, status = "launched", packageName = packageName)
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] Unexpected error launching $packageName: ${e.message}", e)
            AppLaunchResult(false, error = "Failed to launch application", packageName = packageName)
        }
    }

    /**
     * Launches the system camera application using a generic intent.
     */
    private fun launchCamera(): AppLaunchResult {
        val appContext = context.applicationContext
        return try {
            val intent = Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA)
            intent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
            )
            Log.i(TAG, "[VoiceForAll] Launching app: camera")
            Log.i(TAG, "[VoiceForAll] Launch intent: $intent")
            Log.i(TAG, "[VoiceForAll] Launching activity...")
            appContext.startActivity(intent)
            Log.i(TAG, "[VoiceForAll] Activity launch successful")
            AppLaunchResult(true, status = "launched")
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] Failed to launch Camera: ${e.message}", e)
            AppLaunchResult(false, error = "Failed to launch application")
        }
    }
}
