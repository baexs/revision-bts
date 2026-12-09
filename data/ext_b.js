/* ===================== EXERCICES SUPPLÉMENTAIRES (lot B) : Wi-Fi, sécurité, web, programmation ===================== */
REV.more('wifi',[
[2,'Canaux 5 GHz pour 4 AP','',R`Quatre points d’accès voisins en 5 GHz, canaux de 20 MHz.
**Q.** Proposer 4 canaux sans chevauchement et calculer leur fréquence centrale. Pourquoi est-ce plus facile qu’en 2,4 GHz ?`,R`Canaux 36, 40, 44, 48 : écart de 4 numéros = 20 MHz.`,R`\(f = 5000 + 5n\) (MHz).`,R`Canaux **36, 40, 44, 48** : 5180, 5200, 5220, **5240 MHz**. Deux canaux séparés de **4 numéros** sont écartés de **20 MHz** → aucun recouvrement en 20 MHz.
En 5 GHz il existe **une vingtaine** de canaux indépendants en Europe, contre **3** (1, 6, 11) en 2,4 GHz.`,2],
[2,'Pourquoi le roaming coupe la VoIP','',R`Les enseignants se plaignent de coupures d’appels Wi-Fi en changeant de salle. Les AP sont réglés à pleine puissance et le téléphone reste accroché à l’AP de sa salle de départ.
**Q.** Expliquer le phénomène et proposer deux réglages.`,R`Le client décide lui-même de changer d’AP.`,R`Client « collant » (sticky client).`,R`Le téléphone reste **accroché** (*sticky client*) à un AP lointain tant que le signal est « suffisant », parce que l’AP émet fort : débit qui chute, puis coupure brutale.
Réglages : **réduire la puissance** des AP (cellules plus petites, recouvrement ≈ 15-20 %) et activer un **seuil RSSI minimal** + le **roaming rapide 802.11r/k/v** sur le contrôleur (le client est aidé à changer d’AP au bon moment).`,3],
[2,'Débit et normes','',R`Un AP 802.11ac (Wi-Fi 5) annonce **867 Mbit/s** sur un canal de 80 MHz avec 2 flux spatiaux.
**Q.** a) Ce débit est-il celui obtenu par un utilisateur ? b) Quel débit réel attendre pour 1 seul client ? pour 20 clients actifs ?`,R`Débit PHY ≠ débit utile ; support partagé.`,R`≈ 50 % du PHY, divisé par le nombre de clients actifs.`,R`a) **Non** : c’est le débit **physique** maximal, dans des conditions idéales.
b) Débit utile ≈ **50 %** → ≈ **430 Mbit/s** pour un client proche ; partagé entre **20 clients actifs** → ≈ **21 Mbit/s** chacun en moyenne (le Wi-Fi est un **support partagé en half-duplex**).`,2],
[2,'Atténuation des murs','',R`Un AP 2,4 GHz émet **20 dBm** (antenne 2 dBi). À 20 m en espace libre, les pertes sont de **66 dB**. Entre l’AP et le poste : **un mur en béton (12 dB)** et **une vitre (3 dB)**. Le poste (0 dBi) a une sensibilité de **−75 dBm** pour 54 Mbit/s.
**Q.** Puissance reçue ? Marge ? Le débit de 54 Mbit/s est-il possible ?`,R`Additionne gains, retire pertes.`,R`20 + 2 − 66 − 12 − 3.`,R`Prx = 20 + 2 + 0 − 66 − 12 − 3 = **−59 dBm**. Marge = −59 − (−75) = **16 dB** ✓ → 54 Mbit/s possible.`,2],
[2,'SSID caché et filtrage MAC','',R`Un responsable propose de sécuriser le Wi-Fi en **masquant le SSID** et en **filtrant les adresses MAC**, sans chiffrement.
**Q.** Expliquer pourquoi c’est insuffisant et proposer la bonne mesure.`,R`Un SSID masqué apparaît dans les trames des clients ; une MAC se change.`,R`Sans chiffrement, tout est lisible.`,R`- Le **SSID masqué** se retrouve **en clair** dans les demandes de connexion des clients : un outil d’écoute le révèle.
- Une **adresse MAC** autorisée se **capture** à l’écoute et se **recopie** en une commande.
- **Sans chiffrement**, tout le trafic est **lisible**.
Bonne mesure : **WPA3** (Personnel SAE ou **Entreprise 802.1X**), avec un SSID visible.`,2],
[3,'Contrôleur : cartographie radio','',R`Le contrôleur affiche pour l’AP-B12 : canal 6, puissance 20 dBm, **42 clients** sur 2,4 GHz et **6** sur 5 GHz, **taux d’utilisation du canal : 85 %**, 3 AP voisins entendus à −60 dBm sur le canal 6.
**Q.** Diagnostiquer (au moins 3 problèmes) et proposer des actions.`,R`Trop de clients en 2,4, canal saturé, voisins sur le même canal.`,R`Band steering, plan de canaux, puissance.`,R`Problèmes :
1. **Interférences co-canal** : 3 voisins forts sur le **même canal 6**.
2. **Canal saturé** (85 % d’occupation) → latence, débit faible.
3. **Déséquilibre de bandes** : 42 clients en 2,4 GHz contre 6 en 5 GHz.
Actions : laisser le **RRM** du contrôleur (ou un plan manuel 1/6/11) **réattribuer les canaux** ; **baisser la puissance** 2,4 GHz ; activer le **band steering** vers 5 GHz ; **load balancing** si un AP voisin est moins chargé.`,4],
[3,'802.1X sur les prises filaires','',R`Des stagiaires branchent leurs PC personnels sur les prises réseau des salles.
**Q.** a) Expliquer comment 802.1X sur les **switchs** empêche cela (rôles). b) Que se passe-t-il pour une imprimante qui ne sait pas faire 802.1X ? c) Où placer les postes non authentifiés ?`,R`Même principe que le Wi-Fi entreprise, l’authentificateur est le switch.`,R`MAB (authentification par adresse MAC) ; VLAN invité.`,R`a) Le **switch** (authentificateur) bloque le port tant que le poste (**supplicant**) ne s’est pas authentifié auprès du **serveur RADIUS** (certificat machine ou compte AD) ; un PC personnel n’a ni l’un ni l’autre → **port fermé**.
b) Pour l’imprimante : **MAB** (MAC Authentication Bypass) — le switch envoie l’adresse MAC au RADIUS qui l’autorise, avec un **VLAN restreint** (impression seulement), car une MAC se falsifie.
c) Dans un **VLAN invité / quarantaine** avec Internet seulement (ou rien).`,4],
[3,'Plan d’un entrepôt','',R`Entrepôt de **\(60 \,\text{m} \times 40 \,\text{m}\)**, hauteur 10 m, rayonnages métalliques, terminaux de scan 2,4 GHz. Un AP couvre un cercle d’environ **15 m de rayon** utile dans ces conditions.
**Q.** a) Estimer le nombre d’AP (cellules carrées inscrites dans les cercles). b) Proposer le placement et le plan de canaux.`,R`Côté du carré inscrit : \(c = r\sqrt{2}\).`,R`\(15 \times 1{,}414 \approx 21 \,\text{m}\).`,R`a) Un carré inscrit dans un cercle de 15 m a un côté ≈ \(15 \times \sqrt{2}\) ≈ **21 m** (≈ 20 m pour garder du recouvrement). \(60/20 = 3\) et \(40/20 = 2\) → **6 AP** (grille 3 × 2).
b) AP au centre de chaque carré de \(20 \times 20 \,\text{m}\), **sous les rayonnages** au-dessus des allées (le métal bloque), antennes **adaptées** (directives dans les allées) ; plan **1 / 6 / 11** en damier :
| | col 1 | col 2 | col 3 |
|---|---|---|---|
| rangée 1 | 1 | 6 | 11 |
| rangée 2 | 11 | 1 | 6 |
Validation par une **mesure sur site**.`,5],
[3,'WPA3 en mode transition','',R`Le DSI active le mode **WPA2/WPA3 transition** pour garder les vieux terminaux.
**Q.** a) Qu’est-ce que ce mode ? b) Quel risque subsiste ? c) Recommandation à terme ?`,R`Les deux protocoles cohabitent sur le même SSID.`,R`Un attaquant peut forcer l’usage de WPA2.`,R`a) Le même SSID accepte **WPA3-SAE** (appareils récents) **et WPA2-PSK** (anciens), avec le même mot de passe.
b) **Attaque par rétrogradation** : un faux AP n’annonçant que WPA2 pousse un client à utiliser WPA2 ; l’attaquant capture le 4-way handshake et tente une **attaque par dictionnaire hors ligne** sur le mot de passe commun.
c) Migrer vers **WPA3 seul** dès que possible ; isoler les vieux terminaux dans un **SSID WPA2 séparé** (VLAN restreint) avec une phrase de passe **longue**.`,4],
[3,'Bilan de liaison point à point','',R`Deux bâtiments à **400 m** sont reliés par un pont Wi-Fi **5,8 GHz** (5800 MHz) : émission **23 dBm**, antennes paraboliques **23 dBi** de chaque côté, **2 dB** de pertes de câbles au total, sensibilité **−70 dBm** au débit voulu.
**Q.** Calculer les pertes en espace libre, la puissance reçue et la marge. Conclure.`,R`\(\text{FSPL} = 20\log(0{,}4) + 20\log(5800) + 32{,}44\).`,R`\(20\log(0{,}4) \approx -7{,}96\) ; \(20\log(5800) \approx 75{,}27\).`,R`FSPL ≈ −7,96 + 75,27 + 32,44 ≈ **99,7 dB**.
Prx = 23 + 23 + 23 − 2 − 99,7 ≈ **−32,7 dBm**.
Marge = −32,7 − (−70) ≈ **37 dB** → liaison **très confortable** (absorbe la pluie, un léger dépointage). On pourrait **réduire la puissance** pour limiter les interférences.`,4]
]);

