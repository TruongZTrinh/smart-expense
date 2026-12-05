"""Verify and stage the 0.4.0 reduced-permission APK without overwriting previews."""
from pathlib import Path
import hashlib,json,os,re,subprocess,zipfile
root=Path(__file__).resolve().parents[1]
sdk=Path(os.environ.get("ANDROID_HOME","D:/Android/Sdk"))/"build-tools/36.0.0"
source=root/"apps/mobile/android/app/build/outputs/apk/release/app-release.apk"
target=root/"artifacts/android/smart-expense-0.4.0-preview-arm64.apk"
previous=root/"artifacts/android/smart-expense-0.3.1-preview-arm64.apk"
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def aapt(*args): return subprocess.check_output([str(sdk/"aapt.exe"),*args,str(source)],text=True)
assert digest(previous)=="d916188360674a04e50a36298560c679361b9a6923e2ec252c195dad27cf770f"
badging=aapt("dump","badging")
assert "name='com.smartexpense.app' versionCode='7' versionName='0.4.0'" in badging
assert "native-code: 'arm64-v8a' 'x86_64'" in badging
permissions=aapt("dump","permissions")
manifest=subprocess.check_output([str(sdk/"aapt.exe"),"dump","xmltree",str(source),"AndroidManifest.xml"],text=True)
for permission in ["BIND_NOTIFICATION_LISTENER_SERVICE","SYSTEM_ALERT_WINDOW","READ_EXTERNAL_STORAGE","WRITE_EXTERNAL_STORAGE","MANAGE_EXTERNAL_STORAGE","READ_SMS","RECEIVE_SMS","BIND_ACCESSIBILITY_SERVICE"]:
 assert permission not in manifest,permission
assert "BankNotificationService" not in manifest
assert "android.intent.action.SEND_MULTIPLE" in manifest and "application/pdf" in manifest
assert 'android:allowBackup' in manifest and re.search(r'android:allowBackup[^\n]*0x0',manifest)
def signer(p):
 output=subprocess.check_output([str(sdk/"apksigner.bat"),"verify","--print-certs",str(p)],text=True)
 return next(line.split(": ",1)[1] for line in output.splitlines() if "certificate SHA-256 digest:" in line)
cert=signer(source);assert cert==signer(previous)
subprocess.run([str(sdk/"zipalign.exe"),"-c","-P","16","4",str(source)],check=True)
with zipfile.ZipFile(source) as z:
 bundle=z.read("assets/index.android.bundle");assert len(bundle)>100000
 with zipfile.ZipFile(previous) as old:
  assert hashlib.sha256(bundle).digest()!=hashlib.sha256(old.read("assets/index.android.bundle")).digest(), "Stale JS bundle"
 assert b"chuyen tien thanh cong" in bundle, "MB card parser missing from bundle"
 assert b"Your next transaction starts here" in bundle, "New mobile capture UI missing from bundle"

 assert b"sqlcipher" in z.read("lib/arm64-v8a/libexpo-sqlite.so") or b"sqlite3_key" in z.read("lib/arm64-v8a/libexpo-sqlite.so")
assert not target.exists(),"Never overwrite versioned APKs"
with target.open("xb") as f:f.write(source.read_bytes())
receipt={"date":"2026-12-05","version":"0.4.0","versionCode":7,"package":"com.smartexpense.app","abis":["arm64-v8a","x86_64"],"artifact":target.relative_to(root).as_posix(),"sha256":digest(target),"bytes":target.stat().st_size,"sourceCommit":subprocess.check_output(["git","rev-parse","HEAD"],cwd=root,text=True).strip(),"sameSignerAs031":True,"certificateSha256":cert,"old031Sha256":digest(previous),"bankNotificationCaptureAvailable":False,"overlayAndBroadStoragePermissions":False,"embeddedBundleBytes":len(bundle),"signatureVerified":True,"alignment16KiBVerified":True,"physicalInstallVerified":False,"playProtectAcceptanceVerified":False,"deviceReport":"Owner confirmed 0.3.1 installs; reported MB coloured success card fails amount recognition. Only synthetic layout fixtures used for regression.","requiresMetro":False}
(root/"docs/android-0.4.0-artifact.json").write_text(json.dumps(receipt,indent=2)+"\n",encoding="utf-8")
print(json.dumps(receipt))
