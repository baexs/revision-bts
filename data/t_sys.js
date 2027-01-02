/* ===================== SYSTÈMES, SERVICES & OUTILS DE DÉV ===================== */
REV.add('sys',{
name:'Systèmes, services & outils de dév',abbr:'SYS',color:'#94a3b8',cov:'cours',
desc:'Linux / Bash, Active Directory (AGDLP, GPO, DNS), virtualisation et conteneurs, sauvegardes (3-2-1-1-0, RPO / RTO, PCA / PRA), GLPI et organisation d’une DSI, analyse de risques EBIOS RM / AIPD, IDE, Git, CI/CD, licences et vulnérabilités. Tous ces sujets viennent de tes cours U5, U6 et U4.',
fiche:[
{h:'Linux et Bash',cov:'cours',
simple:R`Le **terminal** est **la fenêtre** où tu tapes ; le **shell** (bash) est **l’interprète** qui comprend tes commandes et les transmet au **noyau** {{cours:CIEL1-U6-05-Linux-Bash}}.
Les **droits** d’un fichier, c’est **trois serrures** pour trois publics : le **propriétaire** (u), le **groupe** (g), les **autres** (o). Chaque public peut **lire (r=4)**, **écrire (w=2)**, **exécuter (x=1)**. On additionne : rwx = 7, r-x = 5, r-- = 4.
Le **tube** [[|]] envoie la sortie d’une commande dans une autre, comme un **tuyau** entre deux machines d’une chaîne de production.`,
memo:R`| Commande | Rôle |
|---|---|
| [[ls -l]] / [[cd]] / [[pwd]] | lister / changer / afficher le dossier |
| [[cp]] [[mv]] [[rm]] [[mkdir]] | copier, déplacer, supprimer, créer |
| [[cat]] [[less]] [[tail -f]] | afficher un fichier, suivre un journal |
| [[grep -i -n -r -c -v]] | chercher (casse, n° de ligne, récursif, compter, inverser) |
| [[chmod 750 f]] / [[chown user:grp f]] | droits / propriétaire |
| [[sudo apt update && sudo apt install pkg]] | paquets Debian |
| [[systemctl status/restart/enable nginx]] | services |
| [[ps aux \| grep nginx]] / [[htop]] | processus |
| [[ip a]] / [[ip route]] / [[ss -tlnp]] | réseau, routes, ports en écoute |
- [[>]] écrase un fichier, [[>>]] ajoute à la fin, [[2>]] redirige les erreurs.
- Droits : **755** = rwxr-xr-x ; **644** = rw-r--r-- ; **750** = rwxr-x---.`,
pieges:R`!! [[chmod 777]] = tout le monde peut tout faire : à proscrire.
!! [[rm -rf]] sans vérifier le chemin.`},
{h:'Active Directory, DNS et GPO',cov:'cours',
simple:R`**Active Directory**, c’est **l’annuaire du personnel et du matériel** de l’entreprise : qui existe (utilisateurs, ordinateurs, groupes), où il est rangé (**unités d’organisation**, OU), et ce qu’il a le droit de faire {{cours:CIEL1-U6-02-active-directory}}.
- Protocoles : **LDAP** (389, interroger l’annuaire), **Kerberos** (88, authentification par tickets), **DNS** (localiser les contrôleurs via les enregistrements **SRV**). **Sans DNS, pas d’AD.**
- **Domaine** < **arbre** (domaines parent/enfants) < **forêt** (schéma et catalogue global communs).
- **GPO** (stratégies de groupe) = **règlement intérieur appliqué automatiquement** aux utilisateurs/ordinateurs d’une OU (fond d’écran, lecteurs réseau, politique de mots de passe, certificats…).
- **AGDLP** : **A**ccount → **G**lobal group → **D**omain **L**ocal group → **P**ermission. On met les **comptes** dans des **groupes globaux** (par métier), ces groupes dans des **groupes locaux de domaine** (par ressource), et c’est le **groupe local** qui reçoit la **permission**.`,
memo:R`| Étape AGDLP | Exemple |
|---|---|
| Account | Léa, Tom |
| Global group (métier) | GG_Compta |
| Domain Local group (ressource + droit) | DL_Partage_Compta_RW |
| Permission | Modification sur \\srv01\Compta |`},
{h:'Virtualisation et conteneurs',cov:'cours',
simple:R`La virtualisation, c’est **découper un gros immeuble (serveur physique) en appartements (machines virtuelles)** isolés, chacun avec son propre système {{cours:CIEL1-U6-02-Virtualisation}}.
- **Hyperviseur de type 1** (bare-metal) : installé **directement sur le matériel** → performant, pour les serveurs (**ESXi, Hyper-V, Proxmox**).
- **Type 2** : une **application** sur un OS existant → pratique pour les tests (**VirtualBox, VMware Workstation**).
- **Conteneur** (Docker) : **des chambres dans un même appartement** : ils **partagent le noyau** de l’hôte → très légers, démarrage en secondes, mais isolation plus faible qu’une VM.
- **Snapshot** = **photo instantanée** d’une VM avant une intervention (retour arrière rapide). Ce **n’est pas une sauvegarde** (il dépend du disque d’origine).`},
{h:'Sauvegardes et continuité d’activité',cov:'cours',
simple:R`- **Complète** : on copie **tout**. **Différentielle** : tout ce qui a changé **depuis la dernière complète**. **Incrémentale** : ce qui a changé **depuis la dernière sauvegarde** (quelle qu’elle soit) {{cours:CIEL1-U5-ServInf-03}}.
- **RPO** = **combien de données on accepte de perdre** (« la dernière photo date d’il y a combien de temps ? »). **RTO** = **combien de temps on accepte d’être en panne**.
- **3-2-1-1-0** (la règle 3-2-1 renforcée) : **3** copies, **2** supports, **1** hors site, **1** hors ligne/immuable, **0** erreur aux tests de restauration.
- **PCA** (continuité) : continuer à fonctionner **pendant** l’incident (redondance). **PRA** (reprise) : **redémarrer après**.`,
memo:R`| Type | Sauvegarde | Restauration |
|---|---|---|
| Complète | lente, volumineuse | 1 seul jeu |
| Différentielle | grossit chaque jour | complète + **dernière** différentielle |
| Incrémentale | rapide, petite | complète + **toutes** les incrémentales depuis |
- Schéma **GFS** : Son (quotidien), Father (hebdo, 4 semaines), Grandfather (mensuel, 12 mois), annuel.`},
{h:'DSI, GLPI, normes et méthodes',cov:'cours',
simple:R`- **Incident** = une **interruption non planifiée** (« mon PC ne démarre plus ») → **rétablir** le service. **Demande** = un **besoin** (« je veux installer Word ») → **livrer** le service {{cours:MDS-Glpi1j}}.
- **GLPI** : gestion des **tickets** (ITSM) et de l’**inventaire** du parc (ITAM).
- **Référentiel** = recueil de bonnes pratiques (ITIL, COBIT) ; **norme** = document officiel, en général d’application volontaire, parfois certifiable (ISO 27001) ; **méthode** = processus (Scrum, EBIOS RM) {{cours:CIEL1-U5-ServInf-01}}.
- **Niveaux de support** : N1 (helpdesk), N2 (techniciens), N3 (experts/éditeur). **DevOps** : collaboration dév + exploitation ; **DevSecOps** : + sécurité.`},
{h:'Analyse de risques : EBIOS RM et AIPD',cov:'cours',
simple:R`EBIOS Risk Manager (ANSSI), c’est **se demander à l’avance « qu’est-ce qui pourrait mal tourner, à cause de qui, et que fait-on ? »** en **5 ateliers** {{cours:CIEL2-U4.1-EBIOS-PIA}} :
1. **Cadrage et socle de sécurité** : valeurs métier, biens supports, événements redoutés (gravité).
2. **Sources de risque** : qui (SR) et pour quoi faire (objectif visé, OV).
3. **Scénarios stratégiques** : chemins d’attaque via l’écosystème ; on y évalue la **gravité**.
4. **Scénarios opérationnels** : modes opératoires techniques.
5. **Traitement du risque** : mesures, risques résiduels, plan d’amélioration.
- **Valeur métier** = ce qui compte (dossier patient, processus de paie) ; **bien support** = ce qui la porte (serveur, base, application, personne).
- **AIPD / PIA** (RGPD art. 35) : analyse d’impact obligatoire pour les traitements de données personnelles **à risque élevé** ; la gravité s’évalue **pour la personne concernée**.`},
{h:'Environnement de développement, Git, CI/CD',cov:'cours',
simple:R`- **IDE** = **atelier tout-en-un** du développeur : éditeur, complétion, débogueur (points d’arrêt, pas-à-pas), refactoring, intégration Git {{cours:U5 - Environnements de développement}}.
- **Gestionnaires de paquets** : npm, pip/venv, maven, cargo, composer… Attention aux **licences** (MIT permissive, **GPL copyleft**) et aux **vulnérabilités (CVE)** — ex : attaque de la chaîne d’approvisionnement **Shai-Hulud 2.0** sur npm (nov. 2025).
- **Git** = **une machine à remonter le temps** pour le code : chaque **commit** est une photo ; une **branche** est une version parallèle ; **merge** fusionne. Les **plateformes** (GitHub, GitLab) ajoutent revues de code (pull/merge requests), tickets, CI.
- **CI** (intégration continue) : à chaque push, **compiler + tester automatiquement**. **CD** (déploiement continu) : **déployer automatiquement** si tout est vert. **GitOps** : l’état voulu de l’infrastructure est décrit **dans Git**, un outil l’applique.`,
memo:R`| Commande | Rôle |
|---|---|
| [[git clone url]] | copier un dépôt |
| [[git status]] / [[git diff]] | voir les changements |
| [[git add f]] puis [[git commit -m "msg"]] | enregistrer une version |
| [[git branch nom]] / [[git switch nom]] | créer / changer de branche |
| [[git merge nom]] | fusionner |
| [[git pull]] / [[git push]] | récupérer / envoyer |
| [[git log]] / [[git blame f]] / [[git bisect]] | historique / qui a écrit quelle ligne / trouver le commit fautif |`}
],
docs:{},
ex:[
/* 🟢 5 */
[1,'Droits Linux','',R`a) Traduire [[-rwxr-x---]] en notation octale. b) Que signifie [[chmod 644 rapport.txt]] ? c) Que fait [[chmod +x script.sh]] ?`,R`r = 4, w = 2, x = 1, par groupe de 3.`,R`rwx = 7, r-x = 5, --- = 0.`,R`a) rwx | r-x | --- → **750** (propriétaire tout, groupe lecture+exécution, autres rien).
b) **644** : propriétaire **lecture/écriture**, groupe et autres **lecture seule**.
c) Ajoute le droit d’**exécution** (pour pouvoir lancer [[./script.sh]]).`,1],
[1,'Commandes de base','',R`Quelle commande pour : a) installer [[htop]] sous Debian ; b) redémarrer le service nginx ; c) chercher « error » sans tenir compte de la casse dans [[/var/log/syslog]] ; d) afficher les ports en écoute ; e) afficher le dossier courant ?`,R`apt, systemctl, grep, ss, pwd.`,R`grep -i pour ignorer la casse.`,R`a) [[sudo apt install htop]] · b) [[sudo systemctl restart nginx]] · c) [[grep -i "error" /var/log/syslog]] · d) [[ss -tlnp]] · e) [[pwd]].`,1],
[1,'Hyperviseur type 1 ou 2 ?','',R`Classer : VMware ESXi · VirtualBox · Proxmox VE · VMware Workstation · Hyper-V Server. Lequel choisir pour la production d’une PME ?`,R`Directement sur le matériel ou sur un OS ?`,R`Type 1 = bare-metal.`,R`- **Type 1** (bare-metal) : ESXi, Proxmox VE, Hyper-V.
- **Type 2** (application sur un OS) : VirtualBox, VMware Workstation.
Production : **type 1** (meilleures performances, moins de couches, fonctions HA/migration à chaud) {{cours:CIEL1-U6-02-Virtualisation}}.`,1],
[1,'Incident ou demande ?','',R`Classer dans GLPI : a) « Mon imprimante n’imprime plus » ; b) « Je voudrais un deuxième écran » ; c) « Le site intranet est inaccessible pour tout le service » ; d) « Pouvez-vous créer le compte du stagiaire ? »`,R`Panne ou besoin ?`,R`Incident = rétablir ; demande = livrer.`,R`a) **Incident** · b) **Demande** · c) **Incident** (majeur, plusieurs utilisateurs) · d) **Demande** {{cours:MDS-Glpi1j}}.`,1],
[1,'Vocabulaire Git','',R`Définir en une phrase : **commit**, **branche**, **merge**, **push**, **pull request / merge request**.`,R`Photo, version parallèle, fusion, envoi, demande de revue.`,R`Pense à la machine à remonter le temps.`,R`- **Commit** : enregistrement d’une **version** du code (photo + message).
- **Branche** : ligne de développement **parallèle** (ex : nouvelle fonctionnalité).
- **Merge** : **fusion** d’une branche dans une autre.
- **Push** : **envoi** des commits locaux vers le dépôt distant.
- **Pull/Merge request** : **demande de fusion** sur une plateforme, avec **revue de code** et tests CI.`,1],
/* 🟠 10 */
[2,'Tubes et redirections','',R`Écrire les commandes : a) compter le nombre de lignes contenant « Failed password » dans [[/var/log/auth.log]] ; b) lister les processus python ; c) ajouter la date du jour à la fin de [[journal.txt]] sans l’écraser ; d) afficher les fichiers [[.conf]] de /etc qui contiennent « port ».`,R`grep -c ; ps aux | grep ; >> ; grep -l.`,R`date >> fichier.`,R`a) [[grep -c "Failed password" /var/log/auth.log]] (tentatives SSH échouées)
b) [[ps aux | grep python]]
c) [[date >> journal.txt]] ([[>]] écraserait le fichier)
d) [[grep -l "port" /etc/*.conf]]`,2],
[2,'Script de ping','',R`Écrire un script Bash [[scan.sh]] qui ping une fois chaque adresse de **192.168.10.1 à 192.168.10.20** et affiche « UP » ou « DOWN » pour chacune.`,R`Boucle for avec seq, ping -c 1 -W 1, test du code retour.`,R`if ping … > /dev/null ; then … fi`,R`~~~bash
#!/bin/bash
for i in $(seq 1 20); do
    ip="192.168.10.$i"
    if ping -c 1 -W 1 "$ip" > /dev/null 2>&1; then
        echo "$ip UP"
    else
        echo "$ip DOWN"
    fi
done
~~~
Rendre exécutable : [[chmod +x scan.sh]] puis [[./scan.sh]].`,3],
[2,'Appliquer AGDLP','',R`Les comptables (Léa, Tom) doivent **modifier** le partage [[\\SRV01\Compta]] ; la directrice (Ana) doit seulement le **lire**.
**Q.** Proposer les groupes (globaux et locaux de domaine) et les permissions selon AGDLP.`,R`Comptes → groupes métier → groupes ressource → permissions.`,R`Un groupe local par niveau de droit sur la ressource.`,R`| Étape | Objets |
|---|---|
| A (comptes) | Léa, Tom ; Ana |
| G (globaux, par métier) | **GG_Comptables** (Léa, Tom) ; **GG_Direction** (Ana) |
| DL (locaux de domaine, par ressource et droit) | **DL_Compta_RW** ⊃ GG_Comptables ; **DL_Compta_R** ⊃ GG_Direction |
| P (permissions sur \\SRV01\Compta) | DL_Compta_RW = **Modification** ; DL_Compta_R = **Lecture** |
Intérêt : si un comptable arrive, on l’ajoute **seulement** à GG_Comptables {{cours:CIEL1-U6-02-active-directory}}.`,3],
[2,'AD dépend du DNS','',R`Un poste n’arrive pas à rejoindre le domaine [[delta.local]]. Sa configuration IP indique DNS = **8.8.8.8**.
**Q.** Expliquer la panne et corriger. Quels enregistrements DNS sont utilisés pour trouver le contrôleur ?`,R`Google connaît-il delta.local ?`,R`Enregistrements SRV _ldap._tcp, _kerberos._tcp.`,R`Le poste interroge un **DNS public** qui **ne connaît pas** la zone interne delta.local : il ne peut pas **localiser le contrôleur de domaine**.
Correction : DNS du poste = **le DNS interne (contrôleur de domaine)**, idéalement distribué par **DHCP** (option 6).
Le poste cherche les enregistrements **SRV** ([[_ldap._tcp.delta.local]], [[_kerberos._tcp.delta.local]]) puis l’enregistrement **A** du contrôleur {{cours:CIEL1-U6-03-DNS-DHCP}}.`,2],
[2,'Quelles sauvegardes restaurer ?','',R`Complète le **dimanche** soir ; le serveur tombe en panne le **jeudi** à midi (sauvegardes faites chaque soir du lundi au mercredi).
a) Quelles sauvegardes restaurer en **incrémental** ? b) En **différentiel** ? c) Quelle stratégie prend le moins de place ? Laquelle restaure le plus simplement ?`,R`Incrémentale = depuis la dernière sauvegarde ; différentielle = depuis la dernière complète.`,R`Différentielle : seule la dernière compte.`,R`a) **Complète (dimanche) + incr. lundi + mardi + mercredi** (toutes, dans l’ordre).
b) **Complète (dimanche) + différentielle de mercredi** (elle contient tout depuis dimanche).
c) **Incrémentale** = moins de place ; **différentielle** = restauration plus simple (2 jeux). Dans les deux cas, les données de jeudi matin sont **perdues** (RPO ≈ 1 jour).`,3],
[2,'RPO et RTO','',R`Un service de commandes en ligne est sauvegardé **toutes les 4 heures** ; la restauration complète prend **3 heures**.
a) Quel est le RPO ? b) Le RTO réel ? c) La direction exige « pas plus de 15 min de commandes perdues et moins d’1 h d’arrêt » : proposer deux évolutions.`,R`RPO = intervalle entre sauvegardes ; RTO = temps de remise en service.`,R`Réplication, cluster, PCA.`,R`a) **RPO = 4 h** (on peut perdre jusqu’à 4 h de commandes).
b) **RTO ≈ 3 h** (+ temps de diagnostic).
c) RPO 15 min : **sauvegardes incrémentales / journaux de transactions toutes les 15 min** ou **réplication** de la base vers un second serveur. RTO < 1 h : **serveur de secours prêt** (VM répliquée, cluster, haute disponibilité) plutôt qu’une restauration complète {{cours:CIEL1-U5-ServInf-03}}.`,3],
[2,'Snapshot ou sauvegarde ?','',R`Un technicien dit : « J’ai fait un snapshot de la VM chaque soir, donc on est sauvegardés. »
**Q.** Expliquer pourquoi c’est faux et à quoi sert vraiment un snapshot.`,R`Que devient le snapshot si le disque du serveur meurt ?`,R`Le snapshot dépend du disque d’origine.`,R`Un **snapshot** est stocké **sur le même stockage** que la VM et **dépend du disque d’origine** : si le stockage tombe en panne, est chiffré par un rançongiciel ou si l’hôte brûle, **snapshot et VM disparaissent ensemble**. Les snapshots s’accumulent aussi et **dégradent les performances**.
Usage correct : **point de retour rapide avant une intervention** (mise à jour), supprimé ensuite. Une vraie sauvegarde est une **copie indépendante** (autre support, hors site, hors ligne : 3-2-1-1-0).`,2],
[2,'VM ou conteneur ?','',R`~~~text
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
EXPOSE 5000
CMD ["python", "api.py"]
~~~
a) Expliquer chaque ligne de ce Dockerfile. b) Donner deux avantages d’un conteneur par rapport à une VM, et une limite.`,R`Image de base, dossier de travail, copie, installation, port, commande de lancement.`,R`Les conteneurs partagent le noyau de l’hôte.`,R`a) FROM : **image de base** (Python 3.12 allégé) ; WORKDIR : dossier de travail **/app** ; COPY requirements.txt + RUN pip install : **installe les dépendances** ; COPY . . : copie le **code** ; EXPOSE 5000 : **port** de l’API ; CMD : **commande lancée** au démarrage.
b) Avantages : **léger** (pas d’OS complet), **démarrage en secondes**, **même environnement** du poste du dev à la production. Limite : **partage du noyau** de l’hôte → isolation plus faible qu’une VM ; uniquement des applis compatibles avec le noyau (Linux) {{cours:CIEL1-U6-02-Virtualisation}}.`,3],
[2,'CI/CD : intérêts et risques','',R`(Question de ton évaluation du 06/03.) a) Qu’est-ce que l’**intégration continue** ? Comment la mettre en œuvre ? Intérêt ? Risque ? b) Même question pour le **déploiement continu**. c) Intérêt de la démarche **GitOps** ?`,R`Pipeline déclenché à chaque push.`,R`CI = build + tests auto ; CD = déploiement auto.`,R`a) **CI** : à chaque push/merge request, un **pipeline** (GitLab CI, GitHub Actions, Jenkins) **compile, teste, analyse** automatiquement. Intérêt : erreurs **détectées tôt**, code toujours intégrable. Risque : **faux sentiment de sécurité** si les tests sont pauvres ; secrets exposés dans les pipelines.
b) **CD** : si le pipeline est vert, **déploiement automatique** (préproduction puis production). Intérêt : livraisons **fréquentes, petites, reproductibles**. Risque : **bug en production** plus vite → tests solides, déploiement progressif, **retour arrière** automatisé.
c) **GitOps** : l’état de l’infrastructure est **décrit dans Git** ; toute modification passe par un commit **revu et tracé** ; un outil applique cet état → **traçabilité**, **retour arrière** = revert {{cours:2026-03-06-Evaluation}}.`,4],
[2,'Licences des bibliothèques','',R`Une entreprise développe un logiciel **propriétaire** (code fermé) et veut utiliser trois bibliothèques : A sous **MIT**, B sous **Apache 2.0**, C sous **GPL-3.0**.
**Q.** Lesquelles peut-elle intégrer sans publier son code ? Justifier.`,R`Permissive vs copyleft fort.`,R`GPL : le logiciel dérivé doit être distribué sous GPL.`,R`- **MIT** et **Apache 2.0** : licences **permissives** → utilisables dans un logiciel fermé (en conservant les mentions de licence/copyright).
- **GPL-3.0** : **copyleft fort** → distribuer un logiciel qui l’intègre oblige à le **publier sous GPL** (code source compris) → **à éviter** ici (ou demander une licence commerciale) {{cours:U5 - Environnements de développement}}.`,2],
/* 🔴 10 */
[3,'Atelier 1 EBIOS : du métier à la technique','',R`Une clinique gère des **dossiers patients** via une application web hébergée sur un serveur de la DMZ, avec une base MariaDB sur le LAN. Les médecins y accèdent depuis leurs postes et en VPN.
**Q.** Compléter une ligne du tableau de l’atelier 1 (valeur métier, biens supports, événement redouté, critère C/I/D, gravité de 1 à 4) pour **deux** événements redoutés différents.`,R`Valeur métier = ce qui compte ; bien support = ce qui la porte.`,R`Fuite (C) et altération (I) ou indisponibilité (D).`,R`| Valeur métier | Biens supports | Événement redouté | Critère | Gravité |
|---|---|---|---|---|
| Dossiers patients | serveur web DMZ, base MariaDB, VPN, postes des médecins | **Divulgation** des dossiers sur Internet | **C** | **4** (données de santé, atteinte grave aux patients, sanctions RGPD) |
| Dossiers patients | base MariaDB, sauvegardes | **Indisponibilité** > 24 h (rançongiciel) | **D** | **4** (soins retardés, mise en danger) |
Variante acceptée : **altération** d’un traitement dans un dossier (I, gravité 4).
> Ce traitement de **données de santé** impose aussi une **AIPD** (RGPD art. 35) {{cours:CIEL2-U4.1-EBIOS-PIA}}.`,4],
[3,'Matrice gravité × vraisemblance','',R`Quatre scénarios de risque (G = gravité, V = vraisemblance, de 1 à 4) :
| Scénario | G | V |
|---|---|---|
| S1 Rançongiciel via phishing d’un secrétaire | 4 | 3 |
| S2 Vol du portable d’un médecin (disque non chiffré) | 3 | 3 |
| S3 Attaque étatique sur le fournisseur du logiciel | 4 | 1 |
| S4 Défiguration du site vitrine | 1 | 3 |
**Q.** a) Classer par niveau de risque \((G \times V)\). b) Proposer une mesure de traitement pour S1 et S2 (atelier 5). c) Que fait-on d’un risque résiduel jugé acceptable ?`,R`Produit \(G \times V\), puis priorise.`,R`S1 = 12, S2 = 9, S3 = 4, S4 = 3.`,R`a) **S1 = 12** > **S2 = 9** > **S3 = 4** > **S4 = 3** → traiter S1 puis S2 en priorité.
b) S1 : **sauvegardes 3-2-1-1-0** (copie hors ligne), **sensibilisation/campagnes de phishing**, filtrage mail, EDR, MFA. S2 : **chiffrement du disque** (BitLocker), verrouillage, accès par **VPN avec certificat** révocable.
c) On le **documente** et la direction l’**accepte** formellement (risque résiduel), avec un suivi (plan d’amélioration continue).`,4],
[3,'Concevoir une stratégie de sauvegarde','',R`PME de 15 personnes : serveur de fichiers **200 Go** (critique), ~**5 %** des données modifiées par jour ; base de facturation **10 Go** (très critique). Budget raisonnable, un NAS et un abonnement cloud disponibles.
**Q.** a) Proposer fréquences, types et lieux de stockage en respectant 3-2-1-1-0. b) Estimer le volume d’une semaine de sauvegardes du serveur de fichiers (complète le dimanche + incrémentales du lundi au samedi). c) Comment atteindre le « 0 » ?`,R`Complète hebdo + incrémentales quotidiennes ; copie hors ligne ; tests.`,R`\(200 + 6 \times 10 \,\text{Go}\).`,R`a) Proposition :
| Données | Fréquence / type | Stockage |
|---|---|---|
| Fichiers | complète dim. 22 h + **incrémentale** chaque jour | NAS local + réplication **cloud** |
| Facturation | sauvegarde **toutes les heures** (journaux) + complète quotidienne | NAS + cloud |
| Tout | copie **mensuelle** sur disque **déconnecté** (ou bande) stocké hors site | **hors ligne** |
→ **3** copies (prod + NAS + cloud), **2** supports (disques NAS, cloud/disque externe), **1** hors site (cloud), **1** hors ligne (disque mensuel), **0** erreur.
b) Complète 200 Go + 6 incrémentales × \((5 \,\% \times 200 = 10 \,\text{Go})\) = **260 Go** par semaine (avant compression/déduplication).
c) **Tests de restauration planifiés** (ex : chaque mois, un fichier, une VM, la base) avec compte rendu {{cours:CIEL1-U5-ServInf-03}}.`,5],
[3,'Script de sauvegarde automatisé','',R`Écrire un script Bash [[/usr/local/bin/sauvegarde.sh]] qui : copie [[/srv/partages]] vers [[/mnt/nas/sauvegardes]] avec **rsync** (en conservant les droits), écrit la date et le résultat (OK / ÉCHEC) dans [[/var/log/sauvegarde.log]]. Puis écrire la ligne **crontab** pour l’exécuter **chaque nuit à 2 h 00**.`,R`rsync -a ; tester le code retour $? ; crontab : minute heure jour mois jour_semaine.`,R`0 2 * * * /usr/local/bin/sauvegarde.sh`,R`~~~bash
#!/bin/bash
SOURCE="/srv/partages/"
DEST="/mnt/nas/sauvegardes/"
LOG="/var/log/sauvegarde.log"

rsync -a --delete "$SOURCE" "$DEST"
if [ $? -eq 0 ]; then
    echo "$(date '+%F %T') OK" >> "$LOG"
else
    echo "$(date '+%F %T') ECHEC" >> "$LOG"
fi
~~~
Crontab ([[crontab -e]]) :
~~~bash
0 2 * * * /usr/local/bin/sauvegarde.sh
~~~
- [[-a]] conserve droits, dates, liens ; [[--delete]] reflète les suppressions (attention : une suppression accidentelle se propage : ce n’est qu’**une** des copies de la règle 3-2-1-1-0).`,5],
[3,'Investiguer un bug avec Git','',R`Depuis la version de vendredi, l’API renvoie des températures **multipliées par 10**. Le dépôt contient 40 commits depuis la dernière version saine (tag [[v1.4]]).
**Q.** (Question 7 de ton évaluation.) Décrire comment utiliser Git pour trouver le commit fautif, l’auteur de la ligne, et corriger proprement.`,R`Recherche dichotomique dans l’historique.`,R`git bisect, git blame, git revert ou correctif + test.`,R`1. **Reproduire** le bug par un **test** automatisé (mesure brute 215 → doit donner 21,5).
2. [[git bisect start]] ; [[git bisect bad]] (HEAD) ; [[git bisect good v1.4]] → Git propose des commits au milieu : on teste et on répond good/bad ; en **≈ 6 étapes** \((\log_2 40 \approx 5{,}3)\) on trouve **le commit fautif**.
3. [[git show <commit>]] pour voir la modification ; [[git blame api/mesures.py]] pour savoir **qui** a modifié la ligne et **pourquoi** (message de commit, ticket lié).
4. Corriger sur une **branche**, ajouter le **test de non-régression** à la CI, **merge request** relue, puis nouvelle version ([[v1.4.1]]). Ou [[git revert <commit>]] si la modification est entièrement fautive.`,5],
[3,'Résoudre un conflit de fusion','',R`Après [[git merge feature-alertes]], Git affiche :
~~~text
<<<<<<< HEAD
SEUIL_ALERTE = 30
=======
SEUIL_ALERTE = 28
ALERTE_SMS = True
>>>>>>> feature-alertes
~~~
**Q.** a) Expliquer ce que signifie ce bloc. b) La décision métier est : seuil **28** et SMS activé. Écrire le fichier corrigé et les commandes pour terminer la fusion. c) Comment les plateformes Git réduisent-elles ces conflits ?`,R`Entre <<<<<<< et ======= : ta version ; après : celle de la branche fusionnée.`,R`Éditer, supprimer les marqueurs, git add, git commit.`,R`a) Les deux branches ont modifié **les mêmes lignes** : Git ne sait pas choisir. Haut = version de **HEAD** (branche courante), bas = version de **feature-alertes**.
b)
~~~python
SEUIL_ALERTE = 28
ALERTE_SMS = True
~~~
~~~bash
git add config.py
git commit -m "Fusion feature-alertes : seuil 28 et alertes SMS"
~~~
c) **Merge requests** avec **revue de code**, branches **courtes**, intégrations fréquentes, **CI** qui teste le résultat de la fusion {{cours:U5 - Environnements de développement}}.`,4],
[3,'Attaque de la chaîne d’approvisionnement','',R`Ton cours cite **Shai-Hulud 2.0** (novembre 2025) : des paquets **npm** légitimes ont été compromis pour voler des secrets des développeurs et se propager.
**Q.** a) Pourquoi le fichier [[package-lock.json]] est-il important ? b) Proposer quatre mesures pour protéger un projet. c) À quoi sert un dépôt local de type Artifactory/Nexus ?`,R`Versions figées, veille CVE, moindre privilège, miroir interne.`,R`npm ci installe exactement ce qui est dans le lock.`,R`a) Il **fige les versions exactes** (et leurs empreintes) de toutes les dépendances : [[npm ci]] installe **exactement** ces versions → pas de mise à jour silencieuse vers une version piégée.
b) 1) **Veille** CERT-FR / **CVE** et outils d’audit ([[npm audit]], Dependabot) ; 2) **verrouiller** et **revoir** les mises à jour de dépendances ; 3) **désactiver les scripts d’installation** inutiles ([[--ignore-scripts]]) et exécuter la CI avec des **secrets à privilèges minimaux** ; 4) **MFA** sur les comptes des registres, rotation des jetons après incident.
c) Un **dépôt local** (repository manager) sert de **miroir contrôlé** : on n’y admet que des paquets **vérifiés**, on garde les versions utilisées (disponibilité, traçabilité), on bloque une version compromise **pour toute l’entreprise** {{cours:U5 - Environnements de développement}}.`,4],
[3,'Groupes et droits Linux','',R`Sur un serveur Debian, créer un dossier partagé [[/srv/projet]] pour le **groupe** [[devs]] : les membres peuvent lire/écrire, les fichiers créés appartiennent au groupe, les autres n’ont **aucun** accès. Ajouter l’utilisateur [[lea]] au groupe.
Écrire les commandes et expliquer les droits obtenus.`,R`groupadd, usermod -aG, chown, chmod 2770.`,R`Le bit setgid (2) fait hériter le groupe.`,R`~~~bash
sudo groupadd devs
sudo usermod -aG devs lea
sudo mkdir -p /srv/projet
sudo chown root:devs /srv/projet
sudo chmod 2770 /srv/projet
ls -ld /srv/projet      # drwxrws--- root devs
~~~
- **770** : propriétaire et groupe **rwx**, autres **rien**.
- **2** (setgid sur un dossier) : les fichiers créés dedans **héritent du groupe devs** → tous les membres peuvent les modifier.
- [[-aG]] **ajoute** au groupe sans retirer les autres (sans [[-a]], Léa perdrait ses groupes). Léa doit se **reconnecter**.`,4],
[3,'Organiser l’annuaire et les GPO','',R`Une entreprise de 3 services (Compta, Atelier, Direction) veut : lecteur réseau [[P:]] différent par service, fond d’écran commun, mots de passe de 12 caractères minimum (16 pour les admins), déploiement automatique du certificat de la CA interne.
**Q.** Proposer l’arborescence d’OU et les GPO (où les lier) en justifiant.`,R`OU par service ; GPO liées aux OU ou au domaine.`,R`Politique de mots de passe différenciée → stratégies affinées (FGPP).`,R`**OU** : [[delta.local > Entreprise > Compta / Atelier / Direction]] (utilisateurs et ordinateurs), + OU **Admins**, OU **Serveurs**.
**GPO** :
- **GPO_Commun** (fond d’écran, **certificat de la CA racine** dans le magasin de confiance) → liée à l’OU **Entreprise** (s’applique à tous les services par héritage).
- **GPO_Lecteur_Compta / Atelier / Direction** (mappage de P:) → liée à **chaque OU** de service.
- **Mots de passe 12 caractères** : stratégie du **domaine** (Default Domain Policy) ; **16 pour les admins** : **stratégie de mot de passe affinée (FGPP)** appliquée au groupe des administrateurs {{cours:CIEL2-U4-2-PKI}}.`,4],
[3,'PCA/PRA et virtualisation','',R`Une PME a **2 hôtes Proxmox** et un **stockage partagé** (NAS iSCSI) ; ses VM : AD/DNS, fichiers, ERP.
**Q.** a) Expliquer comment la virtualisation améliore le **PCA** (migration à chaud, haute disponibilité). b) Quel est le point unique de défaillance restant ? c) Qu’apporte un **PRA** en plus ? d) Donner un RTO plausible en cas de panne d’un hôte, puis en cas d’incendie de la salle.`,R`HA = les VM redémarrent sur l’autre hôte.`,R`Le stockage partagé et la salle sont uniques.`,R`a) **Migration à chaud** (live migration) : déplacer une VM d’un hôte à l’autre **sans arrêt** (maintenance). **Haute disponibilité (HA)** : si un hôte tombe, ses VM **redémarrent automatiquement** sur l’autre.
b) Le **NAS de stockage partagé** (et l’alimentation/le réseau de la salle) : s’il tombe, toutes les VM tombent → stockage redondant/répliqué.
c) Le **PRA** prévoit de **redémarrer ailleurs** après un sinistre majeur : sauvegardes **hors site/hors ligne**, procédures écrites, matériel ou cloud de secours, **tests réguliers**.
d) Panne d’un hôte : RTO de **quelques minutes** (redémarrage HA). Incendie : RTO de **plusieurs heures à quelques jours** selon le PRA (restauration depuis le cloud/hors site) {{cours:CIEL1-U5-ServInf-03}}.`,4]
]});
