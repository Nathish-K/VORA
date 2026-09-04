package com.voiceforall.device.network

import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID
import java.util.concurrent.CopyOnWriteArrayList

/**
 * Real-time event hub for streaming incoming HTTP commands & telemetry
 * directly into the holographic Android UI feed.
 */
object LiveCommandHub {

    data class CommandLogEntry(
        val id: String = UUID.randomUUID().toString(),
        val timestamp: String,
        val method: String,
        val endpoint: String,
        val action: String,
        val success: Boolean,
        val detail: String
    )

    private val logs = CopyOnWriteArrayList<CommandLogEntry>()
    private val listeners = CopyOnWriteArrayList<(CommandLogEntry) -> Unit>()

    fun getLogs(): List<CommandLogEntry> = logs.toList()

    fun post(
        method: String,
        endpoint: String,
        action: String,
        success: Boolean,
        detail: String = ""
    ) {
        val entry = CommandLogEntry(
            timestamp = SimpleDateFormat("HH:mm:ss", Locale.getDefault()).format(Date()),
            method = method,
            endpoint = endpoint,
            action = action,
            success = success,
            detail = detail
        )

        logs.add(0, entry)
        while (logs.size > 40) {
            logs.removeAt(logs.size - 1)
        }

        listeners.forEach { listener ->
            try {
                listener.invoke(entry)
            } catch (e: Exception) {
                // Ignore listener exceptions
            }
        }
    }

    fun clear() {
        logs.clear()
    }

    fun subscribe(listener: (CommandLogEntry) -> Unit) {
        listeners.add(listener)
    }

    fun unsubscribe(listener: (CommandLogEntry) -> Unit) {
        listeners.remove(listener)
    }
}
