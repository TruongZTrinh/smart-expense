"""Portable, bounded Android release build. Never stages over a preview artifact.

Set JAVA_HOME (JDK21) and ANDROID_HOME/ANDROID_SDK_ROOT, then run from any cwd:
python scripts/build-android-preview.py [--offline]
After cloning/moving dependencies, first run pnpm install --frozen-lockfile.
"""
from pathlib import Path
import argparse, json, os, shutil, subprocess, time
root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--offline', action='store_true')
parser.add_argument('--arch', choices=['arm64-v8a','x86_64','arm64-v8a,x86_64'], default='arm64-v8a', help='Default is owner-preview ARM64; x86_64 is for isolated emulator QA.')
parser.add_argument('--timeout', type=int, default=1200)
parser.add_argument('--low-memory', action='store_true', help='Use one Gradle worker and a bounded 1 GiB heap while other projects are active.')
args = parser.parse_args()
android = root / 'apps/mobile/android'
if not (android/'gradlew.bat').exists():
    raise SystemExit('Generate the native project first: pnpm --dir apps/mobile exec expo prebuild --platform android --no-install (never --clean against an existing signing setup).')
env = dict(os.environ)
if not env.get('JAVA_HOME') or not (env.get('ANDROID_HOME') or env.get('ANDROID_SDK_ROOT')):
    raise SystemExit('Set JAVA_HOME to JDK21 and ANDROID_HOME or ANDROID_SDK_ROOT to your SDK.')
env['PATH'] = str(Path(env['JAVA_HOME'])/'bin') + os.pathsep + env['PATH']
env['NODE_ENV'] = 'production'
# Remove only the generated settings cache which otherwise retains old workspace paths.
generated = android/'build/generated/autolinking/autolinking.json'
if generated.exists():
    assert generated.resolve().is_relative_to((android/'build/generated').resolve())
    assert not generated.is_symlink() and generated.is_file()
    generated.unlink()
# Apply the same idempotent tracked config plugin to an existing generated project.
apply = "const fs=require('node:fs'),p=require('node:path');const plugin=require('./apps/mobile/plugins/withPortableNativeBuild.js');const f=p.join('apps/mobile/android/build.gradle');fs.writeFileSync(f,plugin.configure(fs.readFileSync(f,'utf8')));"
subprocess.run(['node','-e',apply],cwd=root,env=env,check=True)
command = ['cmd.exe','/d','/c','gradlew.bat',':app:assembleRelease',f'-PreactNativeArchitectures={args.arch}','-Porg.gradle.parallel=false','-Pkotlin.compiler.execution.strategy=in-process',('-Dorg.gradle.jvmargs=-Xmx1024m -XX:MaxMetaspaceSize=512m' if args.low_memory else '-Dorg.gradle.jvmargs=-Xmx1536m -XX:MaxMetaspaceSize=768m'),('--max-workers=1' if args.low_memory else '--max-workers=2'),'--no-daemon','--no-configuration-cache']
if args.offline: command.append('--offline')
out=root/'docs/builds';out.mkdir(parents=True,exist_ok=True)
stamp=time.strftime('%Y%m%d-%H%M%S');log=out/f'android-{stamp}.log'
start=time.time()
with log.open('wb') as output:
    process=subprocess.Popen(command,cwd=android,env=env,stdout=output,stderr=subprocess.STDOUT)
    try: code=process.wait(timeout=args.timeout)
    except subprocess.TimeoutExpired:
        subprocess.run(['taskkill','/PID',str(process.pid),'/T','/F'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        code=124
receipt={'architecture':args.arch,'command':command,'exitCode':code,'seconds':round(time.time()-start,2),'log':str(log.relative_to(root)),'output':'apps/mobile/android/app/build/outputs/apk/release/app-release.apk','versionedArtifactsModified':False}
(out/f'android-{stamp}.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps(receipt));raise SystemExit(code)
