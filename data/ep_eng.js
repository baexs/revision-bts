/* ===================== U2 ANGLAIS =====================
   REV.vocab : [chapitre, anglais, français, exemple en contexte] → flashcards dans les deux sens + prononciation */
REV.ep('a-net',{ep:'u2',name:'Networks and systems',abbr:'NET',color:'#3d8be0',icon:'grid',cov:'hors',
desc:'Le vocabulaire des réseaux et des systèmes : équipements, adressage, protocoles, administration, dépannage.',
fiche:[
{h:'Parler d’un réseau en anglais',
simple:R`Bonne nouvelle : beaucoup de mots techniques sont **identiques** en anglais (router, switch, firewall, VLAN, DHCP). La difficulté est dans les **verbes** et les **petits mots** : « configurer » = **to set up** / **to configure**, « brancher » = **to plug in**, « tomber en panne » = **to break down** / **to fail**, « redémarrer » = **to reboot** / **to restart**.
Les sigles se prononcent lettre par lettre **à l’anglaise** : DHCP = « di-èïtch-si-pi », VLAN = « vi-lan », SSID = « èss-èss-aï-di ». Écoute-les avec le bouton haut-parleur, dans le lexique.`,
exam:R`- Expliquer **à l’oral** l’architecture d’un réseau que tu as installé (stage, projet).
- Comprendre une **documentation** ou un message d’erreur (« Destination host unreachable », « Connection timed out »).
- Rédiger un court **ticket d’incident** ou un e-mail à un fournisseur.`,
memo:R`| Français | English |
|---|---|
| mettre en place, configurer | to set up, to configure |
| brancher / débrancher | to plug in / to unplug |
| tomber en panne | to break down, to fail, to go down |
| redémarrer | to reboot, to restart |
| mettre à jour | to update, to upgrade |
| dépanner | to troubleshoot |
| la bande passante | bandwidth |
| le débit | throughput, data rate |
| une adresse IP | an IP address (« aï-pi ») |
| le masque de sous-réseau | the subnet mask |
| la passerelle par défaut | the default gateway |
++ Les nombres : 192.168.1.10 se lit « one nine two dot one six eight dot one dot ten » ; /24 se lit « slash twenty-four ».`,
pieges:R`!! « Un serveur est down » est du franglais : en anglais, **the server is down**, ok, mais on dit **outage** pour une panne (pas « panne » !).
!! **To control** = commander, piloter ; « contrôler » (vérifier) = **to check**.
!! **Actually** = en fait (pas « actuellement » = **currently**).`}
],
ex:[
[1,'Understanding an error message','You run a ping and get: « Request timed out. Destination host unreachable. »',R`1. Translate the message into French. 2. Give two possible causes, in English.`,R`Traduis mot à mot puis propose deux raisons pour lesquelles la machine ne répond pas.`,R`timed out = délai dépassé ; unreachable = injoignable.`,R`1. « La requête a expiré (délai dépassé). Hôte de destination injoignable. »
2. Possible causes:
- **The host is switched off** or disconnected.
- **A firewall is blocking ICMP** (ping).
- **There is no route** to the destination network (wrong gateway).`,2],
[2,'Describing your network','During your oral exam the jury asks: « Can you describe the network you set up during your internship? »',R`Write 5 to 6 sentences describing a small company network (switches, VLANs, router, server, Wi-Fi).`,R`Décris dans l’ordre : le contexte, les équipements, l’organisation (VLAN, adressage), la sécurité, ton rôle.`,R`Use: « The network consists of… », « It is divided into… », « I was in charge of… ».`,R`Example answer:
« During my internship I set up the network of a small company with about **30 users**. **The network consists of** two switches, a router and a file server. **It is divided into** three VLANs: one for the staff, one for the servers and one for the guests' Wi-Fi. **I was in charge of** configuring the VLANs and the DHCP server. **Access to the servers is filtered** by the router's ACLs. Finally, **I wrote the documentation** so that the IT team can maintain it. »`,3],
[2,'Writing a support ticket','The switch in meeting room B no longer works: the PCs get no IP address since this morning.',R`Write a short ticket (subject + 4 sentences) to the IT support team, in English.`,R`Un ticket : objet clair, ce qui ne marche pas, depuis quand, ce que tu as déjà vérifié, ce que tu demandes.`,R`Useful words: « since », « I have already checked », « could you… ».`,R`**Subject: No network access in meeting room B**
Hello,
**Since this morning**, the computers in meeting room B **don’t get an IP address** (they show 169.254.x.x).
**I have already checked** the cables and restarted two computers, without success.
The switch's LEDs seem to be off: **it may have failed**.
**Could you** check the switch or replace it as soon as possible?
Best regards,`,3],
[1,'False friends','',R`Translate: 1. Actually, the server is currently down. 2. Eventually, we replaced the faulty switch. 3. This library is open source.`,R`Attention aux faux amis : actually, eventually, library.`,R`actually = en fait ; eventually = finalement ; library = bibliothèque (logicielle).`,R`1. **En fait**, le serveur est **actuellement** en panne.
2. **Finalement**, nous avons remplacé le switch défectueux.
3. Cette **bibliothèque** (logicielle) est open source.`,1]
],
});
REV.ep('a-secu',{ep:'u2',name:'Cybersecurity',abbr:'SEC',color:'#e5534b',icon:'alert',cov:'hors',
desc:'Menaces, attaques, protections, gestion des incidents : le vocabulaire de la cybersécurité.',
fiche:[
{h:'Menaces et protections',
simple:R`La cybersécurité anglophone utilise des mots **imagés** : un **phishing** est une « pêche » aux mots de passe, un **worm** (ver) se propage tout seul, un **backdoor** est une porte dérobée. Pour décrire un incident on suit l’ordre : **what happened** (ce qui s’est passé), **impact** (conséquences), **actions taken** (actions menées), **lessons learned** (leçons tirées).`,
memo:R`| Threat (menace) | Protection |
|---|---|
| phishing (hameçonnage) | user awareness training (sensibilisation) |
| malware, ransomware (rançongiciel) | antivirus, backups, patching |
| brute-force attack | strong passwords, MFA, account lockout |
| DDoS attack (déni de service) | rate limiting, anti-DDoS service |
| data breach (fuite de données) | encryption (chiffrement), access control |
| vulnerability, exploit | security updates (patches) |
++ Verbes utiles : to **encrypt** (chiffrer), to **decrypt**, to **hack into** (pirater), to **breach** (violer), to **patch** (corriger), to **back up** (sauvegarder), to **log** (journaliser).`,
pieges:R`!! « Crypter » se dit **to encrypt** (et « chiffrement » = **encryption**).
!! A **backup** (nom) mais **to back up** (verbe, en deux mots).
!! **Sensible data** n’existe pas : « données sensibles » = **sensitive data**.`}
],
ex:[
[2,'Reading a security advisory','« CVE-2026-1234: A buffer overflow in the web interface allows a remote, unauthenticated attacker to execute arbitrary code. Affected versions: 2.0 to 2.4. Fixed in version 2.5. Workaround: disable remote administration until the update is applied. »',R`Answer in French: 1. What is the vulnerability? 2. Who can exploit it? 3. Which versions are affected? 4. What should the administrator do?`,R`Repère les mots-clés : buffer overflow, remote, unauthenticated, affected, fixed, workaround.`,R`unauthenticated = sans être authentifié ; workaround = solution de contournement.`,R`1. Un **dépassement de tampon** dans l’interface web, qui permet d’**exécuter du code arbitraire**.
2. Un attaquant **à distance**, **sans s’authentifier** (très grave).
3. Les versions **2.0 à 2.4**.
4. **Mettre à jour en 2.5** ; en attendant, **désactiver l’administration à distance** (contournement).`,3],
[2,'Incident report','A user clicked on a phishing link yesterday; his password was stolen and used to send spam. You reset the password and enabled MFA.',R`Write a short incident report in English (what happened, impact, actions taken, recommendation).`,R`Utilise le prétérit (clicked, was stolen) et une recommandation avec « should ».`,R`What happened → Impact → Actions taken → Recommendation.`,R`**What happened:** Yesterday a user **clicked on a phishing link** and entered his password on a fake website.
**Impact:** His account **was used to send spam** to 200 contacts.
**Actions taken:** We **reset his password**, **enabled multi-factor authentication** and blocked the malicious domain.
**Recommendation:** All employees **should attend** a phishing awareness session.`,3],
[1,'Translate','',R`Translate into English: « Il faut chiffrer les sauvegardes et mettre à jour le pare-feu. »`,R`chiffrer = encrypt ; sauvegardes = backups ; mettre à jour = update.`,R`« Il faut » → « We must » / « You need to ».`,R`**We must encrypt the backups and update the firewall.**`,1]
],
});
REV.ep('a-elec',{ep:'u2',name:'Electronics and IoT',abbr:'ÉLEC',color:'#39c5bb',icon:'bolt',cov:'hors',
desc:'Composants, mesures, capteurs, cartes programmables : lire une datasheet et décrire un montage en anglais.',
fiche:[
{h:'Lire une datasheet',
simple:R`Une **datasheet** (fiche technique) suit presque toujours le même plan : **Features** (caractéristiques principales), **Absolute maximum ratings** (valeurs à ne **jamais** dépasser), **Electrical characteristics** (valeurs typiques, min et max), **Pin configuration** (brochage), **Application circuit** (schéma d’exemple).
Repère d’abord la **tension d’alimentation** (supply voltage), le **courant** (current), la **plage de température** (operating temperature range) et l’**interface** (I²C, SPI, UART).`,
memo:R`| English | Français |
|---|---|
| supply voltage | tension d’alimentation |
| current draw / consumption | consommation de courant |
| resistor / capacitor | résistance (composant) / condensateur |
| ground (GND) | masse |
| pin, pinout | broche, brochage |
| board, PCB | carte, circuit imprimé |
| to solder | souder |
| accuracy / resolution | précision / résolution |
| range | plage, portée |
| low-power mode | mode basse consommation |
| wiring diagram | schéma de câblage |`,
pieges:R`!! **Resistance** = la grandeur (en ohms) ; le **composant** se dit **resistor**.
!! **Current** = le courant électrique **ou** « actuel » selon le contexte.
!! **Typical** dans une datasheet = valeur habituelle, **pas** garantie (regarde min/max).`}
],
ex:[
[2,'Datasheet of a temperature sensor','« Features: digital output (I²C), accuracy ±0.5 °C from −10 °C to +85 °C, supply voltage 2.7 V to 5.5 V, typical current 150 µA in active mode, 1 µA in shutdown mode. Absolute maximum ratings: supply voltage 6 V. »',R`1. Can the sensor be powered by an ESP32 (3.3 V)? 2. What is the accuracy at 20 °C? 3. Why is the shutdown mode interesting for an IoT device? 4. What happens above 6 V?`,R`Lis la plage d’alimentation, la précision, les deux courants, et la valeur maximale absolue.`,R`3,3 V est entre 2,7 V et 5,5 V.`,R`1. **Oui** : 3,3 V est dans la plage **2,7 V à 5,5 V**.
2. **±0,5 °C** (20 °C est dans la plage −10 °C à +85 °C).
3. En veille il ne consomme qu’**1 µA** au lieu de 150 µA : la **batterie dure beaucoup plus longtemps**.
4. Au-delà de **6 V** (absolute maximum rating), le capteur peut être **détruit**.`,3],
[1,'Describing a circuit','',R`Translate: « Le capteur est relié à la carte par le bus I²C ; la LED est alimentée par une résistance de 220 ohms. »`,R`relié = connected ; alimentée = powered / supplied.`,R`résistance (composant) = resistor.`,R`**The sensor is connected to the board through the I²C bus; the LED is powered through a 220-ohm resistor.**`,1],
[2,'Presenting your IoT project','Your project: a connected weather station sending data over MQTT to a dashboard.',R`Write 4 sentences presenting the project (goal, hardware, communication, result).`,R`Objectif, matériel, communication, résultat.`,R`« The aim of the project was to… », « It is based on… », « Data is sent… ».`,R`« **The aim of the project was to** build a connected weather station for the school. **It is based on** an ESP32 board with temperature, humidity and pressure sensors. **Data is sent every minute over MQTT** to a broker, then displayed on a web dashboard. **As a result**, the technicians can monitor the weather in real time and receive an alert when it freezes. »`,2]
],
});
REV.ep('a-ent',{ep:'u2',name:'Company and teamwork',abbr:'ENT',color:'#f0a92c',icon:'paper',cov:'hors',
desc:'L’entreprise, les réunions, la gestion de projet, les e-mails professionnels.',
fiche:[
{h:'E-mails et réunions',
simple:R`Un e-mail professionnel en anglais est **court et poli** : une formule d’ouverture (**Dear Mr Smith,** / **Hello Anna,**), l’**objet** en une phrase (**I am writing to…**), la **demande** (**Could you…?**), la **clôture** (**Best regards,**).
En réunion on utilise des expressions toutes faites pour **prendre la parole**, **demander de répéter**, **proposer** et **conclure**.`,
memo:R`| Situation | Expression |
|---|---|
| Ouvrir un e-mail | I am writing to inform you that… / Following our phone call, … |
| Demander poliment | Could you please…? / Would it be possible to…? |
| Joindre un fichier | Please find attached the quotation. |
| Relancer | I am following up on my previous e-mail. |
| Conclure | I look forward to hearing from you. Best regards, |
| Réunion : proposer | I suggest that we… / What about…? |
| Réunion : désaccord poli | I see your point, but… |
| Planning | deadline (échéance), milestone (jalon), schedule (planning) |
| Budget | quotation / quote (devis), invoice (facture) |`,
pieges:R`!! « Je vous envoie ci-joint » → **Please find attached** (et pas « I send you joined »).
!! **To assist** = aider ; « assister à » = **to attend**.
!! **Eventually** = finalement, **pas** « éventuellement » (= **possibly**).`}
],
ex:[
[2,'Professional e-mail','You need a quotation for 10 Wi-Fi access points from a supplier, with delivery before 15 March.',R`Write the e-mail in English (6 lines maximum).`,R`Objet, présentation, demande précise (quantité, date), formule finale.`,R`« I am writing to request a quotation for… »`,R`**Subject: Quotation request – 10 Wi-Fi access points**
Dear Sir or Madam,
**I am writing to request a quotation for** 10 Wi-Fi 6 access points for our offices.
**Could you also indicate** the delivery time? We need them **before 15 March**.
**I look forward to hearing from you.**
Best regards,`,2],
[1,'Meeting expressions','',R`How do you say in English: 1. « Pouvez-vous répéter, s’il vous plaît ? » 2. « Je propose que nous changions le planning. » 3. « La date limite est vendredi. »`,R`Expressions de réunion.`,R`repeat, suggest, deadline.`,R`1. **Could you repeat that, please?**
2. **I suggest that we change the schedule.**
3. **The deadline is (on) Friday.**`,1]
],
});
REV.ep('a-job',{ep:'u2',name:'Getting a job',abbr:'JOB',color:'#a78bdb',icon:'trophy',cov:'hors',
desc:'CV, lettre de motivation, entretien d’embauche, présenter son parcours et ses compétences en anglais.',
fiche:[
{h:'CV et entretien',
simple:R`En anglais, le CV s’appelle **CV** (Royaume-Uni) ou **résumé** (États-Unis). Il est **court**, sans photo en général, avec des **verbes d’action** au prétérit : **designed, configured, deployed, maintained, managed, improved**.
En entretien, prépare la réponse à « **Tell me about yourself** » (1 minute : formation, expérience, ce que tu cherches) et utilise la méthode **STAR** pour raconter une expérience : **S**ituation, **T**ask (ta mission), **A**ction (ce que **tu** as fait), **R**esult (le résultat, si possible chiffré).`,
memo:R`| Question fréquente | Début de réponse |
|---|---|
| Tell me about yourself. | I am a second-year student in a two-year technical degree in networks and cybersecurity… |
| What are your strengths? | I am rigorous and I enjoy solving problems, for example… |
| What is your main weakness? | I sometimes… but I am working on it by… |
| Why do you want this job? | Because it matches my skills in… and I would like to… |
| Where do you see yourself in 5 years? | I would like to become a network administrator / to specialise in… |
| Do you have any questions? | Yes: what would a typical day look like? |
++ « BTS » se présente comme **a two-year higher national diploma in computing and networks (BTS CIEL)**.`,
pieges:R`!! **Experience** (expérience professionnelle) est indénombrable : **experience**, pas « experiences » ; mais **an experiment** = une expérience scientifique.
!! « Je suis en BTS » → **I am studying for a BTS** (pas « I am in BTS »).
!! **Internship** = stage ; **intern** = stagiaire ; **apprenticeship** = apprentissage.`}
],
ex:[
[2,'Tell me about yourself','',R`Prepare your answer to « Tell me about yourself » (about 6 sentences).`,R`Qui tu es, ta formation, une expérience (stage), tes compétences, ce que tu cherches.`,R`Present → past → future.`,R`« **I am** 20 years old and **I am studying for** a BTS in computing and networks, a two-year technical degree. **During my internship** at an IT services company, **I configured** switches and firewalls and **I helped** users with their network problems. **I am particularly interested in** cybersecurity: I set up a VPN for my final project. **I am rigorous and I like** working in a team. **I am now looking for** a position as a network technician where I can keep learning. »`,3],
[2,'STAR answer','The interviewer asks: « Tell me about a problem you solved. »',R`Answer using the STAR method (4 sentences: Situation, Task, Action, Result).`,R`Une phrase par lettre de STAR, au prétérit.`,R`Result: chiffre si possible.`,R`- **Situation:** During my internship, the Wi-Fi network kept disconnecting in the warehouse.
- **Task:** I was asked to find the cause.
- **Action:** I analysed the logs, measured the signal and discovered interference with another access point on the same channel, so I changed the channel plan.
- **Result:** Disconnections dropped **from about 20 a day to none**.`,3],
[1,'CV verbs','',R`Rewrite with an action verb in the past: « J’étais responsable de la maintenance des serveurs. »`,R`« responsable de » → verbe d’action.`,R`to maintain → maintained.`,R`**I maintained the company’s servers.** (or: **I was in charge of maintaining the servers.**)`,1]
],
});
REV.ep('a-doc',{ep:'u2',name:'Understanding technical documentation',abbr:'DOC',color:'#4cc56f',icon:'book',cov:'hors',
desc:'Méthode de lecture et entraînement sur des extraits de documentations : manuels, procédures, notes de version, normes.',
fiche:[
{h:'Méthode de lecture',
simple:R`Pas besoin de tout comprendre : on lit une documentation **en plusieurs passages**.
1. **Survol** (skimming) : titre, intertitres, mots en gras, tableaux → de quoi ça parle ?
2. **Recherche ciblée** (scanning) : on cherche **la** réponse à une question (un chiffre, une commande, une condition).
3. **Lecture précise** seulement du passage utile.
Les documentations utilisent l’**impératif** pour les procédures (**Click**, **Enter**, **Make sure**) et des **mots d’alerte** : **Note**, **Warning** (risque de perte de données), **Caution** (risque matériel), **Danger** (risque pour les personnes).`,
memo:R`| Mot | Sens |
|---|---|
| prerequisites / requirements | prérequis |
| default (value, settings) | (valeur) par défaut |
| deprecated | obsolète, à ne plus utiliser |
| troubleshooting | dépannage |
| release notes | notes de version |
| known issues | problèmes connus |
| workaround | solution de contournement |
| step | étape |
| make sure / ensure | assurez-vous que |
| optional / mandatory | facultatif / obligatoire |
| MUST, SHOULD, MAY (RFC) | obligatoire, recommandé, facultatif |`,
pieges:R`!! **Deprecated** ne veut pas dire « déprécié » au sens de mauvais : la fonction **existe encore** mais **disparaîtra**.
!! **Eventually** dans une doc = « à terme », pas « éventuellement ».`}
],
ex:[
[2,'Installation guide','« Prerequisites: make sure the server has at least 4 GB of RAM and a static IP address. Step 1: Download the package. Step 2: Run the installer as an administrator. Note: the installer will restart the network service. Warning: do not interrupt the installation, or the database may be corrupted. »',R`1. What must be checked before installing? 2. Why should you warn the users before installing? 3. What is the risk if the installation is interrupted?`,R`Cherche Prerequisites, Note et Warning.`,R`restart the network service → coupure réseau.`,R`1. Le serveur doit avoir **au moins 4 Go de RAM** et une **adresse IP statique**.
2. L’installateur **redémarre le service réseau** : il y aura une **coupure** pour les utilisateurs.
3. La **base de données peut être corrompue**.`,2],
[3,'Release notes','« Version 3.2 — New features: support for WPA3-Enterprise. Changes: TLS 1.0 and 1.1 are now disabled by default. Deprecated: the legacy web interface will be removed in version 4.0. Known issues: on some clients, roaming between access points may take up to 3 seconds. Workaround: enable 802.11r (Fast Transition). »',R`1. What security improvement does this version bring? 2. An old printer only supports TLS 1.0: what may happen after the update? 3. What does « deprecated » mean here? 4. How can you reduce the roaming delay?`,R`Une question = une rubrique de la note de version.`,R`disabled by default = désactivé par défaut (mais réactivable).`,R`1. La prise en charge du **WPA3-Enterprise** et la **désactivation par défaut de TLS 1.0 / 1.1** (protocoles anciens et vulnérables).
2. L’imprimante **risque de ne plus pouvoir se connecter** (TLS 1.0 désactivé par défaut) : il faudra le réactiver pour elle ou la remplacer.
3. L’ancienne interface web **fonctionne encore** mais **sera supprimée en version 4.0**.
4. En activant **802.11r (Fast Transition)**.`,3],
[2,'An RFC sentence','RFC 2119 style: « Clients MUST send a request ID. Servers SHOULD answer within 2 seconds. Clients MAY retry once. »',R`Translate the three obligations and explain the difference between MUST, SHOULD and MAY.`,R`MUST = obligatoire ; SHOULD = recommandé ; MAY = permis.`,R`Ces mots en majuscules ont un sens normalisé dans les RFC.`,R`- Les clients **doivent obligatoirement** envoyer un identifiant de requête (**MUST**).
- Les serveurs **devraient** répondre en moins de 2 secondes (**SHOULD** : recommandé, sauf bonne raison).
- Les clients **peuvent** réessayer une fois (**MAY** : facultatif).`,2]
],
});
REV.ep('a-oral',{ep:'u2',name:'Speaking: useful phrases',abbr:'ORAL',color:'#e88aa8',icon:'chat',cov:'hors',
desc:'Les expressions pour présenter, structurer, gagner du temps, demander de répéter, argumenter et conclure à l’oral.',
fiche:[
{h:'Structurer son oral',
simple:R`À l’oral, le jury apprécie un discours **organisé** même avec un vocabulaire simple. Les **connecteurs** font ce travail : **First…, Then…, After that…, Finally…** Pour **gagner du temps** sans paniquer : **That’s a good question. Let me think…** Pour ne pas rester bloqué sur un mot : **décris-le** (« the device that connects two networks » = a router).`,
memo:R`| Fonction | Expressions |
|---|---|
| Annoncer le plan | I’m going to talk about… / First I’ll present…, then… |
| Enchaîner | Moving on to… / Let’s now turn to… |
| Donner un exemple | For instance, … / Such as… |
| Expliquer une cause | because, since, due to |
| Expliquer une conséquence | so, therefore, as a result |
| Nuancer | However, … / On the other hand, … |
| Gagner du temps | That’s a good question. Let me think for a second. |
| Faire répéter | Sorry, could you repeat the question? / Could you rephrase that? |
| Ne pas savoir | I’m not sure, but I think that… |
| Conclure | To sum up, … / In conclusion, … Thank you for your attention. |`,
pieges:R`!! **I agree** (pas « I am agree »).
!! **It depends on** (pas « depends of »).
!! **Explain me** est faux : **explain it to me** / **can you explain…?**`}
],
ex:[
[2,'Rephrase and gain time','The jury asks a question you did not understand: « What kind of redundancy did you implement at layer two? »',R`1. Ask the jury to rephrase. 2. Answer, starting with a phrase that gives you time.`,R`Fais répéter poliment, puis réponds (redondance au niveau 2 = Spanning Tree, agrégation de liens).`,R`« layer two » = couche 2 (liaison) : switchs.`,R`1. « **Sorry, could you rephrase the question, please?** »
2. « **That’s a good question. Let me think…** At layer two, **I implemented** two links between the switches **with the Spanning Tree Protocol**, so **if one link fails, the other one takes over** automatically. »`,2],
[1,'Connectors','',R`Link these ideas with a connector: « The Wi-Fi was saturated. We added a second access point. Users complained less. »`,R`Cause → action → conséquence.`,R`so, therefore, as a result.`,R`« The Wi-Fi was saturated, **so** we added a second access point. **As a result**, users complained less. »`,1]
],
});
/* ---------------- lexique (flashcards anglais ↔ français, avec prononciation) ---------------- */
REV.vocab.push(
['a-net','router','routeur','The router forwards packets between networks.'],
['a-net','switch','commutateur','Plug the printer into the switch.'],
['a-net','access point','point d’accès Wi-Fi','We installed a new access point in the warehouse.'],
['a-net','firewall','pare-feu','The firewall blocks incoming connections.'],
['a-net','cable','câble','This cable is a Cat 6 cable.'],
['a-net','network interface card','carte réseau','The server has two network interface cards.'],
['a-net','IP address','adresse IP','Each device needs a unique IP address.'],
['a-net','subnet mask','masque de sous-réseau','The subnet mask is 255.255.255.0.'],
['a-net','default gateway','passerelle par défaut','Check the default gateway on the client.'],
['a-net','bandwidth','bande passante','We need more bandwidth for video calls.'],
['a-net','throughput','débit (réel)','The measured throughput is 850 megabits per second.'],
['a-net','latency','latence','Latency increases when the link is saturated.'],
['a-net','packet loss','perte de paquets','The ping shows five percent packet loss.'],
['a-net','to set up','mettre en place, installer','I set up the network for a small company.'],
['a-net','to configure','configurer','You must configure the VLANs on each switch.'],
['a-net','to plug in','brancher','Plug in the power cable first.'],
['a-net','to unplug','débrancher','Unplug the device before opening it.'],
['a-net','to reboot','redémarrer','Reboot the router after the update.'],
['a-net','to update','mettre à jour','Update the firmware to the latest version.'],
['a-net','to troubleshoot','dépanner, diagnostiquer','I troubleshot a DNS problem.'],
['a-net','outage','panne, interruption de service','The outage lasted two hours.'],
['a-net','to go down','tomber en panne (service)','The mail server went down last night.'],
['a-net','downtime','temps d’indisponibilité','We scheduled the maintenance to reduce downtime.'],
['a-net','redundancy','redondance','Redundancy prevents a single point of failure.'],
['a-net','load balancing','répartition de charge','Load balancing spreads requests across servers.'],
['a-net','server room','salle serveur','Access to the server room is restricted.'],
['a-net','rack','baie','The switches are mounted in a rack.'],
['a-net','patch panel','panneau de brassage','Each wall socket is connected to the patch panel.'],
['a-net','wireless','sans fil','The wireless network covers the whole building.'],
['a-net','wired','filaire','Servers use wired connections.'],
['a-net','domain name','nom de domaine','The domain name is resolved by the DNS server.'],
['a-net','lease','bail (DHCP)','The DHCP lease lasts eight hours.'],
['a-net','routing table','table de routage','Add a static route to the routing table.'],
['a-net','virtual machine','machine virtuelle','The web server runs in a virtual machine.'],
['a-net','operating system','système d’exploitation','Which operating system does the server run?'],
['a-net','user account','compte utilisateur','Create a user account for the new technician.'],
['a-net','permissions','droits, autorisations','Check the permissions on the shared folder.'],
['a-net','backup','sauvegarde','The backup runs every night at two.'],
['a-net','to back up','sauvegarder','Back up the database before the migration.'],
['a-net','log file','fichier journal','The error appears in the log file.'],
['a-secu','threat','menace','Phishing is the most common threat.'],
['a-secu','attack','attaque','The attack came from a foreign IP address.'],
['a-secu','attacker','attaquant','The attacker exploited an old vulnerability.'],
['a-secu','vulnerability','vulnérabilité, faille','A critical vulnerability was found in the VPN.'],
['a-secu','to exploit','exploiter (une faille)','Hackers can exploit this flaw remotely.'],
['a-secu','patch','correctif','Install the security patch as soon as possible.'],
['a-secu','malware','logiciel malveillant','The antivirus detected malware on the laptop.'],
['a-secu','ransomware','rançongiciel','Ransomware encrypted all the shared files.'],
['a-secu','phishing','hameçonnage','Never click on links in phishing e-mails.'],
['a-secu','password','mot de passe','Use a long password with a passphrase.'],
['a-secu','multi-factor authentication','authentification multifacteur','Multi-factor authentication blocks most account takeovers.'],
['a-secu','to encrypt','chiffrer','Encrypt the laptops in case they are stolen.'],
['a-secu','encryption','chiffrement','The VPN uses strong encryption.'],
['a-secu','to decrypt','déchiffrer','Only the recipient can decrypt the message.'],
['a-secu','key','clé','Keep the private key secret.'],
['a-secu','certificate','certificat','The certificate expired yesterday.'],
['a-secu','data breach','fuite de données','A data breach must be reported to the authorities.'],
['a-secu','sensitive data','données sensibles','Sensitive data must be encrypted.'],
['a-secu','access control','contrôle d’accès','Access control limits who can read the files.'],
['a-secu','least privilege','moindre privilège','Apply the principle of least privilege.'],
['a-secu','to hack into','pirater','Someone hacked into the email account.'],
['a-secu','brute-force attack','attaque par force brute','The account was locked after a brute-force attack.'],
['a-secu','denial of service','déni de service','A denial-of-service attack made the website unavailable.'],
['a-secu','intrusion detection system','système de détection d’intrusion','The intrusion detection system raised an alert.'],
['a-secu','incident','incident','We wrote a report after the incident.'],
['a-secu','risk assessment','analyse de risques','We carried out a risk assessment with EBIOS.'],
['a-secu','awareness training','sensibilisation','All staff attended an awareness training.'],
['a-secu','to restore','restaurer','We restored the files from last night’s backup.'],
['a-secu','compliance','conformité','GDPR compliance is mandatory.'],
['a-secu','privacy','vie privée, confidentialité','The app respects users’ privacy.'],
['a-secu','backdoor','porte dérobée','The malware installed a backdoor.'],
['a-secu','spam','courriel indésirable','The filter catches most spam.'],
['a-elec','resistor','résistance (composant)','Add a 220-ohm resistor in series with the LED.'],
['a-elec','capacitor','condensateur','The capacitor filters the supply voltage.'],
['a-elec','supply voltage','tension d’alimentation','The supply voltage is 3.3 volts.'],
['a-elec','current','courant (électrique)','The current must not exceed 20 milliamps.'],
['a-elec','power supply','alimentation','The power supply delivers 12 volts.'],
['a-elec','ground','masse','Connect the sensor ground to the board ground.'],
['a-elec','pin','broche','Pin 2 is connected to the LED.'],
['a-elec','board','carte (électronique)','The ESP32 board has built-in Wi-Fi.'],
['a-elec','printed circuit board','circuit imprimé','We designed the printed circuit board ourselves.'],
['a-elec','to solder','souder','Solder the connector to the board.'],
['a-elec','sensor','capteur','The temperature sensor sends data every minute.'],
['a-elec','actuator','actionneur','The relay is an actuator.'],
['a-elec','relay','relais','The relay switches the pump on.'],
['a-elec','switch (button)','interrupteur','Press the switch to start the system.'],
['a-elec','push button','bouton-poussoir','The push button triggers an interrupt.'],
['a-elec','datasheet','fiche technique','Read the datasheet before wiring the sensor.'],
['a-elec','accuracy','précision','The sensor accuracy is plus or minus half a degree.'],
['a-elec','resolution','résolution','The converter has a 12-bit resolution.'],
['a-elec','range','plage, portée','The measurement range is minus 40 to 125 degrees.'],
['a-elec','battery','batterie, pile','The battery lasts two years in low-power mode.'],
['a-elec','low-power mode','mode basse consommation','The device sleeps in low-power mode.'],
['a-elec','wiring diagram','schéma de câblage','Follow the wiring diagram carefully.'],
['a-elec','oscilloscope','oscilloscope','Measure the signal with an oscilloscope.'],
['a-elec','multimeter','multimètre','Check the voltage with a multimeter.'],
['a-elec','frequency','fréquence','The signal frequency is 50 hertz.'],
['a-elec','to measure','mesurer','We measured the current consumption.'],
['a-elec','firmware','micrologiciel','Update the firmware of the board.'],
['a-elec','embedded system','système embarqué','A smart meter is an embedded system.'],
['a-elec','connected device','objet connecté','Each connected device publishes to the broker.'],
['a-elec','short circuit','court-circuit','A short circuit burnt the fuse.'],
['a-ent','company','entreprise','The company has three hundred employees.'],
['a-ent','customer','client','The customer reported a problem.'],
['a-ent','supplier','fournisseur','Our supplier delivers within a week.'],
['a-ent','quotation','devis','Could you send us a quotation?'],
['a-ent','invoice','facture','The invoice is due in thirty days.'],
['a-ent','deadline','date limite, échéance','The deadline is next Friday.'],
['a-ent','schedule','planning, emploi du temps','The project is on schedule.'],
['a-ent','milestone','jalon','The first milestone is the network design.'],
['a-ent','meeting','réunion','The weekly meeting starts at nine.'],
['a-ent','to attend','assister à','I attended the project meeting.'],
['a-ent','team','équipe','I work in a team of four technicians.'],
['a-ent','manager','responsable, chef','My manager approved the budget.'],
['a-ent','colleague','collègue','A colleague helped me with the configuration.'],
['a-ent','to be in charge of','être responsable de','I was in charge of the Wi-Fi deployment.'],
['a-ent','task','tâche','My first task was to inventory the equipment.'],
['a-ent','requirements','besoins, cahier des charges','We listed the customer’s requirements.'],
['a-ent','budget','budget','The project stayed within budget.'],
['a-ent','to hand over','remettre, livrer','We handed over the documentation to the client.'],
['a-ent','attached','ci-joint','Please find attached the report.'],
['a-ent','to follow up','relancer, assurer le suivi','I am following up on my previous e-mail.'],
['a-ent','department','service','The IT department manages two hundred computers.'],
['a-ent','help desk','support utilisateurs','Users call the help desk when they have a problem.'],
['a-ent','ticket','ticket (d’incident)','Open a ticket for each incident.'],
['a-ent','to solve','résoudre','We solved the problem in one hour.'],
['a-ent','to agree','être d’accord','I agree with your proposal.'],
['a-ent','to suggest','proposer, suggérer','I suggest that we test it first.'],
['a-ent','training','formation','The users received a training on the new tool.'],
['a-ent','workplace','lieu de travail','Safety rules apply in the workplace.'],
['a-job','job offer','offre d’emploi','I saw your job offer on your website.'],
['a-job','to apply for','postuler à','I would like to apply for the position of network technician.'],
['a-job','applicant','candidat','The company received fifty applicants.'],
['a-job','cover letter','lettre de motivation','Send your CV with a cover letter.'],
['a-job','job interview','entretien d’embauche','My job interview is on Monday.'],
['a-job','internship','stage','I did an eight-week internship.'],
['a-job','intern','stagiaire','As an intern, I installed workstations.'],
['a-job','apprenticeship','apprentissage, alternance','I am doing an apprenticeship in a bank.'],
['a-job','skills','compétences','My skills include network configuration and scripting.'],
['a-job','strength','point fort','My main strength is my rigour.'],
['a-job','weakness','point faible','My weakness is that I can be a perfectionist.'],
['a-job','experience','expérience (professionnelle)','I have some experience in network maintenance.'],
['a-job','degree','diplôme','I am preparing a two-year degree in computing.'],
['a-job','full-time','à temps plein','It is a full-time position.'],
['a-job','part-time','à temps partiel','I worked part-time in a computer shop.'],
['a-job','salary','salaire','What is the starting salary?'],
['a-job','contract','contrat','It is a permanent contract.'],
['a-job','to hire','embaucher','They hired two technicians last year.'],
['a-job','reliable','fiable','My tutor said I was reliable.'],
['a-job','team player','qui a l’esprit d’équipe','I am a team player.'],
['a-job','to look forward to','avoir hâte de','I look forward to hearing from you.'],
['a-job','position','poste','I am interested in this position.'],
['a-job','to be fluent in','parler couramment','I am not fluent in English yet, but I am improving.'],
['a-doc','prerequisites','prérequis','Check the prerequisites before installing.'],
['a-doc','default','par défaut','The default password must be changed.'],
['a-doc','deprecated','obsolète (bientôt supprimé)','This command is deprecated.'],
['a-doc','troubleshooting','dépannage','See the troubleshooting section.'],
['a-doc','release notes','notes de version','Read the release notes before updating.'],
['a-doc','known issues','problèmes connus','The known issues are listed at the end.'],
['a-doc','workaround','solution de contournement','There is a workaround until the fix is released.'],
['a-doc','step','étape','Step one: download the package.'],
['a-doc','to make sure','s’assurer que','Make sure the device is switched off.'],
['a-doc','warning','avertissement','Warning: this will erase all data.'],
['a-doc','caution','attention (risque matériel)','Caution: do not exceed six volts.'],
['a-doc','mandatory','obligatoire','This field is mandatory.'],
['a-doc','optional','facultatif','The second step is optional.'],
['a-doc','setting','paramètre, réglage','Change this setting in the advanced menu.'],
['a-doc','feature','fonctionnalité','The new version adds several features.'],
['a-doc','to enable','activer','Enable the firewall before connecting.'],
['a-doc','to disable','désactiver','Disable remote administration.'],
['a-doc','user guide','guide d’utilisation','The user guide is available online.'],
['a-doc','command line','ligne de commande','Run this command in the command line.'],
['a-doc','to run','exécuter, lancer','Run the installer as an administrator.'],
['a-oral','First of all','Tout d’abord','First of all, I will present the company.'],
['a-oral','Then','Ensuite','Then, I will explain my project.'],
['a-oral','Finally','Enfin','Finally, I will talk about the results.'],
['a-oral','To sum up','Pour résumer','To sum up, the network is now more secure.'],
['a-oral','In conclusion','En conclusion','In conclusion, this project taught me a lot.'],
['a-oral','For instance','Par exemple','For instance, I configured three VLANs.'],
['a-oral','However','Cependant','However, the budget was limited.'],
['a-oral','As a result','En conséquence','As a result, the response time dropped.'],
['a-oral','That’s a good question','C’est une bonne question','That’s a good question, let me think.'],
['a-oral','Let me think for a second','Laissez-moi réfléchir un instant','Let me think for a second before I answer.'],
['a-oral','Could you repeat the question?','Pouvez-vous répéter la question ?','Sorry, could you repeat the question, please?'],
['a-oral','Could you rephrase that?','Pouvez-vous reformuler ?','I’m not sure I understand, could you rephrase that?'],
['a-oral','I’m not sure, but I think','Je ne suis pas sûr, mais je pense','I’m not sure, but I think it was a DNS problem.'],
['a-oral','It depends on','Cela dépend de','It depends on the number of users.'],
['a-oral','I agree','Je suis d’accord','I agree, it is the best solution.'],
['a-oral','On the other hand','D’un autre côté','On the other hand, it is more expensive.'],
['a-oral','The aim of the project was to','Le but du projet était de','The aim of the project was to secure the network.'],
['a-oral','I was in charge of','J’étais chargé de','I was in charge of the server configuration.'],
['a-oral','Thank you for your attention','Merci de votre attention','Thank you for your attention. Do you have any questions?'],
['a-oral','Moving on to','Passons à','Moving on to the results now.']
);
/* ---------------- quiz U2 ---------------- */
REV.quiz.push(
['a-net','« Actually » means…',['actuellement','en fait','activement','à l’heure'],1,'Actually = en fait. Actuellement = currently.'],
['a-net','« Redémarrer » se dit…',['to restart / to reboot','to redemarate','to replay','to relaunch the start'],0,'To reboot / to restart.'],
['a-net','« Bande passante » se dit…',['passband','bandwidth','pass strip','throughput'],1,'Bandwidth (le débit réel mesuré = throughput).'],
['a-secu','« Chiffrer » des données se dit…',['to crypt','to cipher out','to encrypt','to number'],2,'To encrypt (encryption = chiffrement).'],
['a-secu','« Sensitive data » signifie…',['données sensibles','données raisonnables','données sentimentales','données sensorielles'],0,'Sensitive = sensible. « Sensible » en anglais = raisonnable.'],
['a-secu','A « workaround » is…',['a work schedule','a temporary solution that avoids a problem','a security patch','a backup'],1,'Workaround = solution de contournement.'],
['a-elec','Le composant « résistance » se dit…',['resistance','resistor','resister','resisting'],1,'Resistor = le composant ; resistance = la grandeur en ohms.'],
['a-elec','« Absolute maximum ratings » dans une datasheet…',['valeurs typiques','valeurs à ne jamais dépasser','valeurs recommandées','prix maximum'],1,'Au-delà, le composant peut être détruit.'],
['a-ent','« Please find attached… » sert à…',['dire au revoir','annoncer une pièce jointe','demander un rendez-vous','s’excuser'],1,'Please find attached the report = veuillez trouver ci-joint le rapport.'],
['a-ent','« To attend a meeting » signifie…',['attendre une réunion','assister à une réunion','annuler une réunion','organiser une réunion'],1,'To attend = assister à. Attendre = to wait.'],
['a-ent','« Eventually » signifie…',['éventuellement','finalement','évidemment','régulièrement'],1,'Eventually = finalement, à terme. Éventuellement = possibly.'],
['a-job','« Internship » signifie…',['stage','internat','emploi interne','entretien'],0,'Internship = stage ; intern = stagiaire.'],
['a-job','La méthode STAR sert à…',['rédiger un CV','raconter une expérience en entretien','négocier un salaire','écrire un e-mail'],1,'Situation, Task, Action, Result.'],
['a-job','Quelle phrase est correcte ?',['I have many experiences in networks.','I have some experience in networks.','I have an experience of networks.','I am experience in networks.'],1,'Experience (expérience professionnelle) est indénombrable.'],
['a-doc','« Deprecated » signifie…',['dévalorisé','obsolète, appelé à disparaître','interdit','cassé'],1,'La fonction existe encore mais sera supprimée.'],
['a-doc','Dans une RFC, « SHOULD » veut dire…',['obligatoire','recommandé','interdit','facultatif'],1,'MUST = obligatoire, SHOULD = recommandé, MAY = facultatif.'],
['a-doc','Le « skimming » consiste à…',['lire chaque mot','survoler pour saisir l’idée générale','chercher un chiffre précis','traduire'],1,'Scanning = chercher une information précise.'],
['a-oral','Quelle phrase est correcte ?',['I am agree.','I agree.','I am agree with you.','I do agree me.'],1,'To agree est un verbe : I agree.'],
['a-oral','Pour faire reformuler une question :',['Repeat!','Could you rephrase that, please?','What?','Say again me.'],1,'Poli et naturel.'],
['a-oral','« Cela dépend de » se dit…',['It depends of','It depends on','It depends from','It is depending to'],1,'Depend **on**.']
);
