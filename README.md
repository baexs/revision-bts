# Révision E4 — BTS CIEL option A

Application de révision : cours en mots simples avec schémas, 530 exercices corrigés (12 thèmes),
6 sujets blancs (entraînement libre ou **mode examen** noté sur 20), quiz éclair, flashcards à
répétition espacée, Pomodoro, XP / niveaux / série de jours / badges, notes par thème, raccourcis clavier,
et un **Labo d’entraînement** : simulateur réseau façon Packet Tracer (CLI Cisco, 20 labs auto-corrigés),
code Python / SQL / C / C++ exécuté dans l’appli (37 exercices auto-corrigés), terminal Linux et
iptables simulés, outils (IP/VLSM, trames, Modbus, UML) — voir la section 6.

Elle existe en **deux versions qui partagent exactement le même code** :

| Version | Pour qui | Mises à jour |
|---|---|---|
| **Application Windows** (`.exe`) | ton PC | automatiques, depuis les GitHub Releases |
| **Application web / PWA** | téléphone, tablette, n’importe quel navigateur | automatiques, via GitHub Pages |

Les deux fonctionnent **100 % hors connexion**.

---

## 1. Installer l’application Windows (utilisateur)

1. Va sur <https://github.com/baexs/revision-bts/releases> et télécharge le dernier
   `Revision-E4-Setup-x.y.z.exe`.
2. Double-clique dessus. Windows peut afficher « Windows a protégé votre ordinateur »
   (l’application n’est pas signée par un certificat payant) : clique **Informations
   complémentaires** → **Exécuter quand même**.
3. Choisis le dossier d’installation → **Installer**. Un raccourci **Révision E4** est créé
   sur le Bureau et dans le menu Démarrer.

Ensuite, tu n’as plus rien à faire : à chaque lancement, l’application regarde s’il existe une
nouvelle version, la télécharge en arrière-plan et affiche **« Mise à jour vX.Y.Z prête »** avec
deux boutons :

- **Redémarrer maintenant** : elle s’installe en quelques secondes et l’appli se relance ;
- **Plus tard** : elle s’installera toute seule quand tu fermeras l’application.

Après une mise à jour, un écran **« Quoi de neuf »** résume les nouveautés.
Dans **Plus → Paramètres** : numéro de version, bouton **Rechercher des mises à jour**,
historique des versions.

**Ta progression est conservée** lors des mises à jour (et même si tu désinstalles puis
réinstalles). Pour la copier sur un autre appareil : **Plus → Sauvegarde → Exporter**, puis
**Importer** de l’autre côté.

Pour désinstaller : *Paramètres Windows → Applications → Révision E4 → Désinstaller*.

---

## 2. Préparer ton PC (développeur, une seule fois)

1. Installe **Node.js** (version LTS) : <https://nodejs.org>.
2. Installe **Git** : <https://git-scm.com>.
3. Dans un terminal PowerShell, va dans le dossier du projet et installe les outils :

```powershell
cd C:\Users\genua\Desktop\revision
```

```powershell
npm install
```

### Lancer l’appli sans l’installer (pour tester une modif)

```powershell
npm start
```

### Fabriquer le `.exe` sur ton PC

```powershell
npm run build:win
```

L’installateur apparaît dans `dist-desktop\Revision-E4-Setup-x.y.z.exe`
(compter 1 à 3 minutes). Ce `.exe` local ne publie rien sur Internet.

---

## 3. Mettre le projet sur GitHub (une seule fois)

1. Sur <https://github.com>, crée le dépôt **`revision-bts`** sur le compte **baexs**,
   en **Public** (obligatoire : les mises à jour automatiques lisent les Releases sans mot de passe).
   Ne coche rien d’autre (pas de README).
2. Dans PowerShell :

```powershell
cd C:\Users\genua\Desktop\revision
git init
git add .
git commit -m "Révision E4 v1.0.0"
git branch -M main
git remote add origin https://github.com/baexs/revision-bts.git
git push -u origin main
```

