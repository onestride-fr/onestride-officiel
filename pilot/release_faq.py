"""Publish the same version in the app, changelog, history and version file."""
from pathlib import Path
import json,re

OFFICIAL='1.2.0'
DEMO='1.0.21'
COMMON=[
 "Prépare ta séance avant de la lancer : aperçu 60/90 min selon le temps choisi, groupes musculaires réunis et ordre ajustable par glissement.",
 "Le groupe musculaire est affiché dans Parcours, pendant l’exercice et dans le détail du Journal.",
 "Une machine occupée est reportée en fin de groupe ; au besoin, choisis un remplacement compatible ou un dernier essai en fin de séance.",
 "Partage une séance avec plusieurs personnes en un envoi. Une invitation refusée se retrouve dans le Journal, où le glissement à gauche révèle les actions Accepter et Supprimer.",
 "L’aide / FAQ décrit les nouveaux parcours dans chaque édition.",
]

def code(demo):
    main=[
      ["Bien démarrer",[
        ["Comment utiliser OneStride, de l’accueil au bilan ?","Crée un profil, choisis ton avatar et ta salle. Dans Objectifs, définis ce que tu veux travailler et ton rythme, puis prépare ton programme. Sur l’accueil, choisis le temps du jour et vérifie les exercices dans Parcours avant « C’est parti ». Après la séance, enregistre ton bilan : tu le retrouves dans le Journal."],
        ["À quoi sert l’avatar ?","Il donne ses couleurs à l’appli et se transforme au fil du programme. Tu peux le changer sans recommencer tes séances."],
        ["Ma salle n’apparaît pas. Je fais quoi ?","Dans ☰ → Gestion des salles, cherche d’abord la salle avec sa ville pour éviter un doublon. Si elle n’existe pas, ajoute-la. Son matériel se règle dans Inventaire des équipements."],
        ["Comment m’entraîner à la maison ?","Choisis Maison comme lieu d’entraînement et renseigne ton matériel. Le coach s’appuie sur cet inventaire. Ta salle Maison reste privée."],
      ]],
      ["Préparer et partager",[
        ["Où voir la séance prévue sans la lancer ?","Choisis la durée sur l’accueil, par exemple 60 ou 90 min. Dans Parcours, ouvre « Voir les exercices » pour une séance ponctuelle, ou « Voir et organiser les exercices » pour la prochaine séance du programme. La liste s’adapte à la durée, à ton matériel et à ta récupération. Il peut y avoir moins d’exercices si le coach ne trouve pas d’option adaptée."],
        ["Comment réorganiser les exercices ?","Fais glisser la poignée à droite de l’exercice dans l’aperçu. Le coach regroupe d’abord les exercices d’un même groupe musculaire ; en Corps entier, il place le haut avant le bas. L’échauffement et les blocs de cardio restent à leur place. Dans une séance partagée, tes changements d’ordre ne s’appliquent qu’à toi."],
        ["Puis-je préparer une séance sans changer mon programme ?","Dans Objectifs, ouvre « Demander une séance ponctuelle ». Choisis son objectif, son niveau et son intensité. La séance est distincte du programme et tu reprends ensuite celui-ci où tu l’avais laissé."],
        ["Comment partager une séance ponctuelle ?","Choisis « Préparer et partager », ou « Inviter des utilisateurs OneStride » dans l’aperçu. Recherche et sélectionne un ou plusieurs identifiants, puis confirme l’envoi. Chaque personne reçoit la même liste d’exercices, sans tes charges ni tes statistiques. "+("Dans la Démo, les invitations circulent uniquement entre les profils du même appareil." if demo else "Le partage entre appareils se fait sur l’Officielle et concerne les exercices guidés, pas les séances vidéo.")],
        ["Où arrivent les invitations ?","Une invitation s’affiche dans l’appli lorsque le profil destinataire est actif et disponible. Elle ne coupe pas une séance en cours. Après acceptation, la séance apparaît à l’accueil et dans Parcours. En cas de refus par erreur, retrouve le badge « Refusée » dans le Journal et glisse la ligne vers la gauche : touche ✓ pour accepter, ou la corbeille pour la retirer."],
      ]],
      ["Pendant la séance",[
        ["Comment le coach choisit-il mes exercices ?","Le coach tient compte de tes objectifs, de ton niveau, du temps choisi, du matériel et de tes restrictions. L’option coach IA aide à traduire un objectif écrit avec tes mots en réglages : relis sa proposition avant de la valider."],
        ["Que faire si une machine est occupée ?","Touche « Occupé ». L’exercice est déplacé en fin de groupe s’il reste un autre mouvement du groupe. S’il est encore occupé ou qu’aucun exercice du groupe ne suit, choisis un remplacement compatible s’il y en a un, ou un dernier essai en fin de séance. Tes séries déjà validées restent comptées. Ne signale pas une absence pour une machine simplement occupée."],
        ["Comment vérifier un exercice, des séries ou un chrono ?","Le groupe musculaire est affiché dans Parcours, pendant l’exercice et dans le détail du Journal. Ouvre Guide pour voir le mouvement et les réglages. Note tes séries, charges et répétitions réelles. Un « + » sur le chrono d’effort indique le temps dépassé, sans remettre le compteur à zéro. Pour la planche, lance le chrono à chaque série."],
        ["Comment ajouter une série ou des exercices ?","Pendant le repos qui annonce l’exercice suivant, « Ajouter une série » prolonge l’exercice précédent ; un deuxième appui annule ce choix. En fin de séance, tu peux ajouter des exercices du programme ou cibler un groupe hors programme avant de toucher « Continuer la séance ». Si tu ne veux rien ajouter, termine la séance."],
        ["Pourquoi l’illustration ou le ressenti s’affichent-ils différemment ?","Les silhouettes indiquent les zones travaillées sur les exercices illustrés, pas sur les vidéos YouTube. « Ton ressenti » décrit l’effort que tu viens de faire ; il ne règle pas l’intensité du programme. Si un mouvement te fait mal, arrête-le et signale la douleur."],
        ["La machine n’existe pas dans ma salle. Comment le signaler ?","Dans « Indisponible », choisis le signalement de machine absente, pas « Occupé ». Le premier signalement passe le matériel « À vérifier » ; un deuxième signalement lors d’une autre séance confirme son absence."],
      ]],
      ["Journal, compte et sauvegarde",[
        ["Où retrouver et supprimer mes séances ?","Les séances terminées sont dans le Journal ; Parcours montre ce qui reste à faire. Pour retirer une séance ponctuelle de ton Journal, glisse sa ligne à gauche, touche la corbeille et confirme. Cela ne fait pas avancer ni reculer ton programme."],
        ["Que faire si je change de téléphone ?", "Dans ☰ → Sauvegarde et restauration, exporte le profil local et garde le fichier dans un endroit privé. Sur l’autre appareil, ouvre la Démo et importe le fichier. La Démo ne récupère pas automatiquement les données de l’Officielle." if demo else "Sur le nouvel appareil, ouvre « Récupérer mon profil » et utilise le même compte Google ou le même e-mail et mot de passe. Vérifie que le profil et la dernière sauvegarde correspondent. Si une séance était en pause, ne la poursuis que sur un appareil à la fois."],
        ["Qu’est-ce qui est sauvegardé ?", "Les profils Démo sont locaux. Utilise l’export privé pour les emporter. Il n’y a ni connexion Google, ni inscription par e-mail dans la Démo." if demo else "La sauvegarde en ligne comprend le profil, le programme, le Journal, les mesures et statistiques, l’inventaire Maison, les réglages, les dernières charges et répétitions et, si elle a été sauvegardée, une séance en cours. La photo de profil reste sur l’appareil."],
        ["Comment fonctionne l’identifiant OneStride ?","Il sert à retrouver ton profil pour un partage, pas à te connecter. Choisis un identifiant unique dans ton profil. Si tu le modifies, les séances et invitations de ton compte restent rattachées au même profil."],
        ["Quelle différence entre la Démo et l’Officielle ?","La Démo sert à tester sans compte et garde ses profils séparés. Utilise l’Officielle pour tes vraies séances, les invitations entre appareils et la sauvegarde en ligne."],
        ["Comment retirer un profil d’un appareil partagé ?","Dans ☰ → Gestion des profils, utilise « Retirer un profil de cet appareil ». Sur l’Officielle, cette action ne supprime pas le compte en ligne. Sur la Démo, exporte le profil avant de le retirer si tu veux le garder."],
      ]],
    ]
    if not demo:
        main[-1][1].insert(1,["Comment me connecter ou créer un compte ?","Choisis Google ou e-mail et mot de passe. Pour une inscription par e-mail, ouvre la confirmation puis reviens dans OneStride. La connexion est gardée sur le même appareil tant que la session reste valide. Si nécessaire, utilise « Mot de passe oublié ? » ou reconnecte le profil avec le même compte."])
    return json.dumps(main,ensure_ascii=False,indent=1)

