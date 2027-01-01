/* ===================== CGE : CULTURE GÉNÉRALE ET EXPRESSION =====================
   Épreuve écrite : questions sur un corpus, puis essai. Méthodes, modèles rédigés,
   lecture d'image, connecteurs, chrono de l'épreuve. Textes et exemples rédigés pour l'appli. */
REV.epreuves.push({ id: 'cge', short: 'CGE', name: 'Culture générale et expression', kind: 'épreuve écrite', color: '#d9822b', icon: 'pen',
  pitch: 'Questions sur un corpus, essai argumenté, lecture d’image : la méthode, des modèles rédigés et un chrono de l’épreuve.',
  intro: R`L’épreuve de CGE se passe **à l’écrit**. Tu reçois un **corpus** (plusieurs documents : textes, image, parfois un graphique) sur un des thèmes de l’année. Tu réponds d’abord à des **questions** sur ces documents, puis tu rédiges un **essai** : ton point de vue argumenté, appuyé sur le corpus **et** sur ta culture personnelle.
Ici : la méthode pas à pas, des **modèles d’introduction, de paragraphe et de conclusion** déjà rédigés, la **lecture d’image**, les **connecteurs** à connaître et un **chrono** qui enchaîne les étapes.`,
  format: R`| Partie | Ce qu’on attend |
|---|---|
| **Questions sur le corpus** | Réponses rédigées, précises, qui **citent les documents** (auteur, titre, ligne ou élément de l’image) |
| **Essai** | Un texte argumenté avec introduction, deux ou trois parties, conclusion, des **exemples** variés |
!! Durée, barème et répartition des points : **vérifie-les** sur ta convocation et auprès de ton professeur (certains candidats ont un temps majoré).`,
  tools: [['#ep/cge/chrono', 'clock', 'Chrono de l’épreuve', 'Étapes enchaînées en 3 h (4 h en temps majoré), signal sonore'], ['#flash', 'cards', 'Flashcards CGE', 'Connecteurs, méthodes, vocabulaire de l’image'], ['#quiz', 'bolt', 'Quiz CGE', 'Reconnaître un type de sujet, un verbe, un connecteur']] });
