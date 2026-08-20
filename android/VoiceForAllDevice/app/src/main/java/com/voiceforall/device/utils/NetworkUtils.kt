package com.voiceforall.device.utils

import android.content.Context
import android.net.ConnectivityManager
import android.util.Log
import java.net.Inet4Address
import java.net.NetworkInterface
import java.util.Collections

/**
 * Network utility class responsible for dynamically discovering the active local IPv4 address
 * on Android (Wi-Fi, Mobile Hotspot / SoftAP, or Tethering interfaces).
 *
 * Never caches IP strings to guarantee accurate detection across network handoffs.
 */
object NetworkUtils {

    private const val TAG = "VoiceForAll"

    /**
     * Discovers the device's active local IPv4 address dynamically.
     *
     * 1. Attempts to fetch active network link properties via ConnectivityManager.
     * 2. Fallbacks to live NetworkInterface enumeration, prioritizing Wi-Fi/Hotspot interfaces.
     *
     * @param context Optional Android Context for ConnectivityManager queries.
     * @return Discovered IPv4 address string (e.g., "192.168.137.45") or null if offline.
     */
    fun getLocalIPv4Address(context: Context? = null): String? {
        // 1. Try ConnectivityManager if context is available (Android 7.0+)
        if (context != null) {
            try {
                val cm = context.applicationContext.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
                if (cm != null) {
                    val activeNetwork = cm.activeNetwork
                    if (activeNetwork != null) {
                        val linkProperties = cm.getLinkProperties(activeNetwork)
                        if (linkProperties != null) {
                            for (linkAddress in linkProperties.linkAddresses) {
                                val address = linkAddress.address
                                if (address is Inet4Address && !address.isLoopbackAddress) {
                                    val host = address.hostAddress
                                    if (host != null && !host.startsWith("169.254.")) {
                                        Log.i(TAG, "[NetworkUtils] Detected active IPv4 via ConnectivityManager: $host")
                                        return host
                                    }
                                }
                            }
                        }
                    }
                }
            } catch (e: Exception) {
                Log.w(TAG, "[NetworkUtils] ConnectivityManager IP detection failed: ${e.message}")
            }
        }

        // 2. Fallback / Hotspot (SoftAP) Detection via NetworkInterface enumeration
        return getInterfaceIPv4Address()
    }

    /**
     * Enumerates live network interfaces dynamically to locate an active, non-loopback IPv4 address.
     */
    private fun getInterfaceIPv4Address(): String? {
        try {
            val interfaces = Collections.list(NetworkInterface.getNetworkInterfaces())
            val candidateIps = mutableListOf<Pair<String, String>>() // Pair(interfaceName, ip)

            for (networkInterface in interfaces) {
                if (networkInterface.isLoopback || !networkInterface.isUp) {
                    continue
                }

                val addresses = Collections.list(networkInterface.inetAddresses)
                for (address in addresses) {
                    if (address is Inet4Address && !address.isLoopbackAddress) {
                        val hostAddress = address.hostAddress ?: continue
                        // Exclude link-local auto-IP addresses (169.254.x.x)
                        if (!hostAddress.startsWith("169.254.")) {
                            candidateIps.add(Pair(networkInterface.name.lowercase(), hostAddress))
                        }
                    }
                }
            }

            if (candidateIps.isEmpty()) {
                Log.w(TAG, "[NetworkUtils] No active local IPv4 address found across interfaces.")
                return null
            }

            // Prioritize hotspot/Wi-Fi/tethering interfaces: ap, wlan, softap, rndis, p2p, eth
            val priorityPrefixes = listOf("ap", "wlan", "softap", "rndis", "p2p", "eth")
            for (prefix in priorityPrefixes) {
                val match = candidateIps.firstOrNull { it.first.contains(prefix) }
                if (match != null) {
                    Log.i(TAG, "[NetworkUtils] Selected IPv4 ${match.second} from interface '${match.first}'")
                    return match.second
                }
            }

            // Fallback to first available non-loopback IPv4 address
            val selected = candidateIps.first()
            Log.i(TAG, "[NetworkUtils] Fallback IPv4 ${selected.second} from interface '${selected.first}'")
            return selected.second

        } catch (e: Exception) {
            Log.e(TAG, "[NetworkUtils] Error enumerating network interfaces: ${e.message}", e)
            return null
        }
    }
}
