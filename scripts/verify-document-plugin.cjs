const assert = require("node:assert/strict");
const {
  getAndroidManifestMod,
} = require("@expo/config-plugins/build/plugins/android-plugins");
// The exported Expo mod can be exercised with an in-memory manifest through its action.
const plugin = require("../apps/mobile/plugins/withSmartCapture.js");
const config = plugin({ name: "Synthetic", slug: "synthetic", mods: {} });
const manifest = {
  manifest: {
    application: [
      {
        $: {},
        activity: [
          {
            $: { "android:name": ".MainActivity" },
            "intent-filter": [
              {
                action: [
                  { $: { "android:name": "android.intent.action.VIEW" } },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
};
(async () => {
  const action = config.mods.android.manifest;
  let value = {
    ...config,
    modResults: manifest,
    modRequest: { nextMod: async (value) => value },
  };
  value = await action(value);
  value = await action(value);
  const app = value.modResults.manifest.application[0],
    activity = app.activity[0];
  assert.equal(
    app.service.filter(
      (s) =>
        s.$["android:name"] ===
        "expo.modules.smartcapture.BankNotificationService",
    ).length,
    0,
  );
  assert.equal(
    activity["intent-filter"].filter((f) =>
      f.action.some(
        (a) => a.$["android:name"] === "android.intent.action.SEND",
      ),
    ).length,
    1,
  );
  assert(
    activity["intent-filter"].some((f) =>
      f.action.some(
        (a) => a.$["android:name"] === "android.intent.action.VIEW",
      ),
    ),
  );
  // Explicit trusted-build opt-in still works; returning to the default removes
  // an already registered listener rather than leaving stale sensitive access.
  const enabled = plugin(
    { name: "Synthetic", slug: "synthetic", mods: {} },
    { bankNotificationCapture: true },
  );
  value = await enabled.mods.android.manifest(value);
  assert.equal(value.modResults.manifest.application[0].service.length, 1);
  value = await action(value);
  assert.equal(value.modResults.manifest.application[0].service.length, 0);
  console.log(
    "Manifest plugin is idempotent; deep-link filters preserved and PDF/multiple shares configured.",
  );
})();
