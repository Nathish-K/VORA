package com.voiceforall.device.device

import android.content.Context
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.util.Log

/**
 * Controller for Android device flashlight using CameraManager API.
 */
class FlashlightController(context: Context) {

    private val tag = "VoiceForAll"
    private val cameraManager: CameraManager = context.getSystemService(Context.CAMERA_SERVICE) as CameraManager
    private var cameraId: String? = null

    init {
        try {
            // Find a camera that has a flash unit
            for (id in cameraManager.cameraIdList) {
                val characteristics = cameraManager.getCameraCharacteristics(id)
                val hasFlash = characteristics.get(CameraCharacteristics.FLASH_INFO_AVAILABLE) ?: false
                if (hasFlash) {
                    cameraId = id
                    break
                }
            }
        } catch (e: Exception) {
            Log.e(tag, "[VoiceForAll] FlashlightController init error: ${e.message}")
        }
    }

    /**
     * Checks if a flashlight is available on the device.
     */
    fun isAvailable(): Boolean {
        return cameraId != null
    }

    /**
     * Turns the flashlight ON.
     * Returns true if successful, false otherwise.
     */
    fun turnOn(): Boolean {
        val id = cameraId ?: return false
        return try {
            cameraManager.setTorchMode(id, true)
            Log.i(tag, "[VoiceForAll] Flashlight ON")
            true
        } catch (e: Exception) {
            Log.e(tag, "[VoiceForAll] Failed to turn ON flashlight: ${e.message}")
            false
        }
    }

    /**
     * Turns the flashlight OFF.
     * Returns true if successful, false otherwise.
     */
    fun turnOff(): Boolean {
        val id = cameraId ?: return false
        return try {
            cameraManager.setTorchMode(id, false)
            Log.i(tag, "[VoiceForAll] Flashlight OFF")
            true
        } catch (e: Exception) {
            Log.e(tag, "[VoiceForAll] Failed to turn OFF flashlight: ${e.message}")
            false
        }
    }
}
