package com.voiceforall.device.device

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.util.Log

/**
 * Discovery and launching system for Android applications.
 * Resolves human-readable app names to launchable intents.
 */
class AppLauncher(private val context: Context) {

    private val tag = "VoiceForAll"

    /**
     * Result of an app launch attempt.
     */
    data class LaunchResult(
        val success: Boolean,
        val requestedApp: String,
        val resolvedApp: String? = null,
        val packageName: String? = null,
        val error: String? = null,
        val matches: List<String>? = null
    )

    /**
     * Attempts to find and launch an application by its name.
     */
    fun openApp(appName: String): LaunchResult {
        val cleanName = appName.trim()
        if (cleanName.isEmpty()) {
            return LaunchResult(false, appName, error = "Missing app name")
        }

        Log.i(tag, "[VoiceForAll] [AppLauncher] Searching for: $cleanName")

        val pm = context.packageManager
        val mainIntent = Intent(Intent.ACTION_MAIN, null).apply {
            addCategory(Intent.CATEGORY_LAUNCHER)
        }

        // Query all launchable activities
        val resolvedActivities = pm.queryIntentActivities(mainIntent, 0)
        val matchingApps = mutableListOf<Pair<String, String>>() // Label to Package

        for (info in resolvedActivities) {
            val label = info.loadLabel(pm).toString()
            val packageName = info.activityInfo.packageName

            if (label.equals(cleanName, ignoreCase = true)) {
                matchingApps.add(label to packageName)
            }
        }

        // If no exact case-insensitive match, try partial match or just return not found
        // The requirements say: "Prefer matching against the human-readable application label."
        // "Do NOT use unsafe fuzzy matching that could accidentally launch the wrong application."
        
        return when {
            matchingApps.isEmpty() -> {
                Log.w(tag, "[VoiceForAll] [AppLauncher] Application not found: $cleanName")
                LaunchResult(false, cleanName, error = "Application not found")
            }
            matchingApps.size > 1 -> {
                val labels = matchingApps.map { it.first }.distinct()
                if (labels.size == 1) {
                    // Same label, different packages? Pick the first one or treat as ambiguous if they are truly different apps.
                    // Usually if labels are identical, we should still be careful.
                    launchPackage(matchingApps[0].second, matchingApps[0].first, cleanName)
                } else {
                    Log.w(tag, "[VoiceForAll] [AppLauncher] Ambiguous match for: $cleanName")
                    LaunchResult(false, cleanName, error = "Multiple matching applications found", matches = labels)
                }
            }
            else -> {
                val match = matchingApps[0]
                launchPackage(match.second, match.first, cleanName)
            }
        }
    }

    private fun launchPackage(packageName: String, label: String, requestedName: String): LaunchResult {
        val pm = context.packageManager
        val launchIntent = pm.getLaunchIntentForPackage(packageName)

        return if (launchIntent != null) {
            try {
                launchIntent.addFlags(
                    Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                    Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
                )
                context.startActivity(launchIntent)
                Log.i(tag, "[VoiceForAll] [AppLauncher] Launched: $label ($packageName)")
                LaunchResult(true, requestedName, resolvedApp = label, packageName = packageName)
            } catch (e: Exception) {
                Log.e(tag, "[VoiceForAll] [AppLauncher] Error launching $packageName: ${e.message}")
                LaunchResult(false, requestedName, error = "Failed to launch application")
            }
        } else {
            Log.e(tag, "[VoiceForAll] [AppLauncher] Could not resolve launch intent for $packageName")
            LaunchResult(false, requestedName, error = "Application has no launchable activity")
        }
    }
}
