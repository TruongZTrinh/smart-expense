const { withAndroidManifest } = require("expo/config-plugins");
module.exports = function withSmartCapture(
  config,
  { bankNotificationCapture = false } = {},
) {
  return withAndroidManifest(config, (c) => {
    const app = c.modResults.manifest.application[0];
    app.service = (app.service || []).filter(
      (service) =>
        service.$["android:name"] !==
        "expo.modules.smartcapture.BankNotificationService",
    );
    if (bankNotificationCapture)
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
    activity["intent-filter"] = (activity["intent-filter"] || []).filter(
      (filter) =>
        !filter.action?.some((action) =>
          [
            "android.intent.action.SEND",
            "android.intent.action.SEND_MULTIPLE",
          ].includes(action.$["android:name"]),
        ),
    );
    activity["intent-filter"].push({
      action: [
        { $: { "android:name": "android.intent.action.SEND" } },
        { $: { "android:name": "android.intent.action.SEND_MULTIPLE" } },
      ],
      category: [{ $: { "android:name": "android.intent.category.DEFAULT" } }],
      data: [
        { $: { "android:mimeType": "image/*" } },
        { $: { "android:mimeType": "application/pdf" } },
      ],
    });
    return c;
  });
};
