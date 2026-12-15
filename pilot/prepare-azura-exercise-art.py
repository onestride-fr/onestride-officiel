#!/usr/bin/env python3
"""Second, additive image-only overlay. Run after all unchanged r80 gates."""
import argparse, hashlib, json, re, subprocess
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument('site',type=Path)
sources=p.add_mutually_exclusive_group(required=True)
sources.add_argument('--source-repo',type=Path)
sources.add_argument('--local-assets',type=Path)
args=p.parse_args()
root=args.site.resolve()
PIN='8f3cca0be5144f4168528cf62a0d287afab54470'
REG='b2cfdc5a99d1a547010a02b422fcafcfb86ccd69'
def sha(b): return hashlib.sha256(b).hexdigest()
def blob(b): return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def read(name): return (root/name).read_bytes()
def source(name):
    if args.source_repo:
        return subprocess.check_output(['git','-C',str(args.source_repo),'show',PIN+':animation-lab/exercise-images/'+name])
    path=args.local_assets/name
    return path.read_bytes()
def once(s,old,new):
    if s.count(old)!=1: raise ValueError('Unexpected scoped token: '+old)
    return s.replace(old,new,1)
prev={
 'index.html':'1a86bf628970b59559ff7dbb46b8b7c708273b2fd7851ec287cddbf1a8703eaa',
 'sw.js':'734ac92aab5ca31bb1dba2b1aaef13286fca8206b75eecd0c85a466f1fbf4de3',
 'stride-official-art-r80.3e83c27f0c2e.js':'3e83c27f0c2e68f1b20f5865ff47289083ef20c99e0663d014069ff79471ceac',
 'stride-session-ui.3b73e08123c1.js':'3b73e08123c1f8b9152ec126975e1ccc987be8f555c7a7e8b229dbee8f774cc3',
 'stride-offline-media.744a4c05a486.js':'744a4c05a4860394645fe11c6e7397172cc6336cbcf7f4ef171eae4cc423a3f6',
 'exercise-art/approved-r80/manifest.json':'e6fd445e1274711d482cff58f8609789133415adb336614242e667c319f9192b',
 'stride-coach-stock.0944b0f6058e.js':'0944b0f6058ea6b8aaa140c4139aa4b78af5e7ea7070b231cacd1d9cf9db9dad',
 'manifest.webmanifest':'7da1ed219ba174357d7c767c760af20cd6d5b93f75173d3af34426569cc41229',
}
for path, digest in prev.items():
    if sha(read(path))!=digest: raise ValueError('Unexpected r80 input: '+path)
prior=json.loads(read('exercise-art/approved-r80/manifest.json'))
for file, digest in prior['files'].items():
    if sha(read('exercise-art/approved-r80/'+file))!=digest: raise ValueError('Unexpected r80 image: '+file)
lock=json.loads(Path(__file__).with_name('approved-exercise-art-r80.json').read_text())
raw=source('review.js')
if blob(raw)!=REG: raise ValueError('Unexpected Azura registry')
rows={m.group(1):json.loads(m.group(2)) for m in re.finditer(r"^ 'sapphire-f:([^']+)':(\{.*\}),?$",raw.decode(),re.M)}
keys=lock['avatars']['amethyst-f']['entries']
if len(rows)!=112 or len(keys)!=104 or any(k not in rows for k in keys): raise ValueError('Unexpected compatible key scope')
assert rows['stepup']['rev']==4 and rows['strideCorePlay-2']['rev']==3 and rows['reverse-lunge']['rev']==3
def dimensions(b):
    if b[:4]!=b'RIFF' or b[8:12]!=b'WEBP': raise ValueError('Not WebP')
    typ=b[12:16]; q=b[20:]
    if typ==b'VP8X': return tuple(int.from_bytes(q[i:i+3],'little')+1 for i in (4,7))
    if typ==b'VP8 ' and q[3:6]==b'\x9d\x01\x2a': return tuple(int.from_bytes(q[i:i+2],'little') & 0x3fff for i in (6,8))
    if typ==b'VP8L' and q[0]==0x2f:
        bits=int.from_bytes(q[1:5],'little')
        return (bits & 0x3fff)+1, ((bits>>14)&0x3fff)+1
    raise ValueError('Unknown WebP framing')
files={}
def art(name):
    if not re.fullmatch(r'sapphire-f-[a-zA-Z0-9-]+\.webp',name): raise ValueError('Unexpected Azura path')
    if name not in files: files[name]=source(name)
    return dimensions(files[name])
