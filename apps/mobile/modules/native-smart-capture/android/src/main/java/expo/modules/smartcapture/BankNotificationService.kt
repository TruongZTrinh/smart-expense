package expo.modules.smartcapture

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import org.json.JSONObject
import java.text.Normalizer
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

class BankNotificationService : NotificationListenerService() {
  private val banks=mapOf("com.mbmobile" to "MB Bank", "com.VCB" to "Vietcombank", "vn.com.techcombank.bb.app" to "Techcombank", "com.vnpay.bidv" to "BIDV", "mobile.acb.com.vn" to "ACB", "com.mservice.momotransfer" to "MoMo")
  override fun onNotificationPosted(sbn: StatusBarNotification) {
    val provider=banks[sbn.packageName] ?: return
    if (!getSharedPreferences("capture-settings",0).getBoolean("enabled",false)) return
    // Content exists only during this callback. Never persist or log raw text.
    val extras=sbn.notification.extras
    val text="${extras.getCharSequence(Notification.EXTRA_TITLE) ?: ""}\n${extras.getCharSequence(Notification.EXTRA_BIG_TEXT) ?: extras.getCharSequence(Notification.EXTRA_TEXT) ?: ""}"
    val plain=Normalizer.normalize(text,Normalizer.Form.NFD).replace(Regex("\\p{M}+"),"").lowercase().replace('đ','d')
    if(Regex("\\b(otp|pin|password)\\b|mat khau|xac thuc|verification code").containsMatchIn(plain)) return
    val amountMatch=Regex("([+-])\\s*([0-9][0-9.,]*)\\s*(?:VND|vnd|đ|₫)").find(text) ?: return
    val rawAmount=amountMatch.groupValues[2]
    if(!Regex("^(?:[0-9]+|[0-9]{1,3}(?:[.,][0-9]{3})+)$").matches(rawAmount))return
    val amount=rawAmount.replace(".","").replace(",","").toLongOrNull() ?: return
    if(amount<=0 || amount>9007199254740991L)return
    val occurredAt=SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'",Locale.US).apply{timeZone=TimeZone.getTimeZone("UTC")}.format(Date(sbn.postTime))
    val row=JSONObject().put("title","$provider notification").put("amountMinor",amount).put("type",if(amountMatch.groupValues[1]=="+")"income" else "expense").put("provider",provider).put("occurredAt",occurredAt)
    synchronized(CandidateQueue) {
      try {
        val rows=CandidateQueue.read(this)
        if((0 until rows.length()).any { rows.getJSONObject(it).toString()==row.toString() })return
        if(rows.length()<200){rows.put(row);CandidateQueue.write(this,rows)}
      } catch (_: Exception) { /* Fail closed: no plaintext fallback. */ }
    }
  }
}
