"""Prepare the already validated non-account features for the official site."""
import json,re,shutil,subprocess,sys,tempfile
from pathlib import Path
src,ops,out=map(lambda x:Path(x).resolve(),sys.argv[1:])
version='1.1.2'
with tempfile.TemporaryDirectory() as work:
    tools=Path(work)/'ops'
    shutil.copytree(ops,tools,ignore=shutil.ignore_patterns('__pycache__'))
    (tools/'stride-official-version.txt').write_text(version+'\n')
    p=tools/'stride_official_mannequins.py'
    old="strideInstallExerciseGallery();strideBindWakeEvents();bootProfile();"
    new="strideInstallStockCoach();strideInstallExerciseGallery();strideBindWakeEvents();bootProfile();"
    text=p.read_text()
    assert text.count(old)==2 and text.count(new)==1
    text=text.replace(new,"strideInstallStockCoach();strideInstallExerciseGallery();strideBindWakeEvents();").replace(old,"strideInstallExerciseGallery();strideBindWakeEvents();")
    p.write_text(text)
    subprocess.run([sys.executable,str(tools/'build-stride-official.py'),str(src),str(out),'--icon',str(tools/'official-icons')],check=True)
pilots=('backup-core.js','backup-ui.js','backup-google.js','backup-preview.js','backup-return.html','backup-return.js')
ix=out/'index.html'; h=ix.read_text()
for f in pilots:
    (out/f).unlink(missing_ok=True)
    tag=f'<script src="./{f}" defer></script>'
    h=h.replace(tag,'')
(out/'avatars-test.html').unlink(missing_ok=True)
h=h.replace('<title>STRIDE</title>','<title>OneStride</title>').replace('<h2>À propos de STRIDE</h2>','<h2>À propos de OneStride</h2>').replace('<small>STRIDE</small>','<small>OneStride</small>').replace('>STRIDE</h1>','>OneStride</h1>')
h=h.replace('Comment utiliser STRIDE,','Comment utiliser OneStride,').replace('Pense à STRIDE comme','Pense à OneStride comme').replace('STRIDE construit les séances','OneStride construit les séances').replace('Pour chaque exercice, STRIDE indique','Pour chaque exercice, OneStride indique')
h=h.replace('Le compte et sa sauvegarde restent disponibles sur les autres appareils.','Les profils sont stockés sur cet appareil. Fais une sauvegarde avant de retirer un profil.')
ix.write_text(h)
p=out/'sw.js'; js=p.read_text()
for f in pilots:
    js=js.replace(f"'./{f}',",'')
p.write_text(js)
p=out/'manifest.webmanifest'; manifest=json.loads(p.read_bytes())
manifest.update(name='OneStride',short_name='OneStride')
p.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
notes=[
'Chronos d’effort : le temps réel continue au-delà de l’objectif et figure dans le Journal.',
'Planche : chronomètre d’effort par série, avec repos entre séries.',
'Ressenti : « Ton ressenti » décrit l’effort effectué, pas un réglage de difficulté.',
'Repos entre exercices : ajouter ou retirer une série supplémentaire sans arrêter le chrono.',
'Aide / FAQ : le coach, le programme, les exercices et les données locales.',
'Profils : retrait de cet appareil uniquement, avec avertissement pour les données locales.'
]
p=out/'release-history.json'; hist=json.loads(p.read_bytes())
for e in hist['entries']:
    if e.get('version')==version:
        e['summary']=notes; e.pop('status',None)
p.write_text(json.dumps(hist,ensure_ascii=False,indent=2)+'\n')
p=out/'CHANGELOG.md'
t=p.read_text();i=t.find('## V'+version+'\n')
if i!=-1:
    j=t.find('\n## ',i+5)
    t=t[:i]+'## V'+version+'\n'+'\n'.join('- '+n for n in notes)+'\n'+(t[j:] if j!=-1 else '')
p.write_text(t.replace('# STRIDE —','# OneStride —'))
(out/'.nojekyll').touch()
assert '<title>OneStride</title>' in h
assert 'const strideStorageKey=\'stride-officiel-web-v1\'' in h
assert 'stride_v1_gyms?' in h and "gymAPI('demo_gyms?" not in h
assert all(f not in js and not (out/f).exists() for f in pilots)
assert not (out/'stride-exercise-avatar-atlas.js').exists() and '../animation-lab/' not in js
for f in re.findall(r"'([^']+)'",re.search(r'\.addAll\((\[.*?\])\)',js).group(1)):
    assert (out/f.split('?')[0]).exists(),f
print('OneStride 1.1.2 : fonctions validées, aucun pilote auth ni image Lab.')
