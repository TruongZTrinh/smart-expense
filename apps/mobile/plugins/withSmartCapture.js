const { withAndroidManifest } = require("expo/config-plugins");
module.exports = function withSmartCapture(config) {
  return withAndroidManifest(config, (c) => {
    const app = c.modResults.manifest.application[0];
    app.service = app.service || [];
    app.service.push({
      $: {
        "android:name": "expo.modules.smartcapture.BankNotificationService",
        "android:label": "SmartExpense bank capture",
        "android:permission":
          "android.permission.BIND_NOTIFICATION_LISTENER_SERVICE",
        "android:exported": "true",
      },
      "intent-filter": [
        {
          action: [
            {
              $: {
                "android:name":
                  "android.service.notification.NotificationListenerService",
              },
            },
          ],
        },
      ],
    });
    const activity = app.activity.find(
      (a) => a.$["android:name"] === ".MainActivity",
    );
    activity["intent-filter"] = activity["intent-filter"] || [];
    activity["intent-filter"].push({
      action: [{ $: { "android:name": "android.intent.action.SEND" } }],
      category: [{ $: { "android:name": "android.intent.category.DEFAULT" } }],
      data: [{ $: { "android:mimeType": "image/*" } }],
    });
    return c;
  });
};