Le fichier `.gitignore` empêche d’envoyer le dossier `cours/` (tes PDF), `node_modules/` et
les `.exe` compilés.

3. Publie la première version (voir la partie 4, en sautant l’étape de changement de version :
   tape simplement les deux commandes ci-dessous).

```powershell
git tag v1.0.0
```

```powershell
git push origin v1.0.0
```

---

## 4. Publier une nouvelle version (à chaque fois)

Tout est automatique à partir du moment où tu envoies un **tag** de version. Exemple pour passer en 1.0.1 :

**Étape 1 — Écris les nouveautés** dans `changelog.json`, en ajoutant un bloc **en haut** de la liste :

```json
[
  {
    "version": "1.0.1",
    "date": "2026-12-05",
    "notes": [
      "Correction de l’exercice SQL n°12.",
      "Nouveau sujet blanc."
    ]
  },
  { "version": "1.0.0", "...": "l’ancien bloc reste en dessous" }
]
```

Ces lignes s’affichent dans l’écran « Quoi de neuf ».

**Étape 2 — Enregistre tes modifications (commit)** :

```powershell
git add -A
git commit -m "Nouveautés de la 1.0.1"
```

**Étape 3 — Change le numéro de version** (une seule commande) :

```powershell
npm version 1.0.1
```

Cette commande change la version dans `package.json`, la recopie automatiquement dans
`version.js` et `sw.js` (version web), fait le commit **et** crée le tag `v1.0.1`.
Tu peux aussi écrire `npm version patch` (1.0.0 → 1.0.1), `npm version minor` (→ 1.1.0)
ou `npm version major` (→ 2.0.0).

**Étape 4 — Envoie sur GitHub** :

```powershell
git push --follow-tags
```

**Et c’est tout.** GitHub Actions (onglet **Actions** du dépôt) :

1. vérifie que le tag correspond à la version de `package.json` ;
2. compile le `.exe` sur un Windows de GitHub (≈ 5 minutes) ;
3. crée la Release `v1.0.1` avec `Revision-E4-Setup-1.0.1.exe`, son `.blockmap` et `latest.yml`.

Tu n’as **aucun secret ni mot de passe** à créer : le workflow utilise le `GITHUB_TOKEN` fourni
automatiquement par GitHub Actions. Les applications déjà installées verront la mise à jour à
leur prochain lancement.

> **Le numéro de version n’existe qu’à un seul endroit : `package.json`.** Ne modifie pas
> `version.js` ni la ligne `VERSION` de `sw.js` à la main, ils sont générés.

### Si le workflow échoue

- *« Le tag … ne correspond pas à la version … »* : tu as créé le tag à la main sans changer
  `package.json`. Utilise `npm version` comme à l’étape 3.
- *Erreur 403 / « Resource not accessible by integration »* : dans le dépôt, **Settings →
  Actions → General → Workflow permissions** → coche **Read and write permissions** → Save,
  puis relance le workflow (bouton **Re-run jobs**).

---

## 5. Version web / PWA (téléphone, tablette)

La même application peut être servie par **GitHub Pages**, depuis le même dépôt :

1. Dans le dépôt : **Settings → Pages** → *Source* : **Deploy from a branch** →
   *Branch* : `main` et `/ (root)` → **Save**.
2. Après 1 à 2 minutes, l’adresse s’affiche : `https://baexs.github.io/revision-bts/`.

Installation :

- **Android (Chrome)** : bouton **Installer l’appli** dans la page (ou menu ⋮ → *Installer l’application*).
- **iPhone / iPad (Safari)** : bouton **Partager** → **Sur l’écran d’accueil**.
- **PC (Chrome ou Edge)** : bouton **Installer l’appli** ou icône à droite de la barre d’adresse.

