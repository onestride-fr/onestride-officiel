def once_preview_home(h):
    before = ("a?'show(&quot;journey&quot;)':once.done?'show(&quot;history&quot;)':'strideOnceDialog()'")
    after = before.replace("strideOnceDialog()", "stridePreviewPreparedOnce()")
    assert h.count(before) == 1
    h = h.replace(before, after)
    before = "esc(once.done?once.status:'Hors programme')"
    assert h.count(before) == 1
    h = h.replace(before, "esc(once.done?once.status:a?'Hors programme':'Hors programme · Voir les exercices')")
    before = 'aria-label="Retour au parcours" onclick="this.closest('
    start = h.index('function stridePreviewPreparedOnce(){')
    end = h.index('function journeyMarkup(', start)
    assert h[start:end].count(before) == 1
    return h[:start] + h[start:end].replace(before, 'aria-label="Fermer l’aperçu" onclick="this.closest(') + h[end:]

def once_preview(h):
    def patch(a,b):
        nonlocal h
        assert h.count(a)==1,a
        h=h.replace(a,b)
    patch('function journeyMarkup(p,a,h){',r"""function stridePreviewPreparedOnce(){
 const q=d.strideOnce;
 if(!q||q.done||d.active)return;
 const dlgId='strideUpcomingSession';
 document.getElementById(dlgId)?.remove();
 const selector=document.createElement('template');selector.innerHTML=routeDuration();
 const target=Number(selector.content.querySelector('select')?.value)||strideDefaultDuration();
 const spec=strideOncePrescription(target,q,true);
 const entries=spec.valid?spec.plan.map(k=>{
  const dose=spec.details?.[k];
  const seconds=spec.videoMeta?.[k]?.seconds||Math.round((dose?.minutes||0)*60);
  const label=isTimed(k)?(seconds?journalDuration(seconds):''):dose?.sets?dose.sets+' série'+(dose.sets>1?'s':'')+(strideTimedSeries(k)?' × '+strideHoldSeconds(dose)+' s':dose.reps?' × '+dose.reps+' rép.':''):'';
  return stridePreviewExercise(k,label);
 }).join(''):'';
 const dlg=document.createElement('dialog');dlg.id=dlgId;dlg.setAttribute('aria-labelledby','strideOncePreviewTitle');
 dlg.innerHTML='<header class="programheader"><button type="button" aria-label="Retour au parcours" onclick="this.closest(\'dialog\').close()">‹</button><h2 id="strideOncePreviewTitle">Séance ponctuelle · Aperçu</h2></header>'+
 '<p>'+esc(strideOnceGoals[q.focus]||'Séance ponctuelle')+' · '+esc(strideOnceEffortLabel(q))+'</p>'+
 '<p>'+esc(strideGymLabel(gymName()))+' · '+target+' min choisies'+(spec.valid?' · ≈ '+Math.round(spec.duration)+' min prévues':'')+'</p>'+
 (entries?'<p>La séance n’est pas lancée. Touche un exercice pour voir ses consignes. Le coach peut ajuster la séance au départ.</p>'+entries:'<p>'+esc(spec.warnings?.[0]||'Aucun exercice compatible avec les réglages actuels.')+'</p>')+
 btn('Fermer','this.closest("dialog").close()');
 dlg.addEventListener('close',()=>dlg.remove(),{once:true});document.body.appendChild(dlg);dlg.showModal();
}
function journeyMarkup(p,a,h){""")
    patch("if(a&&p)return html+'<section class=\"journey-summary\">",
      """if(!a&&d.strideOnce&&!d.strideOnce.done){const q=d.strideOnce;html+='<section class="journey-summary"><small>HORS PROGRAMME</small><h2>Séance ponctuelle prête</h2><p>'+esc((strideOnceGoals[q.focus]||'Séance ponctuelle')+' · '+strideOnceEffortLabel(q))+'</p>'+btn('Voir les exercices','stridePreviewPreparedOnce()')+'</section>';}
if(a&&p)return html+'<section class="journey-summary">""")
    patch('let selected=Number(d.lastDuration)||strideDefaultDuration();',
          'let selected=Number(d.strideOnce&&!d.strideOnce.done?d.strideOnce.duration:d.lastDuration)||strideDefaultDuration();')
    return once_preview_home(h)

if __name__=='__main__':
    import sys
    from pathlib import Path
    p=Path(sys.argv[1])
    p.write_text(once_preview(p.read_text()))
