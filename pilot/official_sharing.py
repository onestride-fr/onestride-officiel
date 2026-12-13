from pathlib import Path
src=Path(__file__).with_name('recipient_picker.js').read_text()+'\n'+Path(__file__).with_suffix('.js').read_text()
css="""<style>
.stride-shared-card{margin:.75rem 0}.stride-shared-card small{color:var(--accent)}
[data-share-results] button{display:block;width:100%;margin:.3rem 0}
.stride-once-actions .stride-share-mode{white-space:normal!important;text-wrap:balance;min-height:64px}.stride-share-mode b,.stride-share-mode small{display:block}.stride-share-mode small{opacity:.85;font-size:.81em;margin-top:3px}</style>"""
def official_sharing(html):
    def edit(a,b):
        nonlocal html
        assert html.count(a)==1,(a,html.count(a))
        html=html.replace(a,b,1)
    edit('function strideOnceEffort(q){',src+'\nfunction strideOnceEffort(q){')
    edit('<label>Prénom<input id="newname" placeholder="Ton prénom" maxlength="40">','<label>Identifiant<input id="newname" placeholder="Ex. Ben 33" maxlength="40" autocomplete="off">')
    edit('<label>Prénom<input id="profilename"','<label>Identifiant<input id="profilename" maxlength="40"')
    edit("alert('Renseigne ton prénom.');return}let birth=", "alert('Renseigne ton identifiant.');return}let birth=")
    edit("let gym=await stridePickOfficialGym('new',form);if(!gym)return;", """let gym=await stridePickOfficialGym('new',form);if(!gym||!form.isConnected)return;
if(window.OneStrideAssociationRequired&&!(await strideSaveIdentifier(form.querySelector('#newname'),form)))return;
name=form.querySelector('#newname').value.trim();p.name=name;""")
    edit("function saveLocalProfile(){let name=document.getElementById('profilename').value.trim();",
         """async function saveLocalProfile(){const form=document.getElementById('profilepicker'),field=form?.querySelector('#profilename'),id=profiles.current;
if(!field||!id||!field.value.trim()){alert('Renseigne ton identifiant.');return;}
if(window.OneStrideAssociationRequired&&!(await strideSaveIdentifier(field,form)))return;
if(id!==profiles.current||!form.isConnected)return;
let name=field.value.trim();""")
    edit("function strideSaveOnce(){","function strideSaveOnce(share=false){")
    edit("d.strideOnce=q;dlg.remove();save();show('home');","d.strideOnce=q;dlg.remove();save();show('home');if(share)strideSharedOffer();")
    edit("btn('Préparer cette séance','strideSaveOnce()',true)+btn('Retour aux objectifs'",
         "stridePrepareChoices(!!strideShareAccount())+btn('Retour aux objectifs'")
    edit("function strideOncePrescription(mins,q,preview=false){\n const previous=d.level",
         "function strideOncePrescription(mins,q,preview=false){\n if(q.shareSnapshot)return strideRouteOrdered(strideShareFrozenSpec(q.shareSnapshot,{original:q}),strideRouteOnceKey(q,Number(q.duration)||mins),'preserve');\n const previous=d.level")
    edit("d.active={once:{focus:q.focus,easy:q.easy", "d.active={...(q.shareSnapshot?{isSharedWorkout:true,sharedPeer:(q.shareRecipients||[]).join(', ')}:{}),once:{focus:q.focus,easy:q.easy")
    edit("if(a.once){const q=d.strideOnce||a.once;", """if(a.sharedInviteId){
 d.strideSharedConsumed=[...new Set([...(d.strideSharedConsumed||[]),a.sharedInviteId])];
 save();document.getElementById('feedbackdialog').remove();show('home');return;
}
if(a.once){const q=d.strideOnce||a.once;""")
    edit("esc(once.done?once.status:a?'Hors programme':'Hors programme · Voir les exercices')",
         "esc((strideShareSide(once)?strideShareSide(once)+' · ':'')+(once.done?once.status:a?'Hors programme':'Hors programme · Voir les exercices'))")
    edit("<h2>Séance ponctuelle prête</h2><p>'+esc((strideOnceGoals[q.focus]||'Séance ponctuelle')",
         "<h2>'+esc(strideShareSide(q)||'Séance ponctuelle prête')+'</h2><p>'+esc((strideOnceGoals[q.focus]||'Séance ponctuelle')")
    edit("function journalSessionLabel(x){if(x.once)return 'Séance ponctuelle · '+sessionStatusLabel(x);",
         "function journalSessionLabel(x){if(x.once)return (x.isSharedWorkout?'Séance ponctuelle partagée'+(x.sharedPeer?' avec '+x.sharedPeer:''):'Séance ponctuelle')+' · '+sessionStatusLabel(x);")
    edit("window.strideMountJournalSwipe?.(el,strideDeleteOnceFromJournal)}",
         """el.insertAdjacentHTML('beforeend',strideShareJournal());window.strideMountJournalSwipe?.(el,strideDeleteOnceFromJournal);strideShareSwipes()}""")
    edit("function journeyMarkup(p,a,h){let html=routeHeader('Mon parcours',a?'Ta séance en cours':p?'Tes étapes, semaine après semaine':'Ton évolution');",
         "function journeyMarkup(p,a,h){let html=routeHeader('Mon parcours',a?'Ta séance en cours':p?'Tes étapes, semaine après semaine':'Ton évolution')+(!a?strideShareHome():'');")
    marker="""btn('Fermer','this.closest("dialog").close()');\n dlg.addEventListener('close',()=>dlg.remove(),{once:true});document.body.appendChild(dlg);dlg.showModal();\n}\nfunction journeyMarkup"""
    edit(marker,"""(strideShareAccount()?btn('Inviter des utilisateurs OneStride','this.closest("dialog").remove();strideSharedOffer()'):'')+"""+marker)
    edit("strideInstallStockCoach();strideInstallExerciseGallery();strideBindWakeEvents();", """const strideRenderBeforeSharing=render;render=function(){strideRenderBeforeSharing();strideShareAfterRender();};
strideInstallStockCoach();strideInstallExerciseGallery();strideBindWakeEvents();""")
    edit('</head>',css+'</head>')
    return html