REV.more('secu',[
[2,'iptables : lire un script','',R`~~~bash
iptables -P INPUT DROP
iptables -A INPUT -i lo -j ACCEPT
iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT
iptables -A INPUT -p icmp --icmp-type echo-request -s 10.0.0.0/8 -j ACCEPT
iptables -A INPUT -p tcp --dport 22 -s 10.0.9.15 -j ACCEPT
iptables -A INPUT -p tcp -m multiport --dports 80,443 -j ACCEPT
~~~
**Q.** Que peut faire : a) un PC 10.0.3.4 ? b) un poste d’Internet ? c) l’admin 10.0.9.15 ?`,R`Lis règle par règle ; tout le reste est refusé.`,R`ping = ICMP echo-request.`,R`a) 10.0.3.4 : **pinger** le serveur (10.0.0.0/8) et accéder au **web 80/443**, **pas de SSH**.
b) Internet : **web 80/443 uniquement** (pas de ping, pas de SSH).
c) 10.0.9.15 : **SSH**, ping, web.
Le reste tombe dans la politique **DROP** ; les réponses passent grâce à ESTABLISHED,RELATED.`,3],
[2,'Mot de passe : haché ou chiffré ?','',R`Une base contient : [[$2b$12$Q9vX3iL0kF7T2u1mHq6UeO8nZtY...]].
**Q.** a) Reconnaître le format. b) Que signifient « 2b » et « 12 » ? c) Peut-on retrouver le mot de passe à partir de cette chaîne ?`,R`Format algo$coût$sel+empreinte.`,R`bcrypt, coût = \(2^{12}\) itérations.`,R`a) Une empreinte **bcrypt** (format [[$algo$coût$sel+empreinte]]).
b) **2b** = version de bcrypt ; **12** = **coût** → \(2^{12} = 4096\) itérations (volontairement lent).
c) **Non** (hachage irréversible). On ne peut que **tester** des mots de passe un par un, ce qui est très lent avec bcrypt ; un mot de passe court ou courant reste vulnérable {{cours:CIEL2-U4-4 Chiffrage}}.`,2],
[2,'Chaîne de certificats','',R`Le navigateur affiche pour intranet.atelier.lan : **LABO-ROOT-CA** → **LABO-SUB-CA** → **intranet.atelier.lan**.
**Q.** a) Qui a signé chaque certificat ? b) Lequel doit être dans le magasin de confiance des postes ? c) Que se passe-t-il si le serveur n’envoie pas le certificat intermédiaire ?`,R`On remonte la chaîne jusqu’à la racine connue.`,R`AIA.`,R`a) intranet.atelier.lan est signé par **LABO-SUB-CA** ; LABO-SUB-CA par **LABO-ROOT-CA** ; la racine est **auto-signée**.
b) **LABO-ROOT-CA** (déployée par GPO).
c) Le client doit retrouver l’intermédiaire via l’**AIA** inscrit dans le certificat ; si l’URL AIA est injoignable → **erreur de chaîne** (« émetteur inconnu ») {{cours:CIEL2-U4-2-PKI}}.`,3],
[2,'Matrice de flux → règles pfSense','',R`Matrice :
| N° | Source | Destination | Proto/port | Justification |
|---|---|---|---|---|
| 1 | LAN net | DMZ web 192.168.30.20 | TCP 443 | intranet |
| 2 | DMZ web | LAN BDD 192.168.10.30 | TCP 3306 | application |
| 3 | LAN net | any | TCP 80, 443 | navigation |
**Q.** Sur quelle interface pfSense créer chaque règle ? Faut-il une règle pour le retour du flux 1 ?`,R`La règle se place sur l’interface d’entrée du trafic.`,R`pfSense est stateful.`,R`- N°1 : interface **LAN** (le trafic entre par le LAN).
- N°2 : interface **DMZ** (flux **initié** par la DMZ).
- N°3 : interface **LAN**.
**Pas de règle** pour le retour : pfSense est **stateful**, les réponses d’une connexion autorisée passent automatiquement {{cours:CIEL2-U4-3-Pfsense}}.`,2],
[2,'Triade DIC','',R`Pour chaque incident, dire quel critère de sécurité est atteint (**D**isponibilité, **I**ntégrité, **C**onfidentialité, **T**raçabilité) :
1. Un rançongiciel chiffre le serveur de fichiers.
2. Un pirate modifie le montant d’un virement en transit.
3. Le fichier clients est publié sur Internet.
4. Les journaux d’accès ont été effacés.
5. Une attaque DDoS rend le site inaccessible.`,R`Disponible, intact, secret, prouvable.`,R`Un rançongiciel bloque l’accès aux données.`,R`1. **Disponibilité** (et intégrité). 2. **Intégrité**. 3. **Confidentialité**. 4. **Traçabilité** (preuve). 5. **Disponibilité**.`,2],
[3,'Wireshark → règle ACL Cisco','',R`Capture sur le routeur R1 (g0/1 = côté LAN 192.168.10.0/24) :
~~~text
192.168.10.77:49712 → 192.168.20.5:3389  TCP [SYN]   (bureau à distance)
192.168.10.77:49713 → 192.168.20.5:445   TCP [SYN]   (partage SMB)
192.168.10.12:50110 → 192.168.20.5:443   TCP [SYN]
~~~
Politique : seul le **HTTPS** vers le serveur 192.168.20.5 est autorisé depuis le LAN ; tout le reste du LAN vers ce serveur est interdit, le reste du trafic est autorisé.
**Q.** Identifier les services, puis écrire l’ACL étendue n°120 et l’appliquer.`,R`3389 = RDP ; 445 = SMB. ACL près de la source, en entrée.`,R`permit 443, deny vers l’hôte, permit le reste.`,R`Services : **3389 RDP**, **445 SMB**, **443 HTTPS**.
~~~cisco
access-list 120 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.5 eq 443
access-list 120 deny ip 192.168.10.0 0.0.0.255 host 192.168.20.5
access-list 120 permit ip any any
interface g0/1
 ip access-group 120 in
~~~
L’**ordre** compte : le permit 443 doit précéder le deny ; le dernier permit évite que le deny implicite bloque tout le reste.`,5],
[3,'Signature HMAC d’une API','',R`Une API exige l’en-tête [[X-Signature: HMAC-SHA256(cle_secrete, corps + timestamp)]] et l’en-tête [[X-Timestamp]].
**Q.** a) Que garantit cette signature ? b) Pourquoi inclure le timestamp et refuser les requêtes de plus de 5 min ? c) Écrire la vérification côté serveur en Python.`,R`HMAC = intégrité + origine ; timestamp = anti-rejeu.`,R`hmac.new(cle, msg, hashlib.sha256) ; compare_digest.`,R`a) **Intégrité** (corps non modifié) et **authenticité** (seul un détenteur de la clé secrète a pu signer).
b) Sans horodatage, un attaquant qui capture une requête pourrait la **rejouer** ; la fenêtre de 5 min limite le **rejeu**.
c)
~~~python
import hmac, hashlib, time

def verifier(cle, corps, ts, signature):
    if abs(time.time() - int(ts)) > 300:
        return False                                   # trop ancienne : rejeu ?
    msg = corps + ts.encode()
    attendu = hmac.new(cle, msg, hashlib.sha256).hexdigest()
    return hmac.compare_digest(attendu, signature)     # comparaison à temps constant
~~~`,5],
[3,'TLS : version refusée','',R`Un vieux terminal de paiement ne se connecte plus au serveur après une mise à jour. Capture :
~~~text
Client Hello : Version TLS 1.0 (0x0301), Cipher Suites : TLS_RSA_WITH_3DES_EDE_CBC_SHA, TLS_RSA_WITH_RC4_128_SHA
Server → Client : Alert (Level: Fatal, Description: Protocol Version)
~~~
**Q.** a) Expliquer le refus. b) Pourquoi le serveur a-t-il raison ? c) Que proposer ?`,R`Version et suites trop anciennes.`,R`Cours : TLS 1.2 minimum, éviter RC4.`,R`a) Le client ne propose que **TLS 1.0** et des suites **obsolètes** (3DES, RC4, échange RSA statique) : le serveur, configuré en **TLS 1.2 minimum**, renvoie une alerte **Protocol Version**.
b) TLS 1.0/1.1 sont **dépréciés** ; RC4 et 3DES sont **cassés/faibles** ; l’échange RSA n’offre pas de confidentialité persistante {{cours:CIEL2-U4-2-PKI §10.7}}.
c) **Mettre à jour** ou **remplacer** le terminal ; à défaut, l’isoler derrière un **proxy/terminaison TLS** dédiée sur un réseau cloisonné, temporairement et documenté — ne **pas** rabaisser la sécurité de tout le serveur.`,4],
[3,'AIPD d’une vidéosurveillance','',R`Une mairie installe 20 caméras avec reconnaissance de plaques dans un parking public.
**Q.** a) Pourquoi une **AIPD** est-elle nécessaire ? b) Citer 4 mesures pour réduire le risque pour les personnes. c) Qui doit-on informer et comment ?`,R`Surveillance systématique d’un lieu public = risque élevé.`,R`Minimisation, durée, accès, information.`,R`a) Traitement de **surveillance systématique** à **grande échelle** d’un espace public, avec des données permettant d’identifier les personnes (plaques) → **risque élevé** pour la vie privée → **AIPD obligatoire** (RGPD art. 35) {{cours:CIEL2-U4.1-EBIOS-PIA}}.
b) **Minimisation** (plaques seulement, pas de visages si inutile), **durée de conservation courte** (ex : 30 jours max), **accès restreint et journalisé**, **chiffrement** des enregistrements, floutage des zones privées.
c) Les **usagers** : panneaux d’information à l’entrée (finalité, responsable, durée, droits, contact du DPO) ; inscription au **registre** ; consultation du **DPO**.`,4],
[3,'Analyser un journal d’attaque SSH','',R`Extrait de [[/var/log/auth.log]] :
~~~text
Dec  9 03:12:01 srv sshd[812]: Failed password for root from 185.220.101.7 port 51022 ssh2
Dec  9 03:12:02 srv sshd[812]: Failed password for root from 185.220.101.7 port 51022 ssh2
... (4 200 lignes identiques en 20 min)
Dec  9 03:31:40 srv sshd[901]: Accepted password for admin from 185.220.101.7 port 53110 ssh2
~~~
**Q.** a) Nommer l’attaque et dire si elle a réussi. b) Actions immédiates. c) Quatre mesures pour l’avenir.`,R`Beaucoup d’échecs puis un succès.`,R`Force brute ; compte compromis.`,R`a) **Attaque par force brute / dictionnaire** sur SSH ; elle a **réussi** : connexion acceptée sur le compte **admin**.
b) **Isoler** le serveur, **bloquer** l’IP, **couper** les sessions, **changer** les mots de passe (et les clés), **analyser** ce qui a été fait (journaux, fichiers modifiés), déclarer l’incident.
c) Authentification **par clé SSH** uniquement ([[PasswordAuthentication no]]), **interdire root** ([[PermitRootLogin no]]), **fail2ban** / limitation de débit, SSH **accessible seulement** depuis le VPN ou l’IP d’administration (iptables), MFA.`,4]
]);