REV.ep('c-corpus', { ep: 'cge', name: 'Répondre aux questions sur le corpus', abbr: 'CORPUS', color: '#d9822b', icon: 'paper', cov: 'hors',
  desc: 'Lire le corpus avec méthode, comprendre ce que demande chaque question et rédiger une réponse qui s’appuie sur les documents.',
  fiche: [
    { h: 'La méthode en 4 temps',
      simple: R`Les questions vérifient que tu as **compris les documents** et que tu sais **les relier entre eux**. La réponse se trouve dans le corpus : pas besoin d’inventer, mais il faut **prouver** chaque idée par une référence précise.`,
      memo: R`| Temps (épreuve en 3 h) | Ce que tu fais | Trace au brouillon |
|---|---|---|
| **15 min** — Découvrir le corpus | Lire le **paratexte** (auteur, date, source, genre), puis chaque document en entier | Une ligne par document : qui, quand, quoi, quelle position |
| **15 min** — Décortiquer les questions | Entourer le **verbe** de chaque question (comparer, montrer, expliquer…) et les mots-clés | Ce qu’on attend précisément, document par document |
| **15 min** — Chercher les preuves | Relire en surlignant ce qui répond ; relever citations et éléments de l’image | Tableau : question × document → preuve |
| **45 min** — Rédiger | Une réponse par question, rédigée, avec références | Recopie propre, relecture des accords |
++ Une bonne réponse : **une phrase qui répond** directement, puis **les preuves** tirées des documents (avec « selon… », « comme le montre… »), puis **une phrase de bilan**.`,
      pieges: R`!! Raconter le texte au lieu de répondre à la question.
!! Donner ton avis dans une question qui ne le demande pas : garde-le pour l’essai.
!! Oublier de nommer les documents : écris « dans le document 2, l’auteur… » ou le nom de l’auteur.` },
    { h: 'Le verbe de la question',
      simple: R`Le verbe dit **quel travail** faire. Deux questions sur le même texte ne demandent pas la même chose si leurs verbes diffèrent.`,
      memo: R`| Verbe | Ce qu’on attend |
|---|---|
| **Identifier, relever** | Repérer et citer des éléments précis, sans long commentaire |
| **Présenter, résumer** | Dire l’essentiel avec tes mots, sans citer longuement |
| **Expliquer** | Dire **pourquoi** ou **comment**, avec des liens logiques |
| **Montrer, justifier** | Prouver une idée donnée par la question, avec des exemples du texte |
| **Comparer, confronter** | Points **communs** et **différences** entre documents |
| **Analyser** | Étudier comment le document produit son effet (procédés, composition) |` }
  ],
  ex: [
    [1, 'Trouver le verbe', 'Question : « Montrez que les documents 1 et 3 présentent le travail à distance comme une source de liberté, mais aussi d’isolement. »', R`Quel est le verbe ? Quel travail est attendu ? Faut-il donner ton avis ?`, R`Que veut dire « montrer » ?`, R`L’idée à prouver est déjà dans la question.`, R`- Verbe : **montrer** → la thèse est **donnée** (liberté **et** isolement) ; il faut la **prouver** avec des éléments des documents 1 et 3.
- Plan de réponse : une phrase qui reprend l’idée, puis la liberté (preuves dans les deux documents), puis l’isolement (preuves), puis un bilan.
- **Pas d’avis personnel** : il est réservé à l’essai.`, 2],
    [2, 'Comparer deux documents', 'Doc. 1 : article d’un sociologue qui juge que les réseaux sociaux isolent les adolescents. Doc. 2 : témoignage d’une infirmière pour qui les groupes en ligne ont aidé des patients à rompre leur solitude.', R`Rédige la réponse à : « Comparez la manière dont les deux documents envisagent le lien entre réseaux sociaux et solitude. »`, R`Un point commun, puis la différence principale.`, R`Commence par ce qui les rapproche (le même sujet, la même inquiétude ?).`, R`Les deux documents s’intéressent au **même lien** entre réseaux sociaux et solitude, mais ils en tirent des **conclusions opposées**. **D’un côté**, le sociologue du document 1 estime que ces réseaux **coupent** les adolescents des relations réelles. **En revanche**, l’infirmière du document 2 montre, à partir de cas concrets, qu’ils peuvent **briser** l’isolement de personnes malades. **Ainsi**, le premier document généralise à partir d’une analyse, tandis que le second s’appuie sur une expérience vécue.`, 3]
  ] });
