package com.voiceforall.device.utils

import android.util.Log
import java.net.Inet4Address
import java.net.NetworkInterface
import java.util.Collections

/**
 * Network utility class responsible for discovering the active local IPv4 address
 * on Android (Wi-Fi, Mobile Hotspot / SoftAP, or Tethering interfaces).
 */
object NetworkUtils {

    private const val TAG = "VoiceForAll"

    /**
     * Discovers the device's active local IPv4 address.
     *
     * Iterates through available network interfaces, filters out loopback (127.0.0.1)
     * and link-local (169.254.x.x) addresses, and prioritizes Wi-Fi / Hotspot interfaces
     * (e.g., wlan0, ap0, softap0, rndis0).
     *
     * @return Discovered IPv4 address string (e.g., "10.170.111.133") or null if offline.
     */
    fun getLocalIPv4Address(): String? {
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
                        // Exclude link-local auto-IP addresses
                        if (!hostAddress.startsWith("169.254.")) {
                            candidateIps.add(Pair(networkInterface.name.lowercase(), hostAddress))
                        }
                    }
                }
            }

            if (candidateIps.isEmpty()) {
                Log.w(TAG, "[NetworkUtils] No active local IPv4 address found.")
                return null
            }

            // Prioritize hotspot/Wi-Fi interfaces: wlan, ap, softap, rndis
            val priorityPrefixes = listOf("ap", "wlan", "softap", "rndis", "p2p", "eth")
            for (prefix in priorityPrefixes) {
                val match = candidateIps.firstOrNull { it.first.contains(prefix) }
                if (match != null) {
                    Log.i(TAG, "[NetworkUtils] Selected IP ${match.second} from interface '${match.first}'")
                    return match.second
                }
            }

            // Fallback to the first available non-loopback IP
            val selected = candidateIps.first()
            Log.i(TAG, "[NetworkUtils] Fallback IP ${selected.second} from interface '${selected.first}'")
            return selected.second

        } catch (e: Exception) {
            Log.e(TAG, "[NetworkUtils] Error detecting local IP: ${e.message}", e)
            return null
        }
    }
}
