/* ===================== PRÉPARATION DES ORAUX E5 / E6 ===================== */
REV.ep('o-methode',{ep:'oral',name:'Construire et présenter son oral',abbr:'MÉTH',color:'#4cc56f',icon:'play',cov:'hors',
desc:'Plan type, diaporama, voix et posture, gestion du temps, répétitions : la méthode pour un exposé clair et convaincant.',
fiche:[
{h:'Le plan qui marche',
simple:R`Le jury découvre ton travail : il a besoin d’un **fil conducteur**. Un bon oral raconte une **histoire** : un **contexte** (l’entreprise, le service), un **problème** à résoudre, **ce que tu as fait**, **comment tu as vérifié** que ça marche, et **ce que tu en retiens**.
Règle d’or : le jury note **ta** part du travail. Dis « **j’ai** configuré », « **j’ai** choisi… parce que… », pas seulement « on a fait ».`,
exam:R`- Le jury vérifie que tu **comprends** ce que tu as fait (pas seulement que tu l’as fait).
- Il attend des **choix justifiés** : pourquoi ce matériel, ce protocole, cette architecture ?
- Il observe ta capacité à **communiquer** comme un technicien face à un client ou un responsable.`,
memo:R`| Partie | Contenu | Temps (sur 10 min) |
|---|---|---|
| 1. Introduction | Toi, le contexte, la **problématique**, l’annonce du plan | 1 min |
| 2. Besoin | Cahier des charges, contraintes (budget, sécurité, existant) | 1 min 30 |
| 3. Solution | Architecture, **choix justifiés**, schéma | 3 min |
| 4. Réalisation | Ce que **tu** as fait, une difficulté et comment tu l’as surmontée | 2 min 30 |
| 5. Tests et résultats | Comment tu as validé, mesures, captures | 1 min |
| 6. Conclusion | Bilan, ce que tu as appris, améliorations possibles | 1 min |
++ Une phrase d’ouverture prête par cœur : « Je vais vous présenter la mise en place de … chez …, dont l’objectif était de … ».`,
pieges:R`!! Lire ses diapositives ou ses notes : le jury décroche. Parle, et utilise la diapo comme **appui**.
!! Trop de détails de commandes : montre **une** configuration clé, pas 40 lignes.
!! Oublier de **conclure** : finis toujours par le bilan et « Je vous remercie, je suis prêt pour vos questions ».`},
{h:'Supports, voix et temps',
simple:R`- **Diaporama** : une idée par diapo, un titre qui dit l’essentiel, des **schémas** plutôt que du texte, une police lisible (24 pt minimum), numéros de diapo (le jury s’y réfère).
- **Voix et posture** : regarde le jury, parle plus **lentement** que d’habitude, fais des **pauses** après les points importants, garde les mains libres (pas de stylo à triturer).
- **Temps** : répète **au moins trois fois** avec le chrono. Si tu dépasses, coupe des détails, jamais la conclusion.`,
memo:R`| Avant l’oral | Le jour J |
|---|---|
| Répéter 3 fois chronométré (outil Chrono) | Arriver en avance, tester le vidéoprojecteur |
| Se filmer ou présenter à quelqu’un | Avoir le diaporama en PDF sur clé USB + en ligne |
| Préparer 10 questions probables et leurs réponses | Avoir le rapport et une feuille pour noter les questions |
| Noter sa répétition (outil Grille) | Respirer, sourire, se présenter clairement |`,
pieges:R`!! Une démonstration en direct non testée : prévois des **captures d’écran** de secours.
!! Diapo surchargée : si tu dois la lire pour la comprendre, elle est trop chargée.`}
],
ex:[
[1,'La phrase d’introduction','Ton projet : sécurisation du réseau Wi-Fi d’une médiathèque (séparation public / personnel, portail captif).',R`Rédige ta phrase d’introduction (qui tu es, le contexte, l’objectif, l’annonce du plan).`,R`En 3 ou 4 phrases : présentation, contexte, problème, plan.`,R`Commence par « Bonjour, je m’appelle… », puis « J’ai réalisé… chez… », puis « L’objectif était de… », puis « Je vous présenterai d’abord…, puis…, enfin… ».`,R`« Bonjour, je m’appelle … et je suis en BTS CIEL option Informatique et réseaux. **Pendant mon stage à la médiathèque de …, j’ai sécurisé le réseau Wi-Fi**, qui mélangeait les ordinateurs du personnel et les appareils du public. **L’objectif était de séparer ces deux réseaux et de contrôler l’accès du public** avec un portail captif. Je vous présenterai **d’abord** le besoin, **puis** la solution et sa mise en place, **et enfin** les tests et le bilan. »`,2],
[2,'Corriger une diapositive','Une diapo contient : un titre « Partie 3 », 14 lignes de texte qui recopient la configuration du switch et une capture illisible.',R`Propose une version améliorée de cette diapositive.`,R`Une idée, un titre qui dit l’essentiel, un visuel lisible.`,R`Titre informatif, schéma, 3 points maximum, configuration en annexe.`,R`- **Titre** qui dit l’idée : « 3 VLAN pour séparer personnel, public et serveurs ».
- Un **schéma** simple : switch, trois couleurs de VLAN, routeur.
- **Trois puces maximum** : VLAN 10 personnel, VLAN 20 public, VLAN 30 serveurs ; filtrage par ACL.
- La configuration complète va **en annexe** (ou dans le rapport) : tu la montres seulement si le jury la demande.`,2],
[2,'Gérer un dépassement de temps','Ta répétition dure 13 minutes pour 10 minutes autorisées.',R`Que fais-tu ? Propose trois actions concrètes.`,R`Où perd-on du temps dans un exposé ?`,R`Supprimer, regrouper, raccourcir — sauf la conclusion.`,R`1. **Supprimer** les détails de commandes et les diapos « décoratives ».
2. **Regrouper** contexte et besoin en une seule diapo.
3. Réduire la démonstration à **une** capture commentée.
Puis **répéter** avec le chrono et les repères : la conclusion doit commencer à 9 min au plus tard.`,2]
],
});
REV.ep('o-jury',{ep:'oral',name:'Les questions du jury',abbr:'JURY',color:'#f0a92c',icon:'chat',cov:'hors',
desc:'Les grands types de questions, la méthode pour répondre (même quand on ne sait pas) et des réponses modèles.',
fiche:[
{h:'Répondre en trois temps',
simple:R`Une question du jury n’est **pas un piège** : c’est une **invitation** à montrer que tu comprends. Méthode :
1. **Écouter** jusqu’au bout, prendre une seconde (tu peux **reformuler** : « Si je comprends bien, vous me demandez… »).
2. **Répondre** directement (oui / non / la réponse), puis **justifier** (parce que…), puis donner un **exemple** tiré de ton projet.
3. **S’arrêter** : ne pas meubler. Le jury enchaînera.
Si tu ne sais pas : dis-le **honnêtement** et montre **comment tu chercherais** (« Je ne l’ai pas utilisé, mais je vérifierais dans la documentation de… / je ferais un test en maquette »).`,
memo:R`| Type de question | Ce que le jury vérifie | Comment répondre |
|---|---|---|
| **Compréhension** : « Que fait cette commande ? » | Que tu sais ce que tu as tapé | Explique le rôle, puis l’effet concret |
| **Justification** : « Pourquoi ce choix ? » | Ton raisonnement | Critères (coût, sécurité, existant) + alternative écartée |
| **Élargissement** : « Et si l’entreprise doublait ? » | Ta capacité d’adaptation | Ce qui tiendrait, ce qu’il faudrait changer |
| **Mise en situation** : « Le serveur ne répond plus, que faites-vous ? » | Ta méthode | Démarche par couches : physique, IP, service, journaux |
| **Sécurité / réglementation** : « Et le RGPD ? » | Ta conscience des risques | Données concernées, mesures (accès, chiffrement, durée) |
| **Retour d’expérience** : « Qu’auriez-vous fait autrement ? » | Ton recul | Une limite réelle + l’amélioration envisagée |`,
pieges:R`!! Inventer une réponse : le jury s’en aperçoit et creuse. Mieux vaut « je ne sais pas, mais je chercherais… ».
!! Répondre à côté pour parler de ce qu’on connaît : réponds **d’abord** à la question posée.
!! Se justifier par « c’est ce que mon tuteur m’a dit » : explique la **raison technique**.`}
],
ex:[
[2,'« Pourquoi avoir choisi ce matériel ? »','Tu as choisi un pare-feu pfSense sur un mini-PC plutôt qu’un boîtier du commerce.',R`Rédige ta réponse (justification + alternative écartée).`,R`Critères : coût, fonctionnalités, compétences, évolutivité. Puis ce que tu n’as pas choisi et pourquoi.`,R`Commence par la réponse directe, puis 2 ou 3 critères.`,R`« J’ai choisi pfSense **pour trois raisons** : il est **gratuit** (le budget était limité), il offre **toutes les fonctions demandées** (VLAN, VPN, portail captif) et l’entreprise avait **déjà un serveur** capable de l’héberger. **J’ai écarté** un boîtier du commerce parce qu’il imposait un abonnement annuel pour les mises à jour de sécurité. **La limite**, c’est qu’il faut des compétences pour l’administrer : c’est pour ça que j’ai rédigé une procédure. »`,2],
[2,'Mise en situation','« Un utilisateur nous appelle : il n’a plus Internet. Que faites-vous ? »',R`Décris ta démarche de diagnostic, étape par étape.`,R`Procède par couches, du plus simple au plus complexe, et pose des questions.`,R`Questions → physique → configuration IP → passerelle → DNS → service.`,R`1. **Questionner** : un seul poste ou plusieurs ? depuis quand ? message d’erreur ?
2. **Physique** : câble, voyant de la carte, Wi-Fi connecté ?
3. **Configuration IP** : \`ipconfig\` — adresse en 169.254 → problème DHCP.
4. **Passerelle** : \`ping\` de la passerelle.
5. **DNS** : \`ping 8.8.8.8\` fonctionne mais pas \`ping www.google.fr\` → problème DNS (\`nslookup\`).
6. Si plusieurs postes sont touchés : regarder le **switch**, le **routeur**, la **box** et les **journaux**.
Je termine en **documentant** l’incident (ticket) et en prévenant l’utilisateur.`,3],
[2,'Quand on ne sait pas','Le jury demande : « Votre solution est-elle compatible avec IPv6 ? » Tu ne l’as pas étudié.',R`Formule une réponse honnête et constructive.`,R`Reconnais-le, puis montre ce que tu sais et comment tu vérifierais.`,R`Je ne l’ai pas testé + ce que je sais + comment je vérifierais.`,R`« **Je ne l’ai pas testé** dans ce projet, qui était entièrement en IPv4. **Je sais** que le routeur et le pare-feu gèrent IPv6, mais il faudrait adapter les règles de filtrage, qui sont écrites pour IPv4. **Pour le vérifier**, je ferais une maquette avec un plan d’adressage IPv6 et je referais les tests de filtrage. »`,2]
],
});
REV.ep('o-e5',{ep:'oral',name:'E5 : exploitation et maintenance',abbr:'E5',color:'#3d8be0',icon:'gear',cov:'hors',
desc:'Préparer l’épreuve E5 : présenter des activités réelles d’installation, d’exploitation et de maintenance de réseaux, et répondre aux questions.',
fiche:[
{h:'Ce qu’on attend de toi',
simple:R`L’E5 porte sur ton activité de **technicien** : installer, exploiter, superviser, maintenir et dépanner des réseaux et des systèmes, en respectant des **procédures** et en **communiquant** avec les utilisateurs. Tu t’appuies sur des **activités réellement menées** (en entreprise ou en formation).
Pour chaque activité, prépare une **fiche** : contexte, demande, ce que tu as fait, outils, difficultés, résultat, ce que tu as documenté.`,
memo:R`| Activité typique | Ce que tu dois pouvoir expliquer |
|---|---|
| Installation d’un poste, d’un switch, d’un point d’accès | Étapes, configuration, tests de recette |
| Gestion d’un incident (ticket) | Diagnostic, solution, délai, communication avec l’utilisateur |
| Mise à jour (firmware, système) | Préparation, sauvegarde avant, plan de retour arrière |
| Sauvegarde et restauration | Fréquence, support, test de restauration, règle 3-2-1 |
| Supervision | Ce qui est surveillé (disponibilité, charge), alertes, outil |
| Documentation | Schéma réseau, plan d’adressage, procédures |
!! Durée, nombre et forme des fiches ou du dossier, déroulement exact : **vérifie-les** auprès de ton établissement et sur ta convocation.`,
pieges:R`!! Présenter une activité sans dire **ce que tu as fait toi-même**.
!! Oublier la **communication** : l’utilisateur prévenu, la procédure rédigée, le ticket clôturé.
!! Ne pas parler de **sauvegarde** avant une intervention risquée : c’est la première question du jury.`}
],
ex:[
[2,'Raconter un incident','Pendant ton stage, l’imprimante réseau du service comptable n’était plus accessible : son adresse avait changé après une coupure électrique.',R`Prépare la présentation de cet incident (5 à 6 phrases) : contexte, diagnostic, solution, prévention.`,R`Demande → diagnostic → cause → solution → prévention → communication.`,R`La cause profonde : adresse attribuée par DHCP sans réservation.`,R`« Le service comptable **ne pouvait plus imprimer** depuis une coupure de courant. **J’ai vérifié** que l’imprimante était allumée et connectée, puis j’ai constaté qu’elle **avait obtenu une nouvelle adresse IP** du serveur DHCP, alors que les postes utilisaient l’ancienne. **J’ai créé une réservation DHCP** liée à son adresse MAC pour qu’elle garde toujours la même adresse, puis j’ai **testé l’impression** depuis deux postes. **J’ai documenté** la réservation dans le plan d’adressage et **prévenu** les utilisateurs. Désormais, toutes les imprimantes ont une réservation. »`,3],
[2,'Plan de retour arrière','Tu dois mettre à jour le firmware du pare-feu de l’entreprise.',R`Que prépares-tu avant l’intervention ? (au moins quatre points)`,R`Pense à « et si ça se passe mal ? ».`,R`Sauvegarde de configuration, créneau, prévenir, procédure de retour.`,R`1. **Sauvegarder la configuration** actuelle (fichier exporté et stocké ailleurs).
2. Lire les **notes de version** (changements, problèmes connus).
3. Choisir un **créneau** de faible activité et **prévenir** les utilisateurs.
4. Prévoir le **retour arrière** : ancienne version du firmware disponible, procédure écrite.
5. Après la mise à jour : **tests** (accès Internet, VPN, règles) et compte rendu.`,2]
],
});
REV.ep('o-e6',{ep:'oral',name:'E6 : projet, données et cybersécurité',abbr:'E6',color:'#a78bdb',icon:'target',cov:'hors',
desc:'Préparer la soutenance du projet : cahier des charges, ta part du travail, choix techniques, données, cybersécurité, gestion de projet et bilan.',
fiche:[
{h:'Soutenir son projet',
simple:R`L’E6 est l’épreuve du **projet** (souvent mené en équipe) autour de la **valorisation de la donnée** et de la **cybersécurité** : collecter des données, les transmettre, les stocker, les exploiter… de façon **sécurisée**. Le jury évalue **ta** contribution, tes **choix techniques**, la **démarche de projet** et ta capacité à **défendre** ton travail.
Prépare-toi à expliquer le **chemin de la donnée** de bout en bout et les **risques** à chaque étape.`,
memo:R`| Partie de la soutenance | Questions à anticiper |
|---|---|
| Cahier des charges | Quel était le besoin ? Quelles contraintes ? |
| Ta part du travail | Qu’as-tu fait personnellement ? Comment l’équipe s’est-elle organisée ? |
| Chemin de la donnée | Capteur → transmission → stockage → affichage : quels protocoles, quels formats ? |
| Cybersécurité | Quels risques (EBIOS) ? Quelles mesures (chiffrement, authentification, cloisonnement) ? |
| Données personnelles | Le RGPD s’applique-t-il ? Durée de conservation ? Qui y accède ? |
| Tests et validation | Comment as-tu prouvé que ça fonctionne ? Quels indicateurs ? |
| Gestion de projet | Planning prévu / réel, outils (Git, tableau de tâches), difficultés |
| Bilan | Ce qui reste à faire, ce que tu améliorerais |
!! Revues de projet, durées, documents à rendre : **vérifie les modalités** auprès de ton établissement et sur ta convocation.`,
pieges:R`!! Parler uniquement de la partie de l’équipe que tu n’as pas faite.
!! « C’est sécurisé » sans dire **contre quoi** et **comment**.
!! Oublier les **tests** : un projet non testé n’est pas terminé.`}
],
ex:[
[3,'Le chemin de la donnée','Projet : des capteurs de qualité de l’air (ESP32) publient leurs mesures en MQTT vers un serveur qui les stocke dans une base de données et les affiche sur un tableau de bord web.',R`Décris le chemin de la donnée et, pour chaque étape, un risque et une mesure de sécurité.`,R`Quatre étapes : capteur, transmission, stockage, affichage.`,R`Risques : usurpation, écoute, accès non autorisé, injection.`,R`| Étape | Risque | Mesure |
|---|---|---|
| Capteur (ESP32) | Capteur volé ou usurpé | Identifiant et mot de passe propres à chaque capteur, firmware à jour |
| Transmission MQTT | Écoute ou falsification des messages | **MQTT sur TLS (port 8883)**, authentification au broker, ACL par topic |
| Stockage (base) | Accès non autorisé, perte | Compte dédié avec **moindre privilège**, **sauvegardes**, base non exposée sur Internet |
| Tableau de bord web | Vol de compte, injection | **HTTPS**, authentification, requêtes préparées, journalisation |`,3],
[2,'Justifier la gestion de projet','Le jury demande : « Comment vous êtes-vous organisés dans l’équipe ? »',R`Rédige une réponse de 4 à 5 phrases.`,R`Répartition des tâches, outils, points d’étape, une difficulté, comment vous l’avez gérée.`,R`Concret : qui, quoi, avec quels outils, une difficulté.`,R`« Nous étions **trois** : je m’occupais de **la partie réseau et sécurité**, un camarade des capteurs, un autre de l’application web. Nous avions un **tableau de tâches** (à faire / en cours / fait) et le code était sur **Git**, avec une branche par fonctionnalité. Nous faisions **un point chaque semaine** avec l’enseignant. **Notre difficulté** a été un retard sur les capteurs : nous avons **simulé les mesures** pour avancer sur le serveur en parallèle, ce qui nous a permis de tenir l’échéance. »`,2]
],
});
/* ---------------- grille d'auto-évaluation et chrono ---------------- */
REV.oral = {
  grid: [
    ['Structure et clarté de l’exposé', 4, 'Introduction avec problématique et plan annoncé, enchaînements, conclusion.', R`- Un **plan annoncé** et respecté.
- Une **problématique** claire dès le début.
- Une **conclusion** avec bilan et perspectives.`],
    ['Maîtrise technique et justification des choix', 5, 'Vocabulaire exact, explications justes, choix argumentés (critères, alternatives).', R`- Des **termes techniques exacts** (VLAN, DHCP, TLS…).
- Chaque choix est **justifié** (coût, sécurité, existant) et comparé à une alternative.
- Les **tests** prouvent que la solution fonctionne.`],
    ['Réponses aux questions', 4, 'Écoute, réponses directes et justifiées, honnêteté quand on ne sait pas.', R`- Tu **réponds à la question posée**, sans détour.
- Tu **justifies** et donnes un exemple.
- Quand tu ne sais pas, tu montres **comment tu chercherais**.`],
    ['Expression orale et posture', 3, 'Voix audible, débit maîtrisé, regard vers le jury, pas de lecture.', R`- On t’entend, tu ne parles **pas trop vite**.
- Tu **regardes le jury**, tu ne lis pas tes notes.
- Tu restes **calme** face aux questions difficiles.`],
    ['Supports visuels', 2, 'Diapositives lisibles, schémas, une idée par diapo, numérotées.', R`- **Schémas** plutôt que paragraphes.
- Texte lisible depuis le fond de la salle.
- Diapos **numérotées**.`],
    ['Gestion du temps', 2, 'Durée respectée, équilibre entre les parties, conclusion non sacrifiée.', R`- Durée **respectée** (± 1 min).
- Pas de partie expédiée faute de temps.`],
  ],
  presets: [
    { name: 'Présentation 10 min + entretien 20 min', phases: [{ name: 'Présentation', min: 10, marks: [[0.1, 'Introduction terminée : contexte, problématique, plan'], [0.25, 'Besoin et contraintes présentés'], [0.55, 'Solution et choix justifiés présentés'], [0.8, 'Réalisation terminée : passe aux tests et résultats'], [0.9, 'Commence ta conclusion']] }, { name: 'Entretien avec le jury', min: 20, marks: [] }], note: 'Durées indicatives : celles de ta convocation font foi.' },
    { name: 'Présentation 15 min + entretien 15 min', phases: [{ name: 'Présentation', min: 15, marks: [[0.1, 'Introduction terminée'], [0.25, 'Besoin et contraintes présentés'], [0.55, 'Solution et choix justifiés présentés'], [0.8, 'Passe aux tests et résultats'], [0.9, 'Commence ta conclusion']] }, { name: 'Entretien avec le jury', min: 15, marks: [] }], note: 'Durées indicatives : celles de ta convocation font foi.' },
    { name: 'Présentation 20 min + entretien 25 min (projet)', phases: [{ name: 'Présentation du projet', min: 20, marks: [[0.08, 'Introduction terminée'], [0.2, 'Cahier des charges présenté'], [0.35, 'Ta part du travail annoncée'], [0.65, 'Choix techniques et sécurité présentés'], [0.85, 'Tests, gestion de projet : termine-les'], [0.92, 'Commence ta conclusion']] }, { name: 'Entretien avec le jury', min: 25, marks: [] }], note: 'Durées indicatives : celles de ta convocation font foi.' },
    { name: 'Pitch de 3 min (se présenter, U2 « Tell me about yourself »)', phases: [{ name: 'Pitch', min: 3, marks: [[0.2, 'Qui tu es et ta formation'], [0.6, 'Ton expérience (stage, projet) et tes compétences'], [0.85, 'Ce que tu cherches / conclusion']] }], note: 'Idéal pour l’oral d’anglais ou un entretien d’embauche.' },
    { name: 'Personnalisé', custom: true, phases: [{ name: 'Présentation', min: 10, marks: [[0.1, 'Introduction terminée'], [0.5, 'Mi-parcours : tu dois être au cœur de la solution'], [0.9, 'Commence ta conclusion']] }] },
  ],
};
/* ---------------- flashcards : questions du jury ---------------- */
REV.flash.push(
['o-jury','« Présentez-vous en une minute. »','Formation (BTS CIEL option IR) → expérience (stage, projet) → compétences fortes → ce que tu vises. **Prépare-le par cœur**, sans le réciter.'],
['o-jury','« Pourquoi avoir choisi cette solution ? »','Réponse directe + **2 ou 3 critères** (coût, sécurité, compatibilité avec l’existant, compétences) + **l’alternative écartée** et pourquoi.'],
['o-jury','« Qu’avez-vous fait personnellement ? »','Dis « **je** » : tes tâches précises, tes décisions, une difficulté que **tu** as résolue.'],
['o-jury','« Comment avez-vous testé votre solution ? »','Tests prévus (cahier de recette), résultats mesurés (ping, débit, filtrage, restauration), preuves (captures, journaux).'],
['o-jury','« Que se passe-t-il si ce serveur tombe en panne ? »','Impact (quels services ?), solution actuelle (sauvegarde, délai de restauration), amélioration (redondance, supervision).'],
['o-jury','« Que fait exactement cette commande ? »','Rôle de la commande, signification des paramètres principaux, effet concret sur le réseau. Si tu hésites : explique **le résultat attendu**.'],
['o-jury','« Votre solution est-elle sécurisée ? »','Contre **quels risques** ? Avec **quelles mesures** (authentification, chiffrement, cloisonnement, mises à jour, sauvegardes) ? Et **la limite** restante.'],
['o-jury','« Et le RGPD dans votre projet ? »','Y a-t-il des **données personnelles** ? Lesquelles, pour quelle finalité, qui y accède, combien de temps, quelles protections.'],
['o-jury','« Que feriez-vous différemment ? »','Une **vraie** limite (pas « rien ») + l’amélioration concrète et pourquoi.'],
['o-jury','« Et si l’entreprise doublait d’effectif ? »','Ce qui tient (plan d’adressage, matériel) et ce qu’il faut adapter (masque, switchs, licences, bande passante).'],
['o-jury','« Un utilisateur n’a plus Internet : votre démarche ? »','Questions → physique → configuration IP (ipconfig) → passerelle (ping) → DNS (nslookup) → service → documenter.'],
['o-jury','Tu ne connais pas la réponse : que dire ?','« Je ne l’ai pas étudié, mais **je sais que** … et **je vérifierais** en … (documentation, maquette). » Jamais inventer.'],
['o-jury','Tu n’as pas compris la question','Fais-la **reformuler** : « Si je comprends bien, vous me demandez… ? » ou « Pourriez-vous préciser ? »'],
['o-jury','« Qu’avez-vous appris pendant ce stage / projet ? »','Une compétence **technique** + une compétence **humaine** (communication, organisation), avec un exemple.'],
['o-methode','Les 6 parties d’un exposé de projet','Introduction (problématique, plan) → besoin → solution et choix → réalisation (ta part) → tests et résultats → conclusion (bilan, perspectives).'],
['o-methode','Règles d’une bonne diapositive','Une idée, un titre qui dit l’essentiel, un schéma plutôt que du texte, police ≥ 24 pt, diapo numérotée.'],
['o-methode','Combien de répétitions avant l’oral ?','Au moins **3** chronométrées, dont une filmée ou devant quelqu’un, notées avec la grille.'],
['o-e5','Avant toute intervention risquée','**Sauvegarder** (configuration, données), prévenir, prévoir le **retour arrière**, tester après, documenter.'],
['o-e5','Règle de sauvegarde 3-2-1','3 copies, sur 2 supports différents, dont 1 hors site (et tester la restauration).'],
['o-e6','Le chemin de la donnée','Collecte (capteur) → transmission (protocole) → stockage (base) → exploitation (affichage, alertes) : un risque et une protection à chaque étape.']
);
REV.quiz.push(
['o-jury','Le jury pose une question que tu ne comprends pas. Tu…',['réponds à une autre question','demandes poliment de reformuler','dis « je ne sais pas » et attends','récites ton exposé'],1,'Faire reformuler est normal et montre que tu veux répondre juste.'],
['o-jury','Pour justifier un choix technique, le plus convaincant est…',['« Mon tuteur l’a demandé »','des critères (coût, sécurité, existant) et l’alternative écartée','« C’est le meilleur »','la marque du matériel'],1,'Le jury évalue ton raisonnement.'],
['o-methode','Une diapositive efficace contient…',['tout le texte de l’exposé','une idée, un titre explicite et un schéma','au moins 10 puces','la configuration complète'],1,'Le texte détaillé va dans le rapport.'],
['o-methode','Si ta répétition dépasse le temps, tu coupes en priorité…',['la conclusion','les détails techniques secondaires','l’introduction','les tests'],1,'Ne sacrifie jamais la conclusion.'],
['o-e5','Avant une mise à jour de firmware, la première précaution est…',['redémarrer','sauvegarder la configuration','désactiver le pare-feu','changer le mot de passe'],1,'Et prévoir un retour arrière.'],
['o-e6','« C’est sécurisé » est une réponse insuffisante car…',['elle est trop courte','il faut préciser contre quels risques et avec quelles mesures','le jury n’aime pas ce mot','la sécurité n’est pas évaluée'],1,'Risque → mesure → limite.']
);