Ouvre l’appli **une fois avec Internet** : tout est mis en cache, ensuite elle marche sans connexion.
Chaque `git push` met le site à jour ; grâce à `npm version`, la version du service worker
change aussi. Les mises à jour sont **atomiques** : chaque version a son propre cache,
entièrement téléchargé (sans passer par le cache HTTP) avant de prendre la main ; la page
se recharge alors toute seule, après avoir enregistré la progression. L’appli vérifie aussi
les mises à jour quand on revient sur l’onglet et toutes les 30 minutes. `npm version` ajoute
`?v=<version>` aux scripts de `index.html` ; `npm test` vérifie que tout est cohérent.
L’appli Windows, elle, vide ses caches (service workers, Cache Storage, cache HTTP) au premier
démarrage d’une nouvelle version, sans toucher à la progression.

Si tu ajoutes un fichier dans `data/`, ajoute-le dans `index.html`, dans la liste `ASSETS` de `sw.js`
**et** vérifie qu’il est bien couvert par `data/**` dans `package.json` (c’est le cas par défaut).

Tester la version web en local :

```powershell
python -m http.server 8765
```

puis ouvre <http://localhost:8765/>.

## 6. Le Labo d’entraînement

Onglet **Labo** : on pratique comme en TP, et chaque réussite est **vérifiée automatiquement**
(pas de case « j’ai réussi » à cocher). Tout fonctionne hors connexion.

| Outil | Ce qu’il fait réellement |
|---|---|
| **Simulateur réseau** | topologie à glisser-déposer (PC, portable Wi-Fi, serveur, switch, routeur, pare-feu, point d’accès, Internet), câblage port par port, zoom et déplacement (souris ou doigts), sauvegarde / ouverture / export JSON |
| **CLI façon Cisco IOS** | modes `>` `#` `(config)#` `(config-if)#` `(config-vlan)#`…, abréviations (`conf t`, `sh ip int br`), `?`, Tab, historique, `% Invalid input detected` avec le `^`. Commandes : hostname, interface (et `interface range`), ip address, shutdown, vlan / name, switchport mode access/trunk, access vlan, trunk allowed vlan, sous-interfaces + `encapsulation dot1Q`, ip route, NAT (statique, PAT `overload`, pool), ACL standard / étendues / nommées, ip access-group, DHCP (pool, excluded-address), ip helper-address, enable secret, username, line vty + login local + transport input ssh, crypto key, copy run start, reload, show running-config / ip interface brief / vlan brief / ip route / mac address-table / access-lists / interfaces trunk / ip nat translations / arp / cdp neighbors… |
| **Moteur de simulation** | trames Ethernet, ARP, table MAC, VLAN et 802.1Q, routage (connecté, statique, défaut), NAT/PAT, ACL, DHCP + relais, DNS, TCP simplifié (SYN/SYN-ACK/RST), pare-feu à états. Un ping réussit ou échoue **selon la configuration**, et l’appli dit **pourquoi** (« VLAN 10 non autorisé sur le trunk », « aucune route vers… », « refusé par l’ACL 110 »…) |
| **PC du simulateur** | configuration IP (statique / DHCP), invite de commandes : `ipconfig`, `ping`, `tracert`, `arp -a`, `nslookup`, `curl`, `ssh`, `telnet` (session distante sur le routeur avec authentification réelle) |
| **Mode simulation** | les trames voyagent sur les câbles étape par étape, avec le détail de chaque champ (MAC, VLAN, IP, TTL, ports, DHCP…) |
| **20 labs guidés** | du premier switch aux sujets blancs (Médiathèques, Laiterie, Aquarium), vérifiés par de vrais tests dans le simulateur |
| **Code Lab** | éditeur CodeMirror ; **Python** (Pyodide), **SQL** (SQLite, bases des sujets), **C et C++** (vrai compilateur **Clang 22**). Console avec `input()` / `cin`, erreurs du compilateur cliquables, arrêt, temps limite |
| **37 exercices de code** | tests cachés, indice ciblé par test raté, solution débloquée après un essai |
| **Terminal Linux simulé** | fichiers, droits, utilisateurs, `ip`, `ping`, services, journaux, tubes, et **iptables** (INPUT / OUTPUT / FORWARD, politiques, états) + 10 exercices |
| **Outils** | calculateur IP / VLSM pas à pas, décodeur de trames (Ethernet, 802.1Q, ARP, IP, TCP, UDP, ICMP, Modbus RTU/TCP + CRC), constructeur Modbus, conversions + interrupteurs DIP, éditeur UML vérifié, générateur infini d’exercices |
| **« Ouvrir dans le labo »** | sur les exercices de l’appli qui contiennent du SQL, du Python, du C/C++ ou des règles iptables |

