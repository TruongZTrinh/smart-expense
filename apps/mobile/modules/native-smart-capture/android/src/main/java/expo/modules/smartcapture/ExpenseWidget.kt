package expo.modules.smartcapture

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject

class ExpenseWidget:AppWidgetProvider(){
  override fun onUpdate(context:Context,manager:AppWidgetManager,ids:IntArray){render(context,manager,ids)}
  companion object {
    fun update(context:Context,amount:String?){
      val rows=JSONArray();if(amount!=null)rows.put(JSONObject().put("amount",amount.take(60)))
      CandidateQueue.write(context,rows,"widget-summary")
      val manager=AppWidgetManager.getInstance(context)
      render(context,manager,manager.getAppWidgetIds(ComponentName(context,ExpenseWidget::class.java)))
    }
    fun render(context:Context,manager:AppWidgetManager,ids:IntArray){
      val amount=try{CandidateQueue.read(context,"widget-summary").optJSONObject(0)?.optString("amount")}catch(_:Exception){null}
      for(id in ids){
        val view=RemoteViews(context.packageName,R.layout.expense_widget)
        view.setTextViewText(R.id.expense_amount,amount ?: "Your money, clearer.")
        view.setTextViewText(R.id.expense_label,if(amount!=null)"Expenses this month" else "Open your private workspace")
        val intent=context.packageManager.getLaunchIntentForPackage(context.packageName)
        if(intent!=null)view.setOnClickPendingIntent(R.id.expense_widget_root,PendingIntent.getActivity(context,0,intent,PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        manager.updateAppWidget(id,view)
      }
    }
  }
}
