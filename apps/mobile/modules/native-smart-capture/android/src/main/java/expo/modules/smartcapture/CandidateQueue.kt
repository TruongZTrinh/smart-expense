package expo.modules.smartcapture

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import org.json.JSONArray

object CandidateQueue {
  private const val ALIAS="smart-expense-candidates-v1"
  private fun key():SecretKey {
    val store=KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    if(store.containsAlias(ALIAS))return store.getKey(ALIAS,null) as SecretKey
    val generator=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore")
    generator.init(KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build())
    return generator.generateKey()
  }
  @Synchronized fun write(context:Context,rows:JSONArray,namespace:String="candidate-queue"){
    val cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.ENCRYPT_MODE,key())
    val ciphertext=cipher.doFinal(rows.toString().toByteArray(Charsets.UTF_8))
    context.getSharedPreferences(namespace,0).edit().putString("iv",Base64.encodeToString(cipher.iv,Base64.NO_WRAP)).putString("data",Base64.encodeToString(ciphertext,Base64.NO_WRAP)).commit()
  }
  @Synchronized fun read(context:Context,namespace:String="candidate-queue"):JSONArray {
    val prefs=context.getSharedPreferences(namespace,0);val data=prefs.getString("data",null) ?: return JSONArray()
    val cipher=Cipher.getInstance("AES/GCM/NoPadding")
    cipher.init(Cipher.DECRYPT_MODE,key(),GCMParameterSpec(128,Base64.decode(prefs.getString("iv",null),Base64.NO_WRAP)))
    return JSONArray(String(cipher.doFinal(Base64.decode(data,Base64.NO_WRAP)),Charsets.UTF_8))
  }
}