entries={}
for key in keys:
    row=rows[key]; name=row['file']; n=row['columns']; w,h=art(name)
    assert (w,h)==(row['width'],row['height']) and n in (1,2,3) and w%n==0
    labels=row.get('labels',[])
    seq=[[name,i*w//n,w//n,w,h,labels[i] if i<len(labels) else ''] for i in range(n)]
    if row.get('oppositeFile'):
        file=row['oppositeFile']; ow,oh=art(file)
        opposite=[file,0,ow,ow,oh,labels[n]]
        if n==2 and labels[:2]==['Centre','Côté A']: seq.append(seq[0])
        seq.append(opposite)
    if row.get('playSequence'): seq=[seq[i] for i in row['playSequence']]
    entries[key]=seq
assert len(entries['stepup'])==8 and all(len(entries[k])==1 for k in ('bike','ergellip','cardio-2'))
assert 'reverse-lunge' not in entries
asset_root='./exercise-art/approved-r81/'
old_atlas,old_ui,old_offline=list(prev)[2:5]
atlas='/* Officielle : illustrations Azura uniquement. */\nwindow.STRIDE_OFFICIAL_AZURA_ART='+json.dumps({'entries':entries,'files':list(files)},ensure_ascii=False,separators=(',',':'))+';\n'
ui=once(read(old_ui).decode()," if(!slug)return null;"," if(theme==='blue'&&stridePowerCharacter(theme,d.powerCharacter)==='female')return window.STRIDE_OFFICIAL_AZURA_ART||null;\n if(!slug)return null;")
ui=once(ui,'url:strideOfficialArtRoot+file',"url:(pack===window.STRIDE_OFFICIAL_AZURA_ART?'"+asset_root+"':strideOfficialArtRoot)+file")
off=once(read(old_offline).decode(),"new URL('./exercise-art/approved-r80/'+file,location.href)","new URL((selected===window.STRIDE_OFFICIAL_AZURA_ART?'"+asset_root+"':'./exercise-art/approved-r80/')+file,location.href)")
def address(stem,c): return stem+'.'+sha(c.encode())[:12]+'.js'
names=[address('stride-official-art-r81',atlas),address('stride-session-ui',ui),address('stride-offline-media',off)]
html=once(read('index.html').decode(),'name="application-version" content="1.2.20"','name="application-version" content="1.2.21"')
html=once(html,'<script src="./'+old_atlas+'"></script>','<script src="./'+old_atlas+'"></script><script src="./'+names[0]+'"></script>')
sw=once(read('sw.js').decode(),'stride-officiel-shell-v1.2.20-r80-art','stride-officiel-shell-v1.2.21-r81-art')
sw=once(sw,"'./"+old_atlas+"'","'./"+old_atlas+"','./"+names[0]+"'")
for old,new in zip((old_ui,old_offline),names[1:]):
    html=once(html,'./'+old+'"','./'+new+'"')
    sw=once(sw,"'./"+old+"'","'./"+new+"'")
sw=once(sw,"url.pathname.startsWith(new URL('./exercise-art/approved-r80/',self.location).pathname)","(url.pathname.startsWith(new URL('./exercise-art/approved-r80/',self.location).pathname)||url.pathname.startsWith(new URL('"+asset_root+"',self.location).pathname))")
note='Les illustrations validées d’Azura (Saphir Femme) remplacent ses mannequins sur les exercices déjà disponibles. Le Coach, les programmes, le journal et les autres personnages ne changent pas.'
changelog=once(read('CHANGELOG.md').decode(),'## V1.2.20\n','## V1.2.21\n- '+note+'\n\n## V1.2.20\n')
history=json.loads(read('release-history.json'))
assert history['currentVersion']=='1.2.20'
history['currentVersion']='1.2.21'
history['entries'].insert(0,{'version':'1.2.21','displayVersion':'1.2.21','summary':[note]})
out={'index.html':html,'sw.js':sw,'VERSION':'1.2.21\n','BUILD_REVISION':'r81\n',
 'CHANGELOG.md':changelog,'release-history.json':json.dumps(history,ensure_ascii=False,indent=2)+'\n',
 **dict(zip(names,(atlas,ui,off)))}
folder=root/'exercise-art'/'approved-r81'
folder.mkdir(parents=True,exist_ok=False)
for f,b in files.items(): (folder/f).write_bytes(b)
(folder/'manifest.json').write_text(json.dumps({'sourceCommit':PIN,'registryBlob':REG,'files':{f:sha(b) for f,b in files.items()}},indent=2)+'\n')
for f,s in out.items():
    path=root/f
    if path.is_symlink(): path.unlink()
    path.write_text(s)
for f in (*out,'exercise-art/approved-r81/manifest.json'): print(sha(read(f)),f)
print('Officielle image-only Azura:',len(files),'WebP; 104 fiches compatibles ; 8 fiches inactives exclues.')
