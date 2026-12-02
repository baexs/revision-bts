/* ===================== PRIORITÉS (points faibles signalés) ===================== */
REV.prio.push(
{t:'uml',chap:0,q:'include',title:'Sens des flèches include / extend',body:R`Lis la phrase : « **A inclut B** » ou « **C étend A** ». **La flèche part toujours du sujet de la phrase.**
- include (obligatoire) : [[Retirer ..> S'authentifier]]
- extend (optionnel) : [[Imprimer reçu ..> Retirer]]`},
{t:'uml',chap:0,q:'héritage',title:'Héritage en UML',body:R`Trait plein + **triangle vide**. Le triangle **touche le parent** (le plus général). « L’Admin **est un** Utilisateur » → [[Admin --|> Utilisateur]] : l’Admin fait tout ce que fait l’Utilisateur, et plus.`},
{t:'uml',chap:1,q:'loop',title:'Fragments loop / alt / opt',body:R`- **loop** = répéter : [[loop [tant que …]]]
- **alt** = si… **sinon** (2 cases séparées par un pointillé)
- **opt** = si… **sans sinon** (1 case)
Toujours la **condition entre crochets [ ]**.`},
{t:'ip',chap:0,q:'masque',title:'Masques en décimal',body:R`Retiens la suite **128 – 192 – 224 – 240 – 248 – 252 – 254 – 255** (1 à 8 bits à 1 dans l’octet).
/25 = 3 octets pleins + 1 bit → **255.255.255.128** ; /20 = 2 octets + 4 bits → **255.255.240.0**.`},
{t:'ip',chap:3,q:'table de routage',title:'Tables de routage',body:R`1) Liste **tous** les réseaux. 2) Ceux où le routeur a une patte = **Connected, pas de passerelle**. 3) Les autres : passerelle = **IP du routeur voisin**. 4) Simplifie avec **0.0.0.0/0**. 5) N’oublie pas la **route de retour** chez le voisin.`},
{t:'sql',chap:3,q:'JOIN',title:'FOREIGN KEY et JOIN',body:R`La clé étrangère est **l’étiquette** qui recopie la clé primaire d’une autre table. Pour recoller : ==ON clé étrangère = clé primaire==.
[[FROM Capteur JOIN Serre ON Capteur.idSerre = Serre.idSerre]]`},
{t:'sql',chap:4,q:'UPDATE',title:'INSERT vs UPDATE',body:R`**INSERT** = une **nouvelle ligne** (elle n’existait pas). **UPDATE** = **changer une ligne qui existe** (toujours avec un **WHERE**, sinon toutes les lignes changent).`},
{t:'sql',chap:0,q:'colonne',title:'Différence table / colonne',body:R`Table = **une feuille du classeur** (le titre du rectangle : *Capteur*). Colonne = **une colonne de cette feuille** (dans la liste : *type*, *adresseModbus*). Une **ligne** = un objet précis.`},
{t:'secu',chap:1,q:'FORWARD',title:'iptables : INPUT vs FORWARD',body:R`Pose-toi **une question** : « le paquet est-il **destiné à l’IP de cette machine** ? »
- **Oui** → **INPUT** (serveur web, SSH sur la machine).
- **Non, il la traverse** → **FORWARD** (la machine fait routeur/pare-feu).`},
{t:'web',chap:2,q:'401',title:'Méthodes et codes HTTP',body:R`GET lire · POST créer (**201**) · PUT remplacer · PATCH modifier un champ · DELETE supprimer (**204**).
**400** requête mal formée · **401** qui es-tu ? · **403** pas le droit · **404** introuvable · **409** conflit · **500** bug serveur.`},
{t:'web',chap:4,q:'session',title:'Rôle d’une session',body:R`HTTP **oublie tout** entre deux requêtes. La session, c’est **un vestiaire** : le serveur garde tes infos, ton navigateur garde **le ticket** (cookie avec l’identifiant de session) et le montre à chaque requête.`},
{t:'web',chap:4,q:'clé API',title:'Clé API',body:R`Le **badge d’une application** (pas d’une personne) : une chaîne secrète envoyée dans un **en-tête** ([[X-API-Key: …]]) pour identifier l’appli et limiter ses droits/quotas. Pour une **personne** → **token**.`},
{t:'web',chap:0,q:'body',title:'Body d’une requête',body:R`Le **contenu de la lettre**, placé **après les en-têtes et une ligne vide**. Présent pour **POST, PUT, PATCH** (données à enregistrer, souvent en JSON + [[Content-Type: application/json]]). **Pas de body** pour GET/DELETE : les filtres vont dans l’URL.`},
{t:'secu',chap:0,q:'hach',title:'Hachage vs chiffrement',body:R`**Chiffrer** = coffre fermé à clé, **réversible** → confidentialité. **Hacher** = broyeuse qui garde une empreinte, **irréversible, sans clé** → intégrité et mots de passe.`},
{t:'secu',chap:3,q:'PSK',title:'Démontrer TLS 1.3 + PSK dans Wireshark',body:R`Dans le **Server Hello** :
- **supported_versions = TLS 1.3 (0x0304)** (ignore « Version: TLS 1.2 »).
- **pre_shared_key : Selected Identity: 0** → la PSK proposée par le client est **acceptée**.
- Bonus : suite **TLS_AES_…** (0x13xx), mode **psk_dhe_ke** + key_share → confidentialité persistante.`},
{t:'bus',chap:0,q:'binaire',title:'Décimal → binaire (switchs DIP)',body:R`Méthode des pièces : **128 64 32 16 8 4 2 1**, prends les plus grosses d’abord.
43 = 32 + 8 + 2 + 1 → **0010 1011** → interrupteurs des bits 0, 1, 3 et 5 sur ON (interrupteur 1 = bit 0).`}
);
