from pathlib import Path
import json
import sys

def update_badges(h,demo=False):
 def one(a,b):
  nonlocal h
  assert h.count(a)==1,(a,h.count(a))
  h=h.replace(a,b)
 one("function journalSessionLabel(x){", """function strideSharedJournalKind(x){return x?.isSharedWorkout||x?.sharedInviteId||x?.once?.shared===true||x?.once?.incomingId?'Séance ponctuelle partagée':'Séance ponctuelle'}
function journalSessionLabel(x){""")
 if demo:
  one("(x.once.shared?'Séance ponctuelle partagée':'Séance ponctuelle')+' · '+sessionStatusLabel(x)","strideSharedJournalKind(x)+(x.sharedPeer?' avec '+x.sharedPeer:'')+' · '+sessionStatusLabel(x)")
  one("""'<span class="stride-once-badge">'+(x.once.shared?'Séance ponctuelle partagée':'Séance ponctuelle')+'</span>'""","""'<span class="stride-once-badge">'+esc(strideSharedJournalKind(x))+'</span>'+(x.sharedPeer?'<small>Avec '+esc(x.sharedPeer)+'</small>':'')""")
  one("d.active={once:{focus:q.focus,easy:q.easy,effort:strideOnceEffort(q),effortApplied:spec.effortApplied,noArm:q.noArm,noJump:q.noJump,shared:!!q.sharedPlan}","d.active={...(q.sharedPlan?{sharedPeer:(q.sharedRecipients||[]).join(', ')}:{}),once:{focus:q.focus,easy:q.easy,effort:strideOnceEffort(q),effortApplied:spec.effortApplied,noArm:q.noArm,noJump:q.noJump,shared:!!q.sharedPlan}")
 else:
  one("""'<span class="stride-once-badge">Séance ponctuelle</span>'""","""'<span class="stride-once-badge">'+esc(strideSharedJournalKind(x))+'</span>'+(x.sharedPeer?'<small>Avec '+esc(x.sharedPeer)+'</small>':'')""")
  one("(x.isSharedWorkout?'Séance ponctuelle partagée'+(x.sharedPeer?' avec '+x.sharedPeer:''):'Séance ponctuelle')+' · '+sessionStatusLabel(x)","strideSharedJournalKind(x)+(x.sharedPeer?' avec '+x.sharedPeer:'')+' · '+sessionStatusLabel(x)")
 one("d.active.once?'Bilan · Séance ponctuelle':'Ton bilan de séance'","d.active.once?'Bilan · '+strideSharedJournalKind(d.active):'Ton bilan de séance'")
 return h

def publish(out):
 index=out/'index.html'; index.write_text(update_badges(index.read_text()).replace('name="application-version" content="1.2.1"','name="application-version" content="1.2.2"'))
 sw=out/'sw.js';sw.write_text(sw.read_text().replace("shell-v1.2.1-catalogue","shell-v1.2.2-catalogue",1))
 (out/'VERSION').write_text('1.2.2\n')
 (out/'BUILD_REVISION').write_text('r62\n')
 note='Le Journal et le bilan identifient les séances ponctuelles partagées, même lorsqu’elles ont été annulées.'
 hp=out/'release-history.json';hist=json.loads(hp.read_text());hist['currentVersion']='1.2.2'
 hist['entries'].insert(0,{'version':'1.2.2','displayVersion':'1.2.2','summary':[note]})
 hp.write_text(json.dumps(hist,ensure_ascii=False,indent=2)+'\n')
 cp=out/'CHANGELOG.md';change=cp.read_text();i=change.index('## V')
 cp.write_text(change[:i]+'## V1.2.2\n\n- '+note+'\n\n'+change[i:])

if __name__=='__main__':
 publish(Path(sys.argv[1]))