### Poids et chargement

Rien n’est chargé au démarrage : le Labo et ses moteurs sont téléchargés **à la première
utilisation**, puis gardés en cache pour le hors-ligne (bouton « Télécharger les moteurs » sur
l’accueil du Labo pour tout préparer d’avance). Dans l’application Windows, tout est déjà inclus.

| Moteur | Licence | Taille (compressée) |
|---|---|---|
| CodeMirror 6 (`lab/cm.js`) | MIT | 0,6 Mo |
| Pyodide 314.0.8 (`vendor/pyodide/`) | MPL-2.0 (CPython : PSF) | 13 Mo (≈ 6 Mo) |
| sql.js 1.17 (`vendor/sqljs/`) | MIT | 0,7 Mo |
| Clang/LLD 22 YoWASP (`vendor/clang/`) | ISC + Apache-2.0 avec exception LLVM | 92 Mo (≈ 27 Mo) |
| browser_wasi_shim 0.4.2 (`vendor/wasi/`) | MIT / Apache-2.0 | 0,04 Mo |

### Sécurité (garanties et limites)

- Le code de l’élève tourne **dans le bac à sable du navigateur** (WebAssembly, Web Workers) :
  pas d’accès aux fichiers de l’ordinateur, pas de réseau depuis Python ou C/C++, pas de privilèges.
  Ce n’est **pas** une machine virtuelle : c’est l’isolation standard d’une page web.
- Chaque programme a un **temps limite** (Python 8 s, C/C++ 5 s), une **sortie plafonnée** (200 Ko),
  une mémoire plafonnée pour le C/C++ (64 Mo) et peut être **arrêté** à tout moment.
- Dans l’appli Windows, la CSP n’ajoute que `'wasm-unsafe-eval'` (compilation WebAssembly, pas `eval`)
  et le protocole `app://` n’accepte que les fichiers de `lab/` et `vendor/` (aucune remontée `..`).
- La saisie clavier interactive (`input()`, `cin`) utilise `SharedArrayBuffer`, qui exige une page
  « isolée » (en-têtes COOP/COEP ajoutés par l’appli Windows et par le service worker). Lors de la
  toute première visite du site web, avant que le service worker soit actif, on passe par la zone
  « Entrée standard » (les lignes sont envoyées au programme à l’avance).

### Limites connues

- **C++** : vrai Clang (C++17, STL complète) mais **sans exceptions** (`throw`/`try` refusés), sans
  threads ni sockets ; les fichiers sont dans un disque virtuel. Premier usage : téléchargement de
  ≈ 27 Mo, compilation ≈ 1,5 à 3 s.
- **Réseau** : simulation pédagogique, pas un vrai IOS. Pas de STP, OSPF/RIP, IPv6, VTP,
  port-security ni QoS ; le Wi-Fi est simplifié (SSID + clé) ; le pare-feu se règle par un tableau.
- **Terminal Linux** : simulé (pas un vrai shell), seulement les commandes listées par `help`.
- La version « un seul fichier » (`revision-un-fichier.html`) ne contient pas le Labo.

### Pour le développeur

```powershell
npm install
```

```powershell
npm run build:lab
```

