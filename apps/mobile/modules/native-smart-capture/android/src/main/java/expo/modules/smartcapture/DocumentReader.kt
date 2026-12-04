package expo.modules.smartcapture

import android.content.Context
import android.net.Uri
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import com.google.android.gms.tasks.Tasks
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader
import com.tom_roush.pdfbox.pdmodel.PDDocument
import com.tom_roush.pdfbox.text.PDFTextStripper
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.concurrent.TimeUnit

/** Memory-only input and OCR. Does not persist document bytes or recognized text. */
object DocumentReader {
  fun read(context: Context, raw: String, cancelled: () -> Boolean): String {
    val uri=Uri.parse(raw)
    require(uri.scheme == "content" || (uri.scheme == "file" && File(uri.path!!).canonicalPath.startsWith(context.cacheDir.canonicalPath+File.separator))) { "Choose a document through the system picker" }
    val start=System.nanoTime()
    fun check() { kotlin.check(!cancelled() && (System.nanoTime()-start)<TimeUnit.SECONDS.toNanos(90)) { "Recognition cancelled or timed out" } }
    val bytes=context.contentResolver.openInputStream(uri)!!.use { input ->
      val result=ByteArrayOutputStream();val chunk=ByteArray(65536)
      while(true) { check();val n=input.read(chunk);if(n<0)break;require(result.size()+n<=15000000) { "Document exceeds 15 MB" };result.write(chunk,0,n) };result.toByteArray()
    }
    try {
      check()
      val client=TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
      fun recognize(bitmap: Bitmap): String {
        try { check() } catch(e:Exception) { bitmap.recycle(); throw e }
        val task=try {client.process(InputImage.fromBitmap(bitmap,0))} catch(e:Exception) {bitmap.recycle();throw e}
        // ML Kit can outlive a timeout; release its bitmap only after it stops reading it.
        task.addOnCompleteListener {bitmap.recycle()}
        return Tasks.await(task,30,TimeUnit.SECONDS).text.also {check()}
      }
      try {
        if(bytes.size>=5 && String(bytes,0,5,Charsets.US_ASCII)=="%PDF-") {
          PDFBoxResourceLoader.init(context)
          PDDocument.load(bytes).use { document ->
            require(!document.isEncrypted) { "Use an unencrypted PDF" }
            require(document.numberOfPages in 1..12) { "Choose a PDF with at most 12 pages" }
            val result=StringBuilder()
            // Read original provider descriptor for scanned-page fallback; never stage a raw copy.
            var renderer: PdfRenderer?=null
            try {
              for(n in 1..document.numberOfPages) {
                check()
                val stripper=PDFTextStripper().apply { startPage=n;endPage=n;sortByPosition=true }
                var text=stripper.getText(document)
                if(text.trim().length<12) {
                  if(renderer==null) renderer=PdfRenderer(context.contentResolver.openFileDescriptor(uri,"r")!!)
                  renderer!!.openPage(n-1).use { page ->
                    val scale=minOf(2.0,2200.0/maxOf(page.width,page.height))
                    val bitmap=Bitmap.createBitmap(maxOf(1,(page.width*scale).toInt()),maxOf(1,(page.height*scale).toInt()),Bitmap.Config.ARGB_8888)
                    bitmap.eraseColor(Color.WHITE)
                    try {page.render(bitmap,null,null,PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)} catch(e:Exception) {bitmap.recycle();throw e}
                    text=recognize(bitmap)
                  }
                }
                require(result.length+text.length<=128000) { "Document text exceeds limit" }
                result.append(text).append('\n')
              }
              return result.toString()
            } finally {renderer?.close()}
          }
        }
        val bounds=BitmapFactory.Options().apply {inJustDecodeBounds=true}
        BitmapFactory.decodeByteArray(bytes,0,bytes.size,bounds)
        require(bounds.outWidth>0 && bounds.outHeight>0 && bounds.outWidth.toLong()*bounds.outHeight<=40000000) { "Image exceeds pixel limit or is unsupported" }
        var sample=1
        while(maxOf(bounds.outWidth,bounds.outHeight)/sample>2200) sample*=2
        val bitmap=BitmapFactory.decodeByteArray(bytes,0,bytes.size,BitmapFactory.Options().apply {inSampleSize=sample}) ?: error("Unsupported image")
        return recognize(bitmap).also {require(it.length<=128000)}
      } finally {client.close()}
    } finally {bytes.fill(0)}
  }
}
