from pathlib import Path
src=Path(__file__).with_suffix('.js').read_text()
css="""<style>
.routefinish:has(.stride-end-actions){display:block;max-height:100%;overflow:auto;overscroll-behavior:contain}
.stride-end-actions{text-align:left;max-width:31rem;margin:.5rem auto 1rem}
.stride-end-actions section{margin:.65rem 0;padding:.75rem;border-radius:1rem}
.stride-end-actions h3{margin:0 0 .45rem}
.stride-bonus-counter{display:flex;align-items:center;gap:.45rem;margin:.35rem 0}
.stride-bonus-counter button{width:44px;min-height:44px;margin:0;padding:0}
.stride-bonus-counter output{min-width:2ch;text-align:center;font-weight:700}
.stride-bonus-start[hidden]{display:none!important}
.stride-bonus-preview{display:block;margin:.3rem 0 .55rem}
</style>"""
def finish_bonus(html):
    def edit(a,b):
        nonlocal html
        assert html.count(a)==1,a
        html=html.replace(a,b,1)
    edit('function finish(){',src+'\nfunction finish(){')
    edit("+'</h2><p>'+a.logs.length+' étapes validées</p>'+btn('Mon bilan','finish()',true)",
         "+'</h2><p>'+a.logs.length+' étapes validées</p>'+strideBonusActions(a)+btn(a.partial?'Mon bilan':'Terminer la séance','finish()',true)")
    edit("+'\x3c/div>';return}if(a.rest>0&&a.rest<=Date.now())strideFinishExerciseRest(a,false);",
         "+'</div>';strideUpdateBonus();return}if(a.rest>0&&a.rest<=Date.now())strideFinishExerciseRest(a,false);")
    edit("if(!complete)a.partial=true;if(feedback.stopReason===",
         "if(!complete&&strideBonusOriginalDone(a,feedback)){complete=true;delete a.partial;a.closureKind='finished'}if(!complete)a.partial=true;if(feedback.stopReason===")
    edit('</head>',css+'</head>')
    return html
