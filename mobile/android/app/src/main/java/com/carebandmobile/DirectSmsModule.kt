package com.carebandmobile

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.telephony.SmsManager
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray

class DirectSmsModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "DirectSms"

  @ReactMethod
  fun sendSms(recipients: ReadableArray, message: String, promise: Promise) {
    val ctx = reactApplicationContext
    val granted = ContextCompat.checkSelfPermission(
      ctx,
      Manifest.permission.SEND_SMS,
    ) == PackageManager.PERMISSION_GRANTED

    if (!granted) {
      promise.reject("SMS_PERMISSION_DENIED", "SEND_SMS permission is not granted")
      return
    }

    if (recipients.size() == 0) {
      promise.reject("NO_RECIPIENTS", "No recipient phone numbers provided")
      return
    }

    try {
      val smsManager: SmsManager =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
          ctx.getSystemService(SmsManager::class.java)
        } else {
          @Suppress("DEPRECATION")
          SmsManager.getDefault()
        }

      val parts = smsManager.divideMessage(message)
      var sentCount = 0
      val failedNumbers = Arguments.createArray()

      for (i in 0 until recipients.size()) {
        val rawNumber = recipients.getString(i)?.trim() ?: continue
        if (rawNumber.isEmpty()) continue
        try {
          if (parts.size > 1) {
            smsManager.sendMultipartTextMessage(rawNumber, null, parts, null, null)
          } else {
            smsManager.sendTextMessage(rawNumber, null, message, null, null)
          }
          sentCount += 1
        } catch (e: Exception) {
          failedNumbers.pushString(rawNumber)
        }
      }

      val result = Arguments.createMap().apply {
        putInt("sentCount", sentCount)
        putArray("failed", failedNumbers)
      }
      promise.resolve(result)
    } catch (e: Exception) {
      promise.reject("SMS_SEND_FAILED", e.message ?: "Failed to send SMS", e)
    }
  }
}
