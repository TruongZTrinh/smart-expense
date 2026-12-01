"""Inspect a compiled local Android preview; never installs or reads a device vault."""
from pathlib import Path
import hashlib
import json
import os
import re
import subprocess
import zipfile

root = Path(__file__).resolve().parents[1]
source = root/'apps/mobile/android/app/build/outputs/apk/release/app-release.apk'
target = root/'artifacts/android/smart-expense-0.2.0-preview-arm64.apk'
tools = Path(os.environ.get('ANDROID_HOME', 'D:/Android/Sdk'))/'build-tools/36.0.0'
def command(name, *args):
    return subprocess.check_output([str(tools/name), *map(str, args)], text=True)

badging = command('aapt.exe', 'dump', 'badging', source)
assert "name='com.smartexpense.app' versionCode='2' versionName='0.2.0'" in badging
assert "native-code: 'arm64-v8a'" in badging
signature = command('apksigner.bat', 'verify', '--print-certs', source)
certificate = re.search(r'certificate SHA-256 digest: ([a-f0-9]+)', signature).group(1)
old = root/'artifacts/SmartExpense-arm64-development.apk'
old_signature = command('apksigner.bat', 'verify', '--print-certs', old)
assert certificate == re.search(r'certificate SHA-256 digest: ([a-f0-9]+)', old_signature).group(1)
manifest = command('aapt.exe', 'dump', 'xmltree', source, 'AndroidManifest.xml')
assert re.search(r'allowBackup[^\n]*\(type 0x12\)0x0', manifest)
with zipfile.ZipFile(source) as archive:
    bundle = archive.read('assets/index.android.bundle')
    assert len(bundle) > 100000
    sqlite = archive.read('lib/arm64-v8a/libexpo-sqlite.so')
    assert b'sqlcipher' in sqlite or b'sqlite3_key' in sqlite
final_log = root/'docs/android-0.2.0-final-input-build.log'
assert 'BUILD SUCCESSFUL' in final_log.read_text(encoding='utf-16' if final_log.read_bytes().startswith(b'\xff\xfe') else 'utf-8', errors='replace')
if target.exists():
    assert hashlib.sha256(target.read_bytes()).digest() == hashlib.sha256(source.read_bytes()).digest(), 'Preserve existing versioned preview; use a new version rather than overwrite.'
else:
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(source.read_bytes())
receipt = {
    'date': '2026-12-01', 'version': '0.2.0', 'versionCode': 2, 'schemaVersion': 1,
    'package': 'com.smartexpense.app', 'abi': 'arm64-v8a',
    'artifact': target.relative_to(root).as_posix(), 'bytes': target.stat().st_size,
    'sha256': hashlib.sha256(target.read_bytes()).hexdigest(),
    'embeddedBundleBytes': len(bundle), 'requiresMetro': False,
    'signing': 'existing repository development key, not owner production signing',
    'certificateSha256': certificate, 'previousArtifactPreserved': str(old.relative_to(root)),
    'previousArtifactSha256': hashlib.sha256(old.read_bytes()).hexdigest(),
    'automaticAndroidBackup': False, 'sqlcipherSymbolMarker': True,
    'physicalDeviceVerified': False, 'installedOnDevice': False,
    'buildLog': 'docs/android-0.2.0-final-input-build.log',
    'sourceFilesSha256': { name: hashlib.sha256((root/name).read_bytes()).hexdigest() for name in [
        'packages/core/src/parser.ts', 'packages/core/src/bank-layouts.ts', 'apps/mobile/src/app.tsx', 'apps/mobile/app.json'
    ]},
}
(root/'docs/android-0.2.0-artifact.json').write_text(json.dumps(receipt, indent=2)+'\n')
print(json.dumps({key: receipt[key] for key in ['artifact', 'bytes', 'sha256', 'embeddedBundleBytes']}))
