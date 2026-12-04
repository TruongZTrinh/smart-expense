"""Stage new 0.3.0 previews only; preserve prior APKs and refuse overwriting artifacts."""
from pathlib import Path
import argparse,hashlib,json,os,shutil,subprocess,zipfile
root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser();parser.add_argument('platform',choices=['android','web']);parser.add_argument('--apk',type=Path,help='Previously built product-local ARM64 candidate, kept while building emulator ABI');args=parser.parse_args()
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def save(p,data): p.write_text(json.dumps(data,indent=2)+'\n',encoding='utf-8')
head=subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()
if args.platform=='android':
 sdk=Path(os.environ.get('ANDROID_HOME','D:/Android/Sdk'))/'build-tools/36.0.0'
 source=(args.apk.resolve() if args.apk else root/'apps/mobile/android/app/build/outputs/apk/release/app-release.apk')
 assert source.resolve().is_relative_to(root.resolve()),'APK must stay inside this product'
 target=root/'artifacts/android/smart-expense-0.3.0-preview-arm64.apk'
 previous=root/'artifacts/android/smart-expense-0.2.0-preview-arm64.apk'
 expected='db7697c8957acdbf266980cd940702020a2ef8aa2e38f97647b93ad982944fb4'
 assert digest(previous)==expected,'Prior preview changed'
 badging=subprocess.check_output([str(sdk/'aapt.exe'),'dump','badging',str(source)],text=True)
 assert "name='com.smartexpense.app' versionCode='3' versionName='0.3.0'" in badging
 assert "native-code: 'arm64-v8a'" in badging and "x86_64" not in badging
 def signature(p):
  result=subprocess.check_output([str(sdk/'apksigner.bat'),'verify','--print-certs',str(p)],text=True)
  return next(line.split(': ',1)[1] for line in result.splitlines() if 'certificate SHA-256 digest:' in line)
 signer=signature(source); assert signer==signature(previous),'Signing identity changed'
 with zipfile.ZipFile(source) as z:
  bundle=z.read('assets/index.android.bundle');assert len(bundle)>100000
  native=z.read('lib/arm64-v8a/libexpo-sqlite.so');assert b'sqlcipher' in native or b'sqlite3_key' in native
 assert not target.exists(),'Versioned artifact exists; never overwrite'
 target.parent.mkdir(parents=True,exist_ok=True)
 with target.open('xb') as out: out.write(source.read_bytes())
 receipt={'date':'2026-12-04','version':'0.3.0','versionCode':3,'package':'com.smartexpense.app','abi':'arm64-v8a','schemaVersion':1,'artifact':target.relative_to(root).as_posix(),'sha256':digest(target),'bytes':target.stat().st_size,'sourceCommit':head,'certificateSha256':signer,'sameSignerAsPrevious':True,'previousArtifactSha256':digest(previous),'embeddedBundleBytes':len(bundle),'requiresMetro':False,'sqlcipherMarker':True,'signing':'Existing development certificate; no owner production signing','physicalDeviceVerified':False}
 save(root/'docs/android-0.3.0-artifact.json',receipt)
else:
 source=root/'apps/web/out';target=root/'artifacts/web/smart-expense-web-0.3.0'
 assert (source/'pdf/pdf.worker.min.mjs').is_file() and (source/'sw.js').is_file()
 target.mkdir(parents=True,exist_ok=False)
 shutil.copytree(source,target/'out')
 shutil.copyfile(root/'apps/web/scripts/serve.mjs',target/'serve.mjs')
 (target/'start-preview.cmd').write_text('@echo off\ncd /d "%~dp0"\nnode serve.mjs\npause\n')
 (target/'README.txt').write_text('Smart Expense 0.3.0 local web preview. Requires Node 22. Run start-preview.cmd; open http://127.0.0.1:3100. Keep out/ intact. Separate local encrypted vault; no sync. See source docs/RELEASE_0.3.0.md. Development preview, physical/native acceptance and owner signing not provided.\n')
 files={p.relative_to(target).as_posix():digest(p) for p in sorted(target.rglob('*')) if p.is_file()}
 receipt={'date':'2026-12-04','version':'0.3.0','platform':'web-static','artifact':target.relative_to(root).as_posix(),'sourceCommit':head,'files':files,'nodeBundled':False,'requiresHttpsOrLocalhost':True,'published':False}
 save(root/'docs/web-0.3.0-artifact.json',receipt)
print(json.dumps({k:v for k,v in receipt.items() if k not in ['files']}))
