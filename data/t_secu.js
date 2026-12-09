/* ===================== CYBERSÉCURITÉ ===================== */
REV.add('secu',{
name:'Cybersécurité : pare-feu, TLS, crypto, RGPD',abbr:'SEC',color:'#f87171',cov:'part',
desc:'Pare-feu (iptables INPUT / OUTPUT / FORWARD, ACL Cisco, niveaux de sécurité ASA, pfSense), TLS 1.3 (handshake, PSK, suites), hachage vs chiffrement, symétrique vs asymétrique, certificats et PKI, mots de passe, VPN, RGPD. Tes cours U4 « Sécurité », « PKI », « pfSense », « Chiffrage-VPN ».',
fiche:[
{h:'Hachage, chiffrement, signature',cov:'cours',
simple:R`- **Chiffrer**, c’est **mettre un message dans un coffre fermé à clé** : avec la clé, on peut le **rouvrir** (déchiffrer). C’est **réversible** et ça protège la **confidentialité** {{cours:CIEL2-U4-4 Chiffrage}}.
- **Hacher**, c’est **passer un document à la broyeuse et garder une empreinte** : à partir de l’empreinte on ne peut **jamais** reconstituer le document (**irréversible**), mais deux documents identiques donnent **la même** empreinte. Ça sert à vérifier l’**intégrité** (rien n’a été modifié) et à stocker les **mots de passe**. **Pas de clé.**
- **Symétrique** : **une seule clé** pour fermer et ouvrir, comme le cadenas du local vélo dont deux colocs ont un double. Rapide (AES). Problème : transmettre la clé.
- **Asymétrique** : **deux clés** : la **publique** = la **fente de la boîte aux lettres** (tout le monde peut déposer), la **privée** = **la clé de la boîte** (seul le propriétaire ouvre). Lent (RSA, ECC).
- **Signature** : je hache le document et je **chiffre l’empreinte avec MA clé privée** ; tout le monde vérifie avec **ma clé publique** → prouve **qui** a signé et que **rien n’a changé**.`,
exam:R`- « **Distinguer hachage et chiffrement** » → réversible avec clé vs irréversible sans clé ; confidentialité vs intégrité.
- « **Justifier l’usage** de l’asymétrique puis du symétrique dans HTTPS » → l’asymétrique **échange** la clé, le symétrique **chiffre** les données (rapide).
- « **Quelle clé** utilise Alice pour envoyer un message confidentiel à Bob ? » → la **clé publique de Bob**. Pour signer ? → **sa propre clé privée**.`,
memo:R`| | Hachage | Chiffrement symétrique | Chiffrement asymétrique |
|---|---|---|---|
| Clé | aucune | 1 clé secrète partagée | paire publique / privée |
| Réversible | **non** | oui | oui |
| Rapidité | très rapide | rapide | lent |
| Protège | **intégrité** | **confidentialité** | confidentialité, authentification, signature |
| Exemples | SHA-256, SHA-3 (MD5, SHA-1 cassés) | AES, ChaCha20 | RSA 3072+, ECDSA, ECDHE |
| Besoin | Outil |
|---|---|
| Vérifier qu’une ISO n’est pas altérée | **hachage** SHA-256 |
| Prouver l’origine **et** l’intégrité avec une clé partagée | **HMAC** |
| Stocker un mot de passe | **hachage lent salé** (bcrypt, scrypt, Argon2id) |
| Chiffrer un disque / une sauvegarde | **symétrique** (BitLocker, LUKS = AES) |
| Signer un certificat, un exécutable | **asymétrique** (clé privée de la CA) |
| Chiffré **au repos** | BitLocker, LUKS, TDE |
| Chiffré **en transit** | TLS/HTTPS, IPsec, SSH |`,
pieges:R`!! « Crypter » est un anglicisme : on dit **chiffrer**. **Déchiffrer** = avec la clé ; **décrypter** = sans la clé (attaque).
!! On ne **chiffre** pas un mot de passe pour le stocker : on en garde une **empreinte (hachage)** (avec un **sel** unique par compte).
!! Une empreinte seule ne dit **pas qui** a envoyé le message : n’importe qui peut la recalculer → il faut un HMAC (clé partagée) ou une signature.`},
{h:'Pare-feu Linux : iptables',cov:'part',
simple:R`iptables, c’est **le vigile** d’une machine Linux. Il a trois **files d’attente** (les **chaînes**) selon **où va le paquet** :
- **INPUT** : le paquet est **pour moi** (la machine elle-même : son serveur web, son SSH). Comme du courrier adressé **au vigile**.
- **OUTPUT** : le paquet **part de moi**.
- **FORWARD** : le paquet **ne fait que passer** par moi (je suis un **routeur** entre deux réseaux). Comme du courrier qui traverse le poste de garde pour aller dans un autre bâtiment.
Le vigile lit les règles **dans l’ordre** : **la première qui correspond gagne**. Si aucune ne correspond, il applique la **politique par défaut** (-P), qu’on met à **DROP** (liste blanche) {{cours:CIEL2-U4-2-PKI §11}}.
Mémo : ==« Le paquet est-il destiné à l’adresse IP de cette machine ? » OUI → INPUT. NON, il la traverse → FORWARD.==`,
exam:R`- « **Écrire les règles** iptables pour autoriser … » → bonne **chaîne**, **protocole**, **port destination**, **adresses**, **-j ACCEPT**, et ne pas oublier les **réponses** (ESTABLISHED,RELATED).
- « **Expliquer** la règle … » → traduire chaque option.
- « **Trouver l’erreur** » → souvent INPUT à la place de FORWARD, ou une règle DROP placée avant l’ACCEPT.`,
memo:R`~~~bash
iptables -P INPUT DROP                     # politique par défaut
iptables -P FORWARD DROP
iptables -A INPUT -i lo -j ACCEPT          # boucle locale
iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT
iptables -A INPUT -p tcp --dport 443 -j ACCEPT
iptables -A INPUT -p tcp -s 192.168.10.50 --dport 22 -j ACCEPT
iptables -A FORWARD -i eth1 -o eth2 -p tcp -d 192.168.30.20 --dport 443 -j ACCEPT
iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE           # PAT
iptables -t nat -A PREROUTING -i eth0 -p tcp --dport 443 -j DNAT --to-destination 192.168.30.20
iptables -L -n -v --line-numbers           # lister
~~~
| Option | Sens |
|---|---|
| -A / -I / -D | ajouter à la fin / insérer en tête / supprimer |
| -P | politique par défaut de la chaîne |
| -p tcp / udp / icmp | protocole |
| -s / -d | adresse source / destination |
| --sport / --dport | port source / **destination** |
| -i / -o | interface d’entrée / de sortie |
| -m state --state | NEW, ESTABLISHED, RELATED (suivi de connexion) |
| -j | action : **ACCEPT**, **DROP** (silencieux), **REJECT** (répond), LOG |`,
pieges:R`!! Pour un serveur → **INPUT** ; pour un routeur/pare-feu entre deux réseaux → **FORWARD**.
!! **--dport** = port du **service** visé ; le port source du client est aléatoire.
!! [[--dport]] exige [[-p tcp]] ou [[-p udp]] avant.
!! Sans règle **ESTABLISHED,RELATED**, les réponses sont bloquées par la politique DROP.
!! FORWARD ne sert que si le routage est activé ([[net.ipv4.ip_forward=1]]).`},
{h:'ACL Cisco, Cisco ASA et pfSense',cov:'part',
simple:R`Une **ACL** (Access Control List) est **la liste des invités à l’entrée d’une soirée** : lue de haut en bas, la première ligne qui correspond s’applique, et **tout ce qui n’est pas sur la liste est refusé** (**deny implicite** à la fin) {{cours:CIEL2-U4-2-PKI §11}}.
Le **Cisco ASA** {{hors}} range ses interfaces par **niveau de confiance** de 0 à 100 : **inside = 100** (très confiance), **outside = 0** (Internet), **DMZ = 50** par exemple. Règle par défaut : on peut **descendre** (d’un niveau élevé vers un niveau plus bas) mais pas **monter** sans ACL. Comme un immeuble : on sort librement, on n’entre pas sans badge.
**pfSense** {{cours:CIEL2-U4-3-Pfsense}} : une règle se place sur l’**interface d’entrée** du trafic ; il est **stateful** (le retour d’un flux autorisé passe tout seul) ; on part d’une **matrice des flux** (Source, Destination, Protocole, Port, Sens, Justification).`,
exam:R`- « **Écrire l’ACL** étendue qui autorise … et l’**appliquer** sur l’interface » (sens **in/out**).
- « **Indiquer si le flux est autorisé par défaut** sur l’ASA » → comparer les security-levels.
- « **Compléter la matrice des flux** » et « **traduire en règles pfSense** ».`,
memo:R`~~~cisco
! ACL standard (1-99) : source seulement -> près de la destination
access-list 10 permit 192.168.10.0 0.0.0.255
! ACL étendue (100-199) : proto, source, destination, port -> près de la source
access-list 110 permit tcp 192.168.10.0 0.0.0.255 host 192.168.30.20 eq 443
access-list 110 deny ip any any
interface g0/1
 ip access-group 110 in
! ---- Cisco ASA ----
interface g1/1
 nameif dmz
 security-level 50
access-list OUT_IN extended permit tcp any host 192.168.30.20 eq 443
access-group OUT_IN in interface outside
~~~
| Flux ASA (sans ACL) | Par défaut |
|---|---|
| inside (100) → outside (0) | **autorisé** (+ retour) |
| inside (100) → dmz (50) | **autorisé** |
| dmz (50) → inside (100) | **refusé** |
| outside (0) → dmz (50) | **refusé** → ACL nécessaire |
| même niveau → même niveau | refusé (sauf same-security-traffic permit) |`,
pieges:R`!! Une ACL a un **deny any implicite** : une ACL qui ne contient que des deny bloque **tout**.
!! L’ordre compte : un « deny HTTP » placé **avant** un « permit HTTP depuis le LAN » bloque le LAN (exemple de ton cours).
!! Wildcard ≠ masque : /24 → [[0.0.0.255]].
!! Ne jamais laisser de règle « any/any » sans justification (cours pfSense).`},
{h:'TLS 1.3 : handshake, PSK, suites',cov:'part',
simple:R`TLS, c’est **la poignée de main secrète** avant une conversation privée : les deux machines se **reconnaissent** (certificat), puis **fabriquent ensemble une clé** que personne d’autre ne connaît, et ensuite parlent **en chiffré symétrique** (rapide). À retenir : l’**asymétrique** sert à **échanger la clé**, puis le **symétrique** chiffre **toutes les données** {{cours:CIEL2-U4-4 Chiffrage}}.
**TLS 1.3** {{hors}} va plus vite que TLS 1.2 : **un seul aller-retour** (1-RTT).
1. **ClientHello** : le client annonce les versions de TLS et les suites qu’il sait gérer, et envoie **sa part de clé** (key_share, Diffie-Hellman éphémère).
2. **ServerHello** : suite choisie + **sa part de clé**. Dès ici, **tout le reste est chiffré** (EncryptedExtensions, **Certificate**, CertificateVerify, Finished).
3. **Finished** du client → données applicatives.
**PSK** (Pre-Shared Key) en TLS 1.3 = **un ticket de retour** : lors d’une première visite, le serveur donne un **ticket** (NewSessionTicket). À la visite suivante, le client le présente dans l’extension **pre_shared_key** ; si le serveur l’accepte, il **n’a pas besoin de renvoyer son certificat** → reprise de session plus rapide (et même **0-RTT** possible).`,
exam:R`« **Démontrer, à l’aide des trames Wireshark, que la session utilise TLS 1.3 avec une clé pré-partagée (PSK)** » : il faut **citer les champs** :
1. **TLS 1.3** : dans le ServerHello, l’extension **supported_versions = TLS 1.3 (0x0304)**. (Le champ « Version: TLS 1.2 (0x0303) » affiché plus haut est un **leurre de compatibilité**, ignoré.) Suite choisie de la forme **TLS_AES_…** (suites propres à TLS 1.3, code 0x13xx).
2. **PSK** : le ClientHello contient **psk_key_exchange_modes** et **pre_shared_key** (identité = ticket) ; **le ServerHello contient pre_shared_key avec « Selected Identity: 0 »** → le serveur **accepte** la PSK. Pas de message Certificate envoyé.
3. Si le mode est **psk_dhe_ke** et qu’il y a un **key_share** des deux côtés → PSK **+ ECDHE** : confidentialité persistante conservée.`,
memo:R`| Suite TLS 1.3 | Code |
|---|---|
| TLS_AES_128_GCM_SHA256 | 0x1301 |
| TLS_AES_256_GCM_SHA384 | 0x1302 |
| TLS_CHACHA20_POLY1305_SHA256 | 0x1303 |
Lecture de [[TLS_AES_256_GCM_SHA384]] : **AES clé 256 bits** (chiffrement symétrique) en mode **GCM** (chiffrement **authentifié**, AEAD) ; **SHA-384** = hachage utilisé pour **dériver les clés** (HKDF). L’échange de clés (ECDHE : x25519, secp256r1) et la signature sont négociés **à part** (extensions key_share, signature_algorithms).
Lecture d’une suite TLS 1.2 : [[TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256]] = échange **ECDHE**, authentification **RSA**, chiffrement **AES-128-GCM**, hachage **SHA-256**.
| | TLS 1.2 | TLS 1.3 |
|---|---|---|
| Allers-retours | 2-RTT | **1-RTT** (0-RTT avec PSK) |
| Échange RSA statique | possible | **supprimé** |
| Confidentialité persistante | optionnelle | **obligatoire** (sauf mode psk_ke seul) |
| Certificat | en clair | **chiffré** |
| Reprise | session ID / ticket | **PSK** (pre_shared_key) |`,
pieges:R`!! Conclure « TLS 1.2 » parce que Wireshark affiche « Version: TLS 1.2 (0x0303) » dans l’en-tête : il faut lire **supported_versions**.
!! Il ne suffit pas que le **client** propose une PSK : il faut que le **serveur l’accepte** (pre_shared_key dans le ServerHello).
!! Le schéma de ton cours HTTP où le client chiffre un secret avec la clé publique du serveur correspond à **TLS 1.2 avec échange RSA**, qui **n’existe plus** en TLS 1.3.`},
{h:'Certificats et PKI',cov:'cours',
simple:R`Un **certificat** est **une carte d’identité numérique** : il lie un **nom** (www.banque.fr) à une **clé publique**, et il est **tamponné** (signé) par une **autorité de certification (CA)**, comme une carte d’identité signée par la préfecture {{cours:CIEL2-U4-2-PKI}}.
Un certificat **auto-signé** = une carte que tu as **imprimée toi-même** : le navigateur affiche une alerte.
Le navigateur vérifie la **chaîne de confiance** : certificat du site → CA intermédiaire → **CA racine** présente dans son **magasin de confiance**.`,
memo:R`| Acronyme | Rôle |
|---|---|
| PKI | l’infrastructure complète de confiance |
| CA | émet et signe les certificats |
| CSR | demande de certificat (identité + clé publique, **jamais** la clé privée) |
| CRL | liste des certificats **révoqués** |
| CDP | **où** trouver la CRL |
| OCSP | interroger un serveur pour savoir, au moment de la connexion, si le certificat est révoqué |
| AIA | où trouver le certificat de l’émetteur |
- Contenu : Subject (CN, **SAN**), clé publique, Issuer, validité (NotBefore/NotAfter), usage, **signature de la CA**. Format **X.509**.
- Cycle de vie : **CSR → émission → vie → révocation → vérification**.
- Architecture 2 tiers : **Root CA hors ligne**, **Sub CA en ligne** (incident contenu).
- [[*.atelier.lan]] couvre fw.atelier.lan mais **ni** atelier.lan **ni** www.wiki.atelier.lan.`},
{h:'Mots de passe, VPN, bonnes pratiques',cov:'cours',
simple:R`- **Mots de passe** (ANSSI) : la **longueur** prime sur la complexité ; ≥ 12 caractères (≥ 16 pour les admins), MFA sur les comptes à privilèges, verrouillage après N essais, pas de renouvellement forcé périodique sauf compromission {{cours:CIEL2-U4-4 Chiffrage}}.
- **VPN** = **un tunnel blindé** à travers Internet. **Nomade** (un PC ↔ le réseau) ou **site-à-site** (réseau ↔ réseau). **IPsec** (souvent site-à-site, phases 1 et 2) ou **OpenVPN** (nomade). Authentification par **clé pré-partagée** ou par **certificat** (mieux : en cas de vol, on révoque un seul certificat).
- Le VPN protège **le trajet** des données, il ne donne **aucun droit** : les ACL s’appliquent toujours à l’intérieur.
- Triade **DIC** : **D**isponibilité, **I**ntégrité, **C**onfidentialité (+ traçabilité / authenticité).`},
{h:'RGPD et données personnelles',cov:'cours',
simple:R`Le **RGPD** (règlement UE 2016/679) protège **les données personnelles** des résidents européens : toute information qui permet d’identifier **directement ou indirectement** une personne (nom, e-mail, IP, plaque, badge, image, empreinte…). La **CNIL** veille à son application en France {{cours:CIEL1-U5-ServInf-02}}.
Image simple : les données des gens ne t’appartiennent pas, tu les **empruntes** pour un **but précis**, tu en prends **le minimum**, tu les **protèges** et tu les **rends** (effaces) quand tu n’en as plus besoin.`,
exam:R`« **Indiquer les obligations RGPD** liées au système de badge / vidéo / géolocalisation » → finalité, minimisation, **durée de conservation**, information des personnes, sécurité (chiffrement, droits d’accès), registre, éventuellement **AIPD (PIA)** si risque élevé.`,
memo:R`| Principe | Exemple concret |
|---|---|
| Finalité déterminée | badges = contrôle d’accès, pas surveillance des pauses |
| Minimisation | ne pas stocker la photo si inutile |
| Durée de conservation limitée | historique de passages ≈ 3 mois, vidéo ≤ 1 mois |
| Exactitude | mise à jour des comptes |
| Sécurité | chiffrement, contrôle d’accès, journalisation |
| Droits des personnes | accès, rectification, effacement, opposition, portabilité |
- **Violation de données** : notifier la **CNIL sous 72 h** ; informer les personnes si risque élevé.
- Sanctions : jusqu’à **20 M€ ou 4 % du CA mondial**.
- **DPO** (délégué à la protection des données), **registre des traitements**, **AIPD/PIA** pour les traitements à risque {{cours:CIEL2-U4.1-EBIOS-PIA}}.`}
],
docs:{
tls:['Capture Wireshark — reconnexion d’un client au serveur web interne',R`~~~text
No.  Source          Destination     Protocol  Info
1    192.168.1.20    192.168.1.10    TLSv1.3   Client Hello
2    192.168.1.10    192.168.1.20    TLSv1.3   Server Hello, Change Cipher Spec, Application Data
3    192.168.1.20    192.168.1.10    TLSv1.3   Change Cipher Spec, Application Data
4    192.168.1.20    192.168.1.10    TLSv1.3   Application Data
~~~
**Détail trame 1 — Client Hello**
~~~text
Handshake Type: Client Hello (1)
Version: TLS 1.2 (0x0303)
Cipher Suites (3 suites)
    Cipher Suite: TLS_AES_128_GCM_SHA256 (0x1301)
    Cipher Suite: TLS_AES_256_GCM_SHA384 (0x1302)
    Cipher Suite: TLS_CHACHA20_POLY1305_SHA256 (0x1303)
Extension: server_name  (intranet.atelier.lan)
Extension: supported_groups  (x25519, secp256r1)
Extension: key_share  Key Share Entry: Group: x25519
Extension: supported_versions  Supported Version: TLS 1.3 (0x0304)  Supported Version: TLS 1.2 (0x0303)
Extension: psk_key_exchange_modes  PSK Key Exchange Mode: PSK with (EC)DHE key establishment (psk_dhe_ke) (1)
Extension: pre_shared_key  Identity: 7f3a9c... (ticket)  Obfuscated Ticket Age: 2210534  PSK Binder: 0c51...
~~~
**Détail trame 2 — Server Hello**
~~~text
Handshake Type: Server Hello (2)
Version: TLS 1.2 (0x0303)
Cipher Suite: TLS_AES_128_GCM_SHA256 (0x1301)
Extension: supported_versions  Supported Version: TLS 1.3 (0x0304)
Extension: key_share  Key Share Entry: Group: x25519
Extension: pre_shared_key  Selected Identity: 0
~~~`]
},
ex:[
/* 🟢 6 */
[1,'Hachage ou chiffrement ?','',R`Pour chaque besoin, dire s’il faut **hacher** ou **chiffrer** : 1) stocker les mots de passe des utilisateurs ; 2) envoyer un fichier confidentiel ; 3) vérifier qu’un firmware téléchargé n’a pas été modifié ; 4) protéger une sauvegarde sur un disque externe.`,R`Faut-il pouvoir récupérer le contenu original ?`,R`Si on doit relire le contenu → chiffrer. Si on veut seulement comparer → hacher.`,R`1) **Hacher** (salé, lent : bcrypt) — on n’a jamais besoin de relire le mot de passe, seulement de comparer.
2) **Chiffrer** (confidentialité, il faut pouvoir relire).
3) **Hacher** (comparer le SHA-256 à celui publié).
4) **Chiffrer** (symétrique, ex : LUKS/BitLocker).`,2],
[1,'Quelle clé ?','',R`Alice veut envoyer à Bob un message **que lui seul pourra lire**, puis **signer** un contrat. Quelle clé utilise-t-elle à chaque fois ? Quelle clé Bob utilise-t-il pour lire / vérifier ?`,R`Boîte aux lettres : qui a la fente, qui a la clé ?`,R`Confidentialité → clé publique du destinataire. Signature → clé privée de l’émetteur.`,R`- **Confidentialité** : Alice chiffre avec la **clé publique de Bob** ; Bob déchiffre avec **sa clé privée**.
- **Signature** : Alice chiffre l’empreinte avec **sa clé privée** ; Bob vérifie avec la **clé publique d’Alice**.`,2],
[1,'INPUT, OUTPUT ou FORWARD ?','',R`Un serveur Linux sert aussi de routeur entre le LAN (eth1) et la DMZ (eth2). Quelle chaîne iptables traite : a) un PC du LAN qui se connecte en SSH **sur ce serveur** ; b) un PC du LAN qui va sur le serveur web de la **DMZ** ; c) le serveur qui télécharge ses mises à jour ?`,R`Le paquet est-il pour la machine, de la machine, ou de passage ?`,R`Destination = IP de la machine → INPUT.`,R`a) **INPUT** (destiné au serveur lui-même).
b) **FORWARD** (il traverse le serveur, d’un réseau à l’autre).
c) **OUTPUT** (émis par le serveur) — et les réponses reviennent par INPUT.`,2],
[1,'Traduire une règle iptables','',R`Traduire en français :
~~~bash
iptables -A INPUT -p tcp -s 192.168.10.0/24 --dport 22 -j ACCEPT
~~~`,R`Prends chaque option une par une.`,R`-A ajoute, -p protocole, -s source, --dport port destination, -j action.`,R`« **Ajouter** à la fin de la chaîne **INPUT** une règle qui **accepte** les paquets **TCP** venant du réseau **192.168.10.0/24** et destinés au **port 22** (SSH) de cette machine. »`,1],
[1,'Que contient un certificat ?','',R`Citer **cinq** informations contenues dans un certificat X.509 et l’équivalent sur un passeport (analogie du cours).`,R`Identité, clé, émetteur, dates, tampon.`,R`Tableau « Le certificat numérique / pièce d’identité » du cours PKI.`,R`| Champ | Passeport |
|---|---|
| Subject (CN, SAN) | identité du titulaire |
| Clé publique | photo / biométrie |
| Issuer (émetteur) | autorité qui délivre |
| Validité NotBefore / NotAfter | dates d’émission / d’expiration |
| Signature de la CA | tampon officiel |
| (Key Usage) | type de document |`,2],
[1,'Donnée personnelle ou pas ?','',R`Lesquelles sont des **données personnelles** au sens du RGPD ? Adresse IP d’un salarié · température d’une serre · UID du badge de M. Martin · plaque d’immatriculation · nombre total de visiteurs du jour · image d’une caméra du parking.`,R`Peut-on remonter, même indirectement, à une personne ?`,R`Identification directe OU indirecte.`,R`**Personnelles** : IP du salarié, UID du badge de M. Martin, plaque d’immatriculation, image de caméra (identification **indirecte** suffit).
**Non personnelles** : température d’une serre, nombre total de visiteurs (donnée **agrégée**, anonyme).`,1],
/* 🟠 12 */
[2,'Pare-feu d’un serveur web','',R`Un serveur web Linux (IP 192.168.30.20) doit : accepter **HTTP et HTTPS** de partout ; accepter **SSH** uniquement depuis le poste d’admin **192.168.10.50** ; tout refuser par ailleurs.
Écrire le script iptables (chaîne INPUT).`,R`Politique DROP, puis les autorisations, sans oublier les réponses et lo.`,R`--dport 80, 443, 22.`,R`~~~bash
iptables -F
iptables -P INPUT DROP
iptables -A INPUT -i lo -j ACCEPT
iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT
iptables -A INPUT -p tcp --dport 80 -j ACCEPT
iptables -A INPUT -p tcp --dport 443 -j ACCEPT
iptables -A INPUT -p tcp -s 192.168.10.50 --dport 22 -j ACCEPT
~~~
Barème : politique DROP (1), ESTABLISHED (1), règles 80/443 (1), SSH restreint à la source (1).`,4],
[2,'Routeur Linux LAN ↔ DMZ','',R`Un routeur Linux : eth1 = LAN 192.168.10.0/24, eth2 = DMZ 192.168.30.0/24. Le LAN doit accéder au serveur web **192.168.30.20** en HTTPS. Rien d’autre ne doit passer entre ces zones.
Écrire les règles.`,R`Les paquets traversent le routeur : quelle chaîne ?`,R`FORWARD, avec -i et -o.`,R`~~~bash
iptables -P FORWARD DROP
iptables -A FORWARD -m state --state ESTABLISHED,RELATED -j ACCEPT
iptables -A FORWARD -i eth1 -o eth2 -s 192.168.10.0/24 -d 192.168.30.20 -p tcp --dport 443 -j ACCEPT
~~~
- **FORWARD** car le trafic **traverse** le routeur (ni pour lui, ni de lui).
- La règle ESTABLISHED laisse revenir les **réponses** du serveur web.`,3],
[2,'L’ordre des règles','',R`ACL d’un pare-feu (lue de haut en bas) :
1. Block — any → any — TCP 80
2. Pass — LAN net → any — TCP 80
3. Pass — LAN net → any — TCP 443
Un PC du LAN ouvre http://exemple.fr. **Le trafic passe-t-il ?** Corriger.`,R`Quelle est la première règle qui correspond ?`,R`La première correspondance gagne.`,R`**Non.** La règle **1** correspond en premier (TCP 80 depuis n’importe où) → **bloqué** ; la règle 2 n’est jamais atteinte {{cours:CIEL2-U4-2-PKI §11}}.
Correction : placer la règle Pass LAN → 80 **avant** le Block (ou supprimer le Block, le blocage par défaut en fin de liste suffit).`,2],
[2,'ACL étendue Cisco','',R`Sur le routeur R1 (interface **g0/0** côté LAN 192.168.10.0/24), écrire une ACL étendue n°110 qui autorise le LAN à joindre le serveur **192.168.30.20** en **HTTPS** et en **SSH**, et bloque tout le reste venant du LAN. L’appliquer.`,R`Une ACL étendue se place près de la source, en entrée.`,R`permit tcp … host … eq 443 ; deny ip any any.`,R`~~~cisco
access-list 110 permit tcp 192.168.10.0 0.0.0.255 host 192.168.30.20 eq 443
access-list 110 permit tcp 192.168.10.0 0.0.0.255 host 192.168.30.20 eq 22
access-list 110 deny ip any any
interface g0/0
 ip access-group 110 in
~~~
- ACL **étendue** → **près de la source**, en **entrée** (in) sur l’interface LAN.
- Le [[deny ip any any]] est implicite, l’écrire rend l’intention claire.`,3],
[2,'Niveaux de sécurité ASA','',R`ASA : inside (security-level **100**), dmz (**50**), outside (**0**). Sans aucune ACL, quels flux sont autorisés ?
a) PC inside → web dmz ; b) web dmz → BDD inside ; c) Internet → web dmz ; d) PC inside → Internet ; e) réponse du web dmz au PC inside.`,R`Descendre = autorisé, monter = interdit sans ACL.`,R`Le retour d’un flux autorisé est automatique (stateful).`,R`a) **Autorisé** (100 → 50) · b) **Refusé** (50 → 100) · c) **Refusé** (0 → 50), il faut une ACL sur outside · d) **Autorisé** (100 → 0) · e) **Autorisé** : c’est le **retour** du flux a (inspection stateful).`,3],
[2,'Ordre du handshake TLS 1.3','',R`Remettre dans l’ordre les messages d’un handshake TLS 1.3 complet : Finished (client) · Certificate · ServerHello · ClientHello · CertificateVerify · EncryptedExtensions · Finished (serveur) · données applicatives.
Lesquels sont **déjà chiffrés** ?`,R`1 aller-retour : le client parle, le serveur envoie tout son paquet, le client conclut.`,R`Après ServerHello, tout est chiffré.`,R`1. **ClientHello**
2. **ServerHello**
3. EncryptedExtensions
4. Certificate
5. CertificateVerify
6. Finished (serveur)
7. Finished (client)
8. Données applicatives
**Chiffrés** : tout ce qui suit le ServerHello (3 à 8) — contrairement à TLS 1.2, le **certificat est chiffré**.`,3],
[2,'Lire une suite de chiffrement','',R`Expliquer chaque partie de : a) [[TLS_AES_256_GCM_SHA384]] (TLS 1.3) ; b) [[TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256]] (TLS 1.2). c) Pourquoi la suite TLS 1.3 ne mentionne-t-elle ni ECDHE ni RSA ?`,R`Découpe au niveau des « _ ».`,R`En TLS 1.3, l’échange de clés et la signature sont négociés par des extensions.`,R`a) **AES 256 bits** (chiffrement symétrique) mode **GCM** (chiffrement authentifié) ; **SHA-384** pour la dérivation des clés (HKDF).
b) **ECDHE** = échange de clés Diffie-Hellman éphémère sur courbe elliptique ; **RSA** = authentification du serveur (signature) ; **AES-128-GCM** = chiffrement des données ; **SHA-256** = hachage.
c) En TLS 1.3, l’échange (toujours éphémère : **key_share**) et la signature (**signature_algorithms**) sont négociés **séparément** ; la suite ne décrit que le chiffrement symétrique et le hachage.`,3],
[2,'Vérifier une ISO','',R`La page de téléchargement d’une ISO Debian affiche son **SHA-256**. Après téléchargement, la commande [[sha256sum debian.iso]] donne une valeur **différente d’un seul caractère**.
**Q.** a) Conclure. b) Combien de caractères hexadécimaux fait une empreinte SHA-256 ? c) Pourquoi ne faut-il plus utiliser MD5 ?`,R`Un seul bit changé dans le fichier change toute l’empreinte.`,R`256 bits / 4 bits par caractère hexa.`,R`a) L’empreinte diffère → le fichier **a été modifié** (téléchargement corrompu ou fichier piégé) : **ne pas l’utiliser**.
b) 256 / 4 = **64 caractères** hexadécimaux.
c) **MD5** (et SHA-1) est **cassé** : on sait fabriquer deux fichiers différents ayant la même empreinte (**collision**) ; utiliser SHA-256 ou plus récent.`,2],
[2,'Stocker des mots de passe','',R`Un développeur stocke : [[hash = SHA256(mot_de_passe)]].
**Q.** a) Deux utilisateurs ont le même mot de passe : que voit-on dans la base ? b) Qu’apporte un **sel** ? c) Pourquoi le cours recommande-t-il **bcrypt** plutôt que SHA-256 ?`,R`Même entrée → même sortie.`,R`Un GPU calcule ~10 milliards de SHA-256/s.`,R`a) **Deux empreintes identiques** → l’attaquant sait qu’ils ont le même mot de passe (et peut utiliser des tables précalculées).
b) Le **sel** (aléatoire, différent pour chaque compte, conservé à côté de l’empreinte sans être secret) rend les empreintes **différentes** même pour des mots de passe identiques et inutilise les tables précalculées.
c) SHA-256 est **trop rapide** (~10 milliards/s) ; **bcrypt** est **volontairement lent** (\(2^{\text{coût}}\) itérations, beaucoup de RAM) → ~2 500 essais/s : facteur de ralentissement ≈ **4 millions** {{cours:CIEL2-U4-2-PKI §10.11}}.`,3],
[2,'Choisir le bon mécanisme','',R`Associer **symétrique / asymétrique / hachage / HMAC** :
1. Chiffrer la base de données sur le disque d’un serveur.
2. Une API vérifie que chaque requête vient bien d’un partenaire qui connaît la clé secrète commune.
3. Prouver qu’une mise à jour logicielle vient bien de l’éditeur.
4. Détecter qu’un fichier de configuration a été modifié.`,R`Qui doit prouver quoi, avec quelle clé ?`,R`Pour chaque besoin : faut-il cacher, prouver qui envoie, ou détecter une modification ?`,R`1. **Symétrique** (AES, gros volume)
2. **HMAC** (intégrité + origine avec une clé partagée)
3. **Asymétrique** : signature avec la **clé privée de l’éditeur**
4. **Hachage** (comparer l’empreinte)`,2],
[2,'Certificat wildcard','',R`Le certificat d’un serveur contient le SAN [[*.atelier.lan]]. Est-il valide pour : a) fw.atelier.lan ; b) atelier.lan ; c) www.wiki.atelier.lan ? Proposer une correction pour couvrir a et b.`,R`Le * remplace exactement un label.`,R`Compte les niveaux de nom que remplace l’étoile.`,R`a) **Oui** (un seul label) · b) **Non** (zéro label) · c) **Non** (deux labels : www.wiki).
Correction : ajouter **les deux noms** dans le champ SAN du certificat : [[*.atelier.lan]] **et** [[atelier.lan]] {{cours:CIEL2-U4-2-PKI}}.`,2],
[2,'RGPD et contrôle d’accès','',R`Une entreprise installe un contrôle d’accès par badge avec historique des passages et caméras à l’entrée.
**Q.** Citer **quatre** obligations RGPD concrètes à respecter.`,R`But, minimum, durée, information, sécurité.`,R`Pense aux principes du tableau mémo.`,R`1. **Finalité** déclarée : sécurité des locaux (pas de surveillance du temps de travail sans information spécifique).
2. **Durée de conservation limitée** : ex. historique des passages **3 mois**, images vidéo **≤ 1 mois** ; purge automatique ([[DELETE … WHERE date < …]]).
3. **Information** des salariés (affichage, note) et du CSE ; respect des **droits** (accès, rectification).
4. **Sécurité** : accès aux données restreint (moindre privilège), chiffrement, journalisation ; inscription au **registre des traitements** (et AIPD si nécessaire).`,3],
/* 🔴 12 */
[3,'Démontrer TLS 1.3 + PSK (Wireshark)','@tls',R`**Q1.** À l’aide des trames 1 et 2, **démontrer** que : a) la session utilise **TLS 1.3** ; b) elle repose sur une **clé pré-partagée (PSK)** ; c) la confidentialité persistante est conservée. d) Quelle suite de chiffrement est utilisée et que signifie-t-elle ?`,R`Ne te fie pas au champ « Version », cherche les extensions dans le ServerHello.`,R`supported_versions, pre_shared_key (Selected Identity), psk_dhe_ke + key_share.`,R`a) **TLS 1.3** : le champ « Version: TLS 1.2 (0x0303) » est une valeur de **compatibilité** ; la version réellement négociée est dans l’extension **supported_versions** du **Server Hello : TLS 1.3 (0x0304)**. La suite choisie **TLS_AES_128_GCM_SHA256 (0x1301)** n’existe qu’en TLS 1.3.
b) **PSK** : le Client Hello **propose** une PSK (extensions **psk_key_exchange_modes** et **pre_shared_key** avec l’identité d’un ticket) ; le **Server Hello l’accepte** : extension **pre_shared_key, Selected Identity: 0** (il a choisi la 1ʳᵉ identité proposée). Il s’agit d’une **reprise de session** : le serveur n’a pas besoin d’envoyer son certificat.
c) Le mode est **psk_dhe_ke** (PSK **avec** ECDHE) et les deux Hello contiennent un **key_share x25519** → un échange **Diffie-Hellman éphémère** a lieu en plus de la PSK → **confidentialité persistante**.
d) **AES-128** en mode **GCM** (chiffrement symétrique authentifié), **SHA-256** pour la dérivation des clés.
> Barème typique : 2 pts TLS 1.3 (citer supported_versions **du serveur**), 2 pts PSK (citer pre_shared_key **dans le Server Hello**), 1 pt suite.`,6],
[3,'Handshake complet ou reprise ?','',R`Autre capture vers le même serveur :
~~~text
1  Client Hello   (supported_versions: TLS 1.3, TLS 1.2 ; key_share: x25519 ; pas d’extension pre_shared_key)
2  Server Hello   (supported_versions: TLS 1.3 ; key_share: x25519 ; Cipher Suite: TLS_AES_256_GCM_SHA384), Change Cipher Spec,
                  Application Data (len 24), Application Data (len 2931), Application Data (len 286), Application Data (len 74)
3  Change Cipher Spec, Application Data (len 74)
...
12 Server → Client : Application Data (len 233)   ← après les premières données
~~~
**Q.** a) Est-ce une reprise PSK ? Justifier. b) À quoi correspondent probablement les 4 enregistrements chiffrés de la trame 2 (indice : tailles) ? c) Que contient vraisemblablement l’enregistrement de 233 octets envoyé plus tard, et à quoi servira-t-il ?`,R`Pas de pre_shared_key → handshake complet. Le gros enregistrement contient quelque chose de volumineux…`,R`EncryptedExtensions, Certificate, CertificateVerify, Finished ; puis NewSessionTicket.`,R`a) **Non** : aucune extension **pre_shared_key** (ni proposée ni acceptée) → **handshake complet** avec authentification par certificat (échange ECDHE x25519).
b) Dans l’ordre : **EncryptedExtensions** (24 o), **Certificate** (2931 o, le plus gros : la chaîne de certificats), **CertificateVerify** (286 o, signature), **Finished** (74 o). Ils sont chiffrés, d’où « Application Data » dans Wireshark.
c) Un **NewSessionTicket** : le serveur donne au client un **ticket** qui servira de **PSK** lors de la **prochaine connexion** (reprise de session plus rapide, éventuellement 0-RTT).`,5],
[3,'Trame Wireshark PUIS règle de pare-feu','',R`Le pare-feu Linux (routeur) sépare le **LAN bureautique** (eth1, 192.168.10.0/24) du **réseau industriel** (eth2, 10.50.0.0/24). Capture côté industriel :
~~~text
192.168.10.87:50122 → 10.50.0.12:502  TCP [SYN]
10.50.0.12:502 → 192.168.10.87:50122  TCP [SYN, ACK]
192.168.10.87:50122 → 10.50.0.12:502  Modbus/TCP  Write Single Register  Unit 1  Ref 40010 Value 3000
~~~
Seule la **supervision 192.168.10.5** doit pouvoir dialoguer en Modbus avec l’automate 10.50.0.12.
**Q.** a) Identifier le protocole, le service et l’action. Pourquoi est-ce grave ? b) Écrire les règles iptables qui corrigent la situation (politique comprise).`,R`Le port 502 et la fonction Write : quelqu’un écrit dans l’automate.`,R`FORWARD, -s 192.168.10.5, -d 10.50.0.12, --dport 502.`,R`a) **Modbus/TCP** (port **502**) ; le poste **192.168.10.87** (qui n’est pas la supervision) **écrit** la valeur 3000 dans le registre 40010 de l’automate (fonction **06 Write Single Register**). Grave : Modbus n’a **aucune authentification** → n’importe quel poste peut **modifier le process industriel**.
b) Le trafic **traverse** le pare-feu → **FORWARD** :
~~~bash
iptables -P FORWARD DROP
iptables -A FORWARD -m state --state ESTABLISHED,RELATED -j ACCEPT
iptables -A FORWARD -i eth1 -o eth2 -s 192.168.10.5 -d 10.50.0.12 -p tcp --dport 502 -j ACCEPT
~~~
Tout autre poste (dont .87) tombe dans la politique **DROP**.`,6],
[3,'Trouver les erreurs d’un script','',R`Un routeur Linux (eth0 = Internet, eth1 = LAN 192.168.1.0/24) doit permettre au LAN de naviguer (80/443 + DNS) et bloquer le reste. Script de l’élève :
~~~bash
iptables -P FORWARD ACCEPT
iptables -A INPUT -i eth1 -p tcp --dport 80 -j ACCEPT
iptables -A INPUT -i eth1 -p tcp --dport 443 -j ACCEPT
iptables -A FORWARD -j DROP
iptables -A FORWARD -i eth1 -p udp --dport 53 -j ACCEPT
~~~
Trouver **quatre** erreurs et réécrire le script.`,R`Chaîne, politique, ordre, réponses, NAT.`,R`Les règles INPUT ne concernent que le routeur lui-même.`,R`1. Règles 80/443 en **INPUT** : elles autorisent l’accès **au routeur**, pas la navigation → **FORWARD**.
2. Le **DROP** placé avant l’ACCEPT DNS → la règle DNS n’est **jamais atteinte**.
3. Pas de règle **ESTABLISHED,RELATED** → les réponses d’Internet seraient bloquées.
4. Politique FORWARD **ACCEPT** (liste noire) → mettre **DROP**. (Et il manque le **NAT** pour sortir avec l’IP publique.)
~~~bash
iptables -P FORWARD DROP
iptables -A FORWARD -m state --state ESTABLISHED,RELATED -j ACCEPT
iptables -A FORWARD -i eth1 -o eth0 -p tcp -m multiport --dports 80,443 -j ACCEPT
iptables -A FORWARD -i eth1 -o eth0 -p udp --dport 53 -j ACCEPT
iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE
~~~`,6],
[3,'Publier un serveur web : DNAT + FORWARD','',R`Pare-feu Linux : eth0 = Internet (IP publique 203.0.113.10), eth2 = DMZ. Le serveur web est en **192.168.30.20** (HTTPS). Le LAN sort déjà en MASQUERADE.
**Q.** Écrire les règles pour que [[https://203.0.113.10]] atteigne le serveur, et expliquer pourquoi **deux** règles sont nécessaires.`,R`Une règle dans la table nat (changer la destination), une dans filter (autoriser le passage).`,R`PREROUTING DNAT puis FORWARD vers 192.168.30.20:443.`,R`~~~bash
iptables -t nat -A PREROUTING -i eth0 -p tcp --dport 443 -j DNAT --to-destination 192.168.30.20:443
iptables -A FORWARD -i eth0 -o eth2 -p tcp -d 192.168.30.20 --dport 443 -j ACCEPT
iptables -A FORWARD -m state --state ESTABLISHED,RELATED -j ACCEPT
~~~
- **PREROUTING/DNAT** : **réécrit l’adresse de destination** (IP publique → IP du serveur) **avant** la décision de routage.
- **FORWARD** : le paquet, désormais destiné à 192.168.30.20, **traverse** le pare-feu → il faut l’**autoriser** (politique DROP).`,5],
[3,'Configuration Cisco ASA avec DMZ','',R`ASA : g1/1 = inside 192.168.10.1/24, g1/2 = dmz 192.168.30.1/24, g1/3 = outside 203.0.113.2/30. Serveur web DMZ : 192.168.30.20 (NAT statique vers l’IP publique déjà configuré, objet [[WEB]]).
**Q.** a) Écrire la configuration des 3 interfaces (nameif, security-level, IP). b) Autoriser Internet vers le web en HTTPS. c) Le web doit lire la base MySQL **192.168.10.30** : écrire l’ACL nécessaire et justifier.`,R`Niveaux 100 / 50 / 0 ; ACL appliquée en entrée sur l’interface d’où vient le trafic.`,R`dmz (50) → inside (100) est refusé par défaut.`,R`a)
~~~cisco
interface g1/1
 nameif inside
 security-level 100
 ip address 192.168.10.1 255.255.255.0
interface g1/2
 nameif dmz
 security-level 50
 ip address 192.168.30.1 255.255.255.0
interface g1/3
 nameif outside
 security-level 0
 ip address 203.0.113.2 255.255.255.252
~~~
b)
~~~cisco
access-list OUTSIDE_IN extended permit tcp any host 192.168.30.20 eq 443
access-group OUTSIDE_IN in interface outside
~~~
c) dmz (50) → inside (100) : **interdit par défaut** → ACL en entrée sur dmz :
~~~cisco
access-list DMZ_IN extended permit tcp host 192.168.30.20 host 192.168.10.30 eq 3306
access-group DMZ_IN in interface dmz
~~~
!! Dès qu’une ACL est appliquée sur dmz, elle remplace la règle « vers les niveaux inférieurs » : penser à autoriser aussi les sorties utiles (ex : mises à jour) si besoin.`,6],
[3,'Signature numérique pas à pas','',R`L’éditeur d’un firmware signe son fichier. Décrire : a) les étapes de **signature** chez l’éditeur ; b) les étapes de **vérification** sur l’équipement ; c) ce que la vérification prouve, et ce qu’elle ne prouve pas ; d) comment l’équipement est sûr d’avoir **la bonne clé publique** ?`,R`Hacher, chiffrer l’empreinte avec la clé privée ; recalculer, déchiffrer avec la clé publique, comparer.`,R`Le certificat de l’éditeur, signé par une CA, lie sa clé publique à son identité.`,R`a) Signature : 1) calcul de l’empreinte **H = SHA-256(firmware)** ; 2) **chiffrement de H avec la clé privée** de l’éditeur → signature, jointe au fichier.
b) Vérification : 1) l’équipement recalcule **H’ = SHA-256(fichier reçu)** ; 2) il **déchiffre la signature avec la clé publique** de l’éditeur → H ; 3) si **H = H’** → valide.
c) Prouve l’**intégrité** (pas modifié) et l’**authenticité** (seul le détenteur de la clé privée a pu signer). Ne prouve **pas** que le firmware est sans bug, ni sa **confidentialité** (il n’est pas chiffré).
d) La clé publique est dans un **certificat** de l’éditeur, **signé par une CA** de confiance (chaîne de confiance jusqu’à la racine connue de l’équipement).`,5],
[3,'Révocation et « soft fail »','',R`La clé privée du certificat de fw.atelier.lan a fuité : il est révoqué à **14 h 20**. À **14 h 30**, un poste dont la **liste de révocation (CRL) gardée en cache date de la veille** ouvre le site ; en plus, il **n’arrive pas à joindre** le point de distribution (CDP).
**Q.** a) Le client accepte-t-il le certificat ? Expliquer. b) Qu’est-ce que le « soft fail » ? c) Que faut-il faire en urgence en plus de la révocation ?`,R`La révocation n’agit que si le client consulte une liste à jour.`,R`Cours PKI §8.3.`,R`a) **Oui, très probablement** : sa CRL en cache ne contient pas encore le certificat, et il ne peut pas télécharger la nouvelle (CDP injoignable).
b) **Soft fail** : quand la CRL ou le serveur OCSP ne répond pas, de nombreux navigateurs **laissent passer** le certificat par défaut → il suffit à un attaquant d’empêcher l’accès au CDP pour que la révocation ne soit jamais vue.
c) **Bloquer** temporairement le service (règle de pare-feu), **créer** une nouvelle paire de clés et un **nouveau certificat**, publier sans attendre la CRL à jour (et rendre CDP/OCSP **toujours joignables**) {{cours:CIEL2-U4-2-PKI}}.`,4],
[3,'VPN nomade : PSK ou certificats ?','',R`50 commerciaux se connectent au siège par VPN.
**Q.** a) Choisir entre clé pré-partagée et certificats, en raisonnant sur le **vol d’un portable**. b) Une fois connecté, un commercial accède-t-il automatiquement à tout le LAN ? c) Un tunnel IPsec site-à-site ne monte pas : la **phase 1** échoue. Citer deux causes possibles.`,R`Que faut-il changer après un vol dans chaque cas ?`,R`Phase 1 = authentification des pairs et négociation IKE.`,R`a) **Certificats** : en cas de vol, on **révoque un seul certificat** (CRL). Avec une **PSK commune**, il faudrait **changer le secret chez les 50 utilisateurs** {{cours:CIEL2-U4-2-PKI §12.3}}.
b) **Non** : le VPN chiffre seulement le **tunnel** ; les **ACL** / règles de pare-feu sur l’interface VPN limitent ce qu’il peut atteindre.
c) Phase 1 (IKE) : **PSK ou certificats différents** des deux côtés, **paramètres de chiffrement incompatibles** (algorithme, groupe DH, durée de vie), **identifiant/adresse du pair** erronés, port **UDP 500/4500** bloqué.`,4],
[3,'Entropie et politique ANSSI','',R`Entropie ≈ longueur × log₂(taille de l’alphabet).
**Q.** a) Calculer l’entropie de : (1) 8 minuscules ; (2) 12 caractères parmi 94 imprimables ; (3) une phrase de 5 mots tirés au hasard dans 7776 mots. b) Lequel atteint la recommandation « ≈ 80 bits » ? c) Conclusion du cours sur longueur vs complexité.`,R`\(\log_2(26) \approx 4{,}70\) ; \(\log_2(94) \approx 6{,}55\) ; \(\log_2(7776) \approx 12{,}92\).`,R`Multiplie.`,R`a) (1) \(8 \times 4{,}70\) ≈ **37,6 bits** ; (2) \(12 \times 6{,}55\) ≈ **78,7 bits** ; (3) \(5 \times 12{,}92\) ≈ **64,6 bits**.
b) Le (2) s’approche des **80 bits** ; la phrase de **6 mots** (≈ 77,5 bits) serait équivalente et plus facile à retenir.
c) « **La longueur prime sur la complexité** » : un mot de passe long (ou une phrase de passe tirée au hasard) est plus robuste qu’un mot court « complexe » mais prévisible (ex : P@ssw0rd!) {{cours:CIEL2-U4-4 Chiffrage}}.`,4],
[3,'Temps de cassage : SHA-256 vs bcrypt','',R`Un attaquant récupère la base de mots de passe et teste un dictionnaire de **100 millions** de candidats sur un GPU qui calcule **10 milliards de SHA-256/s** ou **2 500 bcrypt (coût 12)/s**.
**Q.** a) Temps pour tester tout le dictionnaire dans chaque cas ? b) Facteur de ralentissement ? c) Que se passe-t-il si on passe bcrypt au coût 14 ?`,R`\(t = \dfrac{\text{nombre d’essais}}{\text{vitesse}}\).`,R`\(10^{8} / 10^{10}\) et \(10^{8} / 2500\).`,R`a) SHA-256 : \(10^{8} / 10^{10}\) = **0,01 s**. bcrypt : \(10^{8} / 2\,500\) = **40 000 s ≈ 11 h**.
b) \(10^{10} / 2\,500\) = **4 000 000** (4 millions de fois plus lent).
c) Coût \(14 = 2^{14}\) itérations au lieu de \(2^{12}\) → **4 fois plus lent** : ≈ 625 essais/s → ≈ **44 h**.
{{cours:CIEL2-U4-2-PKI}}`,3],
[3,'Violation de données et sauvegardes','',R`Un rançongiciel chiffre le serveur de fichiers d’une PME et les attaquants affirment avoir **copié** le fichier clients (noms, adresses, IBAN). Les sauvegardes étaient sur un NAS **connecté en permanence**… également chiffré.
**Q.** a) Obligations RGPD (délais, à qui) ? b) Pourquoi la règle 3-2-1 n’a pas suffi ? c) Proposer la stratégie recommandée par l’ANSSI et expliquer chaque chiffre. d) Définir RPO et RTO.`,R`72 h ; copie hors ligne ; tests de restauration.`,R`3-2-1-1-0.`,R`a) Violation de données personnelles : **notifier la CNIL sous 72 h**, **informer les clients** (risque élevé : IBAN), documenter l’incident dans le **registre des violations**.
b) Le NAS était **connecté** : le rançongiciel l’a chiffré comme le reste.
c) **3-2-1-1-0** : **3** copies, **2** supports différents, **1** hors site, **1** copie **hors ligne/immuable** (bouclier anti-rançongiciel), **0** erreur aux **tests de restauration** {{cours:CIEL1-U5-ServInf-03}}.
d) **RPO** = combien de données (en temps de travail) on peut se permettre de **perdre** au pire (ex : 4 h) ; **RTO** = **durée maximale** acceptable pour **remettre le service** en ligne (ex : 2 h).`,5]
]});
