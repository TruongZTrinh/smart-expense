package expo.modules.smartcapture

import android.content.Intent
import android.app.DatePickerDialog
import android.app.TimePickerDialog
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.text.SimpleDateFormat
import android.net.Uri
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.content.ComponentName
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONArray

class SmartCaptureModule : Module() {
  private var sharedUri: String? = null
  private fun imageFromIntent(intent: Intent?): String? {
    if (intent?.action != Intent.ACTION_SEND || intent.type?.startsWith("image/") != true) return null
    @Suppress("DEPRECATION")
    return (intent.getParcelableExtra<android.os.Parcelable>(Intent.EXTRA_STREAM) as? Uri)?.toString()
  }
  override fun definition() = ModuleDefinition {
    Name("SmartCapture")
    AsyncFunction("updateWidget") { amount:String? -> appContext.reactContext?.let { ExpenseWidget.update(it,amount) } }
    AsyncFunction("pickDate") { current: String, includeTime: Boolean, promise: Promise ->
      val activity=appContext.currentActivity ?: throw Exception("Activity unavailable")
      activity.runOnUiThread {
        val initial=Calendar.getInstance()
        try { val pattern=if(current.contains('.'))"yyyy-MM-dd'T'HH:mm:ss.SSSXXX" else "yyyy-MM-dd'T'HH:mm:ssXXX";initial.time=SimpleDateFormat(pattern,Locale.US).parse(current) ?: Date() } catch (_:Exception) { }
        fun stamp(value:Calendar)=SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'",Locale.US).apply { timeZone=TimeZone.getTimeZone("UTC") }.format(value.time)
        val picker=DatePickerDialog(activity,{_,year,month,day ->
          if(includeTime) {
            val time=TimePickerDialog(activity,{_,hour,minute -> val value=Calendar.getInstance();value.set(year,month,day,hour,minute,0);promise.resolve(stamp(value)) },initial.get(Calendar.HOUR_OF_DAY),initial.get(Calendar.MINUTE),true)
            time.setOnCancelListener { promise.resolve(current) };time.show()
          } else {val value=Calendar.getInstance(TimeZone.getTimeZone("UTC"));value.set(year,month,day,12,0,0);promise.resolve(stamp(value))}
        },initial.get(Calendar.YEAR),initial.get(Calendar.MONTH),initial.get(Calendar.DAY_OF_MONTH))
        picker.setOnCancelListener { promise.resolve(current) };picker.show()
      }
    }
    OnNewIntent { intent -> sharedUri = imageFromIntent(intent) }
    AsyncFunction("consumeSharedImage") {
      val uri = sharedUri ?: imageFromIntent(appContext.currentActivity?.intent)
      sharedUri = null
      appContext.currentActivity?.intent?.action = Intent.ACTION_MAIN
      uri
    }
    AsyncFunction("recognize") { uri: String, promise: Promise ->
      try {
        val context = appContext.reactContext ?: throw Exception("Application unavailable")
        val image = InputImage.fromFilePath(context, Uri.parse(uri))
        val client = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
        client.process(image).addOnSuccessListener { result ->
          promise.resolve(result.text)
          client.close()
        }.addOnFailureListener { error ->
          promise.reject("OCR_FAILED", "Could not read this image. Try a clearer screenshot.", error)
          client.close()
        }
      } catch (e: Exception) { promise.reject("OCR_FAILED", "Could not open image", e) }
    }
    Function("notificationAccess") {
      val context = appContext.reactContext ?: return@Function false
      val enabled = Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners") ?: ""
      enabled.split(":").any { ComponentName.unflattenFromString(it)?.className == BankNotificationService::class.java.name }
    }
    Function("requestNotificationAccess") {
      appContext.currentActivity?.startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
    }
    Function("setNotificationCapture") { enabled: Boolean ->
      val context=appContext.reactContext ?: return@Function
      context.getSharedPreferences("capture-settings",0).edit().putBoolean("enabled",enabled).apply()
    }
    AsyncFunction("pendingNotifications") {
      val context=appContext.reactContext ?: throw Exception("Application unavailable")
      val rows=CandidateQueue.read(context)
      (0 until rows.length()).map { i ->
        val o=rows.getJSONObject(i)
        o.keys().asSequence().associateWith { k -> o.get(k) }
      }
    }
    AsyncFunction("clearNotifications") {
      appContext.reactContext?.let { CandidateQueue.write(it, JSONArray()) }
    }
  }
}