REV.ep('c-essai', { ep: 'cge', name: 'Écrire l’essai', abbr: 'ESSAI', color: '#d9822b', icon: 'pen', cov: 'hors',
  desc: 'Analyser le sujet, choisir le bon plan selon le type de question, trouver des exemples et gérer son temps.',
  fiche: [
    { h: 'Les étapes de l’essai',
      simple: R`L’essai répond à **une question** en donnant ton point de vue, organisé et prouvé. Il s’appuie sur le corpus **et** sur ta culture (films, livres, actualité, expérience de stage…).`,
      memo: R`| Temps (épreuve en 3 h) | Étape |
|---|---|
| **15 min** | Analyser le sujet : mots-clés, type de question, problématique |
| **30 min** | Chercher idées et exemples, choisir le plan, écrire l’introduction et la conclusion au brouillon |
| **45 min** | Rédiger au propre, puis relire (accords, ponctuation, connecteurs) |` },
    { h: 'Quel plan pour quel sujet ?',
      simple: R`Regarde **comment la question est posée** : elle te dit quel plan choisir.`,
      memo: R`| Type de sujet | Repère | Plan conseillé |
|---|---|---|
| **Donner son avis** | « Pensez-vous que… ? », « Faut-il… ? », « Selon vous… » (réponse oui/non possible) | **Pour / contre** : 1) arguments pour ; 2) limites, arguments contre ; 3) (facultatif) ta position nuancée |
| **Expliquer** | « Pourquoi… ? », « Comment… ? », « En quoi… ? » | **Thématique** (2 ou 3 aspects du problème) ou **causes / conséquences** |
!! Ne réponds pas « oui » partout : un essai réussi **nuance**.`,
      pieges: R`!! Recopier les documents au lieu de les utiliser comme exemples.
!! Partie sans exemple : chaque idée doit être illustrée.
!! Hors-sujet : relis la question avant chaque partie.` }
  ],
  ex: [
    [1, 'Reconnaître le type de sujet', 'a) « Faut-il interdire le téléphone portable au lycée ? » b) « Pourquoi les jeunes s’informent-ils surtout par les réseaux sociaux ? » c) « Selon vous, le travail peut-il être une source d’épanouissement ? »', R`Pour chaque sujet, donne le type et le plan conseillé.`, R`Peut-on répondre par oui ou par non ?`, R`« Pourquoi » appelle une explication.`, R`a) **Donner son avis** (on peut répondre oui ou non) → plan **pour / contre**.
b) **Expliquer** → plan **causes / conséquences** ou **thématique**.
c) **Donner son avis** (« selon vous ») → plan **pour / contre** avec une position nuancée.`, 1],
    [2, 'Construire un plan', 'Sujet : « Les écrans nous rapprochent-ils vraiment des autres ? »', R`Propose un plan détaillé en deux parties, avec un argument et un exemple par sous-partie.`, R`Sujet « avis » : oui… mais…`, R`Pense aux appels vidéo, aux jeux en ligne, mais aussi aux repas silencieux.`, R`**I. Oui, les écrans créent et entretiennent des liens**
- a) Ils abolissent la distance : appels vidéo avec la famille à l’étranger.
- b) Ils réunissent des passionnés : communautés de joueurs ou de fans.
**II. Mais ils peuvent aussi éloigner ceux qui sont proches**
- a) L’attention est captée : repas où chacun regarde son téléphone.
- b) Le lien en ligne reste parfois superficiel : « amis » qu’on ne connaît pas.
**Conclusion** : les écrans rapprochent **si** on les utilise pour prolonger les relations, pas pour les remplacer.`, 3]
  ] });
