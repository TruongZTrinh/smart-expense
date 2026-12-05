"""Synthetic SmartExpenseDocsQA emulator only. Never selects a physical device."""
from pathlib import Path
import os,sys,subprocess,xml.etree.ElementTree as ET,re,json
root=Path(__file__).resolve().parents[1]
adb=Path(os.environ.get('ANDROID_HOME','D:/Android/Sdk'))/'platform-tools/adb.exe'
def run(*args,binary=False):
 p=subprocess.run([str(adb),'-s','emulator-5582',*args],capture_output=True,timeout=45)
 if p.returncode: raise RuntimeError(p.stderr.decode(errors='replace'))
 return p.stdout if binary else p.stdout.decode(errors='replace').strip()
assert run('shell','getprop','ro.kernel.qemu')=='1','Emulator only'
assert run('emu','avd','name').splitlines()[0]=='SmartExpenseDocsQA','Wrong synthetic AVD'
def nodes():
 run('shell','uiautomator','dump','/data/local/tmp/smart-expense-documents-qa.xml')
 return [n.attrib for n in ET.fromstring(run('shell','cat','/data/local/tmp/smart-expense-documents-qa.xml')).iter('node')]
def click(label,long=False):
 for n in nodes():
  if n.get('text','').casefold()==label.casefold() or n.get('content-desc','').casefold()==label.casefold():
   x1,y1,x2,y2=map(int,re.findall(r'\d+',n['bounds']))
   if x2>x1 and y2>y1:
    x,y=str((x1+x2)//2),str((y1+y2)//2)
    if long:run('shell','input','swipe',x,y,x,y,'850')
    else:run('shell','input','tap',x,y)
    return
 raise RuntimeError('Synthetic UI control not found: '+label)
mode=sys.argv[1]
if mode=='nodes':print(json.dumps([n for n in nodes() if n.get('text') or n.get('content-desc')]))
elif mode=='texts':print(json.dumps([{'text':n.get('text'),'desc':n.get('content-desc'),'bounds':n.get('bounds'),'id':n.get('resource-id')} for n in nodes() if n.get('text') or n.get('content-desc')]))
elif mode=='click':click(sys.argv[2])
elif mode=='longpress':click(sys.argv[2],True)
elif mode=='down':run('shell','input','swipe','540','1450','540','450','400')
elif mode=='up':run('shell','input','swipe','540','450','540','1450','400')
elif mode=='back':run('shell','input','keyevent','4')
elif mode=='type':run('shell','input','text',sys.argv[2])
elif mode=='fill':
 for n in nodes():
  if n.get('class')=='android.widget.EditText' and n.get('content-desc')==sys.argv[2]:
   x1,y1,x2,y2=map(int,re.findall(r'\d+',n['bounds']));assert x2>x1 and y2>y1
   run('shell','input','tap',str((x1+x2)//2),str((y1+y2)//2))
   run('shell','input','keycombination','113','29')
   run('shell','input','text',sys.argv[3]);break
 else:raise RuntimeError('Synthetic input not found: '+sys.argv[2])

elif mode=='screenshot':
 p=(root/sys.argv[2]).resolve();assert p.is_relative_to((root/'docs/screenshots').resolve());p.write_bytes(run('exec-out','screencap','-p',binary=True))
elif mode=='start':run('shell','am','start','-n','com.smartexpense.app/.MainActivity')
else:raise RuntimeError('Unknown QA operation')
