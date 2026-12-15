#!/usr/bin/env python3
"""Stage only already-approved exercise illustrations on the exact Official r75 build."""
import argparse, hashlib, json, re, subprocess
from pathlib import Path

p = argparse.ArgumentParser()
p.add_argument('site', type=Path)
sources = p.add_mutually_exclusive_group(required=True)
sources.add_argument('--source-repo', type=Path)
sources.add_argument('--local-assets', type=Path, help='Local isolated rehearsal with the same Git blob integrity checks')
args = p.parse_args()
root = args.site.resolve()
lock = json.loads(Path(__file__).with_name('approved-exercise-art-r80.json').read_text())
hashes = {
    'index.html': 'a61f2411fa85f4f0e1578763ef51538dfa920119b19cb078b0b158f368a84008',
    'sw.js': '8c39106d9d95158ada3feb8deceb258701802b7c905fc09c15f81db0ae61eec0',
    'VERSION': '091d55b64de2013341ba60beea22ca1392e1c258d68ff2aa2e8f901cf9723d63',
    'BUILD_REVISION': '3d4341b573a5f0b1b76f3c37086bc51ef2bab0d143f9605286ff8f63081944d7',
    'CHANGELOG.md': 'e9193d45a4116abf08de3445b46c9143fd90130c27e427f9fcf1f565f212d455',
    'release-history.json': 'aef1fc1324e8cbaa30e3b95d109414dbea48e68590820223b72268ceb71b8a10',
    'exercise-mannequins-v7.js': 'adb6c9e0b7bc7dea11dde111411af4f9dc5e460889603ac8f684ee98913cb645',
    'stride-session-ui.27d56043698e.js': '27d56043698e1212dd60a1f7f9e67a80a5bcc17ae323080e1bc1972c266a4d6b',
    'stride-offline-media.js': '709bc4bb84b203ef85d04ef30fb19ba9e7f31e063469589b1828ef24c9b534ad',
    'stride-coach-stock.0944b0f6058e.js': '0944b0f6058ea6b8aaa140c4139aa4b78af5e7ea7070b231cacd1d9cf9db9dad',
    'manifest.webmanifest': '7da1ed219ba174357d7c767c760af20cd6d5b93f75173d3af34426569cc41229',
}
sha = lambda b: hashlib.sha256(b).hexdigest()
git_blob = lambda b: hashlib.sha1(f'blob {len(b)}\0'.encode() + b).hexdigest()
content = {}
for path, digest in hashes.items():
    b = (root/path).read_bytes()
    if sha(b) != digest:
        raise ValueError(f'Unexpected Official r75 input: {path}')
    content[path] = b.decode('utf-8')
def once(s, old, new):
    if s.count(old) != 1:
        raise ValueError('Unexpected scoped token: ' + old)
    return s.replace(old, new, 1)

assert lock['sourceCommit'] == '042497dd514495f59de2bd50de0771a8b049e3da'
assert lock['sourceOfficial'] == '717181c5ba83c1b3c995649d58ee3f03bed373e7'
assert (lock['version'], lock['revision']) == ('1.2.20','r80')
assert set(lock['avatars']) == {'emerald-h','emerald-f','amethyst-h','amethyst-f'}
assert len(lock['files']) == 393
assert all(len(p['entries']) == 104 and len(p['files']) == (99 if who=='amethyst-f' else 98) for who,p in lock['avatars'].items())
assert not any(k in a['entries'] for k in ('smithsquat','smithbench','barpullover','reverse-lunge','split-squat','rdl','sideplank','farmcarry') for a in lock['avatars'].values())

# Validate every byte before any writes to the isolated build. No Lab access at runtime.
by_file = {}
for name, expected in lock['files'].items():
    if not re.fullmatch(r'(?:emerald-|amethyst-[hf]-)[a-zA-Z0-9-]+\.webp', name):
        raise ValueError('Unexpected illustration path: '+name)
    if args.source_repo:
        b = subprocess.check_output(['git', '-C', str(args.source_repo), 'show',
                                     lock['sourceCommit']+':animation-lab/exercise-images/'+name])
    else:
        b = (args.local_assets/name).read_bytes()
    if b[:4] != b'RIFF' or b[8:12] != b'WEBP' or git_blob(b) != expected:
        raise ValueError('Illustration hash mismatch: '+name)
    by_file[name] = b