REV.ep('c-image', { ep: 'cge', name: 'Lire une image', abbr: 'IMAGE', color: '#d9822b', icon: 'eye', cov: 'hors',
  desc: 'Une grille en 5 points pour analyser une affiche, une photo ou un dessin de presse, et l’exploiter dans les réponses.',
  fiche: [
    { h: 'La grille en 5 points',
      simple: R`Une image se **lit** comme un texte : elle a un auteur, une date, une organisation et un message. Suis toujours les 5 points dans l’ordre.`,
      memo: R`| Point | Questions à te poser |
|---|---|
| **1. Paratexte** | Qui l’a faite ? Quand ? Pour quel support (affiche, presse, campagne) ? Quel titre ou slogan ? |
| **2. Couleurs** | Couleurs dominantes ? Contrastes ? Que suggèrent-elles (chaud / froid, joie / danger) ? |
| **3. Composition** | Où l’œil va-t-il d’abord ? Premier plan / arrière-plan, lignes, cadrage, angle de vue |
| **4. Éléments** | Personnages, objets, décor, texte écrit dans l’image |
| **5. Message** | Que veut faire penser ou ressentir l’auteur ? Lien avec le thème du corpus |
++ Dans une réponse, cite l’image comme un texte : « au premier plan… », « le contraste entre… montre que… ».` }
  ],
  ex: [
    [2, 'Analyser une image décrite', 'Affiche de prévention routière, 2024 : sur un fond noir, un téléphone posé sur le volant affiche « J’arrive dans 2 min ». Le reflet du pare-brise montre un passage piéton. En bas, en lettres blanches : « Un message peut attendre. Pas eux. »', R`Analyse l’affiche avec la grille en 5 points.`, R`Commence par le paratexte, finis par le message.`, R`Que représente le passage piéton ?`, R`1. **Paratexte** : affiche de **prévention routière** de 2024, avec un slogan.
2. **Couleurs** : fond **noir** (danger, gravité), texte **blanc** très lisible.
3. **Composition** : l’œil va d’abord au **téléphone**, puis au **reflet** du passage piéton, presque caché : le danger n’est pas vu par le conducteur.
4. **Éléments** : le volant (on conduit), le message banal, le passage piéton (des vies).
5. **Message** : comparer un SMS sans importance à la vie des piétons, pour convaincre de **ne pas regarder son téléphone en conduisant**. Le slogan joue sur l’opposition « message / eux ».`, 3],
    [2, 'Dessin de presse', 'Dessin de presse en noir et blanc, publié dans un quotidien régional : une famille de quatre personnes est assise sur un canapé, chacun penché sur son propre écran. Au mur, un cadre affiche « Soirée en famille ». Une bulle sort de la télévision éteinte : « Il y a quelqu’un ? »', R`a) Quel procédé rend ce dessin humoristique ? b) Quel est son message ? c) À quel document d’un corpus sur le lien social pourrait-il répondre ?`, R`Cherche le décalage entre ce qui est écrit et ce qui est montré.`, R`La télévision « parle », alors que les humains se taisent.`, R`a) Le **décalage** : le cadre annonce une « soirée en famille » alors que personne ne se parle ; et c’est la **télévision éteinte**, un objet, qui cherche le contact.
b) **Message** : les écrans individuels isolent les membres d’une même famille, même assis côte à côte ; l’auteur critique avec **ironie**.
c) Il peut servir d’**exemple** ou de **contre-exemple** face à un texte qui présente les écrans comme un moyen de rapprocher les gens.`, 2]
  ] });