`build:lab` régénère `lab/cm.js` (éditeur) et `vendor/` (moteurs, avec élagage des en-têtes Clang
inutiles) à partir de `node_modules`. Ces fichiers sont versionnés : le site GitHub Pages et
l’appli Windows les servent tels quels.

```powershell
npm test
```

`npm test` lance les tests Node : moteur réseau et CLI, les 20 labs (échec au départ → réussite
une fois corrigés → toujours réussis après sauvegarde/rechargement), les 37 exercices de code
exécutés dans les **vrais** moteurs (Pyodide, Clang + WASI, SQLite), le terminal, les outils, le
générateur et l’UML (≈ 2 minutes à cause des compilations C++).

| Fichier | Rôle |
|---|---|
| `lab/core.js`, `lab/lab.css` | accueil du Labo, chargement à la demande, console, stockage (`btsE4lab.v1`) |
| `lab/net/` | `engine.js` (simulation), `cli.js` (IOS), `pc.js` (invite des PC), `labs.js` (labs), `ui.js` (interface) |
| `lab/code.js`, `lab/runners.js`, `lab/*-worker.js` | Code Lab, exécution Python / C / C++ / SQL |
| `lab/codeex.js`, `lab/sqldb.js` | exercices de code et bases d’exemple |
| `lab/term.js`, `lab/tools.js`, `lab/gen.js`, `lab/uml.js` | terminal, outils, générateur, UML |
| `scripts/build-lab.js`, `scripts/lab/` | construction de l’éditeur et des moteurs |
| `tests/` | tests automatiques (`npm test`) |


---

## Contenu du dossier

| Fichier / dossier | Rôle |
|---|---|
| `index.html`, `app.css`, `app.js` | l’application (commune au web et à Windows) |
| `data/*.js` | cours, exercices, sujets blancs, quiz, schémas |
| `changelog.json` | notes de version (« Quoi de neuf ») |
| `version.js` | numéro de version, **généré** depuis `package.json` |
| `sw.js`, `manifest.webmanifest`, `icons/` | partie PWA (hors-ligne, installation) |
| `desktop/` | partie Windows : `main.js` (fenêtre, mises à jour), `preload.js`, `splash.html` |
| `build/icon.ico` | icône de l’`.exe` et de l’installateur |
| `scripts/sync-version.js` | recopie la version de `package.json` dans `version.js` et `sw.js` |
| `.github/workflows/release.yml` | compile et publie le `.exe` quand on pousse un tag `v…` |
| `package.json` | **la** version, et les réglages de l’installateur |
| `revision-un-fichier.html` | toute l’application en un seul fichier HTML, à copier où tu veux (régénéré par `npm version`, ou à la main avec `npm run build:single`) |
| `scripts/build-single.js` | fabrique `revision-un-fichier.html` |

## Bon à savoir

- **Nom du fichier sans accent** : l’installateur s’appelle `Revision-E4-Setup-…exe` (sans « é »)
  parce que GitHub renomme les fichiers accentués des Releases, ce qui casserait les mises à jour.
  L’application, les raccourcis et la fenêtre s’appellent bien **Révision E4**.
- **Sécurité** : la page tourne isolée (`contextIsolation` activé, `nodeIntegration` désactivé,
  `sandbox`), sans aucun accès aux fichiers du PC. Elle ne peut appeler que 4 fonctions :
  infos de version, rechercher / installer une mise à jour, suivre leur état.
- **Données** : la progression est dans `%APPDATA%\Révision E4` (clé `btsE4rev.v1`, même
  format que la version web). Elle n’est pas effacée à la désinstallation.

## Raccourcis clavier (PC)

Appuie sur **?** dans l’application : `/` recherche, `H` accueil, `T` thèmes, `F` flashcards,
`Q` quiz, `E` erreurs, `P` Pomodoro, `I` / `C` indice / correction, `R` / `Z` réussi / raté,
`1-4` réponses du quiz et notes des flashcards.