REV.more('web',[
[2,'Lire une réponse HTTP','',R`~~~http
HTTP/1.1 302 Found
Location: https://intranet.atelier.lan/login?retour=%2Ftableau
Set-Cookie: PHPSESSID=9f1c2a; Path=/; Secure; HttpOnly
Content-Length: 0
~~~
**Q.** a) Que doit faire le navigateur ? b) Décoder le paramètre [[retour]]. c) Le cookie est-il bien protégé ?`,R`302 = redirection temporaire vers Location.`,R`%2F = /.`,R`a) **302** : redirection **temporaire** → le navigateur va sur l’URL de **Location** (page de connexion).
b) [[%2Ftableau]] = **/tableau** : la page où revenir après la connexion.
c) **Oui en partie** : **Secure** (HTTPS seulement) et **HttpOnly** (pas de JavaScript) ; on pourrait ajouter **SameSite**.`,2],
[2,'Concevoir les routes d’une API de tickets','',R`On développe une API pour le helpdesk (tickets GLPI simplifiés).
**Q.** Donner méthode + URL + code de succès pour : créer un ticket ; lister les tickets ouverts ; lire le ticket 54 ; passer le ticket 54 à « résolu » ; ajouter un commentaire au ticket 54.`,R`Ressources au pluriel, sous-ressource pour les commentaires.`,R`PATCH pour un seul champ.`,R`| Action | Requête | Succès |
|---|---|---|
| Créer | POST /tickets | 201 |
| Tickets ouverts | GET /tickets?statut=ouvert | 200 |
| Lire | GET /tickets/54 | 200 |
| Résoudre | PATCH /tickets/54 body {"statut":"resolu"} | 200 |
| Commenter | POST /tickets/54/commentaires | 201 |`,3],
[2,'JSON valide ou non ?','',R`Lesquels sont des JSON **valides** ? Corriger les autres.
1. [[{"id": 7, "actif": true}]]
2. [[{'id': 7}]]
3. [[{"tags": ["wifi", "vlan",]}]]
4. [[{"temp": 21.5, "unite": "°C", "ok": True}]]
5. [[[{"a": 1}, {"a": 2}]]]`,R`Guillemets doubles, pas de virgule finale, true en minuscules.`,R`Un tableau peut être la racine.`,R`1. **Valide**.
2. **Invalide** : guillemets **simples** → [[{"id": 7}]].
3. **Invalide** : **virgule finale** → [[{"tags": ["wifi", "vlan"]}]].
4. **Invalide** : [[True]] → [[true]].
5. **Valide** : un **tableau** d’objets.`,2],
[2,'Polling : combien de requêtes ?','',R`Un tableau de bord interroge [[GET /etat]] **toutes les 3 s** pendant **8 h** par jour, sur **25 postes**. Chaque réponse fait **1,2 ko**.
**Q.** Nombre de requêtes et volume par jour ? Que changerait une WebSocket si l’état change 400 fois par jour (messages de 200 octets) ?`,R`8 h = 28 800 s.`,R`\(28\,800 / 3 \times 25\).`,R`Par poste : \(28\,800 / 3 = 9\,600\) requêtes ; × 25 = **240 000 requêtes/jour**, soit \(240\,000 \times 1{,}2 \,\text{ko}\) ≈ **288 Mo**/jour.
WebSocket : 25 connexions + \(400 \times 25\) = **10 000 messages** de 200 o ≈ **2 Mo**/jour → environ **140 fois moins** de données, et l’affichage est **instantané**.`,3],
[2,'En-têtes utiles','',R`Associer chaque en-tête à son rôle : [[Content-Type]] · [[Authorization]] · [[Accept]] · [[Location]] · [[Cache-Control]] · [[User-Agent]].`,R`Certains vont dans la requête, d’autres dans la réponse.`,R`Location accompagne 201 et 3xx.`,R`- **Content-Type** : type du **body** envoyé (ex : application/json).
- **Authorization** : jeton d’authentification (Bearer …).
- **Accept** : formats que le client **accepte** en réponse.
- **Location** : URL de la ressource **créée** (201) ou de la **redirection** (3xx).
- **Cache-Control** : règles de **mise en cache**.
- **User-Agent** : logiciel **client** (navigateur, appli).`,2],
[3,'Pagination d’une API','',R`[[GET /mesures?page=3&par_page=50]] renvoie :
~~~json
{"page": 3, "par_page": 50, "total": 1234, "donnees": [ ... 50 objets ... ],
 "suivant": "/mesures?page=4&par_page=50"}
~~~
**Q.** a) Combien de pages au total ? Combien d’éléments sur la dernière ? b) Écrire en Python une boucle qui récupère **toutes** les mesures en suivant le lien [["suivant"]] (qui vaut [[null]] à la dernière page).`,R`1234 / 50.`,R`while url: … url = data["suivant"]`,R`a) \(1234 / 50 = 24{,}68\) → **25 pages** ; la dernière contient \(1234 - 24 \times 50\) = **34** éléments.
b)
~~~python
import requests
BASE = "https://api.exemple.fr"
url = "/mesures?page=1&par_page=50"
toutes = []
while url:                                   # None à la dernière page
    rep = requests.get(BASE + url, headers={"X-API-Key": CLE}, timeout=5)
    rep.raise_for_status()
    data = rep.json()
    toutes.extend(data["donnees"])
    url = data["suivant"]
print(len(toutes))                           # 1234
~~~`,4],
[3,'Idempotence : rejouer une requête','',R`Le réseau mobile coupe juste après l’envoi d’une requête ; l’application ne sait pas si elle est arrivée et la **renvoie**.
**Q.** Pour [[GET /forfaits/12]], [[PUT /profil]] (profil complet), [[DELETE /reservations/8]] et [[POST /paiements]], dire si rejouer est sans danger. Comment sécuriser le POST ?`,R`Idempotent = le résultat est le même qu’on l’envoie 1 ou 2 fois.`,R`POST n’est pas idempotent : clé d’idempotence.`,R`- **GET** : sans danger (lecture).
- **PUT** profil complet : **idempotent** (on réécrit la même chose).
- **DELETE** : idempotent (la 2ᵉ fois → 404, mais rien de plus n’est supprimé).
- **POST /paiements** : **pas idempotent** → risque de **double paiement** !
Sécurisation : en-tête [[Idempotency-Key: <uuid>]] généré par le client ; le serveur mémorise la clé et renvoie le **même résultat** sans repayer.`,4],
[3,'CORS : appel bloqué','',R`Une page servie par [[https://tableau.serre.fr]] appelle en JavaScript [[https://api.serre.fr/mesures]]. La console affiche : *blocked by CORS policy: No 'Access-Control-Allow-Origin' header*.
**Q.** {{hors}} a) Qui bloque et pourquoi ? b) Quel en-tête l’API doit-elle renvoyer ? c) Pourquoi ne pas mettre [[*]] pour une API avec cookies de session ?`,R`Politique de même origine du navigateur.`,R`Access-Control-Allow-Origin.`,R`a) C’est le **navigateur** : par sécurité (**politique de même origine**), une page ne peut lire la réponse d’une **autre origine** (domaine différent) que si le serveur l’autorise explicitement.
b) [[Access-Control-Allow-Origin: https://tableau.serre.fr]] (et, pour les requêtes avec en-têtes spéciaux, une réponse aux requêtes **OPTIONS** de pré-vérification).
c) [[*]] autoriserait **n’importe quel site** à appeler l’API ; avec des cookies (Allow-Credentials) c’est **interdit** par les navigateurs et dangereux : un site piégé pourrait agir au nom de l’utilisateur connecté.`,4],
[3,'Client WebSocket en Python','',R`Le serveur de supervision diffuse sur [[wss://supervision.local/live]] des messages [[{"capteur": 3, "valeur": 27.4}]].
**Q.** Écrire un client Python (bibliothèque [[websockets]], avec [[asyncio]]) qui affiche une alerte quand une valeur dépasse 26 °C, et se reconnecte après une coupure.`,R`async with websockets.connect(url) as ws: async for msg in ws:`,R`Une boucle while True autour, avec un try/except et une pause.`,R`~~~python
import asyncio, json
import websockets

URL = "wss://supervision.local/live"

async def ecouter():
    while True:                                     # reconnexion automatique
        try:
            async with websockets.connect(URL) as ws:
                async for msg in ws:                # un message à la fois
                    m = json.loads(msg)
                    if m["valeur"] > 26:
                        print("ALERTE capteur", m["capteur"], ":", m["valeur"], "°C")
        except (OSError, websockets.ConnectionClosed):
            print("Connexion perdue, nouvelle tentative dans 5 s")
            await asyncio.sleep(5)

asyncio.run(ecouter())
~~~`,5],
[3,'Diagnostiquer une API lente','',R`Les temps de réponse de [[GET /mesures?serre=2]] sont de 4 s. Journaux du serveur :
~~~text
10:02:11 GET /mesures?serre=2 200 4012 ms  (SQL : 3950 ms, sérialisation JSON : 40 ms)
10:02:15 GET /mesures?serre=2 200 3988 ms
~~~
**Q.** a) Où est le problème ? b) Proposer trois améliorations (base, API, HTTP).`,R`Compare les temps.`,R`Index, pagination, cache.`,R`a) Le temps est passé **dans la requête SQL** (3950 ms sur 4012) : la base est le goulot d’étranglement.
b) 1) **Base** : **index** sur Mesure(idCapteur, horodatage), ne sélectionner que les colonnes utiles. 2) **API** : **pagination** et filtre par **période** (ne pas renvoyer des années de mesures). 3) **HTTP** : **cache** (en-tête Cache-Control, ou cache applicatif de quelques secondes) et **compression** gzip.`,4]
]);

