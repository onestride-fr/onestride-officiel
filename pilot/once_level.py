"""One-off level drives volume without changing the saved programme level."""
def once_level(html):
    def edit(old, new):
        nonlocal html
        assert html.count(old) == 1, old
        html = html.replace(old, new, 1)
    edit("function strideOnceEffort(q){",
         """const strideOnceLevels={beginner:'Débutant / reprise',regular:'Régulier',advanced:'Expérimenté'};
function strideOnceLevel(q){return !strideJunior()&&Object.hasOwn(strideOnceLevels,q?.level)?q.level:Object.hasOwn(strideOnceLevels,d.level)?d.level:'beginner';}
function strideOnceEffort(q){""")
    edit(""" '<label>Intensité<select id="onceEffort">'+""",
         """ (strideJunior()?'':'<label>Niveau pour cette séance<select id="onceLevel">'+Object.entries(strideOnceLevels).map(([v,n])=>'<option value="'+v+'" '+(strideOnceLevel(q)===v?'selected':'')+'>'+n+'</option>').join('')+'</select><small>Ce choix ne modifie pas ton programme.</small></label>')+
 '<label>Intensité<select id="onceEffort">'+""")
    edit("const q={id:'once-'+Date.now(),focus:field('onceFocus').value,effort:",
         "const q={id:'once-'+Date.now(),focus:field('onceFocus').value,level:strideOnceLevel({level:field('onceLevel')?.value}),effort:")
    edit("function strideOncePrescription(mins,q,preview=false){",
         """function strideOncePrescription(mins,q,preview=false){
 const previous=d.level, level=strideOnceLevel(q);
 if(strideJunior()||previous===level)return strideBuildOncePrescription(mins,q,preview);
 try{d.level=level;return strideBuildOncePrescription(mins,q,preview);}
 finally{d.level=previous;}
}
function strideBuildOncePrescription(mins,q,preview=false){""")
    edit("if(q.easy)for(const k of plan){const x=details[k];if(!isTimed(k)){x.sets=1;x.minutes=doseCost(1,x.rest||90);}x.intensity='Allure douce et contrôlée. Garde une marge confortable.';}",
         "if(effort==='easy')for(const k of plan){const x=details[k];if(!isTimed(k)&&strideJunior()){x.sets=1;x.minutes=doseCost(1,x.rest||90);}x.intensity=isTimed(k)?'Allure douce et confortable.':'Choisis une charge légère et arrête chaque série bien avant l’échec.';}")
    edit("+' · '+esc(strideOnceEffortLabel(q))+'</p>'+",
         "+' · '+esc(strideOnceEffortLabel(q))+(strideJunior()?'':' · '+esc(strideOnceLevels[strideOnceLevel(q)]))+'</p>'+")
    return html
