from pathlib import Path
JS = Path(__file__).with_suffix('.js').read_text()
def occupied_group(h):
    i=h.index('function strideOccupiedCandidate(a,k){')
    j=h.index('function strideBusyAbandon(a,k){',i)
    h=h[:i]+JS+'\n'+h[j:]
    a="()=>strideQuickAdapt(a,k,'still_occupied')"
    assert h.count(a)==2,h.count(a)
    h=h.replace(a,"()=>strideOfferStillOccupied(a,k)")
    h=h.replace('reporter l’exercice plus tard dans la séance. Si la machine est encore prise quand il revient, tu peux le signaler à nouveau ou choisir de passer cet exercice.', 'reporter l’exercice en fin de groupe musculaire. Si la machine est encore prise, choisis un remplacement compatible ou garde-la pour la fin de la séance.')
    h=h.replace("delete a.occupiedAttemptAt;delete a.busyUndo;", "delete a.occupiedAttemptAt;delete a.occupiedGroupStage;delete a.busyUndo;")
    return h