REV.more('prog',[
[2,'Surcharge du constructeur','',R`~~~cpp
class Point {
  private:
    float x, y;
  public:
    Point() { x = 0; y = 0; }
    Point(float a, float b) { x = a; y = b; }
    float distance(Point p) { return sqrt((x - p.x)*(x - p.x) + (y - p.y)*(y - p.y)); }
};
Point a;  Point b(3, 4);
~~~
**Q.** a) Quel constructeur est appelé pour a et pour b ? b) Que vaut [[a.distance(b)]] ? c) Pourquoi [[p.x]] est-il accessible dans [[distance]] alors que x est privé ?`,R`Même nom, paramètres différents.`,R`\(\sqrt{3^{2} + 4^{2}}\).`,R`a) [[a]] → constructeur **sans paramètre** (0, 0) ; [[b]] → constructeur **(3, 4)** : c’est la **surcharge**.
b) \(\sqrt{9 + 16}\) = **5**.
c) En C++, **private** limite l’accès **à la classe**, pas à l’objet : une méthode de Point peut lire les attributs privés **d’un autre Point**.`,2],
[2,'Liste de dictionnaires','',R`~~~python
equipements = [
    {"nom": "SW1", "type": "switch", "ports": 24},
    {"nom": "AP1", "type": "ap", "ports": 1},
    {"nom": "SW2", "type": "switch", "ports": 48},
]
~~~
**Q.** Écrire les instructions qui : a) affichent le nom de chaque switch ; b) calculent le nombre total de ports des switchs ; c) ajoutent un AP « AP2 ».`,R`Boucle for + condition, sum avec compréhension, append.`,R`e["type"] == "switch"`,R`~~~python
for e in equipements:
    if e["type"] == "switch":
        print(e["nom"])                                  # SW1, SW2

total = sum(e["ports"] for e in equipements if e["type"] == "switch")   # 72

equipements.append({"nom": "AP2", "type": "ap", "ports": 1})
~~~`,2],
[2,'Masques sur un registre de LED','',R`Un registre 8 bits pilote 8 LED (bit n = LED n). Valeur actuelle : **0x5A**.
**Q.** Valeur (hexa) après chaque instruction, enchaînées : 1) [[reg |= 0x81;]] 2) [[reg &= 0xF0;]] 3) [[reg ^= 0xFF;]] 4) [[reg = reg << 1;]] (sur 8 bits).`,R`Pose en binaire.`,R`0x5A = 0101 1010.`,R`| Étape | Binaire | Hexa |
|---|---|---|
| départ | 0101 1010 | 0x5A |
| 1. OU 0x81 | 1101 1011 | **0xDB** |
| 2. ET 0xF0 | 1101 0000 | **0xD0** |
| 3. XOR 0xFF | 0010 1111 | **0x2F** |
| 4. << 1 | 0101 1110 | **0x5E** |`,3],
[2,'Lire une boucle while','',R`~~~cpp
int n = 37, nb = 0;
while (n > 0) {
    nb += n & 1;
    n >>= 1;
}
~~~
**Q.** Que calcule ce code ? Valeur finale de nb ?`,R`n & 1 = bit de poids faible ; n >>= 1 décale.`,R`37 = 100101.`,R`Il **compte les bits à 1** de n (poids de Hamming). 37 = **100101** → **nb = 3**.
Utile pour un **bit de parité** : nb pair → parité paire.`,2],
[2,'Test unitaire d’une conversion 4-20 mA','',R`~~~python
def courant_vers_temp(i_ma, tmin=-15, tmax=150):
    if i_ma < 3.8 or i_ma > 20.5:
        raise ValueError("courant hors plage")
    return tmin + (i_ma - 4) / 16 * (tmax - tmin)
~~~
**Q.** Écrire 4 tests pytest : deux valeurs nominales (4 mA, 20 mA), une valeur au milieu (12 mA), une erreur (0 mA).`,R`pytest.approx pour les flottants, pytest.raises pour l’erreur.`,R`12 mA → 67,5 °C.`,R`~~~python
import pytest
from capteur import courant_vers_temp

def test_bas():
    assert courant_vers_temp(4) == pytest.approx(-15)
def test_haut():
    assert courant_vers_temp(20) == pytest.approx(150)
def test_milieu():
    assert courant_vers_temp(12) == pytest.approx(67.5)
def test_boucle_coupee():
    with pytest.raises(ValueError):
        courant_vers_temp(0)
~~~`,3],
[3,'Classe abstraite et polymorphisme C++','',R`On veut une classe de base [[Capteur]] avec une méthode **virtuelle pure** [[float lire()]], et deux classes filles : [[CapteurTemp]] (renvoie 21.5) et [[CapteurHum]] (renvoie 55.0).
**Q.** Écrire les classes, puis une boucle sur un [[std::vector<Capteur*>]] qui affiche chaque lecture. Peut-on écrire [[Capteur c;]] ?`,R`virtual float lire() = 0;`,R`Une classe avec une méthode virtuelle pure est abstraite.`,R`~~~cpp
#include <iostream>
#include <vector>
class Capteur {
  public:
    virtual float lire() = 0;              // virtuelle pure
    virtual ~Capteur() {}
};
class CapteurTemp : public Capteur {
  public:
    float lire() override { return 21.5; }
};
class CapteurHum : public Capteur {
  public:
    float lire() override { return 55.0; }
};
int main() {
    std::vector<Capteur*> liste = { new CapteurTemp(), new CapteurHum() };
    for (Capteur* c : liste) {
        std::cout << c->lire() << std::endl;   // polymorphisme : 21.5 puis 55
    }
    for (Capteur* c : liste) delete c;
}
~~~
**Non** : [[Capteur]] est **abstraite** (méthode virtuelle pure), on ne peut pas l’instancier.`,5],
[3,'Analyser une trame NMEA (GPS)','',R`Un module GPS envoie : [[$GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,*47]]
Le format donne : heure (hhmmss), latitude (ddmm.mmm), N/S, longitude (dddmm.mmm), E/O, qualité, nb de satellites, HDOP, altitude…
**Q.** Écrire une fonction Python [[decoder_gga(trame)]] qui renvoie l’heure "12:35:19", la latitude et la longitude **en degrés décimaux** et l’altitude. Donner les valeurs.`,R`split(","), puis degrés + minutes/60.`,R`4807.038 → 48 + 7.038/60.`,R`~~~python
def ddmm_vers_deg(v, nb_deg):
    deg = int(v[:nb_deg])
    minutes = float(v[nb_deg:])
    return deg + minutes / 60

def decoder_gga(trame):
    c = trame.split("*")[0].split(",")
    h = c[1]
    heure = h[0:2] + ":" + h[2:4] + ":" + h[4:6]
    lat = ddmm_vers_deg(c[2], 2) * (1 if c[3] == "N" else -1)
    lon = ddmm_vers_deg(c[4], 3) * (1 if c[5] == "E" else -1)
    alt = float(c[9])
    return heure, round(lat, 5), round(lon, 5), alt
~~~
Résultat : **"12:35:19"**, latitude **48,1173°** (48 + 7,038/60), longitude **11,51667°** (11 + 31/60), altitude **545,4 m**.`,5],
[3,'Machine à états d’un portail','',R`Un portail a 4 états : FERME, OUVERTURE, OUVERT, FERMETURE. Événements : [[bouton]], [[fin_course_haut]], [[fin_course_bas]], [[obstacle]] (pendant la fermeture → réouverture).
**Q.** Écrire la fonction C++ [[Etat transition(Etat e, Evenement ev)]] avec un [[switch]] (enum fournis).`,R`Un switch sur l’état, des if sur l’événement.`,R`Par défaut, rester dans le même état.`,R`~~~cpp
enum Etat { FERME, OUVERTURE, OUVERT, FERMETURE };
enum Evenement { BOUTON, FIN_HAUT, FIN_BAS, OBSTACLE };

Etat transition(Etat e, Evenement ev) {
    switch (e) {
        case FERME:
            if (ev == BOUTON) return OUVERTURE;
            break;
        case OUVERTURE:
            if (ev == FIN_HAUT) return OUVERT;
            break;
        case OUVERT:
            if (ev == BOUTON) return FERMETURE;
            break;
        case FERMETURE:
            if (ev == FIN_BAS) return FERME;
            if (ev == OBSTACLE || ev == BOUTON) return OUVERTURE;   // sécurité
            break;
    }
    return e;                    // événement sans effet : on reste dans l'état
}
~~~`,5],
[3,'Bug de comparaison de flottants','',R`~~~python
total = 0.0
for _ in range(10):
    total += 0.1
if total == 1.0:
    print("OK")
else:
    print("Bizarre :", total)
~~~
**Q.** Qu’affiche ce programme ? Pourquoi ? Corriger, et dire comment le tester avec pytest.`,R`0,1 ne s’écrit pas exactement en binaire.`,R`math.isclose / pytest.approx.`,R`Affiche **« Bizarre : 0.9999999999999999 »** : 0,1 n’a **pas de représentation exacte** en binaire (virgule flottante), les petites erreurs s’accumulent.
Correction :
~~~python
import math
if math.isclose(total, 1.0, rel_tol=1e-9):
    print("OK")
~~~
Test : [[assert total == pytest.approx(1.0)]]. Règle : **ne jamais comparer deux flottants avec ==**.`,3],
[3,'Union C : vue octets d’un float','',R`Ton cours présente les **unions**. Un capteur Modbus transmet une température **float** (IEEE 754, 4 octets) dans deux registres.
~~~c
union Conv {
    float f;
    uint8_t o[4];
};
~~~
**Q.** a) Expliquer ce que permet cette union. b) Écrire le code qui reconstruit le float à partir des octets reçus [[0x41 0xAC 0x00 0x00]] (ordre big-endian sur le bus, machine little-endian). c) Quelle valeur obtient-on ?`,R`f et o occupent la même mémoire.`,R`Sur une machine little-endian, o[0] est l’octet de poids faible : inverser l’ordre.`,R`a) Dans une union, **f et o partagent les mêmes 4 octets** : on écrit les octets un par un et on relit le tout comme un float (ou l’inverse) {{cours:Langage C struct & union}}.
b)
~~~c
uint8_t rx[4] = {0x41, 0xAC, 0x00, 0x00};   // reçus en big-endian
union Conv c;
for (int i = 0; i < 4; i++) {
    c.o[i] = rx[3 - i];                      // inversion pour une machine little-endian
}
float t = c.f;
~~~
c) 0x41AC0000 = signe 0, exposant 0x83 = 131 → \(2^{4}\), mantisse 1,34375 → \(1{,}34375 \times 16\) = **21,5 °C**.`,5]
]);
