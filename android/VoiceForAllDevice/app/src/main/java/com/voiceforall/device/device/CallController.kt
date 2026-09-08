package com.voiceforall.device.device

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.database.Cursor
import android.net.Uri
import android.provider.ContactsContract
import android.util.Log
import androidx.core.content.ContextCompat

/**
 * Controller for initiating phone calls and resolving contact names to phone numbers.
 */
class CallController(private val context: Context) {

    private val TAG = "VoiceForAll"

    data class CallResult(
        val success: Boolean,
        val contact: String,
        val phoneNumber: String? = null,
        val message: String
    )

    /**
     * Attempts to call a contact or direct phone number.
     * Uses ACTION_CALL if permission is granted, otherwise gracefully falls back to ACTION_DIAL.
     */
    fun callContact(contactOrNumber: String): CallResult {
        val cleanInput = contactOrNumber.trim()
        if (cleanInput.isEmpty()) {
            Log.w(TAG, "[VoiceForAll] [CallController] Empty contact or phone number provided")
            return CallResult(false, contactOrNumber, message = "Missing contact or phone number")
        }

        Log.i(TAG, "[VoiceForAll] [CallController] Processing call request for: '$cleanInput'")

        val resolvedNumber = if (isLikelyPhoneNumber(cleanInput)) {
            cleanInput
        } else {
            resolveContactNumber(cleanInput)
        }

        if (resolvedNumber == null) {
            Log.w(TAG, "[VoiceForAll] [CallController] Contact not found: '$cleanInput'")
            return CallResult(false, cleanInput, message = "Contact '$cleanInput' not found in contacts")
        }

        val appContext = context.applicationContext
        val cleanNumber = resolvedNumber.replace(Regex("[^0-9+]"), "")
        val callUri = Uri.parse("tel:$cleanNumber")

        val hasCallPhonePermission = ContextCompat.checkSelfPermission(
            appContext,
            Manifest.permission.CALL_PHONE
        ) == PackageManager.PERMISSION_GRANTED

        return try {
            val intentAction = if (hasCallPhonePermission) {
                Intent.ACTION_CALL
            } else {
                Log.i(TAG, "[VoiceForAll] [CallController] CALL_PHONE permission not granted; falling back to ACTION_DIAL")
                Intent.ACTION_DIAL
            }

            val intent = Intent(intentAction, callUri).apply {
                addFlags(
                    Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                    Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
                )
            }

            appContext.startActivity(intent)

            val successMsg = if (hasCallPhonePermission) {
                "Calling $cleanInput"
            } else {
                "Opening dialer for $cleanInput"
            }

            Log.i(TAG, "[VoiceForAll] [CallController] Call initiated successfully: $successMsg ($cleanNumber)")
            CallResult(true, cleanInput, phoneNumber = cleanNumber, message = successMsg)
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] [CallController] Error initiating call: ${e.message}", e)
            CallResult(false, cleanInput, phoneNumber = cleanNumber, message = "Failed to initiate call: ${e.message}")
        }
    }

    /**
     * Checks if the query looks like a raw phone number (digits, optional +, dashes, spaces, parentheses).
     */
    private fun isLikelyPhoneNumber(query: String): Boolean {
        val digitsOnly = query.replace(Regex("[^0-9]"), "")
        return digitsOnly.length >= 3 && query.all { it.isDigit() || it in "+-() " }
    }

    /**
     * Queries the Android Contacts Provider for a contact name matching the given query.
     */
    private fun resolveContactNumber(contactName: String): String? {
        val appContext = context.applicationContext
        val hasReadContactsPermission = ContextCompat.checkSelfPermission(
            appContext,
            Manifest.permission.READ_CONTACTS
        ) == PackageManager.PERMISSION_GRANTED

        if (!hasReadContactsPermission) {
            Log.w(TAG, "[VoiceForAll] [CallController] READ_CONTACTS permission not granted")
            return null
        }

        var cursor: Cursor? = null
        try {
            val uri = ContactsContract.CommonDataKinds.Phone.CONTENT_URI
            val projection = arrayOf(
                ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                ContactsContract.CommonDataKinds.Phone.NUMBER
            )
            val selection = "${ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME} LIKE ?"
            val selectionArgs = arrayOf("%$contactName%")

            cursor = appContext.contentResolver.query(
                uri,
                projection,
                selection,
                selectionArgs,
                null
            )

            if (cursor != null && cursor.moveToFirst()) {
                val numberIndex = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.NUMBER)
                if (numberIndex != -1) {
                    val number = cursor.getString(numberIndex)
                    Log.i(TAG, "[VoiceForAll] [CallController] Resolved '$contactName' -> $number")
                    return number
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "[VoiceForAll] [CallController] Error querying contacts: ${e.message}", e)
        } finally {
            cursor?.close()
        }

        return null
    }
}