old_renderer = 'stride-session-ui.27d56043698e.js'
js = content[old_renderer]
start = js.index("const strideAvatarImageRoot=")
end = js.index("let stridePoseClipId",start)
old_groups = js[js.index(" const grouped=",start):js.index(" const make=",start)]
prefix = """const strideOfficialArtRoot='./exercise-art/approved-r80/';
function strideOfficialCharacterArt(){
 if(typeof d==='undefined'||typeof d?.theme!=='string'||typeof strideTheme!=='function'||typeof stridePowerCharacter!=='function')return null;
 const theme=strideTheme(d.theme),slug=theme==='green'?'emerald':theme==='purple'?'amethyst':'';
 if(!slug)return null;
 const sex=stridePowerCharacter(theme,d.powerCharacter);
 return window.STRIDE_OFFICIAL_APPROVED_ART?.[slug+'-'+(sex==='female'?'f':'h')]||null;
}
function strideAvatarAtlasEntry(k){
 if(typeof E==='undefined'||!Object.hasOwn(E,k))return null;
 const pack=strideOfficialCharacterArt();
 if(!pack)return null;
"""
suffix = """ const make=(key,title='')=>{
  if(!Object.hasOwn(pack.entries,key))return [];
  return pack.entries[key].map(([file,x,w,total,height,phase])=>({
   url:strideOfficialArtRoot+file,label:[title,phase].filter(Boolean).join(' · ')||'Illustration',pose:[x,w,total,height]
  }));
 };
 const images=Object.hasOwn(grouped,k)?grouped[k].flatMap((title,i)=>make(k+'-'+(i+1),title)):make(k);
 return images.length?{art:true,images}:null;
}
"""
js=js[:start]+prefix+old_groups+suffix+js[end:]
# The already-shipped mannequin wrapper remains unchanged for all unapproved characters.
a=js.index(" if(window.STRIDE_DEMO_EXERCISE_ATLAS){")
b=js.index(" else {\n  const legacyCard",a)
js=js[:a]+" {"+js[b+len(" else {"):]

hook=""" if(window.STRIDE_OFFICIAL_APPROVED_ART){
  const legacyEntry=strideMannequinEntry,legacyCard=strideMediaCard,legacyThumb=strideMediaThumb;
  strideMannequinEntry=k=>strideAvatarAtlasEntry(k)||legacyEntry(k);
  strideMediaCard=k=>{const a=strideAvatarAtlasEntry(k);return a?strideAvatarCard(k,a):legacyCard(k)};
  strideMediaThumb=k=>{const a=strideAvatarAtlasEntry(k)?.images[0];return a?'<span class="stride-exercise-thumb">'+stridePoseSvg(a.url,a.pose,'aria-hidden="true"')+'</span>':legacyThumb(k)};
 }
"""
js=once(js, " const fallback=window.viewMachine;",hook+"\n const fallback=window.viewMachine;")
assert '../animation-lab' not in js and 'STRIDE_DEMO_EXERCISE_ATLAS' not in js

old_offline='stride-offline-media.js'
off=once(content[old_offline],"  const urls=[...new Set(", "  const selected=typeof strideOfficialCharacterArt==='function'?strideOfficialCharacterArt():null;\n  const urls=[...new Set(")
off=once(off,"Object.values(window.STRIDE_DEMO_EXERCISE_ATLAS||{}).map(v=>new URL('../animation-lab/exercise-images/'+v[0],location.href).href)",
         "(selected?.files||[]).map(file=>new URL('./exercise-art/approved-r80/'+file,location.href).href)")
