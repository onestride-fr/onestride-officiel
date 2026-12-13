from pathlib import Path
JS = Path(__file__).with_suffix('.js').read_text()
CSS = """<style>
.stride-route-preview-row{display:flex;align-items:center;gap:.45rem;margin-block:.3rem}
.stride-route-preview-row>.journey-step{flex:1;min-width:0;margin:0}
:is(#strideUpcomingSession,#strideSharingPreview,#strideSharePreview) .stride-route-handle,:is(#strideUpcomingSession,#strideSharingPreview,#strideSharePreview) .stride-route-handle *{touch-action:none!important}
.stride-route-handle{user-select:none;flex:0 0 44px;width:44px;min-height:44px;padding:0;cursor:grab}
.stride-route-handle svg{pointer-events:none;display:block;width:21px;height:21px;margin:auto}
.stride-route-preview-row.stride-route-dragging{position:relative;z-index:3;opacity:.92;pointer-events:none;filter:drop-shadow(0 5px 8px #0006)}
.stride-route-dragging .stride-route-handle{pointer-events:auto;cursor:grabbing}
.stride-route-drop{outline:2px solid var(--accent);outline-offset:-2px;border-radius:12px}
[data-stride-route-status]:empty{display:none}
</style>"""
def route_preview(h,demo=False):
    def edit(a,b):
        nonlocal h
        assert h.count(a)==1,(a,h.count(a))
        h=h.replace(a,b)
    edit('function strideUpcomingSession(i=d.program?.completed){',JS+'\nfunction strideUpcomingSession(i=d.program?.completed){')
    start=h.index('function strideUpcomingSession(')
    mid=h.index('function stridePreviewPreparedOnce(',start)
    end=h.index('function journeyMarkup(',mid)
    a=h[start:mid];b=h[mid:end]
    def change(fn,old,new):
        assert fn.count(old)==1,(old,fn.count(old))
        return fn.replace(old,new)
    def replace_entries(fn,editFlag):
        i=fn.index(' const entries=spec.valid?spec.plan.map')
        j=fn.index(" }).join(''):'';",i)+len(" }).join(''):'';")
        return fn[:i]+' const entries=strideRouteRows(spec,'+editFlag+');'+fn[j:]
    a=change(a," const selector=document.createElement('template');selector.innerHTML=routeDuration();\n const target=Number(selector.content.querySelector('select')?.value)||strideDefaultDuration();"," const target=strideRouteTarget();")
    a=change(a,'const spec=strideAtHome()||strideJunior()?strideHomePreview(current,i,target):coachPrescription(target,p);','const key=strideRouteProgramKey(p,target);\n const spec=strideRouteProgramAt(current,i,target);\n const editable=spec.plan?.filter(k=>!strideRouteFixed(k)).length>1;')
    a=replace_entries(a,'editable')
    a=change(a,"</p>'+entries:","</p>'+strideRouteList(entries,editable):")
    a=change(a,'document.body.appendChild(dlg);dlg.showModal();','document.body.appendChild(dlg);if(editable)strideRouteBindEditor(dlg,spec,key);dlg.showModal();')
    b=replace_entries(b,'editable')
    if demo:
        b=change(b,'const target=q.sharedPlan?.target||strideDemoOnceTarget(q);','const target=q.sharedPlan?.target||strideRouteTarget();\n const key=strideRouteOnceKey(q,target);')
        b=change(b,'const spec=q.sharedPlan?strideDemoSenderSpec(q):strideOncePrescription(target,q,true);','const spec=q.sharedPlan?strideDemoSenderSpec(q):strideOncePrescription(target,q,true);\n const editable=spec.plan?.filter(k=>!strideRouteFixed(k)).length>1;')
    else:
        b=change(b," const selector=document.createElement('template');selector.innerHTML=routeDuration();\n const target=Number(selector.content.querySelector('select')?.value)||strideDefaultDuration();"," const target=(q.shareSnapshot?Number(q.duration):0)||strideRouteTarget();\n const key=strideRouteOnceKey(q,target);")
        b=change(b,'const spec=strideOncePrescription(target,q,true);','const spec=strideOncePrescription(target,q,true);\n const editable=spec.plan?.filter(k=>!strideRouteFixed(k)).length>1;')
    b=change(b,"</p>'+entries:","</p>'+strideRouteList(entries,editable):")
    b=change(b,'document.body.appendChild(dlg);dlg.showModal();','document.body.appendChild(dlg);if(editable)strideRouteBindEditor(dlg,spec,key);dlg.showModal();')
    h=h[:start]+a+b+h[end:]
    edit("return {...spec,plan,details,valid,duration,effortApplied:","return strideRouteOrdered({...spec,plan,details,valid,duration,effortApplied:")
    edit("warnings:valid?warnings:[...warnings,msg]};","warnings:valid?warnings:[...warnings,msg]},strideRouteOnceKey(q,mins),q.focus==='balanced');")
    edit("let plan=prescription.plan,recent=","prescription=strideRouteOrdered(prescription,strideRouteProgramKey(p,mins),strideRouteFull(prescription));let plan=prescription.plan,recent=")
    edit("let mins=Number(document.getElementById('duration')?.value)||Number(d.lastDuration)||","let mins=Number(d.strideOnce&&!d.strideOnce.done?strideRouteTarget():document.getElementById('duration')?.value)||Number(d.lastDuration)||")
    edit("if(a&&p)return html+'<section class=\"journey-summary\">","if(!a&&p&&p.completed<p.total&&(!d.strideOnce||d.strideOnce.done)){html+='<section class=\"journey-summary\"><small>À VENIR</small><h2>Prochaine séance · '+strideRouteTarget()+' min</h2>'+btn('Voir et organiser les exercices','strideUpcomingSession()')+'</section>';}\nif(a&&p)return html+'<section class=\"journey-summary\">")
    edit("Number(d.strideOnce?.duration||d.lastDuration)","Number(d.strideOnce&&!d.strideOnce.done?d.strideOnce.duration:d.lastDuration)")
    edit(" if(d.strideOnce){\n  const q=d.strideOnce,renderOnce=", " if(d.strideOnce&&!d.strideOnce.done){\n  const q=d.strideOnce,renderOnce=")
    fixed='q.sharedPlan' if demo else 'q.shareSnapshot'
    edit("choice.addEventListener('change',()=>{q.duration=Number(choice.value)||60;save();renderOnce();});", "if("+fixed+"){choice.disabled=true;choice.title='La durée de la séance partagée est fixée.';}else choice.addEventListener('change',()=>{q.duration=Number(choice.value)||60;save();renderOnce();});")
    edit("strideOnceEffortLabel(q))+'</p>'+btn('Voir les exercices','stridePreviewPreparedOnce()')","strideOnceEffortLabel(q))+' · '+strideRouteTarget()+' min</p>'+btn('Voir les exercices','stridePreviewPreparedOnce()')")
    edit("const preview=home&&upcoming&&!active?strideHomePreview(p,i):null;", "const preview=upcoming&&!active?strideRouteProgramAt(p,i,strideRouteTarget()):null;")
    edit("preview?.warnings.length","preview?.warnings?.length")
    edit('</head>',CSS+'</head>')
    return h