def update_faq(h,demo):
    a=h.index('function routeFaq(){')
    b=h.index(' dlg.innerHTML=',a)
    i=h.index(' const cloud=',a,b)
    return h[:i]+' const sections='+code(demo)+';\n'+h[b:]

def update_history(dir,demo):
    version=DEMO if demo else OFFICIAL
    label='OneStride Démo' if demo else 'OneStride'
    metadata=dict(version=version,displayVersion=version,summary=[
       "Entraînement guidé, aperçu, partage et Journal harmonisés."+(" Démo sans compte, partage entre profils de cet appareil uniquement." if demo else " Connexion Google ou e-mail conservée et sauvegarde du profil."),
       *COMMON,
    ])
    history=dir/'release-history.json'; h=json.loads(history.read_text())
    h['entries']=[metadata]+[x for x in h['entries'] if x.get('version')!=version]
    h['currentVersion']=version
    history.write_text(json.dumps(h,ensure_ascii=False,indent=2)+'\n')
    changelog=dir/'CHANGELOG.md';md=changelog.read_text()
    md=re.sub(r'^# .*? — Notes de version',f'# {label} — Notes de version',md,count=1)
    first=md.find('\n## ')
    if first<0:first=len(md)
    heading='## V'+version+'\n'
    assert heading not in md
    changelog.write_text(md[:first].rstrip()+'\n\n'+heading+'\n'+''.join('- '+x+'\n' for x in metadata['summary'])+'\n'+md[first:].lstrip('\n'))
    (dir/'VERSION').write_text(version+'\n')
    js=dir/'release-history.js'
    js.write_text(js.read_text().replace('L’histoire de STRIDE','L’histoire de OneStride'))

def publish_faq(h,dir,demo):
    version=DEMO if demo else OFFICIAL
    h=update_faq(h,demo)
    h,n=re.subn(r'(<meta name="application-version" content=")[^"]+',lambda m:m[1]+version,h,count=1)
    assert n==1
    if demo:
        h=h.replace("<h2>STRIDE</h2><p>STRIDE Démo · V","<h2>OneStride Démo</h2><p>Version V")
    else:
        expected='''<p>Version V'+esc("1.1.2")+'</p>'''
        assert h.count(expected)==1
        h=h.replace(expected,"<p>Version V'+esc(strideBuildVersion())+'</p>")
        h=h.replace("Les données personnelles sont conservées sur cet appareil. Le catalogue des salles est partagé.","Tes données sont sauvegardées dans ton compte OneStride. La photo de profil reste sur cet appareil. Le catalogue des salles est partagé.")
    update_history(dir,demo)
    return h