assert '../animation-lab' not in off
atlas='/* Officielle : illustrations d’exercices approuvées, copiées localement. */\nwindow.STRIDE_OFFICIAL_APPROVED_ART='+json.dumps(lock['avatars'],ensure_ascii=False,separators=(',',':'))+';\n'
atlas_name='stride-official-art-r80.'+sha(atlas.encode())[:12]+'.js'
renderer='stride-session-ui.'+sha(js.encode())[:12]+'.js'
offline='stride-offline-media.'+sha(off.encode())[:12]+'.js'

html=once(content['index.html'],'name="application-version" content="1.2.15"', 'name="application-version" content="1.2.20"')
html=once(html,'<script src="./'+old_renderer+'"></script>','<script src="./'+atlas_name+'"></script><script src="./'+renderer+'"></script>')
html=once(html,'<script src="./'+old_offline+'"></script>','<script src="./'+offline+'"></script>')

sw=once(content['sw.js'], 'stride-officiel-shell-v1.2.15-catalogue-5-accueil-1-officiel-compte-v26-restore1',
                         'stride-officiel-shell-v1.2.20-r80-art')
sw=once(sw, "'./"+old_renderer+"'", "'./"+atlas_name+"','./"+renderer+"'")
sw=once(sw, "'./"+old_offline+"'", "'./"+offline+"'")
sw=once(sw, "  if(url.origin===location.origin&&(url.pathname.startsWith(new URL('./avatar-pack/v1/'",
"""  if(url.origin===location.origin&&url.pathname.startsWith(new URL('./exercise-art/approved-r80/',self.location).pathname)&&url.pathname.endsWith('.webp')){
   e.respondWith(caches.open(MEDIA).then(async c=>{const saved=await c.match(r);if(saved)return saved;const response=await fetch(r);if(response.ok)await c.put(r,response.clone()).catch(()=>{});return response;}));return;
  }
  if(url.origin===location.origin&&(url.pathname.startsWith(new URL('./avatar-pack/v1/'""")
assert 'stride-officiel-illustrations-v7-1' in sw and 'stride-officiel-avatars-v1' in sw

notes=[
  'Les illustrations validées de Viren (Émeraude Homme), Sylva (Émeraude Femme), Noctis (Améthyste Homme) et Vespera (Améthyste Femme) remplacent leurs mannequins sur les exercices déjà disponibles.',
  'La montée sur step de Viren et Vespera montre le départ et le retour au sol des deux côtés. Le vélo et l’elliptique sont en image fixe.',
  'Le Coach, les programmes, le journal et les autres personnages ne changent pas.',
]
log=once(content['CHANGELOG.md'],'## V1.2.15\n','## V1.2.20\n'+''.join('- '+n+'\n' for n in notes)+'\n## V1.2.15\n')
history=json.loads(content['release-history.json'])
assert history['currentVersion']=='1.2.15'
history['currentVersion']='1.2.20'
history['entries'].insert(0,{'version':'1.2.20','displayVersion':'1.2.20','summary':notes})
out={'index.html':html,'sw.js':sw,'VERSION':'1.2.20\n','BUILD_REVISION':'r80\n','CHANGELOG.md':log,
     'release-history.json':json.dumps(history,ensure_ascii=False,indent=2)+'\n', atlas_name:atlas,renderer:js,offline:off}
media=root/'exercise-art'/'approved-r80'
media.mkdir(parents=True,exist_ok=False)
for f,b in by_file.items():
    (media/f).write_bytes(b)
(media/'manifest.json').write_text(json.dumps({'sourceCommit':lock['sourceCommit'],'files':{f:sha(b) for f,b in by_file.items()}},indent=2)+'\n')
for f,s in out.items():
    p=root/f
    # Avoid following an input symlink into the original exact baseline.
    if p.is_symlink():p.unlink()
    p.write_text(s)
for f in (*out, 'exercise-art/approved-r80/manifest.json'):
    print(sha((root/f).read_bytes()), f)
print('Officielle image-only:',len(by_file),'WebP, 104 fiches compatibles par personnage, 4 personnages.')
