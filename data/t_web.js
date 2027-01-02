/* ===================== WEB & API REST ===================== */
REV.add('web',{
name:'Web, HTTP & API REST',abbr:'API',color:'#fbbf24',cov:'part',
desc:'Client-serveur, HTTP / HTTPS, URL (domaine, chemin, paramètres), méthodes REST ↔ CRUD, codes de statut, en-têtes et body, JSON, clé API, token, session, timestamp, WebSocket. Ton cours « Fonctionnement Client-Serveur Web » + compléments.',
fiche:[
{h:'Client, serveur, HTTP et HTTPS',cov:'cours',
simple:R`Le web, c’est **un restaurant** : le **client** (navigateur, appli, objet connecté) **commande** (requête), le **serveur** (Apache, Nginx, IIS…) **prépare et sert** (réponse) {{cours:9 - Client-Serveur Web}}.
**HTTP** est la **langue** de la commande. Il est **sans état** (*stateless*) : le serveur **oublie tout** entre deux requêtes, comme un serveur de fast-food qui ne se souvient pas de toi. Pour qu’il « se souvienne », on utilise une **session** (cookie) ou un **token**.
**HTTPS = HTTP dans un tunnel TLS** (port **443** au lieu de **80**) : personne ne peut lire ni modifier la commande en route.
Une requête HTTP, c’est **une lettre** : 1) la **ligne de requête** (méthode + chemin + version), 2) des **en-têtes** (l’enveloppe : Host, Content-Type, Authorization…), 3) **une ligne vide**, 4) éventuellement le **body** (le contenu de la lettre, ex : du JSON).`,
exam:R`- « **Décrire les échanges** entre le navigateur et le serveur » → DNS, TCP, (TLS), requête, réponse.
- « **Expliquer pourquoi** la page PHP s’affiche comme du texte » → pas d’interpréteur PHP sur le serveur (exemple du cours).
- « **Indiquer le port** et le protocole de transport » → TCP 80 / 443 (HTTP/3 : QUIC sur UDP).`,
memo:R`~~~http
POST /v1/reservations HTTP/1.1
Host: api.parknet.fr
Content-Type: application/json
Authorization: Bearer eyJhbGciOi...

{"place": 12, "plaque": "AB-123-CD"}
~~~
~~~http
HTTP/1.1 201 Created
Content-Type: application/json
Location: /v1/reservations/845

{"id": 845, "place": 12}
~~~
| Version | Année | Remarque |
|---|---|---|
| HTTP/1.1 | 1997 | texte, connexions persistantes |
| HTTP/2 | 2015 | binaire, multiplexage |
| HTTP/3 | 2022 | sur **QUIC (UDP)** |`,
pieges:R`!! Le **body** est séparé des en-têtes par **une ligne vide**.
!! HTTPS chiffre **aussi** le chemin, les paramètres et les en-têtes (seuls l’IP, le port et souvent le nom du site via SNI restent visibles).`},
{h:'Anatomie d’une URL',cov:'cours',
simple:R`Une URL, c’est **une adresse postale complète** : [[https://api.parknet.fr:8443/v1/parkings/3/places?libre=true&niveau=-1#carte]]
- **https** = le **protocole** (le moyen de transport)
- **api** = le **sous-domaine** ; **parknet.fr** = le **nom de domaine** ; **.fr** = le **TLD** (géré par l’ICANN)
- **:8443** = le **port** (facultatif : 443 par défaut en HTTPS)
- **/v1/parkings/3/places** = le **chemin** (la ressource demandée, comme « bâtiment 3, porte places »)
- **?libre=true&niveau=-1** = les **paramètres** (query string), séparés par **&**, après un **?**
- **#carte** = le **fragment** (une ancre dans la page, jamais envoyée au serveur)
Une URL est une URI particulière, qui dit **où** trouver la ressource ; une URI comme mailto:… identifie sans localiser {{cours:9 - Client-Serveur Web}}.`,
memo:R`| Partie | Exemple | Envoyé au serveur ? |
|---|---|---|
| Protocole | https | (choix du port/TLS) |
| Domaine | api.parknet.fr | oui (en-tête Host) |
| Port | 8443 | oui (TCP) |
| Chemin | /v1/parkings/3/places | oui |
| Paramètres | ?libre=true&niveau=-1 | oui |
| Fragment | #carte | **non** |
- Caractères spéciaux encodés : espace → [[%20]], é → [[%C3%A9]].`},
{h:'REST : méthodes, CRUD et codes de statut',cov:'part',
simple:R`Une **API REST**, c’est **un guichet** où chaque **ressource** (une réservation, un capteur) a **son adresse** (URL), et où le **verbe** dit ce qu’on veut faire. C’est le **CRUD** d’une base de données :
- **GET** = **lire** (Read) — comme **regarder** la vitrine.
- **POST** = **créer** (Create) — **déposer** un nouveau dossier.
- **PUT** = **remplacer entièrement** (Update) — refaire **tout** le dossier.
- **PATCH** = **modifier une partie** — corriger **une** case.
- **DELETE** = **supprimer**.
Le serveur répond avec un **code de statut** à 3 chiffres : **2xx** = tout va bien, **3xx** = va voir ailleurs, **4xx** = **c’est TA faute** (client), **5xx** = **c’est MA faute** (serveur).`,
exam:R`- « **Compléter le tableau** méthode / URL / code de retour » pour chaque action.
- « **Indiquer le code** renvoyé si … » → bien distinguer **400 / 401 / 403 / 404 / 409**.
- « **Écrire la requête** (méthode, URL, en-têtes, body) » à partir de la doc de l’API.`,
memo:R`| CRUD | SQL | HTTP | Exemple | Succès |
|---|---|---|---|---|
| Create | INSERT | **POST** | POST /reservations | **201 Created** |
| Read | SELECT | **GET** | GET /reservations/845 | **200 OK** |
| Update (tout) | UPDATE | **PUT** | PUT /reservations/845 | 200 / 204 |
| Update (partiel) | UPDATE | **PATCH** | PATCH /reservations/845 | 200 / 204 |
| Delete | DELETE | **DELETE** | DELETE /reservations/845 | **204 No Content** / 200 |
| Code | Sens | Exemple |
|---|---|---|
| 200 OK | succès | lecture réussie |
| 201 Created | ressource **créée** | après un POST |
| 204 No Content | succès, rien à renvoyer | après un DELETE |
| 301 / 302 | redirection permanente / temporaire | http → https |
| 400 Bad Request | requête **mal formée** | JSON invalide, champ manquant |
| 401 Unauthorized | **pas authentifié** (qui es-tu ?) | clé API / token absent ou invalide |
| 403 Forbidden | authentifié mais **pas le droit** | modifier la réservation d’un autre |
| 404 Not Found | ressource **inexistante** | /reservations/99999 |
| 405 Method Not Allowed | verbe non accepté | DELETE sur /parkings |
| 409 Conflict | conflit avec l’état actuel | place déjà réservée |
| 429 Too Many Requests | trop de requêtes | limite de débit |
| 500 Internal Server Error | bug serveur | exception non gérée |
| 503 Service Unavailable | serveur indisponible | maintenance, surcharge |`,
pieges:R`!! **401 ≠ 403** : 401 = « je ne sais pas qui tu es » ; 403 = « je sais qui tu es, mais c’est non ».
!! **GET ne doit rien modifier** et n’a pas de body : les filtres vont dans les **paramètres** de l’URL.
!! POST qui crée → **201**, pas 200 (les deux sont acceptés à l’oral, 201 est attendu à l’écrit).`},
{h:'JSON',cov:'part',
simple:R`JSON, c’est **un formulaire rangé en étiquettes** : chaque information a une **clé** (entre guillemets) et une **valeur**. Les **accolades { }** = un **objet** (une fiche), les **crochets [ ]** = une **liste** (une pile de fiches).`,
memo:R`~~~json
{
  "parking": "Gare",
  "niveau": -1,
  "ouvert": true,
  "tarif": 2.5,
  "gerant": null,
  "places": [
    {"num": 12, "libre": true},
    {"num": 13, "libre": false}
  ]
}
~~~
| Type JSON | Exemple | Python |
|---|---|---|
| chaîne | "Gare" | str |
| nombre | -1, 2.5 | int / float |
| booléen | true / false | True / False |
| null | null | None |
| objet | {"a": 1} | dict |
| tableau | [1, 2] | list |
- Python : [[json.loads(texte)]] → dict ; [[json.dumps(dico)]] → texte. Accès : [[data["places"][0]["num"]]] → 12.`,
pieges:R`!! Les clés et les chaînes sont entre **guillemets doubles** ; pas de virgule après le dernier élément.
!! [[true]] en JSON, [[True]] en Python.`},
{h:'Clé API, token, session, timestamp',cov:'hors',
simple:R`{{hors}}
- **Clé API** = **le badge d’une application** (pas d’une personne) : une longue chaîne secrète envoyée dans un **en-tête** (ex : [[X-API-Key: 9f2c…]]) pour dire **quelle appli** appelle l’API (et compter/limiter ses appels).
- **Token** (jeton, ex : **JWT**) = **un bracelet de festival** : après t’être identifié une fois (login + mot de passe), on te donne un bracelet **valable un temps limité** ; tu le montres à chaque requête ([[Authorization: Bearer <token>]]) au lieu de redonner ton mot de passe.
- **Session** = **un vestiaire** : le serveur garde tes infos (panier, connexion) **chez lui**, et te donne un **ticket** (cookie [[PHPSESSID=…]]) que ton navigateur renvoie à chaque requête. C’est ce qui rend HTTP (sans état) capable de « se souvenir de toi ».
- **Timestamp Unix** = **le nombre de secondes écoulées depuis le 1ᵉʳ janvier 1970 à 00:00 UTC**. Ex : [[1796803200]] = 9 décembre 2026, 08:00 UTC (= 09:00 à Paris en hiver).
- **WebSocket** = **un appel téléphonique qui reste ouvert** : après une requête HTTP spéciale (« Upgrade », réponse **101 Switching Protocols**), client et serveur peuvent **s’envoyer des messages à tout moment, dans les deux sens** (temps réel). Avec HTTP classique, le client doit **redemander sans cesse** (polling).`,
exam:R`- « **Expliquer le rôle** de la clé API / du token / de la session ».
- « **Convertir le timestamp** » ou « **calculer** une heure de fin » → secondes !
- « **Justifier l’usage d’une WebSocket** » → mises à jour en temps réel poussées par le serveur, moins de requêtes inutiles.`,
memo:R`| Mécanisme | Identifie | Où ? | Stockage côté serveur |
|---|---|---|---|
| Clé API | une **application** | en-tête (X-API-Key) | liste des clés |
| Token (JWT) | un **utilisateur**, durée limitée | en-tête Authorization: Bearer | rien (signé) |
| Session | un **utilisateur** connecté | cookie de session | données de session |
- 1 min = 60 s ; 1 h = 3600 s ; 1 jour = 86 400 s.
- JavaScript [[Date.now()]] donne des **millisecondes** (÷ 1000 pour un timestamp Unix).
- URL WebSocket : [[ws://]] (clair) / [[wss://]] (TLS).`,
pieges:R`!! Une clé API dans le code d’une appli mobile ou d’une page web est **visible** par tout le monde.
!! Le contenu d’un JWT est seulement **encodé en Base64**, **pas chiffré** : ne jamais y mettre de secret.
!! Fuseau horaire : un timestamp est **toujours en UTC**.`}
],
docs:{
api:['Extrait de la documentation de l’API « ParkNet » v1',R`Base : [[https://api.parknet.fr/v1]] — format **JSON** — dates en **timestamp Unix (secondes, UTC)**.
**Authentification**
- Applications partenaires : en-tête [[X-API-Key: <clé>]].
- Utilisateurs : [[POST /login]] avec [[{"email": "...", "mdp": "..."}]] → réponse [[{"token": "<JWT>", "expires_in": 3600}]] ; ensuite en-tête [[Authorization: Bearer <JWT>]].
| Méthode | Ressource | Description |
|---|---|---|
| GET | /parkings | liste des parkings |
| GET | /parkings/{id}/places?libre=true | places (filtre facultatif) |
| POST | /reservations | créer une réservation (body : place, plaque, debut, duree en minutes) |
| GET | /reservations/{id} | lire une réservation |
| PATCH | /reservations/{id} | modifier la durée |
| DELETE | /reservations/{id} | annuler |
| WS | wss://api.parknet.fr/v1/live | événements temps réel des places |
**Codes renvoyés** : 200, 201, 204, 400 (JSON invalide ou champ manquant), 401 (authentification absente/invalide/expirée), 403 (réservation d’un autre utilisateur), 404, 409 (place déjà réservée sur ce créneau), 429 (plus de 60 requêtes/min), 500.
**Exemple de réponse** à [[GET /parkings/3/places]] :
~~~json
{"parking": 3, "nom": "Gare", "maj": 1796803200,
 "places": [
   {"num": 10, "niveau": -1, "libre": false, "borne": true},
   {"num": 11, "niveau": -1, "libre": true,  "borne": false},
   {"num": 12, "niveau": -1, "libre": true,  "borne": true},
   {"num": 20, "niveau": 0,  "libre": true,  "borne": false}
 ]}
~~~`]
},
ex:[
/* 🟢 8 */
[1,'Découper une URL','',R`Découper : [[https://api.parknet.fr:8443/v1/parkings/3/places?libre=true&niveau=-1#carte]]
(protocole, sous-domaine, domaine, TLD, port, chemin, paramètres, fragment)`,R`Repère les séparateurs : ://, :, /, ?, &, #.`,R`Après ? viennent les paramètres, séparés par &.`,R`| Partie | Valeur |
|---|---|
| Protocole | https |
| Sous-domaine | api |
| Domaine | parknet.fr (TLD : **.fr**) |
| Port | 8443 |
| Chemin | /v1/parkings/3/places |
| Paramètres | libre=true **et** niveau=-1 |
| Fragment | carte (non envoyé au serveur) |`,2],
[1,'Méthodes et CRUD','',R`Associer chaque méthode HTTP à l’opération CRUD et à l’ordre SQL équivalent : GET · POST · PUT · PATCH · DELETE.`,R`Créer, lire, modifier, supprimer.`,R`POST crée, GET lit.`,R`| HTTP | CRUD | SQL |
|---|---|---|
| POST | Create | INSERT |
| GET | Read | SELECT |
| PUT | Update (remplacement complet) | UPDATE |
| PATCH | Update (partiel) | UPDATE |
| DELETE | Delete | DELETE |`,1],
[1,'Familles de codes','',R`Que signifient les familles **2xx, 3xx, 4xx, 5xx** ? Donner le sens de **200, 201, 404, 500**.`,R`Qui a raison, qui a tort ?`,R`4 = faute du client, 5 = faute du serveur.`,R`- **2xx** succès · **3xx** redirection · **4xx** erreur **du client** · **5xx** erreur **du serveur**.
- **200** OK · **201** ressource créée · **404** ressource introuvable · **500** erreur interne du serveur.`,1],
[1,'HTTP ou HTTPS','',R`Donner le port par défaut de HTTP et de HTTPS. Que protège HTTPS et comment ?`,R`HTTPS = HTTP + ?`,R`TLS.`,R`HTTP : **TCP 80** ; HTTPS : **TCP 443**. HTTPS = **HTTP + TLS** : il garantit la **confidentialité** (chiffrement), l’**intégrité** (pas de modification en route) et l’**authentification du serveur** (certificat) {{cours:9 - Client-Serveur Web}}.`,1],
[1,'Types JSON','',R`Indiquer le type de chaque valeur :
~~~json
{"nom": "Gare", "niveau": -1, "ouvert": true, "tarif": 2.5, "gerant": null, "places": [11, 12]}
~~~`,R`Texte, nombre, booléen, vide, liste.`,R`Les guillemets indiquent une chaîne.`,R`nom → **chaîne** ; niveau → **nombre entier** ; ouvert → **booléen** ; tarif → **nombre décimal** ; gerant → **null** (vide) ; places → **tableau** (de nombres). L’ensemble est un **objet**.`,1],
[1,'Les parties d’une requête','',R`~~~http
POST /v1/login HTTP/1.1
Host: api.parknet.fr
Content-Type: application/json
Content-Length: 45

{"email": "lea@mail.fr", "mdp": "Tr0mpette!"}
~~~
Identifier : la ligne de requête, la méthode, le chemin, les en-têtes, le body.`,R`Ce qui est avant la ligne vide, ce qui est après.`,R`Le body vient après la ligne vide.`,R`- **Ligne de requête** : [[POST /v1/login HTTP/1.1]] → méthode **POST**, chemin **/v1/login**, version HTTP/1.1.
- **En-têtes** : Host, Content-Type, Content-Length.
- **Body** : [[{"email": …, "mdp": …}]] (après la **ligne vide**). Le mot de passe y est en clair → **HTTPS obligatoire**.`,1],
[1,'HTTP est « sans état »','',R`Que signifie « HTTP est un protocole **sans état** » ? Quelle conséquence pour un site avec un panier d’achat ?`,R`Le serveur se souvient-il de la requête précédente ?`,R`Il faut un mécanisme pour « se souvenir ».`,R`Le serveur **ne garde aucune information** d’une requête à l’autre : chaque requête est traitée **indépendamment** {{cours:9 - Client-Serveur Web}}. Pour un panier, il faut ajouter un mécanisme : **session** (cookie d’identifiant de session) ou **token** envoyé à chaque requête.`,1],
[1,'URL ou URI ?','',R`Vrai ou faux : « Toutes les URI sont des URL. » Donner un exemple d’URI qui n’est pas une URL.`,R`Relis la phrase en majuscules du cours.`,R`mailto:`,R`**Faux** : une **URL** est une URI particulière (elle localise la ressource), mais la réciproque est fausse. Ex : [[mailto:contact@exemple.fr]] identifie une ressource sans la **localiser** sur un serveur web {{cours:9 - Client-Serveur Web}}.`,1],
/* 🟠 16 */
[2,'Lister les places libres','@api',R`**Q1.** Écrire la requête HTTP complète (ligne de requête + en-têtes) qu’une application partenaire envoie pour obtenir **uniquement les places libres** du parking **3**. Sa clé API est [[9f2c41aa]].`,R`Lecture → quelle méthode ? Le filtre va où ?`,R`GET + paramètre ?libre=true + en-tête X-API-Key.`,R`~~~http
GET /v1/parkings/3/places?libre=true HTTP/1.1
Host: api.parknet.fr
X-API-Key: 9f2c41aa
Accept: application/json
~~~
- **GET** (lecture), **pas de body**.
- Le filtre est un **paramètre d’URL**.
- La clé dans l’**en-tête** prévu par la doc.`,3],
[2,'Créer une réservation','@api',R`**Q2.** L’utilisatrice (token [[eyJhb…]]) réserve la place **12** pour la plaque **AB-123-CD**, début le **9/12/2026 à 08:00 UTC** (timestamp **1796803200**), pour **2 heures**. Écrire la requête complète.`,R`Création → méthode ? Données → body JSON. Attention à l’unité de duree.`,R`duree en minutes : 120.`,R`~~~http
POST /v1/reservations HTTP/1.1
Host: api.parknet.fr
Authorization: Bearer eyJhb...
Content-Type: application/json

{"place": 12, "plaque": "AB-123-CD", "debut": 1796803200, "duree": 120}
~~~
- **POST** (création), body **JSON** + en-tête **Content-Type**.
- **duree = 120** (minutes, d’après la doc), pas 2.
- Réponse attendue : **201 Created** avec l’identifiant de la réservation.`,4],
[2,'Quel code de retour ?','@api',R`**Q3.** Donner le code renvoyé par l’API dans chaque cas :
a) POST /reservations réussi ; b) le body contient [[{"place": 12, "plaque": }]] ; c) aucun en-tête Authorization ; d) le token est valide mais la réservation 845 appartient à un autre utilisateur ; e) GET /reservations/99999 qui n’existe pas ; f) la place 12 est déjà réservée sur ce créneau ; g) DELETE réussi.`,R`Lis la liste des codes de la doc.`,R`401 = qui es-tu ? 403 = pas le droit.`,R`a) **201 Created** · b) **400 Bad Request** (JSON invalide) · c) **401 Unauthorized** · d) **403 Forbidden** · e) **404 Not Found** · f) **409 Conflict** · g) **204 No Content** (ou 200).`,4],
[2,'PATCH ou PUT ?','@api',R`**Q4.** L’utilisatrice veut prolonger la réservation **845** à **3 heures**. Écrire la requête. Pourquoi la doc a-t-elle choisi **PATCH** plutôt que PUT ?`,R`On ne change qu’un seul champ.`,R`PUT remplace toute la ressource.`,R`~~~http
PATCH /v1/reservations/845 HTTP/1.1
Host: api.parknet.fr
Authorization: Bearer eyJhb...
Content-Type: application/json

{"duree": 180}
~~~
**PATCH** = modification **partielle** : on n’envoie **que** le champ modifié. **PUT** = **remplacement complet** : il faudrait renvoyer **toute** la réservation (place, plaque, début, durée), sinon les champs absents seraient effacés.`,3],
[2,'Annuler une réservation','@api',R`**Q5.** Écrire la requête d’annulation de la réservation **845** et indiquer la réponse attendue. Pourquoi la réponse n’a-t-elle **pas de body** ?`,R`Quel verbe ? Quel code de succès sans contenu ?`,R`204 No Content.`,R`~~~http
DELETE /v1/reservations/845 HTTP/1.1
Host: api.parknet.fr
Authorization: Bearer eyJhb...
~~~
Réponse : **204 No Content** : la suppression a réussi et il n’y a **plus rien à renvoyer** (la ressource n’existe plus).`,2],
[2,'Exploiter une réponse JSON','@api',R`**Q6.** À partir de l’exemple de réponse : a) combien de places sont libres ? b) lesquelles sont libres **avec borne** de recharge ? c) écrire le chemin d’accès Python à la valeur [["libre"]] de la place 20 si la réponse est dans la variable [[data]].`,R`Parcours la liste places.`,R`places est une liste ; la place 20 est le 4ᵉ élément (indice 3).`,R`a) **3** places libres (11, 12, 20).
b) Libre **et** borne : **place 12** uniquement.
c) [[data["places"][3]["libre"]]] → True (indice **3** car on compte à partir de 0).`,2],
[2,'Convertir un timestamp','@api',R`**Q7.** Le champ [["maj": 1796803200]] indique la date de mise à jour. Sachant que [[1796083200]] = 1ᵉʳ décembre 2026 00:00:00 UTC, retrouver la date et l’heure UTC de [[maj]], puis l’heure de **Paris** (UTC+1 en hiver).`,R`Fais la différence en secondes et convertis en jours et heures.`,R`86 400 s par jour ; 3600 s par heure.`,R`Différence : 1 796 803 200 − 1 796 083 200 = **720 000 s**.
720 000 / 86 400 = **8 jours** (691 200 s) ; reste 28 800 s = **8 h**.
→ **9 décembre 2026, 08:00:00 UTC**, soit **09:00 à Paris**.`,3],
[2,'Heure de fin de réservation','',R`Une réservation a [["debut": 1796803200]] et [["duree": 150]] (minutes). Calculer le timestamp de fin, puis l’heure UTC de fin (début = 08:00 UTC).`,R`Convertis la durée en secondes.`,R`\(150 \times 60\).`,R`\(150 \,\text{min} \times 60\) = **9 000 s** → fin = 1 796 803 200 + 9 000 = **1 796 812 200**.
08:00 + 2 h 30 = **10:30 UTC**.`,2],
[2,'Clé API, token, session','',R`Expliquer en une ou deux phrases chacun : **clé API**, **token (JWT)**, **session**. Pour chacun, dire **qui** il identifie et **où** il voyage dans la requête.`,R`Badge d’appli, bracelet de festival, vestiaire.`,R`Clé API → en-tête X-API-Key ; token → Authorization: Bearer ; session → cookie.`,R`- **Clé API** : chaîne secrète qui identifie une **application** cliente (quotas, droits) ; envoyée dans un **en-tête** ([[X-API-Key]]).
- **Token (JWT)** : jeton **signé**, délivré après authentification d’un **utilisateur**, **durée limitée** ; envoyé dans [[Authorization: Bearer …]] ; le serveur n’a rien à stocker.
- **Session** : données de l’utilisateur **conservées côté serveur** ; le navigateur renvoie l’**identifiant de session** dans un **cookie** à chaque requête.`,3],
[2,'À quoi sert une session ?','',R`Un site PHP affiche « Bonjour Léa » sur toutes les pages après la connexion.
**Q.** Expliquer comment, alors que HTTP est sans état. Que se passe-t-il si l’on supprime le cookie [[PHPSESSID]] du navigateur ?`,R`Le serveur garde l’info, le navigateur garde le numéro.`,R`Session = vestiaire + ticket.`,R`À la connexion, le serveur crée une **session** (ex : [[$_SESSION["nom"] = "Léa"]]) stockée **sur le serveur**, et envoie au navigateur un **cookie** contenant **l’identifiant de session** (PHPSESSID). À chaque requête, le navigateur **renvoie ce cookie** : le serveur retrouve la session et affiche « Bonjour Léa ».
Sans le cookie, le serveur **ne reconnaît plus** l’utilisateur → il faut **se reconnecter**.`,3],
[2,'Le body : quand ?','',R`Pour chaque requête, dire si elle a normalement un **body** et où se trouvent les données : a) recherche [[GET /parkings?ville=Angers]] ; b) [[POST /login]] ; c) [[PATCH /reservations/845]] ; d) [[DELETE /reservations/845]].`,R`Seules les méthodes qui envoient des données à enregistrer ont un body.`,R`GET et DELETE : pas de body.`,R`a) **Pas de body** : le critère est un **paramètre d’URL** (?ville=Angers).
b) **Body** JSON (email, mot de passe) — jamais dans l’URL (elle apparaît dans les journaux).
c) **Body** JSON avec les champs modifiés.
d) **Pas de body** : l’identifiant est dans le **chemin**.`,2],
[2,'401 ou 403 ?','',R`Expliquer la différence entre **401 Unauthorized** et **403 Forbidden** avec un exemple sur l’API ParkNet. Que doit faire l’application quand elle reçoit un 401 après 1 h d’utilisation ?`,R`Qui es-tu ? vs Tu n’as pas le droit.`,R`expires_in = 3600 s.`,R`- **401** : l’API **ne sait pas qui tu es** (token absent, invalide ou **expiré**). Ex : requête sans en-tête Authorization.
- **403** : l’API sait qui tu es mais **refuse** (droits insuffisants). Ex : Léa veut supprimer la réservation de Tom.
Après **1 h** (expires_in = 3600 s) le token a **expiré** → l’appli doit **redemander un token** (POST /login, ou un refresh token) puis rejouer la requête.`,2],
[2,'Client Python avec requests','@api',R`**Q8.** Écrire un script Python (bibliothèque [[requests]]) qui récupère les places du parking 3 avec la clé API [[9f2c41aa]], vérifie le code HTTP et affiche le numéro de chaque place libre.`,R`requests.get(url, headers=…, params=…), puis .status_code et .json().`,R`Boucle sur data["places"].`,R`~~~python
import requests

URL = "https://api.parknet.fr/v1/parkings/3/places"
rep = requests.get(URL, headers={"X-API-Key": "9f2c41aa"}, timeout=5)

if rep.status_code == 200:
    data = rep.json()                      # texte JSON -> dict
    for place in data["places"]:
        if place["libre"]:
            print("Place libre :", place["num"])
elif rep.status_code == 401:
    print("Clé API refusée")
else:
    print("Erreur", rep.status_code)
~~~`,4],
[2,'Commande curl','@api',R`**Q9.** Écrire la commande [[curl]] qui crée la réservation de la question Q2 (méthode, en-têtes, body).`,R`-X pour la méthode, -H pour chaque en-tête, -d pour le body.`,R`Mets le JSON entre apostrophes.`,R`~~~bash
curl -X POST https://api.parknet.fr/v1/reservations \
  -H "Authorization: Bearer eyJhb..." \
  -H "Content-Type: application/json" \
  -d '{"place": 12, "plaque": "AB-123-CD", "debut": 1796803200, "duree": 120}'
~~~
Ajouter [[-i]] pour voir le code de statut (201) et les en-têtes de la réponse.`,3],
[2,'WebSocket ou requêtes répétées ?','@api',R`**Q10.** L’écran d’accueil du parking doit afficher l’état des places **en temps réel**. Comparer : a) faire [[GET /parkings/3/places]] toutes les 2 secondes ; b) se connecter à la **WebSocket** [[wss://api.parknet.fr/v1/live]]. Que répond le serveur à la demande d’ouverture d’une WebSocket ?`,R`Qui prend l’initiative de l’envoi dans chaque cas ?`,R`Upgrade → 101 Switching Protocols.`,R`a) **Polling** : 30 requêtes/min, la plupart **inutiles** (rien n’a changé) ; un changement peut mettre **jusqu’à 2 s** à apparaître ; un seul écran consomme déjà la moitié de la limite de **60 requêtes/min** de l’API.
b) **WebSocket** : **connexion persistante, bidirectionnelle (full-duplex)** ; le **serveur pousse** un message **seulement quand une place change** → temps réel, peu de trafic.
Ouverture : requête HTTP avec [[Upgrade: websocket]] → réponse **101 Switching Protocols**.`,3],
[2,'Page PHP affichée en texte','',R`Un étudiant installe Apache seul et dépose [[index.php]]. Le navigateur affiche le **code PHP en texte**. Expliquer, puis décrire le fonctionnement correct quand la page interroge une base de données.`,R`Qui exécute le PHP ?`,R`Cours « Client-Serveur Web », cas des pages PHP.`,R`Sans **module/service PHP**, Apache renvoie le fichier **tel quel** : le navigateur reçoit le code source au lieu du HTML.
Fonctionnement correct {{cours:9 - Client-Serveur Web}} : 1) requête HTTP → serveur web ; 2) l’**interpréteur PHP** exécute le script, qui **interroge le serveur SQL** ; 3) PHP **génère du HTML** ; 4) le serveur renvoie ce HTML ; 5) le navigateur l’affiche.`,2],
/* 🔴 16 */
[3,'Scénario complet avec conflit','@api',R`**Q11.** Léa (lea@mail.fr / mdp « Tr0mpette! ») veut réserver la place **11**, mais quelqu’un l’a réservée juste avant elle. Elle choisit alors la place **20**.
Écrire **toutes** les requêtes (méthode + chemin + en-têtes utiles + body) et **toutes** les réponses (code + body probable), dans l’ordre.`,R`Login d’abord, puis tentatives de réservation.`,R`Le premier POST /reservations renvoie 409.`,R`1. [[POST /v1/login]] — Content-Type: application/json — body [[{"email":"lea@mail.fr","mdp":"Tr0mpette!"}]] → **200 OK** [[{"token":"eyJ…","expires_in":3600}]]
2. [[POST /v1/reservations]] — Authorization: Bearer eyJ… — body [[{"place":11,"plaque":"AB-123-CD","debut":1796803200,"duree":120}]] → **409 Conflict** (place déjà réservée sur ce créneau)
3. (facultatif) [[GET /v1/parkings/3/places?libre=true]] → **200 OK** (liste à jour)
4. [[POST /v1/reservations]] — body avec [["place":20]] → **201 Created** [[{"id":846, "place":20, …}]] (+ en-tête Location: /v1/reservations/846)
> Points : login + token (1), en-tête Authorization (1), 409 (1), 201 (1), body corrects (1).`,5],
[3,'Clé API capturée en clair','',R`Capture Wireshark sur le Wi-Fi d’un parking :
~~~text
192.168.50.23:50311 → 51.15.20.4:80  HTTP  GET /v1/parkings/3/places HTTP/1.1
    Host: api.parknet.fr
    X-API-Key: 9f2c41aa7d0e4b55
~~~
**Q.** a) Quel est le problème ? b) Quelles conséquences ? c) Trois mesures correctives.`,R`Port 80 = HTTP, pas HTTPS.`,R`Une clé lue est une clé volée.`,R`a) La requête part en **HTTP (port 80)**, **non chiffrée** : la **clé API est lisible** par quiconque écoute le Wi-Fi.
b) Un attaquant peut **utiliser la clé** à la place de l’application (consommer le quota → 429 pour les vrais clients, accéder aux données, voire réserver si la clé le permet).
c) 1) **HTTPS obligatoire** (rediriger 80 → 443 avec **301**, HSTS) ; 2) **révoquer et régénérer** la clé compromise ; 3) **limiter les droits** de la clé (lecture seule, liste d’IP, quotas) et, pour les actions d’un utilisateur, utiliser un **token** individuel à durée limitée.`,4],
[3,'Lire un JWT','',R`Un token JWT est composé de 3 parties séparées par des points : [[en-tête.charge.signature]]. La charge décodée (Base64) donne :
~~~json
{"sub": "user-42", "email": "lea@mail.fr", "role": "client", "iat": 1796803200, "exp": 1796806800}
~~~
**Q.** a) Combien de temps le token est-il valable ? À quelle heure UTC expire-t-il ? b) Léa modifie [["role": "admin"]] dans sa copie du token. Que se passe-t-il et pourquoi ? c) Peut-on mettre le mot de passe dans la charge ?`,R`exp − iat ; rôle de la signature.`,R`La signature est calculée sur en-tête + charge avec une clé secrète du serveur.`,R`a) exp − iat = 1 796 806 800 − 1 796 803 200 = **3 600 s = 1 h** ; iat = 08:00 UTC → expiration à **09:00 UTC**.
b) La **signature** ne correspond plus (elle a été calculée par le serveur sur la charge d’origine avec **sa clé secrète**, que Léa ne connaît pas) → le serveur **rejette** le token : **401**.
c) **Non** : la charge est seulement **encodée** (Base64), **lisible par tous**, pas chiffrée.`,4],
[3,'Écrire la route Flask POST','@api',R`**Q12.** Compléter en Python (Flask) la route [[POST /v1/reservations]] : vérifier que le JSON contient [[place]], [[plaque]], [[debut]], [[duree]] (sinon **400**), que [[duree]] est entre 15 et 720 (sinon **400**), que la place est libre via la fonction fournie [[place_libre(place, debut, duree)]] (sinon **409**), puis enregistrer avec [[enregistrer(...)]] qui renvoie l’id. Renvoyer **201**.`,R`request.get_json(), tests successifs, jsonify(...), code.`,R`return jsonify({...}), 201`,R`~~~python
from flask import Flask, request, jsonify
app = Flask(__name__)

@app.route("/v1/reservations", methods=["POST"])
def creer_reservation():
    data = request.get_json(silent=True)
    champs = ["place", "plaque", "debut", "duree"]
    if data is None or not all(c in data for c in champs):
        return jsonify({"erreur": "champ manquant ou JSON invalide"}), 400
    if not (15 <= data["duree"] <= 720):
        return jsonify({"erreur": "duree hors limites"}), 400
    if not place_libre(data["place"], data["debut"], data["duree"]):
        return jsonify({"erreur": "place deja reservee"}), 409
    nouvel_id = enregistrer(data["place"], data["plaque"], data["debut"], data["duree"])
    return jsonify({"id": nouvel_id, "place": data["place"]}), 201
~~~
(La vérification du token, 401, se ferait avant, dans un décorateur.)`,5],
[3,'JSON reçu → SQL → réponse','',R`L’API reçoit [[POST /v1/mesures]] avec :
~~~json
{"capteur": 3, "valeur": 19.8, "ts": 1796803200}
~~~
Table : [[Mesure(idMesure PK AUTO_INCREMENT, valeur FLOAT, horodatage DATETIME, idCapteur FK)]].
**Q.** a) Écrire la requête SQL (MySQL convertit un timestamp avec [[FROM_UNIXTIME()]]). b) L’insertion réussit et donne idMesure = 57 : écrire la réponse HTTP complète. c) Le capteur 3 n’existe pas : quel code renvoyer ?`,R`Mappe chaque clé JSON vers une colonne.`,R`INSERT … VALUES (19.8, FROM_UNIXTIME(1796803200), 3).`,R`a)
~~~sql
INSERT INTO Mesure (valeur, horodatage, idCapteur)
VALUES (19.8, FROM_UNIXTIME(1796803200), 3);
~~~
b)
~~~http
HTTP/1.1 201 Created
Content-Type: application/json
Location: /v1/mesures/57

{"id": 57, "capteur": 3, "valeur": 19.8, "ts": 1796803200}
~~~
c) Erreur de **clé étrangère** : c’est la **requête du client** qui est incorrecte → **400 Bad Request** (ou 404/422 selon la doc), **pas 500** (le serveur doit intercepter l’erreur SQL).`,5],
[3,'Trouver les erreurs d’une requête','@api',R`Un développeur envoie, pour créer une réservation :
~~~http
GET /v1/reservation HTTP/1.1
Host: api.parknet.fr
Content-Type: text/plain

{place: 12, "plaque": "AB-123-CD", "debut": "09/12/2026 08:00", "duree": 2,}
~~~
Trouver **six** erreurs.`,R`Méthode, chemin, en-têtes, syntaxe JSON, format des valeurs.`,R`Compare avec la doc mot par mot.`,R`1. **GET** au lieu de **POST** (création).
2. Chemin **/reservation** au lieu de **/reservations** (→ 404).
3. **Content-Type** doit être **application/json**.
4. **Pas d’en-tête Authorization** (→ 401).
5. JSON invalide : clé [[place]] **sans guillemets** et **virgule finale** (→ 400).
6. [[debut]] doit être un **timestamp Unix** (1796803200), pas une date texte ; [[duree]] est en **minutes** (120, pas 2).`,4],
[3,'Limite de débit et 429','@api',R`L’appli d’un parking interroge [[GET /parkings/3/places]] toutes les **500 ms** pendant les heures d’ouverture.
**Q.** a) Combien de requêtes par minute ? Que va répondre l’API ? b) Que signifie l’en-tête de réponse [[Retry-After: 30]] ? c) Sur une journée de 14 h, combien de requêtes économise la WebSocket si l’état change en moyenne **200 fois** par jour ?`,R`60 s / 0,5 s.`,R`Doc : 429 au-delà de 60 requêtes/min.`,R`a) 60 / 0,5 = **120 requêtes/min** > 60 → l’API répond **429 Too Many Requests**.
b) L’application doit **attendre 30 s** avant de réessayer.
c) Polling : \(120 \times 60 \times 14\) = **100 800 requêtes/jour** ; WebSocket : **1 connexion + 200 messages** → plus de **100 000** échanges économisés.`,4],
[3,'Sécuriser un cookie de session','',R`Le serveur envoie : [[Set-Cookie: PHPSESSID=8a7f3c; Path=/]]
**Q.** a) Expliquer le **vol de session** (session hijacking). b) Rôle des attributs **Secure**, **HttpOnly**, **SameSite=Strict** ; réécrire l’en-tête sécurisé. c) Pourquoi régénérer l’identifiant de session après le login ?`,R`Celui qui a le ticket du vestiaire récupère le manteau.`,R`Secure = HTTPS seulement ; HttpOnly = pas de JavaScript ; SameSite = pas d’envoi depuis un autre site.`,R`a) Celui qui **vole l’identifiant de session** (écoute réseau en HTTP, script malveillant XSS) peut l’envoyer à son tour et **être connecté à la place** de la victime.
b) **Secure** : cookie envoyé **uniquement en HTTPS** ; **HttpOnly** : **inaccessible au JavaScript** (contre le vol par XSS) ; **SameSite=Strict** : pas envoyé lors de requêtes venant d’**autres sites** (contre CSRF).
[[Set-Cookie: PHPSESSID=8a7f3c; Path=/; Secure; HttpOnly; SameSite=Strict]]
c) Pour éviter la **fixation de session** : un identifiant connu **avant** la connexion ne doit pas rester valable **après**.`,4],
[3,'Millisecondes ou secondes ?','',R`Une appli web envoie [["debut": Date.now()]] = [[1796803200000]]. L’API attend des secondes.
**Q.** a) Quelle date l’API va-t-elle comprendre (ordre de grandeur) ? b) Corriger côté client (JavaScript). c) Calculer la durée en minutes entre [[1796803200]] et [[1796812200]].`,R`1000 fois trop grand.`,R`Math.floor(Date.now() / 1000).`,R`a) Un nombre **1000 fois trop grand** → une date vers **l’an 58 900** (\(\approx 1{,}8 \times 10^{12}\,\text{s}\), soit environ 57 000 ans après 1970) → réservation absurde (ou 400 si l’API vérifie).
b) [[const debut = Math.floor(Date.now() / 1000);]]
c) 1 796 812 200 − 1 796 803 200 = 9 000 s = **150 min** (2 h 30).`,3],
[3,'Concevoir une API REST','',R`On doit exposer une base de **capteurs** et de leurs **mesures** (voir thème SQL).
**Q.** Proposer les routes (méthode + URL) pour : lister les capteurs ; lire un capteur ; ajouter un capteur ; modifier son adresse Modbus ; supprimer un capteur ; lister les mesures d’un capteur entre deux dates ; ajouter une mesure. Donner le code de succès de chacune.`,R`Ressources au pluriel, identifiants dans le chemin, filtres en paramètres.`,R`/capteurs/{id}/mesures?debut=…&fin=…`,R`| Action | Requête | Succès |
|---|---|---|
| Lister les capteurs | GET /capteurs | 200 |
| Lire un capteur | GET /capteurs/{id} | 200 |
| Ajouter | POST /capteurs | 201 |
| Modifier l’adresse | PATCH /capteurs/{id} body {"adresseModbus": 14} | 200 / 204 |
| Supprimer | DELETE /capteurs/{id} | 204 |
| Mesures entre deux dates | GET /capteurs/{id}/mesures?debut=1796083200&fin=1796803200 | 200 |
| Ajouter une mesure | POST /capteurs/{id}/mesures | 201 |
Règles : **noms au pluriel**, **pas de verbe** dans l’URL (c’est la méthode qui dit l’action), filtres en **paramètres**.`,4],
[3,'Redirection 301 et HSTS','',R`~~~text
1  Client → Serveur  GET http://parknet.fr/            (port 80)
2  Serveur → Client  HTTP/1.1 301 Moved Permanently   Location: https://parknet.fr/
3  Client → Serveur  (TLS) GET https://parknet.fr/     (port 443)
4  Serveur → Client  200 OK   Strict-Transport-Security: max-age=31536000
~~~
**Q.** a) Expliquer les trames 1 à 3. b) Différence entre 301 et 302 ? c) Rôle de l’en-tête de la trame 4 et durée en jours ? d) Quel risque l’échange 1-2 présente-t-il encore à la toute première visite ?`,R`301 = définitif ; HSTS = toujours HTTPS.`,R`31 536 000 / 86 400.`,R`a) Le client demande la page en **HTTP** ; le serveur répond **301** avec l’adresse **HTTPS** (Location) ; le navigateur **recommence en HTTPS**.
b) **301** : redirection **permanente** (le navigateur/moteur mémorise) ; **302** : **temporaire** {{cours:9 - Client-Serveur Web}}.
c) **HSTS** : le navigateur utilisera **directement HTTPS** pour ce site pendant **365 jours** (31 536 000 / 86 400), sans passer par HTTP.
d) La **première** requête HTTP n’est pas protégée : un attaquant sur le réseau peut l’intercepter (attaque « SSL stripping ») → liste de **préchargement HSTS**.`,4],
[3,'Client WebSocket JavaScript','@api',R`**Q13.** La WebSocket envoie des messages JSON du type [[{"place": 12, "libre": false, "ts": 1796803260}]]. Écrire le code JavaScript du tableau d’affichage qui : ouvre la connexion, met à jour le texte de l’élément HTML d’id [["p12"]] (ou [["p" + numéro]]) avec « LIBRE » ou « OCCUPÉE », et se reconnecte 5 s après une fermeture.`,R`new WebSocket(url) ; onmessage ; JSON.parse ; onclose.`,R`document.getElementById("p" + m.place).textContent = …`,R`~~~js
function connecter() {
  const ws = new WebSocket("wss://api.parknet.fr/v1/live");
  ws.onmessage = function (evt) {
    const m = JSON.parse(evt.data);                 // texte -> objet
    const el = document.getElementById("p" + m.place);
    if (el) {
      el.textContent = m.libre ? "LIBRE" : "OCCUPÉE";
    }
  };
  ws.onclose = function () {
    setTimeout(connecter, 5000);                    // reconnexion dans 5 s
  };
}
connecter();
~~~`,4],
[3,'Traiter un JSON en Python','@api',R`**Q14.** La réponse de [[GET /parkings/3/places]] est dans la chaîne [[texte]]. Écrire une fonction Python [[stats(texte)]] qui renvoie un dictionnaire : nombre de places, nombre de places libres, **taux d’occupation en %** (arrondi à 1 décimale), liste des numéros de places libres avec borne. Donner le résultat avec l’exemple de la doc.`,R`json.loads, boucle, compteurs.`,R`Occupation = occupées / total × 100.`,R`~~~python
import json

def stats(texte):
    data = json.loads(texte)
    places = data["places"]
    total = len(places)
    libres = [p for p in places if p["libre"]]
    avec_borne = [p["num"] for p in libres if p["borne"]]
    taux = round((total - len(libres)) / total * 100, 1)
    return {"total": total, "libres": len(libres),
            "occupation": taux, "libres_borne": avec_borne}
~~~
Exemple : total **4**, libres **3**, occupation **25.0 %**, libres avec borne **[12]**.`,4],
[3,'Clé API dans une appli mobile','',R`L’appli mobile ParkNet contient en dur la clé API partenaire [[9f2c41aa7d0e4b55]] et l’utilise pour toutes les requêtes, y compris les réservations.
**Q.** a) Pourquoi est-ce une mauvaise idée ? b) Proposer une architecture d’authentification correcte. c) Comment limiter les dégâts d’une clé volée ?`,R`Une appli mobile se décompile.`,R`Utilisateurs → login → token individuel.`,R`a) Une appli mobile **se décompile** : la clé est **extractible**, et elle est **partagée** par tous les utilisateurs → impossible de savoir qui fait quoi, ni de bloquer un seul utilisateur.
b) Chaque **utilisateur s’authentifie** ([[POST /login]]) et reçoit un **token** individuel à **durée limitée** (+ refresh token) ; les droits (lire/réserver/annuler **ses** réservations) sont vérifiés **côté serveur** (403 sinon).
c) Clés **à droits minimaux** (lecture seule), **quotas** (429), **rotation** régulière, **révocation** immédiate, surveillance des usages anormaux.`,4],
[3,'Construire et encoder une URL','',R`On veut rechercher les parkings de la ville « **Saint-Étienne** », avec une borne, triés par tarif croissant, page 2. Paramètres de l’API : [[ville]], [[borne]] (true/false), [[tri]] (tarif / -tarif), [[page]].
**Q.** a) Écrire l’URL complète (encodée). b) En Python, comment éviter d’encoder à la main ?`,R`Le É s’encode en UTF-8 sur 2 octets.`,R`É = %C3%89.`,R`a) [[https://api.parknet.fr/v1/parkings?ville=Saint-%C3%89tienne&borne=true&tri=tarif&page=2]]
- [[É]] → UTF-8 [[C3 89]] → **%C3%89** ; le tiret ne s’encode pas ; paramètres séparés par **&**.
b) Passer un dictionnaire à requests, qui encode lui-même :
~~~python
requests.get("https://api.parknet.fr/v1/parkings",
             params={"ville": "Saint-Étienne", "borne": "true", "tri": "tarif", "page": 2})
~~~`,3],
[3,'500, 502, 503 ou 504 ?','',R`Associer chaque situation au bon code : a) l’API Python lève une exception [[KeyError]] non gérée ; b) le reverse proxy Nginx n’arrive pas à joindre l’API (service arrêté) ; c) maintenance programmée annoncée ; d) l’API met plus de 60 s à répondre au proxy. Préciser pour chacun si le client doit réessayer.`,R`5xx = côté serveur ; 502/504 = problème entre proxy et application.`,R`500 bug, 502 mauvaise passerelle, 503 indisponible, 504 délai dépassé.`,R`a) **500 Internal Server Error** (bug) → réessayer ne sert à rien, il faut corriger le code (et renvoyer 400 si c’est une donnée client manquante).
b) **502 Bad Gateway** (le proxy reçoit une réponse invalide / pas de réponse de l’application).
c) **503 Service Unavailable** (+ [[Retry-After]]) → réessayer **plus tard**.
d) **504 Gateway Timeout** → réessayer plus tard ; côté serveur, optimiser (ex : requête SQL lente, index).`,3],
[3,'HTTP/1.1, HTTP/2, HTTP/3','',R`Ton cours indique : « 2022 HTTP 3 (RFC 9114) supporte le protocole QUIC ».
**Q.** a) Sur quel protocole de transport repose QUIC ? Conséquence pour une règle de pare-feu qui n’autorise que TCP 443 ? b) Pourquoi QUIC accélère-t-il l’établissement de connexion par rapport à TCP + TLS 1.3 ? c) Le navigateur échoue en HTTP/3 : que se passe-t-il ?`,R`QUIC = « Quick UDP Internet Connections ».`,R`TCP + TLS = 2 allers-retours ; QUIC fusionne transport et TLS 1.3.`,R`a) QUIC fonctionne sur **UDP** (port **443**). Avec seulement TCP 443 autorisé, HTTP/3 est **bloqué** (il faut aussi **UDP 443**).
b) QUIC **intègre TLS 1.3** au transport : la connexion **et** la négociation de clés se font en **1 aller-retour** (0-RTT en reprise), contre handshake TCP **puis** TLS (2 RTT) ; pas de blocage de toute la connexion si un paquet est perdu.
c) Il **se replie** sur **HTTP/2 ou HTTP/1.1 sur TCP 443** : le site fonctionne quand même.`,3]
]});