REV.ep('c-rediger', { ep: 'cge', name: 'Rédiger : introduction, paragraphe, conclusion', abbr: 'RÉDIGER', color: '#d9822b', icon: 'book', cov: 'hors',
  desc: 'Des modèles déjà rédigés et les connecteurs logiques indispensables pour un texte clair.',
  fiche: [
    { h: 'L’introduction en 3 temps',
      simple: R`L’introduction **accroche** le lecteur, **pose la question** et **annonce le plan**.`,
      memo: R`| Étape | Rôle |
|---|---|
| **Accroche** | Un fait, une donnée, une citation courte ou une situation concrète liée au sujet |
| **Problématique** | La question du sujet, reformulée avec tes mots |
| **Annonce du plan** | « Nous verrons d’abord…, puis… » |
**Exemple rédigé** (sujet : « Les écrans nous rapprochent-ils vraiment des autres ? ») :
« Dans les transports, presque chaque voyageur garde les yeux sur un écran, tout en échangeant des messages avec des personnes absentes. [**accroche**] On peut donc se demander si ces outils créent de vrais liens ou s’ils nous éloignent de ceux qui nous entourent. [**problématique**] Nous verrons d’abord qu’ils permettent de garder le contact malgré la distance, puis qu’ils peuvent aussi appauvrir les relations les plus proches. [**plan**] »` },
    { h: 'Le paragraphe argumenté',
      simple: R`Un paragraphe = **une idée**. On l’énonce, on la prouve par un exemple, on en tire un bilan, et on fait le lien avec la suite.`,
      memo: R`| Élément | Exemple rédigé |
|---|---|
| **Idée** | « Tout d’abord, les écrans permettent de maintenir des liens que la distance aurait rompus. » |
| **Exemple** | « Ainsi, un étudiant parti en stage à l’étranger peut voir sa famille chaque soir grâce aux appels vidéo, comme le souligne le document 2. » |
| **Bilan** | « Les écrans prolongent donc des relations existantes. » |
| **Transition** | « Pourtant, ils peuvent aussi détourner notre attention de ceux qui sont là. » |` },
    { h: 'La conclusion et les connecteurs',
      simple: R`La conclusion **répond** à la question (bilan) puis **ouvre** sur une question voisine. Les connecteurs rendent ton raisonnement visible.`,
      memo: R`**Exemple de conclusion** : « Les écrans rapprochent quand ils prolongent une relation, mais isolent quand ils la remplacent. [**bilan**] Reste à savoir si l’école doit apprendre à les utiliser, comme on apprend à lire. [**ouverture**] »

| Pour… | Connecteurs |
|---|---|
| **Ajouter** | de plus, en outre, par ailleurs, également |
| **Opposer** | mais, pourtant, cependant, en revanche, toutefois |
| **Expliquer (cause)** | car, en effet, puisque, parce que |
| **Conséquence** | donc, ainsi, c’est pourquoi, par conséquent |
| **Illustrer** | par exemple, ainsi, notamment, comme le montre… |
| **Concéder** | certes… mais, bien que, même si |
| **Conclure** | en définitive, finalement, en somme |` }
  ],
  ex: [
    [1, 'Écrire une accroche', 'Sujet : « Le sport est-il seulement un loisir ? »', R`Propose deux accroches différentes (un fait concret, une situation).`, R`Une accroche est courte et liée au sujet.`, R`Pense aux grands événements sportifs, ou au sport en entreprise.`, R`- **Fait** : « Lors des grandes compétitions internationales, des millions de spectateurs vibrent pour des équipes qu’ils ne verront jamais en vrai. »
- **Situation** : « Le mercredi soir, au gymnase du quartier, des collègues de travail se retrouvent pour jouer au basket avant de rentrer chez eux. »
Les deux mènent à la question : le sport est-il un simple divertissement, ou aussi un lien social, un enjeu de santé, un spectacle économique ?`, 2],
    [1, 'Choisir le bon connecteur', 'Complète : « Le télétravail fait gagner du temps de trajet. ____ , il peut isoler les salariés. ____ , certaines entreprises imposent deux jours sur place. »', R`Choisis un connecteur pour chaque blanc et justifie.`, R`Première relation : opposition. Seconde : conséquence.`, R`« En revanche », « C’est pourquoi ».`, R`« … trajet. **Cependant** (opposition), il peut isoler les salariés. **C’est pourquoi** (conséquence), certaines entreprises… »`, 1]
  ] });
