package com.voiceforall.device.device

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.util.Log

/**
 * Controller for executing search and media launching intents:
 * - spotify_play
 * - google_search
 * - youtube_play
 */
class SearchController(private val context: Context) {

    private val TAG = "VoiceForAll"

    data class SearchResult(
        val success: Boolean,
        val message: String
    )

    /**
     * Attempts to launch Spotify and perform a media search for the query.
     */
    fun playSpotify(query: String): SearchResult {
        val appContext = context.applicationContext
        val pm = appContext.packageManager
        val packageName = "com.spotify.music"

        Log.i(TAG, "[VoiceForAll] Executing Spotify command for query: '$query'")

        val isInstalled = try {
            pm.getPackageInfo(packageName, 0)
            true
        } catch (e: PackageManager.NameNotFoundException) {
            false
        }

        if (!isInstalled) {
            Log.w(TAG, "[VoiceForAll] Command failed: Spotify not installed")
            return SearchResult(false, "Spotify is not installed")
        }

        return try {
            val encodedQuery = Uri.encode(query.trim())
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse("spotify:search:$encodedQuery")).apply {
                setPackage(packageName)
                addFlags(
                    Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                    Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
                )
            }
            appContext.startActivity(intent)
            Log.i(TAG, "[VoiceForAll] Command completed successfully: Spotify launched for '$query'")
            SearchResult(true, "Opening Spotify for $query")
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] Error launching Spotify: ${e.message}", e)
            SearchResult(false, "Failed to launch Spotify")
        }
    }

    /**
     * Launches an Android web browser intent with a Google Search query.
     */
    fun searchGoogle(query: String): SearchResult {
        val appContext = context.applicationContext
        Log.i(TAG, "[VoiceForAll] Executing Google search command for query: '$query'")

        return try {
            val encodedQuery = Uri.encode(query.trim())
            val searchUri = Uri.parse("https://www.google.com/search?q=$encodedQuery")
            val intent = Intent(Intent.ACTION_VIEW, searchUri).apply {
                addFlags(
                    Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                    Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
                )
            }

            val pm = appContext.packageManager
            if (intent.resolveActivity(pm) != null) {
                appContext.startActivity(intent)
                Log.i(TAG, "[VoiceForAll] Command completed successfully: Google search launched for '$query'")
                SearchResult(true, "Opening Google search")
            } else {
                Log.w(TAG, "[VoiceForAll] Command failed: No browser available")
                SearchResult(false, "No browser available")
            }
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] Error launching Google search: ${e.message}", e)
            SearchResult(false, "No browser available")
        }
    }

    /**
     * Launches the YouTube app or falls back to browser web search for the query.
     */
    fun playYouTube(query: String): SearchResult {
        val appContext = context.applicationContext
        val pm = appContext.packageManager
        val youtubePackage = "com.google.android.youtube"

        Log.i(TAG, "[VoiceForAll] Executing YouTube command for query: '$query'")

        val isAppInstalled = try {
            pm.getPackageInfo(youtubePackage, 0)
            true
        } catch (e: PackageManager.NameNotFoundException) {
            false
        }

        val encodedQuery = Uri.encode(query.trim())

        return if (isAppInstalled) {
            try {
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse("vnd.youtube:results?search_query=$encodedQuery")).apply {
                    setPackage(youtubePackage)
                    addFlags(
                        Intent.FLAG_ACTIVITY_NEW_TASK or
                        Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                        Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
                    )
                }
                appContext.startActivity(intent)
                Log.i(TAG, "[VoiceForAll] Command completed successfully: YouTube app launched for '$query'")
                SearchResult(true, "Opening YouTube for $query")
            } catch (e: Exception) {
                Log.w(TAG, "[VoiceForAll] YouTube app launch failed, attempting browser fallback: ${e.message}")
                fallbackYouTubeBrowser(query)
            }
        } else {
            Log.i(TAG, "[VoiceForAll] YouTube app not installed, using browser fallback")
            fallbackYouTubeBrowser(query)
        }
    }

    private fun fallbackYouTubeBrowser(query: String): SearchResult {
        val appContext = context.applicationContext
        val pm = appContext.packageManager
        val encodedQuery = Uri.encode(query.trim())
        val webUri = Uri.parse("https://www.youtube.com/results?search_query=$encodedQuery")
        val intent = Intent(Intent.ACTION_VIEW, webUri).apply {
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
            )
        }

        return if (intent.resolveActivity(pm) != null) {
            appContext.startActivity(intent)
            Log.i(TAG, "[VoiceForAll] Command completed successfully: YouTube browser opened for '$query'")
            SearchResult(true, "Opening YouTube for $query")
        } else {
            Log.w(TAG, "[VoiceForAll] Command failed: Neither YouTube app nor web browser available")
            SearchResult(false, "Neither YouTube app nor browser available")
        }
    }
}
