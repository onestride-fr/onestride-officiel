def route_muscle_labels(h):
    def edit(a,b):
        nonlocal h
        assert h.count(a)==1,(a,h.count(a))
        h=h.replace(a,b)
    edit('function strideJourneyExercise(x,state,label){', """function strideMuscleBadge(k){
 const name=E[k]?.[1];return name?'<small class="stride-muscle-label">'+esc(name)+'</small>':'';
}
function strideRouteExerciseName(k){
 const title=strideExerciseTitle(k),end=title.lastIndexOf(' · ');
 return end>0&&strideOncePlain(title.slice(end+3))===strideOncePlain(E[k]?.[1]||'')?title.slice(0,end):title;
}
function strideJourneyExercise(x,state,label){""")
    edit("esc(strideExerciseTitle(k))+'</b><small>'+esc(label)","esc(strideRouteExerciseName(k))+'</b>'+strideMuscleBadge(k)+'<small>'+esc(label)")
    edit("const doseLabel=dose?' · '+esc(dose):'';if(strideGuidedTextStep(k))return '<div class=\"journey-step\"><div><b>'+esc(E[k][0])+doseLabel+'</b><small>'+esc(E[k][3])","const doseLabel=dose?'<small>'+esc(dose)+'</small>':'';if(strideGuidedTextStep(k))return '<div class=\"journey-step\"><div><b>'+esc(E[k][0])+'</b>'+strideMuscleBadge(k)+doseLabel+'<small>'+esc(E[k][3])")
    edit("esc(strideExerciseTitle(k))+'</b><small>'+esc(E[k]?.[1]||'')+doseLabel+'</small></div><span>›</span></button>'","esc(strideRouteExerciseName(k))+'</b>'+strideMuscleBadge(k)+doseLabel+'</div><span>›</span></button>'")
    edit("""<div class="routeinstruction"><small>'+esc(strideGuidedChallenge(k)?'Défi guidé · sans vidéo':e[1])+'</small><h2>""", '''<div class="routeinstruction">'+strideMuscleBadge(k)+(strideGuidedChallenge(k)?'<small>Défi guidé · sans vidéo</small>':'')+'<h2>''')
    edit('''esc(E[k]?.[0]||k)+'</h3><span class="journal-exercise-status">''', '''esc(strideRouteExerciseName(k))+'</h3>'+strideMuscleBadge(k)+'<span class="journal-exercise-status">''')
    edit('</head>',"""<style>
body :is(.journey-step,.routeinstruction,.exercisehistory) .stride-muscle-label{display:table;margin:.24rem 0 .11rem;padding:.1rem .42rem;border:1px solid currentColor;border-radius:20px;font-size:.81rem;font-weight:700;color:var(--text,inherit);line-height:1.28;opacity:1;overflow-wrap:anywhere}
</style></head>""")
    return h