/* chrono de l'épreuve : étapes enchaînées (corpus 15/15/15/45 puis essai 15/30/45 en 3 h ; ×4/3 en 4 h) */
REV.cge = { presets: [
  { name: 'Épreuve en 3 h', auto: true, phases: [
    { name: 'Corpus : découvrir les documents', min: 15, at: [[-3, 'Termine ta fiche par document']] },
    { name: 'Corpus : décortiquer les questions', min: 15, at: [] },
    { name: 'Corpus : chercher les preuves', min: 15, at: [] },
    { name: 'Corpus : rédiger les réponses', min: 45, at: [[-10, 'Dernière réponse, puis relecture']] },
    { name: 'Essai : analyser le sujet', min: 15, at: [] },
    { name: 'Essai : idées, plan, introduction et conclusion', min: 30, at: [[-10, 'Plan arrêté : écris l’introduction']] },
    { name: 'Essai : rédiger et relire', min: 45, at: [[-10, 'Conclusion, puis relecture']] }],
    note: 'Repères indicatifs : adapte-les si ton professeur conseille une autre répartition. Vérifie la durée sur ta convocation.' },
  { name: 'Épreuve en 4 h (temps majoré)', auto: true, phases: [
    { name: 'Corpus : découvrir les documents', min: 20, at: [[-4, 'Termine ta fiche par document']] },
    { name: 'Corpus : décortiquer les questions', min: 20, at: [] },
    { name: 'Corpus : chercher les preuves', min: 20, at: [] },
    { name: 'Corpus : rédiger les réponses', min: 60, at: [[-12, 'Dernière réponse, puis relecture']] },
    { name: 'Essai : analyser le sujet', min: 20, at: [] },
    { name: 'Essai : idées, plan, introduction et conclusion', min: 40, at: [[-12, 'Plan arrêté : écris l’introduction']] },
    { name: 'Essai : rédiger et relire', min: 60, at: [[-12, 'Conclusion, puis relecture']] }],
    note: 'Mêmes étapes, durées multipliées par 4/3.' }
] };
REV.flash.push(
  ['c-corpus', 'Les 4 temps des questions sur corpus (3 h)', 'Découvrir le corpus 15 min → décortiquer les questions 15 → chercher les preuves 15 → rédiger 45.'],
  ['c-corpus', '« Comparer » deux documents', 'Points **communs** puis **différences**, avec une référence précise pour chacun.'],
  ['c-corpus', '« Montrer que… »', 'L’idée est donnée : il faut la **prouver** avec des éléments des documents.'],
  ['c-essai', 'Sujet « Pensez-vous que… ? »', 'Type **donner son avis** → plan **pour / contre**, avec une position nuancée.'],
  ['c-essai', 'Sujet « Pourquoi… ? »', 'Type **expliquer** → plan **thématique** ou **causes / conséquences**.'],
  ['c-essai', 'Les 3 temps de l’essai (3 h)', 'Analyser 15 min → idées, plan, intro et conclusion 30 → rédiger et relire 45.'],
  ['c-image', 'Grille de lecture d’une image', 'Paratexte → couleurs → composition → éléments → message.'],
  ['c-rediger', 'Les 3 temps de l’introduction', 'Accroche → problématique → annonce du plan.'],
  ['c-rediger', 'Un paragraphe argumenté', 'Idée → exemple → bilan → transition.'],
  ['c-rediger', 'La conclusion', 'Bilan (réponse à la question) → ouverture.'],
  ['c-rediger', 'Connecteurs d’opposition', 'mais, pourtant, cependant, en revanche, toutefois'],
  ['c-rediger', 'Connecteurs de conséquence', 'donc, ainsi, c’est pourquoi, par conséquent'],
  ['c-rediger', 'Connecteurs de concession', 'certes… mais, bien que, même si']
);
REV.quiz.push(
  ['c-essai', '« Faut-il limiter le temps d’écran des enfants ? » est un sujet…', ['d’explication', 'où l’on donne son avis', 'de comparaison', 'de résumé'], 1, 'On peut répondre oui ou non : plan pour / contre.'],
  ['c-essai', '« Pourquoi le jeu vidéo séduit-il autant ? » appelle plutôt un plan…', ['pour / contre', 'causes / conséquences ou thématique', 'chronologique', 'sans plan'], 1, 'On explique, on ne juge pas.'],
  ['c-corpus', 'Dans une question « Relevez… », on attend surtout…', ['un avis', 'des éléments précis cités', 'un résumé de tout le corpus', 'une conclusion ouverte'], 1, 'Relever = repérer et citer.'],
  ['c-rediger', 'Quel connecteur exprime une conséquence ?', ['cependant', 'c’est pourquoi', 'certes', 'en outre'], 1, 'C’est pourquoi = donc.'],
  ['c-image', 'Le « paratexte » d’une image, c’est…', ['ses couleurs', 'ce qui l’entoure : auteur, date, source, titre', 'le premier plan', 'son message'], 1, 'On commence toujours par le paratexte.'],
  ['c-rediger', 'L’ouverture se place…', ['dans l’introduction', 'à la fin de la conclusion', 'dans chaque paragraphe', 'dans le titre'], 1, 'Bilan d’abord, puis ouverture.']
);
