/* =====================================================================
   Labs d'administration Linux, auto-corrigés.
   Chaque lab : machine de départ (setup), consignes, critères vérifiés
   sur une COPIE de la machine (on peut y redémarrer, lancer un script,
   simuler un client du réseau sans rien casser), indices, solution.
   « sol » est exécutable : commandes (avec les réponses aux invites sur
   les lignes suivantes) et éditions de fichiers { cmd: 'sudo nano F', text }.
   Les tests automatiques vérifient : échec au départ, réussite après sol.
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('../term.js'));
  else root.LinuxLabs = f(root.TermCore);
})(typeof window !== 'undefined' ? window : globalThis, function (TC) {
  'use strict';
  const ok = (b, why) => ({ ok: !!b, why: b ? '' : why });

  /* ---------------- aides de mise en place ---------------- */
  function base() { const t = new TC.TermSim(); t.sys; return t; }
  function root(t, lines) { const prev = t.user; t.user = 'root'; try { for (const l of [].concat(lines)) { const r = t.sh(l); if (r.code && !/^-/.test(l)) throw new Error('setup : « ' + l + ' » → ' + r.err + r.out); } } finally { t.user = prev; } }
  function install(t, pkgs) { const prev = t.user; t.user = 'root'; t.c_apt(['install', '-y'].concat(pkgs)); t.user = prev; }
  function user(t, name, pw, groups) { root(t, 'useradd -m -s /bin/bash' + (groups ? ' -G ' + groups : '') + ' ' + name); if (pw) t.setPassword(name, pw); }
  function zoneFile(serial, extra) {
    return '$TTL 604800\n@\tIN\tSOA\tns1.ciel.lan. admin.ciel.lan. (\n\t\t' + serial + '\t; numéro de série (AAAAMMJJnn)\n\t\t604800\t\t; refresh\n\t\t86400\t\t; retry\n\t\t2419200\t\t; expire\n\t\t604800 )\t; TTL négatif\n;\n@\tIN\tNS\tns1.ciel.lan.\n@\tIN\tMX\t10 mail.ciel.lan.\nns1\tIN\tA\t192.168.1.20\nsrv\tIN\tA\t192.168.1.20\nmail\tIN\tA\t192.168.1.25\nwww\tIN\tCNAME\tsrv\n' + (extra || '');
  }
  const RESA = '\n# Réservations (hors plage dynamique)\nhost imprimante {\n  hardware ethernet 00:1b:a9:3c:52:10;\n  fixed-address 192.168.1.50;\n}\nhost camera-hall {\n  hardware ethernet 00:0f:7c:11:22:33;\n  fixed-address 192.168.1.51;\n}\n';
  const ZONE_DECL = 'zone "ciel.lan" {\n\ttype master;\n\tfile "/etc/bind/db.ciel.lan";\n};\n';
  const DHCP_OK ='option domain-name "ciel.lan";\noption domain-name-servers 192.168.1.20;\n\ndefault-lease-time 28800;\nmax-lease-time 86400;\nddns-update-style none;\nauthoritative;\n\nsubnet 192.168.1.0 netmask 255.255.255.0 {\n  range 192.168.1.100 192.168.1.199;\n  option routers 192.168.1.1;\n}\n';

  /* ---------------- aides de vérification (sur une copie) ---------------- */
  function H(t) {
    const h = {
      t,
      run: (cmd, u) => t.sh(cmd, { user: u || 'root' }),
      poste: (args) => t.exec('poste ' + args),
      http(url, o) { o = o || {}; const a = (o.k ? ['-k'] : []).concat(o.host ? ['-H', 'Host: ' + o.host] : []).concat([url]); return o.from != null ? t.curlRun(a, t.posteCtx(o.from.split(' ').filter(Boolean)).o) : t.curlRun(a, null); },
      dns: (name, type, src) => t.dnsQuery(t.myIp(), name, type || 'A', src || '192.168.1.10'),
      allow: (proto, src, port) => t.allowIn({ proto, src, dport: port, icmp: proto === 'icmp' ? 'echo-request' : undefined }).accept,
      reboot() { t.reboot(); return h; },
      as(u, cmd) { return t.sh(cmd, { user: u }); },
      login(u) { t.pushSession(u, true, 'su'); return h; },
      node: (p) => t.node(p),
      active: (u) => !!(t.svc[u] && t.svc[u].active),
      enabled: (u) => !!(t.svc[u] && t.svc[u].enabled),
    };
    return h;
  }

  const LABS = [
    /* ======================= comptes et droits ======================= */
    {
      id: 'comptes', lvl: 1, cat: 'Comptes et droits', title: 'Créer les comptes de l’équipe',
      goal: 'useradd, groupadd, passwd, usermod -L',
      brief: `L’équipe technique arrive sur le serveur **srv-ciel**.
1. Crée le groupe **techniciens**.
2. Crée les comptes **alice** et **bob** : dossier personnel (\`-m\`), shell **/bin/bash**, membres de **techniciens**.
3. Donne un mot de passe à **alice** (au moins 6 caractères).
4. Le stagiaire est parti : **verrouille** le compte **stagiaire** sans le supprimer.

Vérifie avec \`id alice\`, \`getent group techniciens\` et \`sudo passwd -S stagiaire\`.`,
      setup(t) { user(t, 'stagiaire', 'Stage2026'); },
      checks: [
        ['Le groupe techniciens existe', (h) => ok(h.t.groups.techniciens, 'groupadd techniciens')],
        ['alice et bob existent avec /home/… et /bin/bash', (h) => ok(['alice', 'bob'].every((u) => h.t.users[u] && h.t.users[u].shell === '/bin/bash' && h.node('/home/' + u)), 'useradd -m -s /bin/bash …')],
        ['alice et bob sont membres de techniciens', (h) => ok(['alice', 'bob'].every((u) => h.t.userGroups(u).indexOf('techniciens') >= 0), 'option -G techniciens (ou usermod -aG)')],
        ['alice a un mot de passe', (h) => ok(h.t.sys.shadow.alice && h.t.sys.shadow.alice.h && !h.t.sys.shadow.alice.locked, 'sudo passwd alice')],
        ['Le compte stagiaire est verrouillé (mais existe encore)', (h) => ok(h.t.users.stagiaire && h.t.sys.shadow.stagiaire.locked, 'sudo usermod -L stagiaire (ou passwd -l)')],
      ],
      hints: ['sudo groupadd techniciens', 'sudo useradd -m -s /bin/bash -G techniciens alice', 'sudo passwd alice (tape deux fois le mot de passe : rien ne s’affiche, c’est normal)', 'Verrouiller = sudo usermod -L stagiaire'],
      sol: ['sudo groupadd techniciens', 'sudo useradd -m -s /bin/bash -G techniciens alice', 'sudo useradd -m -s /bin/bash -G techniciens bob', 'sudo passwd alice', 'Ciel2026!', 'Ciel2026!', 'sudo usermod -L stagiaire'],
      explain: '/etc/passwd décrit les comptes, /etc/group les groupes, /etc/shadow les mots de passe chiffrés (« ! » devant l’empreinte = compte verrouillé). Verrouiller plutôt que supprimer garde les fichiers et l’historique.',
    },
    {
      id: 'partage', lvl: 2, cat: 'Comptes et droits', title: 'Dossier partagé : setgid et sticky bit',
      goal: 'chown, chmod 3770, héritage du groupe',
      brief: `Les membres du groupe **techniciens** (alice, bob) doivent travailler ensemble dans **/srv/partage** :
- le dossier appartient à **root:techniciens** ;
- les membres du groupe peuvent tout faire, les **autres rien** ;
- tout fichier créé dedans appartient **automatiquement au groupe techniciens** (bit **setgid**) ;
- personne ne peut **supprimer le fichier d’un autre** (bit **sticky**).

Teste en te connectant : \`sudo su - alice\`, crée un fichier, \`exit\`, puis \`ls -l /srv/partage\`.`,
      setup(t) { root(t, 'groupadd techniciens'); user(t, 'alice', 'Alice2026', 'techniciens'); user(t, 'bob', 'Bob2026!', 'techniciens'); root(t, ['mkdir /srv/partage', 'chmod 755 /srv/partage']); },
      checks: [
        ['/srv/partage appartient au groupe techniciens', (h) => ok(h.node('/srv/partage').group === 'techniciens', 'chown root:techniciens /srv/partage')],
        ['Droits rwx pour le groupe, rien pour les autres', (h) => { const m = h.node('/srv/partage').mode; return ok((m & 0o070) === 0o070 && (m & 0o007) === 0, 'droits actuels : ' + (m & 0o777).toString(8) + ' (attendu : 770 + bits spéciaux)'); }],
        ['Un fichier créé par alice appartient au groupe techniciens', (h) => { const r = h.as('alice', 'touch /srv/partage/note-alice.txt'); const n = h.node('/srv/partage/note-alice.txt'); return ok(n && n.group === 'techniciens', r.err ? 'alice ne peut pas écrire : ' + r.err.trim() : 'le fichier appartient au groupe « ' + (n && n.group) + ' » : bit setgid absent (chmod g+s)'); }],
        ['bob ne peut pas supprimer le fichier d’alice', (h) => { h.as('alice', 'touch /srv/partage/a.txt'); const r = h.as('bob', 'rm -f /srv/partage/a.txt'); return ok(h.node('/srv/partage/a.txt'), 'bob a pu supprimer le fichier : sticky bit absent (chmod +t)'); }],
        ['etudiant (hors groupe) ne voit pas le contenu', (h) => ok(h.as('etudiant', 'ls /srv/partage').code !== 0, 'les « autres » ont encore des droits')],
      ],
      hints: ['sudo chown root:techniciens /srv/partage', 'En octal : 2 = setgid, 1 = sticky → 3 devant 770.', 'sudo chmod 3770 /srv/partage   (ou chmod 770 puis chmod g+s,+t)'],
      sol: ['sudo chown root:techniciens /srv/partage', 'sudo chmod 3770 /srv/partage'],
      explain: 'Le bit setgid sur un dossier fait hériter le groupe du dossier (au lieu du groupe principal de l’auteur). Le sticky bit (comme sur /tmp) réserve la suppression au propriétaire du fichier. ls -l affiche drwxrws--T.',
    },
    {
      id: 'umask', lvl: 2, cat: 'Comptes et droits', title: 'Fichiers privés par défaut (umask)',
      goal: 'umask 027, ~/.profile, chmod -R o-rwx',
      brief: `alice manipule des rapports confidentiels.
1. Ses **nouveaux** fichiers doivent être créés en **640** et ses dossiers en **750** : règle son **umask** dans **/home/alice/.profile** (lu à chaque connexion).
2. Ses rapports existants dans **/home/alice/rapports** sont lisibles par tout le monde : **retire tous les droits des « autres »**, récursivement.

Teste : \`sudo su - alice\`, \`umask\`, \`touch essai && ls -l essai\`.`,
      setup(t) { user(t, 'alice', 'Alice2026'); root(t, ['mkdir -p /home/alice/rapports/2026', 'echo "budget" > /home/alice/rapports/budget.txt', 'echo "salaires" > /home/alice/rapports/2026/salaires.txt', 'chmod 755 /home/alice/rapports /home/alice/rapports/2026', 'chmod 644 /home/alice/rapports/budget.txt /home/alice/rapports/2026/salaires.txt', 'chown -R alice:alice /home/alice/rapports']); },
      checks: [
        ['À la connexion, un fichier d’alice est créé en 640', (h) => { h.login('alice'); h.t.sh('touch /home/alice/test.txt', { user: 'alice' }); const n = h.node('/home/alice/test.txt'); return ok(n && (n.mode & 0o777) === 0o640, 'fichier créé en ' + (n ? (n.mode & 0o777).toString(8) : '?') + ' : umask 027 attendu dans ~/.profile'); }],
        ['… et un dossier en 750', (h) => { h.login('alice'); h.t.sh('mkdir /home/alice/dtest', { user: 'alice' }); const n = h.node('/home/alice/dtest'); return ok(n && (n.mode & 0o777) === 0o750, 'dossier créé en ' + (n ? (n.mode & 0o777).toString(8) : '?')); }],
        ['Plus aucun droit pour les autres dans ~/rapports', (h) => { let bad = null; h.t.walk(h.node('/home/alice/rapports'), (x) => { if (x.mode & 0o007) bad = bad || x; }); return ok(!bad, 'un élément a encore des droits pour « autres » (chmod -R o-rwx)'); }],
        ['.profile appartient toujours à alice', (h) => ok(h.node('/home/alice/.profile').owner === 'alice', 'le fichier .profile doit rester à alice')],
      ],
      hints: ['umask retire des droits : 666 − 027 → 640 pour un fichier, 777 − 027 → 750 pour un dossier.', 'echo "umask 027" | sudo tee -a /home/alice/.profile', 'sudo chmod -R o-rwx /home/alice/rapports'],
      sol: ['echo "umask 027" | sudo tee -a /home/alice/.profile', 'sudo chmod -R o-rwx /home/alice/rapports'],
      explain: 'umask s’applique aux fichiers créés ensuite ; il ne change pas les fichiers existants. Il est propre à chaque session : on le règle dans ~/.profile (ou /etc/profile pour tout le monde).',
    },
    {
      id: 'sudoers', lvl: 2, cat: 'Comptes et droits', title: 'Délégation sudo minimale',
      goal: 'visudo -f /etc/sudoers.d/…, NOPASSWD, moindre privilège',
      brief: `Le compte **technicien** n’est PAS administrateur (il n’est pas dans le groupe sudo) mais doit pouvoir, via sudo et **sans mot de passe** :
- **redémarrer Apache** : \`systemctl restart apache2\` (et rien d’autre avec systemctl) ;
- **lire les journaux** : \`journalctl\`.

Crée la règle dans **/etc/sudoers.d/technicien** avec **visudo** (droits **0440**). Vérifie : \`sudo -l -U technicien\` n’existe pas ici → \`sudo su - technicien\` puis \`sudo -l\`.`,
      setup(t) { user(t, 'technicien', 'Tech2026!'); },
      checks: [
        ['technicien peut redémarrer apache2', (h) => ok(h.t.sudoAllowed('technicien', 'root', ['systemctl', 'restart', 'apache2']).ok, 'règle absente ou incorrecte')],
        ['technicien peut lancer journalctl', (h) => ok(h.t.sudoAllowed('technicien', 'root', ['journalctl', '-u', 'ssh']).ok, '/usr/bin/journalctl manquant')],
        ['technicien ne peut PAS arrêter apache2 ni créer un compte', (h) => ok(!h.t.sudoAllowed('technicien', 'root', ['systemctl', 'stop', 'apache2']).ok && !h.t.sudoAllowed('technicien', 'root', ['useradd', 'pirate']).ok, 'la règle est trop large (ALL ?)')],
        ['technicien n’obtient pas de shell root', (h) => ok(!h.t.sudoAllowed('technicien', 'root', ['bash']).ok && !h.t.sudoAllowed('technicien', 'root', ['su']).ok, 'un shell root est possible')],
        ['Pas de mot de passe demandé (NOPASSWD)', (h) => ok(h.t.sudoAllowed('technicien', 'root', ['systemctl', 'restart', 'apache2']).nopw, 'ajoute NOPASSWD:')],
        ['Fichier 0440 root:root, technicien hors du groupe sudo', (h) => { const n = h.node('/etc/sudoers.d/technicien'); return ok(n && (n.mode & 0o777) === 0o440 && n.owner === 'root' && h.t.userGroups('technicien').indexOf('sudo') < 0, 'droits ' + (n ? (n.mode & 0o777).toString(8) : 'fichier absent') + ' / groupe sudo à éviter'); }],
      ],
      hints: ['sudo visudo -f /etc/sudoers.d/technicien (vérifie la syntaxe à l’enregistrement et règle 0440)', 'Format : UTILISATEUR HÔTE=(EN_TANT_QUE) NOPASSWD: /chemin/complet args, /autre/commande', 'Chemins complets : which systemctl → /usr/bin/systemctl'],
      sol: [{ cmd: 'sudo visudo -f /etc/sudoers.d/technicien', text: '# Délégation : redémarrer Apache et lire les journaux\ntechnicien ALL=(root) NOPASSWD: /usr/bin/systemctl restart apache2, /usr/bin/journalctl\n' }],
      explain: 'Principe du moindre privilège : on autorise des commandes précises (avec leurs arguments) plutôt que ALL. visudo vérifie la syntaxe avant d’enregistrer : une erreur dans sudoers peut bloquer sudo pour tout le monde.',
    },
    /* ======================= services, journaux, scripts ======================= */
    {
      id: 'service-panne', lvl: 1, cat: 'Services et journaux', title: 'Service en panne : lire le journal',
      goal: 'systemctl status, journalctl -xeu, correction, enable',
      brief: `Le broker MQTT **mosquitto** des capteurs ne démarre plus depuis une modification de **/etc/mosquitto/conf.d/lan.conf**.
1. Lis l’erreur : \`systemctl status mosquitto\`, \`sudo journalctl -xeu mosquitto\`.
2. Corrige le fichier : le broker doit **écouter sur le port 1883 pour tout le réseau** et accepter les clients anonymes.
3. Démarre-le et fais-le **démarrer au boot**. Vérifie avec \`sudo ss -tlnp\`.`,
      setup(t) { root(t, ['mkdir -p /etc/mosquitto/conf.d']); t.put('/etc/mosquitto/conf.d/lan.conf', '# Accès des capteurs du réseau local\nlistner 1883\nallow_anonymous true\n'); t.svc.mosquitto = { active: false, enabled: false }; const p = t.user; t.user = 'root'; t.unitStart('mosquitto'); t.user = p; },
      checks: [
        ['La configuration de mosquitto est valide', (h) => ok(!TC.UNITS.mosquitto.check(h.t).errors.length, 'erreur : ' + (TC.UNITS.mosquitto.check(h.t).errors[0] || ''))],
        ['mosquitto est démarré', (h) => ok(h.active('mosquitto'), 'systemctl start mosquitto')],
        ['mosquitto démarre au boot', (h) => ok(h.enabled('mosquitto'), 'systemctl enable mosquitto')],
        ['Le port 1883 est ouvert à tout le réseau (pas seulement localhost)', (h) => ok(h.t.unitPorts('mosquitto').some((p) => p.port === 1883 && p.addr === '0.0.0.0'), 'en écoute seulement en local : il faut une ligne « listener 1883 »')],
      ],
      hints: ['L’erreur dans le journal : « Unknown configuration variable "listner" ».', 'sudo nano /etc/mosquitto/conf.d/lan.conf → listener 1883', 'sudo systemctl enable --now mosquitto'],
      sol: [{ cmd: 'sudo nano /etc/mosquitto/conf.d/lan.conf', text: '# Accès des capteurs du réseau local\nlistener 1883\nallow_anonymous true\n' }, 'sudo systemctl enable --now mosquitto'],
      explain: 'Méthode de dépannage : systemctl status donne l’état et les dernières lignes ; journalctl -xeu SERVICE donne le détail. La ligne en « Error » indique souvent le fichier et le numéro de ligne.',
    },
    {
      id: 'journaux', lvl: 2, cat: 'Services et journaux', title: 'Enquête dans /var/log/auth.log',
      goal: 'grep -oE, sort, uniq -c, sort -nr, head',
      brief: `Le serveur subit des tentatives de connexion SSH. À partir de **/var/log/auth.log** :
1. Écris dans **~/top-ip.txt** l’**adresse IP** qui a fait le **plus** d’échecs « Failed password » (juste l’adresse).
2. Écris dans **~/echecs-root.txt** le **nombre** d’échecs visant le compte **root**.

Indice de méthode : \`grep\`, puis extraire, compter (\`sort | uniq -c\`), classer (\`sort -nr\`).`,
      setup(t) {
        const ips = ['203.0.113.45', '198.51.100.7', '203.0.113.45', '45.33.12.9', '203.0.113.45', '198.51.100.7', '185.220.101.3', '203.0.113.45', '45.33.12.9', '185.220.101.3', '185.220.101.3', '203.0.113.45', '185.220.101.3', '185.220.101.3', '185.220.101.3'];
        const users = ['root', 'admin', 'root', 'root', 'pi', 'root', 'root', 'oracle', 'root', 'test', 'root', 'root', 'ubuntu', 'root', 'admin'];
        const lines = ips.map((ip, i) => 'Dec  6 0' + (i % 10) + ':1' + (i % 6) + ':3' + (i % 10) + ' srv-ciel sshd[' + (3000 + i) + ']: Failed password for ' + (users[i] === 'root' ? '' : 'invalid user ') + users[i] + ' from ' + ip + ' port ' + (40000 + i * 7) + ' ssh2');
        lines.splice(4, 0, 'Dec  6 03:12:01 srv-ciel sshd[2999]: Accepted publickey for etudiant from 192.168.1.50 port 51220 ssh2');
        t.put('/var/log/auth.log', lines.join('\n') + '\n', 0o640, 'root', 'adm');
      },
      checks: [
        ['~/top-ip.txt contient la bonne adresse', (h) => { const n = h.node('/home/etudiant/top-ip.txt'); return ok(n && n.c.trim() === '185.220.101.3', n ? 'contenu : « ' + n.c.trim() + ' »' : 'fichier absent'); }],
        ['~/echecs-root.txt contient le bon nombre', (h) => { const n = h.node('/home/etudiant/echecs-root.txt'); const real = h.node('/var/log/auth.log').c.split('\n').filter((l) => /Failed password for root /.test(l)).length; return ok(n && n.c.trim() === String(real), n ? 'contenu : « ' + n.c.trim() + ' »' : 'fichier absent'); }],
      ],
      hints: ['Tu es dans le groupe adm : tu peux lire le journal sans sudo.', 'grep "Failed password" /var/log/auth.log | grep -oE "[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+" | sort | uniq -c | sort -nr | head -n 1', 'Pour root : grep -c "Failed password for root" /var/log/auth.log'],
      sol: ['grep "Failed password" /var/log/auth.log | grep -oE "[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+" | sort | uniq -c | sort -nr | head -n 1 | awk \'{print $2}\' > ~/top-ip.txt', 'grep -c "Failed password for root" /var/log/auth.log > ~/echecs-root.txt'],
      explain: 'La chaîne « grep | sort | uniq -c | sort -nr | head » est le réflexe d’analyse de journaux. « Failed password for invalid user » signale un compte qui n’existe pas : souvent un robot.',
    },
    {
      id: 'script', lvl: 2, cat: 'Scripts et tâches planifiées', title: 'Script Bash de sauvegarde',
      goal: 'shebang, test de l’uid, $(date), tar, journal, exit',
      brief: `Écris le script **/usr/local/bin/sauvegarde.sh** (propriétaire root, droits **755**) qui :
1. refuse de s’exécuter si l’utilisateur n’est **pas root** : message sur la **sortie d’erreur** et **code de retour 1** ;
2. crée **/srv/sauvegardes** s’il n’existe pas ;
3. archive **/etc** dans **/srv/sauvegardes/etc-AAAAMMJJ.tar.gz** (date du jour : \`date +%Y%m%d\`) ;
4. ajoute une ligne contenant le nom de l’archive dans **/var/log/sauvegarde.log**.

Teste-le : \`sauvegarde.sh\` (doit refuser), puis \`sudo sauvegarde.sh\`.`,
      setup() {},
      checks: [
        ['Le script existe, appartient à root, droits 755', (h) => { const n = h.node('/usr/local/bin/sauvegarde.sh'); return ok(n && n.owner === 'root' && (n.mode & 0o777) === 0o755, n ? 'droits ' + (n.mode & 0o777).toString(8) + ', propriétaire ' + n.owner : 'fichier absent'); }],
        ['Il commence par un shebang Bash', (h) => ok(/^#!\s*\/(usr\/)?bin\/(env )?bash/.test((h.node('/usr/local/bin/sauvegarde.sh') || {}).c || ''), 'première ligne : #!/bin/bash')],
        ['Lancé par etudiant : refus, code 1, rien de créé', (h) => { const r = h.as('etudiant', '/usr/local/bin/sauvegarde.sh'); const d = h.node('/srv/sauvegardes'); return ok(r.code === 1 && r.err.trim() && !(d && Object.keys(d.ch).length), 'code ' + r.code + (r.err.trim() ? '' : ', aucun message d’erreur (>&2)') + (d && Object.keys(d.ch).length ? ', une archive a été créée' : '')); }],
        ['Lancé par root : l’archive du jour est créée', (h) => { const r = h.as('root', '/usr/local/bin/sauvegarde.sh'); const f = '/srv/sauvegardes/etc-' + TC.fmt.ymd(h.t.now()) + '.tar.gz'; const n = h.node(f); return ok(r.code === 0 && n && /etc\//.test(h.t.c_tar(['tzf', f]).out || ''), r.code ? 'code ' + r.code + ' : ' + (r.err || r.out).trim().slice(0, 120) : 'archive ' + f + ' absente ou vide'); }],
        ['Une ligne est ajoutée à /var/log/sauvegarde.log', (h) => { h.as('root', '/usr/local/bin/sauvegarde.sh'); const n = h.node('/var/log/sauvegarde.log'); return ok(n && n.c.includes('etc-' + TC.fmt.ymd(h.t.now())), 'aucune ligne avec le nom de l’archive'); }],
      ],
      hints: ['L’uid de root est 0 : if [ "$(id -u)" -ne 0 ]; then … fi', 'Message d’erreur : echo "…" >&2 puis exit 1', 'ARCHIVE="/srv/sauvegardes/etc-$(date +%Y%m%d).tar.gz" puis tar czf "$ARCHIVE" /etc', 'Crée le fichier avec sudo nano /usr/local/bin/sauvegarde.sh puis sudo chmod 755 …'],
      sol: [{ cmd: 'sudo nano /usr/local/bin/sauvegarde.sh', text: '#!/bin/bash\n# Sauvegarde quotidienne de /etc\n\nif [ "$(id -u)" -ne 0 ]; then\n  echo "Erreur : ce script doit être lancé par root" >&2\n  exit 1\nfi\n\nDEST=/srv/sauvegardes\nmkdir -p "$DEST"\nARCHIVE="$DEST/etc-$(date +%Y%m%d).tar.gz"\n\ntar czf "$ARCHIVE" /etc 2>/dev/null\necho "$(date \'+%F %T\') sauvegarde $ARCHIVE" >> /var/log/sauvegarde.log\n' }, 'sudo chmod 755 /usr/local/bin/sauvegarde.sh'],
      explain: 'Un bon script d’administration vérifie ses prérequis, écrit ses erreurs sur la sortie d’erreur (>&2) et renvoie un code de retour (0 = succès) : cron et les autres scripts s’en servent.',
    },
    {
      id: 'cron', lvl: 2, cat: 'Scripts et tâches planifiées', title: 'Planifier avec cron',
      goal: 'crontab -e ou /etc/cron.d, champs de date, find -mtime -delete',
      brief: `Le script **/usr/local/bin/sauvegarde.sh** fonctionne (lancé en root). Planifie, **en root** :
1. la sauvegarde **du lundi au vendredi à 2 h 30** ;
2. la purge des archives de **plus de 7 jours** chaque **dimanche à 3 h 00** :
   \`find /srv/sauvegardes -name "*.tar.gz" -mtime +7 -delete\`

Outils du labo : \`quand "30 2 * * 1-5"\` explique une planification ; \`avance 7j\` fait passer le temps (les tâches s’exécutent vraiment).`,
      setup(t) {
        t.put('/usr/local/bin/sauvegarde.sh', '#!/bin/bash\nif [ "$(id -u)" -ne 0 ]; then echo "root requis" >&2; exit 1; fi\nmkdir -p /srv/sauvegardes\ntar czf /srv/sauvegardes/etc-$(date +%Y%m%d).tar.gz /etc 2>/dev/null\n', 0o755);
        root(t, ['mkdir -p /srv/sauvegardes', 'tar czf /srv/sauvegardes/etc-20261120.tar.gz /etc/hostname']);
        t.node('/srv/sauvegardes/etc-20261120.tar.gz').mt = t.now() - 17 * 86400;
      },
      checks: [
        ['La sauvegarde tourne en root à 2 h 30, du lundi au vendredi', (h) => { const j = h.t.cronJobs().filter((x) => /sauvegarde\.sh/.test(x.cmd)); if (!j.length) return ok(false, 'aucune tâche ne lance sauvegarde.sh'); if (j.some((x) => x.user !== 'root')) return ok(false, 'la tâche n’est pas exécutée par root'); const days = []; for (let k = 0; k < 7 * 24 * 60; k++) { const ts = h.t.now() + k * 60; if (j.some((x) => !x.reboot && TC.cronMatch(x, ts))) days.push(TC.strftime('%u %R', ts)); } return ok(days.length === 5 && days.every((d) => /^[1-5] 02:30$/.test(d)), 'exécutions sur 7 jours : ' + (days.join(', ') || 'aucune')); }],
        ['La purge tourne le dimanche à 3 h', (h) => { const j = h.t.cronJobs().filter((x) => /find\s+\/srv\/sauvegardes/.test(x.cmd) && /-mtime\s+\+7/.test(x.cmd) && /-delete/.test(x.cmd)); if (!j.length) return ok(false, 'tâche de purge absente'); const runs = []; for (let k = 0; k < 7 * 24 * 60; k++) { const ts = h.t.now() + k * 60; if (j.some((x) => TC.cronMatch(x, ts))) runs.push(TC.strftime('%u %R', ts)); } return ok(runs.length === 1 && runs[0] === '7 03:00' && j[0].user === 'root', 'exécutions : ' + (runs.join(', ') || 'aucune')); }],
        ['Après 7 jours : nouvelles archives, ancienne archive purgée', (h) => { h.t.advance(7 * 86400); const d = h.node('/srv/sauvegardes'); const names = d ? Object.keys(d.ch) : []; return ok(names.length >= 5 && names.indexOf('etc-20261120.tar.gz') < 0, 'contenu après 7 jours : ' + (names.join(', ') || 'vide')); }],
      ],
      hints: ['Ordre des champs : minute heure jour-du-mois mois jour-de-la-semaine (1 = lundi, 0 ou 7 = dimanche).', 'sudo crontab -e (crontab de root) : 30 2 * * 1-5 /usr/local/bin/sauvegarde.sh', 'Ou un fichier système avec un champ utilisateur : /etc/cron.d/sauvegarde → 30 2 * * 1-5 root /usr/local/bin/sauvegarde.sh', 'Chemins complets : cron a un PATH réduit (/usr/bin:/bin).'],
      sol: [{ cmd: 'sudo crontab -e', text: '# m h  dom mon dow   commande\n30 2 * * 1-5 /usr/local/bin/sauvegarde.sh\n0 3 * * 0 find /srv/sauvegardes -name "*.tar.gz" -mtime +7 -delete\n' }],
      explain: 'Une crontab utilisateur (crontab -e) n’a pas de champ utilisateur ; /etc/crontab et /etc/cron.d en ont un. Tester avec « quand » évite les classiques erreurs de champs (jour du mois ↔ jour de la semaine).',
    },
    {
      id: 'reboot', lvl: 1, cat: 'Services et journaux', title: 'Survivre au redémarrage',
      goal: 'systemctl enable, iptables-persistent / netfilter-persistent save',
      brief: `Tout fonctionne… jusqu’au prochain redémarrage : **apache2** et **mosquitto** tournent mais ne sont pas lancés au démarrage, et la règle iptables qui ouvre **MQTT (1883/tcp) au LAN** a été tapée à la main.
1. Fais démarrer **apache2** et **mosquitto** automatiquement.
2. Rends les règles **iptables persistantes** (paquet **iptables-persistent**, puis \`netfilter-persistent save\` après chaque modification).

Vérifie en vrai : \`sudo reboot\`, puis \`systemctl is-active apache2 mosquitto\` et \`sudo iptables -S\`.`,
      setup(t) {
        t.put('/etc/mosquitto/conf.d/lan.conf', 'listener 1883\nallow_anonymous true\n');
        const p = t.user; t.user = 'root';
        t.svc.apache2.enabled = false; t.unitStart('apache2'); t.svc.mosquitto = { active: false, enabled: false }; t.unitStart('mosquitto');
        t.c_iptables(['-A', 'INPUT', '-p', 'tcp', '-s', '192.168.1.0/24', '--dport', '1883', '-j', 'ACCEPT']);
        t.user = p;
      },
      checks: [
        ['Après redémarrage, apache2 est actif', (h) => ok(h.reboot().active('apache2'), 'apache2 n’est pas « enabled »')],
        ['Après redémarrage, mosquitto est actif', (h) => ok(h.reboot().active('mosquitto'), 'mosquitto n’est pas « enabled »')],
        ['Après redémarrage, la règle MQTT est toujours là', (h) => { h.reboot(); return ok(h.t.ipt.filter.INPUT.rules.some((r) => r.dport === 1883 && r.target === 'ACCEPT'), 'les règles iptables ont disparu : elles ne sont pas enregistrées dans /etc/iptables/rules.v4'); }],
      ],
      hints: ['sudo systemctl enable apache2 mosquitto', 'sudo apt install iptables-persistent : il enregistre les règles actuelles pendant l’installation.', 'Après toute modification : sudo netfilter-persistent save'],
      sol: ['sudo systemctl enable apache2 mosquitto', 'sudo apt install -y iptables-persistent', 'sudo netfilter-persistent save'],
      explain: '« start » agit maintenant, « enable » agit au prochain démarrage (enable --now fait les deux). Les règles iptables vivent en mémoire : sans sauvegarde, un redémarrage les efface.',
    },
    /* ======================= DHCP ======================= */
    {
      id: 'dhcp', lvl: 2, cat: 'Serveurs réseau', title: 'Serveur DHCP isc-dhcp-server',
      goal: 'dhcpd.conf : subnet, range, options ; INTERFACESv4',
      brief: `Le paquet **isc-dhcp-server** est installé mais le service est en échec (« No subnet declaration for eth0 »).
Configure-le pour le LAN **192.168.1.0/24** :
- plage **192.168.1.100 → 192.168.1.199** ;
- passerelle **192.168.1.1**, DNS **192.168.1.20**, domaine **ciel.lan** ;
- durée de bail **8 heures** (\`default-lease-time\`, en secondes) ;
- serveur **authoritative**, interface **eth0** (\`/etc/default/isc-dhcp-server\`).

Teste avec \`sudo dhcpd -t -cf /etc/dhcp/dhcpd.conf\`, redémarre, puis \`poste dhcp\` (un PC du LAN demande une adresse).`,
      setup(t) { install(t, ['isc-dhcp-server']); },
      checks: [
        ['Le service isc-dhcp-server est actif', (h) => ok(h.active('isc-dhcp-server'), 'service arrêté ou en échec : systemctl status isc-dhcp-server')],
        ['Un PC du LAN obtient une adresse de la plage', (h) => { const r = h.t.dhcpLease('52:54:00:aa:01:10', 'pc-test'); return ok(r.ok && /^192\.168\.1\.(1\d\d)$/.test(r.ip), r.ok ? 'adresse obtenue : ' + r.ip : r.why); }],
        ['Passerelle 192.168.1.1 et DNS 192.168.1.20', (h) => { const r = h.t.dhcpLease('52:54:00:aa:01:11'); return ok(r.ok && r.routers === '192.168.1.1' && r.dns.join() === '192.168.1.20', r.ok ? 'passerelle ' + (r.routers || 'absente') + ', DNS ' + (r.dns.join(', ') || 'absent') : r.why); }],
        ['Domaine ciel.lan et bail de 8 h', (h) => { const r = h.t.dhcpLease('52:54:00:aa:01:12'); return ok(r.ok && r.domain === 'ciel.lan' && r.lease === 28800, r.ok ? 'domaine « ' + r.domain + ' », bail ' + r.lease + ' s' : r.why); }],
        ['Interface eth0 déclarée dans /etc/default/isc-dhcp-server', (h) => ok(h.t.dhcpIfaces().indexOf('eth0') >= 0, 'INTERFACESv4="eth0"')],
      ],
      hints: ['sudo nano /etc/dhcp/dhcpd.conf : remplace les options d’exemple (example.org) et ajoute un bloc subnet … netmask … { … }', 'Chaque instruction se termine par « ; » (sauf les accolades).', '8 h = 28800 s', 'Le service DHCP ne sait pas « reload » : sudo systemctl restart isc-dhcp-server'],
      sol: [{ cmd: 'sudo nano /etc/dhcp/dhcpd.conf', text: '# Serveur DHCP du LAN ciel.lan\noption domain-name "ciel.lan";\noption domain-name-servers 192.168.1.20;\n\ndefault-lease-time 28800;\nmax-lease-time 86400;\nddns-update-style none;\nauthoritative;\n\nsubnet 192.168.1.0 netmask 255.255.255.0 {\n  range 192.168.1.100 192.168.1.199;\n  option routers 192.168.1.1;\n}\n' }, { cmd: 'sudo nano /etc/default/isc-dhcp-server', edit: (x) => x.replace('INTERFACESv4=""', 'INTERFACESv4="eth0"'), show: 'INTERFACESv4="eth0"' }, 'sudo dhcpd -t -cf /etc/dhcp/dhcpd.conf', 'sudo systemctl restart isc-dhcp-server'],
      explain: 'Le serveur ne répond que sur les réseaux pour lesquels il a un « subnet ». Les options globales s’appliquent partout ; celles d’un subnet le remplacent. Échange : DISCOVER → OFFER → REQUEST → ACK (DORA).',
    },
    {
      id: 'dhcp-resa', lvl: 2, cat: 'Serveurs réseau', title: 'DHCP : réservations par adresse MAC',
      goal: 'host { hardware ethernet ; fixed-address ; }',
      brief: `Le DHCP fonctionne (plage .100 → .199). Deux équipements doivent **toujours** recevoir la même adresse :
| Équipement | Adresse MAC | Adresse |
|---|---|---|
| imprimante | 00:1b:a9:3c:52:10 | 192.168.1.50 |
| camera-hall | 00:0f:7c:11:22:33 | 192.168.1.51 |

Les adresses réservées doivent être **en dehors de la plage dynamique**. Les autres PC continuent d’obtenir une adresse de la plage. Teste : \`poste dhcp 00:1b:a9:3c:52:10\`.`,
      setup(t) { install(t, ['isc-dhcp-server']); t.put('/etc/dhcp/dhcpd.conf', DHCP_OK); t.edit('/etc/default/isc-dhcp-server', (x) => x.replace('INTERFACESv4=""', 'INTERFACESv4="eth0"'), true); const p = t.user; t.user = 'root'; t.unitStop('isc-dhcp-server'); t.unitStart('isc-dhcp-server'); t.user = p; },
      checks: [
        ['L’imprimante reçoit 192.168.1.50', (h) => { const r = h.t.dhcpLease('00:1b:a9:3c:52:10'); return ok(r.ok && r.ip === '192.168.1.50', r.ok ? 'reçu : ' + r.ip : r.why); }],
        ['La caméra reçoit 192.168.1.51', (h) => { const r = h.t.dhcpLease('00:0f:7c:11:22:33'); return ok(r.ok && r.ip === '192.168.1.51', r.ok ? 'reçu : ' + r.ip : r.why); }],
        ['Un autre PC reçoit toujours une adresse de la plage', (h) => { const r = h.t.dhcpLease('52:54:00:aa:09:09'); return ok(r.ok && /^192\.168\.1\.1\d\d$/.test(r.ip), r.ok ? 'reçu : ' + r.ip : r.why); }],
        ['Aucune réservation à l’intérieur de la plage dynamique', (h) => { const c = h.t.dhcpdParse(); return ok(c.cfg && !(c.cfg.warn || []).some((w) => /Dynamic and static/.test(w)), 'une adresse fixe est dans la plage (conflit possible)'); }],
      ],
      hints: ['Un bloc par équipement : host imprimante { hardware ethernet 00:1b:a9:3c:52:10; fixed-address 192.168.1.50; }', 'La configuration n’est relue qu’au redémarrage : sudo systemctl restart isc-dhcp-server (reload n’existe pas pour ce service).'],
      sol: [{ cmd: 'sudo nano /etc/dhcp/dhcpd.conf', edit: (x) => x + RESA, show: 'À ajouter à la fin :\n' + RESA.trim() }, 'sudo systemctl restart isc-dhcp-server'],
      explain: 'Une réservation associe une adresse MAC à une adresse fixe : pratique pour les imprimantes, caméras, serveurs. On la place hors de la plage « range » pour qu’elle ne soit jamais distribuée à un autre client.',
    },
    /* ======================= DNS ======================= */
    {
      id: 'dns', lvl: 2, cat: 'Serveurs réseau', title: 'DNS bind9 : zone directe ciel.lan',
      goal: 'named.conf.local, fichier de zone, SOA, NS, A, CNAME, MX, dig',
      brief: `bind9 est installé. Crée la zone **ciel.lan** (fichier **/etc/bind/db.ciel.lan**) avec :
| Nom | Type | Valeur |
|---|---|---|
| ciel.lan | NS | ns1.ciel.lan. |
| ns1, srv | A | 192.168.1.20 |
| mail | A | 192.168.1.25 |
| www, intranet | CNAME | srv |
| ciel.lan | MX 10 | mail.ciel.lan. |

Déclare-la dans **/etc/bind/named.conf.local**, vérifie (\`named-checkconf\`, \`named-checkzone ciel.lan /etc/bind/db.ciel.lan\`), recharge, puis fais en sorte que **le serveur lui-même** utilise ce DNS (\`/etc/resolv.conf\` → **127.0.0.1**). Teste : \`dig www.ciel.lan\`, \`dig ciel.lan MX\`, \`poste nslookup intranet.ciel.lan\`.`,
      setup(t) { install(t, ['bind9']); },
      checks: [
        ['named est actif et la zone ciel.lan est chargée', (h) => { const c = h.t.unitCfg('named'); const z = c && c.zones.find((x) => x.name === 'ciel.lan'); return ok(z && z.ok, !c ? 'named arrêté' : !z ? 'zone non déclarée (ou named pas rechargé)' : 'zone en erreur : ' + z.errors[0]); }],
        ['www.ciel.lan → 192.168.1.20 (via CNAME srv)', (h) => { const r = h.dns('www.ciel.lan'); return ok(r && r.answer && r.answer.some((x) => x.type === 'CNAME' && x.data === 'srv.ciel.lan.') && r.answer.some((x) => x.type === 'A' && x.data === '192.168.1.20'), 'réponse : ' + (r && r.answer ? r.answer.map((x) => x.type + ' ' + x.data).join(', ') || r.status : 'aucune')); }],
        ['intranet.ciel.lan → 192.168.1.20 depuis le LAN', (h) => { const r = h.dns('intranet.ciel.lan'); return ok(r && r.answer && r.answer.some((x) => x.type === 'A' && x.data === '192.168.1.20'), 'réponse : ' + (r && r.status)); }],
        ['MX de ciel.lan → mail.ciel.lan (192.168.1.25)', (h) => { const r = h.dns('ciel.lan', 'MX'); const m = r && r.answer && r.answer.find((x) => x.type === 'MX'); const a = h.dns('mail.ciel.lan'); return ok(m && m.data === 'mail.ciel.lan.' && m.prio === 10 && a.answer.some((x) => x.data === '192.168.1.25'), m ? 'MX → ' + m.data + ' (point final oublié ?)' : 'pas d’enregistrement MX'); }],
        ['Le serveur résout ses propres noms (resolv.conf)', (h) => { const r = h.t.resolveHost('mail.ciel.lan'); return ok(r.ip === '192.168.1.25', '/etc/resolv.conf doit contenir nameserver 127.0.0.1'); }],
      ],
      hints: ['named.conf.local : zone "ciel.lan" { type master; file "/etc/bind/db.ciel.lan"; };   (n’oublie pas le « ; » après « } »)', 'Dans la zone, un nom SANS point final est relatif : « srv » = srv.ciel.lan. ; un nom AVEC point final est complet.', 'Pour partir d’un modèle : sudo cp /etc/bind/db.local /etc/bind/db.ciel.lan', 'Après chaque modification : sudo named-checkzone … puis sudo systemctl reload named (ou sudo rndc reload)'],
      sol: [{ cmd: 'sudo nano /etc/bind/named.conf.local', edit: (x) => x + ZONE_DECL, show: 'À ajouter à la fin :\n' + ZONE_DECL.trim() },
        { cmd: 'sudo nano /etc/bind/db.ciel.lan', text: zoneFile('2026120701', 'intranet\tIN\tCNAME\tsrv\n') },
        'sudo named-checkconf', 'sudo named-checkzone ciel.lan /etc/bind/db.ciel.lan', 'sudo systemctl reload named',
        { cmd: 'sudo nano /etc/resolv.conf', text: 'domain ciel.lan\nsearch ciel.lan\nnameserver 127.0.0.1\n' }],
      explain: 'Le SOA identifie la zone (serveur primaire, contact, numéro de série), NS désigne les serveurs DNS, A associe un nom à une IPv4, CNAME crée un alias, MX désigne le serveur de messagerie. Le numéro de série doit augmenter à chaque modification.',
    },
    {
      id: 'dns-inverse', lvl: 3, cat: 'Serveurs réseau', title: 'DNS : zone inverse (PTR)',
      goal: 'zone 1.168.192.in-addr.arpa, PTR, point final, numéro de série',
      brief: `La zone directe **ciel.lan** fonctionne. Un collègue a commencé la zone **inverse** du réseau 192.168.1.0/24, mais \`dig -x 192.168.1.20\` ne donne rien de bon.
1. Lis les erreurs : \`sudo named-checkzone 1.168.192.in-addr.arpa /etc/bind/db.192.168.1\` et le journal de named.
2. Corrige le fichier, ajoute le PTR de **mail (192.168.1.25)**, et **augmente le numéro de série**.
3. Recharge et vérifie : \`dig -x 192.168.1.20 +short\` doit afficher **srv.ciel.lan.**`,
      setup(t) {
        install(t, ['bind9']);
        t.edit('/etc/bind/named.conf.local', (x) => x + 'zone "ciel.lan" {\n\ttype master;\n\tfile "/etc/bind/db.ciel.lan";\n};\n\nzone "1.168.192.in-addr.arpa" {\n\ttype master;\n\tfile "/etc/bind/db.192.168.1";\n};\n', true);
        t.put('/etc/bind/db.ciel.lan', zoneFile('2026120701'), 0o644, 'root', 'bind');
        t.put('/etc/bind/db.192.168.1', '$TTL 604800\n@\tIN\tSOA\tns1.ciel.lan. admin.ciel.lan. (\n\t\t2026120701\t; série\n\t\t604800\n\t\t86400\n\t\t2419200\n\t\t604800 )\n;\n@\tIN\tNS\tns1\n20\tIN\tPTR\tsrv.ciel.lan\n', 0o644, 'root', 'bind');
        const p = t.user; t.user = 'root'; t.unitStop('named'); t.unitStart('named'); t.user = p;
      },
      checks: [
        ['La zone inverse est chargée', (h) => { const c = h.t.unitCfg('named'); const z = c && c.zones.find((x) => x.name === '1.168.192.in-addr.arpa'); return ok(z && z.ok, !z ? 'zone absente' : 'erreur : ' + (z.errors[0] || '')); }],
        ['192.168.1.20 → srv.ciel.lan.', (h) => { const r = h.dns('20.1.168.192.in-addr.arpa', 'PTR'); const p = r && r.answer && r.answer.find((x) => x.type === 'PTR'); return ok(p && p.data === 'srv.ciel.lan.', p ? 'PTR → ' + p.data + ' (point final manquant : le nom est devenu relatif à la zone)' : 'pas de PTR'); }],
        ['192.168.1.25 → mail.ciel.lan.', (h) => { const r = h.dns('25.1.168.192.in-addr.arpa', 'PTR'); const p = r && r.answer && r.answer.find((x) => x.type === 'PTR'); return ok(p && p.data === 'mail.ciel.lan.', p ? 'PTR → ' + p.data : 'pas de PTR pour .25'); }],
        ['Le numéro de série a augmenté', (h) => { const c = h.t.unitCfg('named'); const z = c && c.zones.find((x) => x.name === '1.168.192.in-addr.arpa'); return ok(z && z.serial > 2026120701, 'série : ' + (z ? z.serial : '?')); }],
      ],
      hints: ['« NS ns1 » sans point final = ns1.1.168.192.in-addr.arpa. : named-checkzone le signale.', 'Dans une zone inverse, les noms à droite des PTR doivent être COMPLETS avec le point final : srv.ciel.lan.', '25\tIN\tPTR\tmail.ciel.lan.', 'Série : 2026120702, puis sudo rndc reload'],
      sol: [{ cmd: 'sudo nano /etc/bind/db.192.168.1', text: '$TTL 604800\n@\tIN\tSOA\tns1.ciel.lan. admin.ciel.lan. (\n\t\t2026120702\t; série\n\t\t604800\n\t\t86400\n\t\t2419200\n\t\t604800 )\n;\n@\tIN\tNS\tns1.ciel.lan.\n20\tIN\tPTR\tsrv.ciel.lan.\n25\tIN\tPTR\tmail.ciel.lan.\n' }, 'sudo named-checkzone 1.168.192.in-addr.arpa /etc/bind/db.192.168.1', 'sudo rndc reload'],
      explain: 'La zone inverse se nomme avec les octets réseau à l’envers + in-addr.arpa. Oublier le point final est l’erreur n° 1 en DNS : le nom est alors complété par le nom de la zone.',
    },
    /* ======================= web ======================= */
    {
      id: 'vhost', lvl: 2, cat: 'Serveurs web', title: 'Apache : deux sites, deux hôtes virtuels',
      goal: 'sites-available, ServerName, DocumentRoot, a2ensite, droits www-data',
      brief: `Apache doit héberger deux sites sur le port 80, distingués par leur nom :
- **intranet.ciel.lan** → contenu de **/var/www/intranet** (déjà prêt) ;
- **supervision.ciel.lan** → contenu de **/var/www/supervision** (déjà prêt, mais… teste !).
Le site par défaut doit continuer à répondre aux autres noms.

Crée un fichier par site dans **/etc/apache2/sites-available/**, active-les (\`a2ensite\`), teste (\`apache2ctl configtest\`, \`apache2ctl -S\`), recharge Apache.
Test depuis le LAN (le PC connaît déjà ces noms) : \`poste curl http://supervision.ciel.lan\`.`,
      setup(t) {
        root(t, ['mkdir -p /var/www/intranet /var/www/supervision', 'echo "<h1>Intranet CIEL</h1>" > /var/www/intranet/index.html', 'echo "<h1>Supervision du réseau</h1>" > /var/www/supervision/index.html', 'chmod 700 /var/www/supervision', 'chmod 600 /var/www/supervision/index.html']);
        const p = t.user; t.user = 'root'; t.unitStart('apache2'); t.user = p;
        t.sys.posteHosts = { 'intranet.ciel.lan': '192.168.1.20', 'supervision.ciel.lan': '192.168.1.20', 'srv.ciel.lan': '192.168.1.20' };
        t.edit('/etc/hosts', (x) => x + '192.168.1.20\tintranet.ciel.lan supervision.ciel.lan\n', true);
      },
      checks: [
        ['intranet.ciel.lan affiche l’intranet', (h) => { const r = h.http('http://intranet.ciel.lan/', { from: '' }); return ok(r.status === 200 && /Intranet CIEL/.test(r.out), r.err || 'reçu : HTTP ' + r.status + ' ' + (r.out || '').slice(0, 60)); }],
        ['supervision.ciel.lan affiche la supervision', (h) => { const r = h.http('http://supervision.ciel.lan/', { from: '' }); return ok(r.status === 200 && /Supervision/.test(r.out), r.err || 'reçu : HTTP ' + r.status + (r.status === 403 ? ' (Forbidden : www-data ne peut pas lire le dossier → droits)' : '')); }],
        ['Un autre nom tombe sur le site par défaut', (h) => { const r = h.http('http://192.168.1.20/', { from: '' }); return ok(r.status === 200 && /Serveur du labo/.test(r.out), 'reçu : ' + (r.err || 'HTTP ' + r.status + ' ' + (r.out || '').slice(0, 50))); }],
        ['La configuration Apache est valide', (h) => ok(!h.t.apacheConf().errors.length, (h.t.apacheConf().errors[0] || '').split('\n').pop())],
      ],
      hints: ['Copie le modèle : sudo cp /etc/apache2/sites-available/000-default.conf /etc/apache2/sites-available/intranet.conf puis adapte ServerName et DocumentRoot.', 'sudo a2ensite intranet supervision puis sudo systemctl reload apache2', 'Erreur 403 ? Apache tourne sous www-data : les dossiers doivent être traversables (x) et les fichiers lisibles (r) → chmod 755 dossier, 644 fichier.', 'sudo tail /var/log/apache2/error.log explique les 403.'],
      sol: [{ cmd: 'sudo nano /etc/apache2/sites-available/intranet.conf', text: '<VirtualHost *:80>\n\tServerName intranet.ciel.lan\n\tDocumentRoot /var/www/intranet\n\tErrorLog ${APACHE_LOG_DIR}/intranet-error.log\n\tCustomLog ${APACHE_LOG_DIR}/intranet-access.log combined\n</VirtualHost>\n' },
        { cmd: 'sudo nano /etc/apache2/sites-available/supervision.conf', text: '<VirtualHost *:80>\n\tServerName supervision.ciel.lan\n\tDocumentRoot /var/www/supervision\n\tErrorLog ${APACHE_LOG_DIR}/supervision-error.log\n\tCustomLog ${APACHE_LOG_DIR}/supervision-access.log combined\n</VirtualHost>\n' },
        'sudo chmod 755 /var/www/supervision', 'sudo chmod 644 /var/www/supervision/index.html', 'sudo a2ensite intranet supervision', 'sudo apache2ctl configtest', 'sudo systemctl reload apache2'],
      explain: 'Apache choisit l’hôte virtuel d’après l’en-tête Host envoyé par le navigateur ; si aucun ServerName ne correspond, c’est le PREMIER hôte virtuel du port (000-default) qui répond.',
    },
    {
      id: 'https', lvl: 3, cat: 'Serveurs web', title: 'HTTPS avec un certificat auto-signé',
      goal: 'openssl req -x509, a2enmod ssl, VirtualHost *:443, Redirect permanent',
      brief: `Le site **intranet.ciel.lan** (http, /var/www/intranet) doit passer en **HTTPS** :
1. Génère un certificat **auto-signé** valable **365 jours** pour **intranet.ciel.lan** : clé **/etc/ssl/private/intranet.key** (sans phrase de passe, droits **600**), certificat **/etc/ssl/certs/intranet.crt**.
2. Active le module **ssl** et un hôte virtuel **\*:443** avec ce certificat.
3. Toute requête **http** doit être **redirigée en permanence (301)** vers **https://intranet.ciel.lan/**.

Teste : \`curl -I http://intranet.ciel.lan\`, \`curl https://intranet.ciel.lan\` (refusé : auto-signé !), \`curl -k https://intranet.ciel.lan\`.`,
      setup(t) {
        root(t, ['mkdir -p /var/www/intranet', 'echo "<h1>Intranet CIEL</h1>" > /var/www/intranet/index.html']);
        t.put('/etc/apache2/sites-available/intranet.conf', '<VirtualHost *:80>\n\tServerName intranet.ciel.lan\n\tDocumentRoot /var/www/intranet\n</VirtualHost>\n');
        root(t, 'a2ensite intranet');
        const p = t.user; t.user = 'root'; t.unitStart('apache2'); t.user = p;
        t.edit('/etc/hosts', (x) => x + '192.168.1.20\tintranet.ciel.lan\n', true);
        t.sys.posteHosts = { 'intranet.ciel.lan': '192.168.1.20' };
      },
      checks: [
        ['Le certificat est pour intranet.ciel.lan, 365 jours', (h) => { const c = h.t.certInfo('/etc/ssl/certs/intranet.crt'); return ok(c && c.subj.CN === 'intranet.ciel.lan' && c.days === 365, c ? 'CN=' + c.subj.CN + ', ' + c.days + ' jours' : 'certificat absent'); }],
        ['Clé privée protégée (600, root) et sans phrase de passe', (h) => { const n = h.node('/etc/ssl/private/intranet.key'); const k = h.t.keyInfo('/etc/ssl/private/intranet.key'); return ok(n && (n.mode & 0o077) === 0 && n.owner === 'root' && k && !k.enc, !n ? 'clé absente' : k && k.enc ? 'clé chiffrée : Apache ne pourra pas démarrer seul (option -nodes)' : 'droits ' + (n.mode & 0o777).toString(8)); }],
        ['https://intranet.ciel.lan répond avec ce certificat', (h) => { const r = h.http('https://intranet.ciel.lan/', { k: true, from: '' }); return ok(r.status === 200 && /Intranet/.test(r.out) && r.res && r.res.cert && r.res.cert.subj.CN === 'intranet.ciel.lan', r.err || 'HTTP ' + r.status); }],
        ['http:// est redirigé (301) vers https://intranet.ciel.lan/', (h) => { const r = h.http('http://intranet.ciel.lan/', { from: '' }); return ok(r.status === 301 && /^https:\/\/intranet\.ciel\.lan\//.test((r.res && r.res.headers && r.res.headers.Location) || ''), r.err || 'HTTP ' + r.status + (r.res && r.res.headers && r.res.headers.Location ? ' → ' + r.res.headers.Location : '')); }],
        ['Sans -k, curl refuse bien le certificat auto-signé', (h) => { const r = h.http('https://intranet.ciel.lan/'); return ok(r.err && /self-signed/.test(r.err), 'le certificat devrait être signalé comme auto-signé'); }],
      ],
      hints: ['sudo openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout /etc/ssl/private/intranet.key -out /etc/ssl/certs/intranet.crt -subj "/CN=intranet.ciel.lan"', 'sudo a2enmod ssl (sinon « Invalid command \'SSLEngine\' »)', 'Hôte *:443 : SSLEngine on, SSLCertificateFile, SSLCertificateKeyFile', 'Dans l’hôte *:80 : Redirect permanent / https://intranet.ciel.lan/ (et retire le DocumentRoot)'],
      sol: ['sudo openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout /etc/ssl/private/intranet.key -out /etc/ssl/certs/intranet.crt -subj "/C=FR/O=BTS CIEL/CN=intranet.ciel.lan"', 'sudo a2enmod ssl',
        { cmd: 'sudo nano /etc/apache2/sites-available/intranet.conf', text: '<VirtualHost *:80>\n\tServerName intranet.ciel.lan\n\tRedirect permanent / https://intranet.ciel.lan/\n</VirtualHost>\n' },
        { cmd: 'sudo nano /etc/apache2/sites-available/intranet-ssl.conf', text: '<VirtualHost *:443>\n\tServerName intranet.ciel.lan\n\tDocumentRoot /var/www/intranet\n\n\tSSLEngine on\n\tSSLCertificateFile /etc/ssl/certs/intranet.crt\n\tSSLCertificateKeyFile /etc/ssl/private/intranet.key\n</VirtualHost>\n' },
        'sudo a2ensite intranet-ssl', 'sudo apache2ctl configtest', 'sudo systemctl restart apache2'],
      explain: 'Un certificat auto-signé chiffre la liaison mais n’est garanti par aucune autorité : les navigateurs (et curl) l’affichent comme non fiable. En entreprise on utilise une autorité interne ; sur Internet, Let’s Encrypt.',
    },
    {
      id: 'nginx', lvl: 3, cat: 'Serveurs web', title: 'Nginx à côté d’Apache',
      goal: 'conflit de port, server { listen 8080; }, sites-enabled, nginx -t',
      brief: `On veut ajouter **Nginx** pour la supervision, **sans arrêter Apache** (qui garde le port 80).
1. Installe **nginx** : son démarrage échoue… lis pourquoi (\`systemctl status nginx\`).
2. Désactive le site **default** de Nginx (lien dans **/etc/nginx/sites-enabled**).
3. Crée le site **/etc/nginx/sites-available/supervision** : port **8080**, nom **supervision.ciel.lan**, racine **/var/www/supervision** (déjà prêt), et active-le (lien dans sites-enabled).
4. \`sudo nginx -t\`, puis démarre et **active** Nginx. Teste : \`poste curl http://supervision.ciel.lan:8080\`.`,
      setup(t) { root(t, ['mkdir -p /var/www/supervision', 'echo "<h1>Supervision (Nginx)</h1>" > /var/www/supervision/index.html']); const p = t.user; t.user = 'root'; t.svc.apache2.enabled = true; t.unitStart('apache2'); t.user = p; t.sys.posteHosts = { 'supervision.ciel.lan': '192.168.1.20' }; },
      checks: [
        ['nginx est installé, actif et activé au démarrage', (h) => ok(h.t.installed('nginx') && h.active('nginx') && h.enabled('nginx'), !h.t.installed('nginx') ? 'paquet nginx absent' : !h.active('nginx') ? 'nginx n’est pas démarré (systemctl status nginx)' : 'nginx n’est pas « enabled »')],
        ['Apache est toujours actif sur le port 80', (h) => ok(h.active('apache2') && h.t.unitPorts('apache2').some((p) => p.port === 80), 'Apache doit continuer à servir le port 80')],
        ['supervision.ciel.lan:8080 répond via Nginx', (h) => { const r = h.http('http://supervision.ciel.lan:8080/', { from: '' }); return ok(r.status === 200 && /Supervision/.test(r.out) && /nginx/.test(r.res && r.res.server), r.err || 'HTTP ' + r.status); }],
        ['Le site default de Nginx est désactivé', (h) => ok(!h.t.lnode('/etc/nginx/sites-enabled/default'), 'le lien /etc/nginx/sites-enabled/default existe encore')],
      ],
      hints: ['L’échec : « bind() to 0.0.0.0:80 failed (98: Address already in use) » : Apache occupe déjà le port 80.', 'sudo rm /etc/nginx/sites-enabled/default (le fichier reste dans sites-available)', 'server {\n  listen 8080;\n  server_name supervision.ciel.lan;\n  root /var/www/supervision;\n  index index.html;\n}', 'sudo ln -s /etc/nginx/sites-available/supervision /etc/nginx/sites-enabled/'],
      sol: ['sudo apt install -y nginx', 'sudo rm /etc/nginx/sites-enabled/default',
        { cmd: 'sudo nano /etc/nginx/sites-available/supervision', text: 'server {\n\tlisten 8080;\n\tserver_name supervision.ciel.lan;\n\n\troot /var/www/supervision;\n\tindex index.html;\n\n\tlocation / {\n\t\ttry_files $uri $uri/ =404;\n\t}\n}\n' },
        'sudo ln -s /etc/nginx/sites-available/supervision /etc/nginx/sites-enabled/', 'sudo nginx -t', 'sudo systemctl enable --now nginx', 'sudo systemctl restart nginx'],
      explain: 'Un port ne peut être ouvert que par un seul programme : deux serveurs web cohabitent sur des ports différents (ou derrière un reverse proxy). Nginx n’a pas de a2ensite : on crée le lien symbolique à la main.',
    },
    /* ======================= SSH et pare-feu ======================= */
    {
      id: 'ssh', lvl: 3, cat: 'Sécurité', title: 'Durcir SSH : port, root, clés',
      goal: 'sshd_config, authorized_keys, StrictModes, sshd -t',
      brief: `Sécurise l’accès SSH du serveur :
1. **Port 2222** au lieu de 22.
2. **Connexion de root interdite**.
3. **Mots de passe refusés** : clés uniquement.
4. Le PC d’administration (**pc-admin**) doit pouvoir se connecter en **technicien** avec sa clé : sa clé publique est dans **~/cle-pc-admin.pub** → installe-la dans **/home/technicien/.ssh/authorized_keys** avec les **bons droits** (sinon sshd la refuse).

Teste : \`sudo sshd -t\`, redémarre ssh, puis \`poste ssh -p 2222 technicien@192.168.1.20\`, \`poste ssh -p 2222 root@192.168.1.20 -pw ciel\`. Regarde aussi **/var/log/auth.log**.`,
      setup(t) { user(t, 'technicien', 'Tech2026!'); t.put('/home/etudiant/cle-pc-admin.pub', t.sys.postePub + '\n', 0o644, 'etudiant'); },
      checks: [
        ['sshd écoute sur 2222 (plus sur 22)', (h) => ok(h.active('ssh') && h.t.unitPorts('ssh').map((p) => p.port).join() === '2222', h.active('ssh') ? 'ports : ' + h.t.unitPorts('ssh').map((p) => p.port).join(', ') + ' (sshd redémarré ?)' : 'ssh arrêté ou en échec')],
        ['pc-admin se connecte en technicien par clé sur 2222', (h) => { const r = h.t.sshAttempt({ user: 'technicien', host: '192.168.1.20', port: 2222, src: '192.168.1.10', keys: [h.t.sys.posteKey] }); return ok(r.ok && r.method === 'clé publique', r.why || r.msg || 'refusé'); }],
        ['root est refusé, même avec le bon mot de passe', (h) => { const r = h.t.sshAttempt({ user: 'root', host: '192.168.1.20', port: 2222, src: '192.168.1.10', keys: [], password: 'ciel' }); return ok(!r.ok && !r.needPassword, 'root peut encore se connecter'); }],
        ['Les mots de passe sont refusés', (h) => { const r = h.t.sshAttempt({ user: 'etudiant', host: '192.168.1.20', port: 2222, src: '192.168.1.10', keys: [], password: 'etudiant' }); return ok(!r.ok && !r.needPassword && !r.badPassword, 'PasswordAuthentication est encore actif'); }],
        ['~technicien/.ssh en 700 et authorized_keys en 600, à technicien', (h) => { const d = h.node('/home/technicien/.ssh'), f = h.node('/home/technicien/.ssh/authorized_keys'); return ok(d && f && (d.mode & 0o777) === 0o700 && (f.mode & 0o777) === 0o600 && d.owner === 'technicien' && f.owner === 'technicien', !f ? 'authorized_keys absent' : '.ssh ' + (d.mode & 0o777).toString(8) + ' ' + d.owner + ', authorized_keys ' + (f.mode & 0o777).toString(8) + ' ' + f.owner); }],
      ],
      hints: ['Dans sshd_config, décommente et modifie : Port 2222 · PermitRootLogin no · PasswordAuthentication no', 'sudo mkdir /home/technicien/.ssh && cat ~/cle-pc-admin.pub | sudo tee /home/technicien/.ssh/authorized_keys', 'sudo chown -R technicien:technicien /home/technicien/.ssh puis chmod 700 sur le dossier, 600 sur le fichier.', 'sudo sshd -t AVANT sudo systemctl restart ssh (une erreur te couperait l’accès sur un vrai serveur distant).'],
      sol: ['sudo mkdir -p /home/technicien/.ssh', 'cat ~/cle-pc-admin.pub | sudo tee /home/technicien/.ssh/authorized_keys', 'sudo chown -R technicien:technicien /home/technicien/.ssh', 'sudo chmod 700 /home/technicien/.ssh', 'sudo chmod 600 /home/technicien/.ssh/authorized_keys',
        { cmd: 'sudo nano /etc/ssh/sshd_config', edit: (x) => x.replace('#Port 22', 'Port 2222').replace('#PermitRootLogin prohibit-password', 'PermitRootLogin no').replace('#PasswordAuthentication yes', 'PasswordAuthentication no'), show: 'Décommente et modifie ces trois lignes :\nPort 2222\nPermitRootLogin no\nPasswordAuthentication no' },
        'sudo sshd -t', 'sudo systemctl restart ssh'],
      explain: 'Changer de port réduit le bruit des robots ; interdire root et les mots de passe supprime les attaques par force brute. sshd refuse une clé si ~/.ssh ou authorized_keys sont modifiables par d’autres (StrictModes).',
    },
    {
      id: 'ufw', lvl: 2, cat: 'Sécurité', title: 'Pare-feu ufw',
      goal: 'ufw default deny, allow from … to any port …, profils, enable',
      brief: `Le serveur (SSH sur **2222**, Apache, DNS bind9) n’a aucun pare-feu. Avec **ufw** (à installer) :
- tout ce qui entre est **refusé par défaut**, ce qui sort est autorisé ;
- **SSH (2222/tcp)** seulement depuis le **LAN 192.168.1.0/24** ;
- **HTTP et HTTPS** depuis **partout** (profil « Apache Full ») ;
- **DNS (53, tcp et udp)** seulement depuis le **LAN**.
Puis **active** ufw. Teste avec \`poste tcp 2222\`, \`poste --ip 203.0.113.9 tcp 2222\`, \`paquet INPUT udp 203.0.113.9 192.168.1.20 53\`.`,
      setup(t) { install(t, ['bind9']); t.edit('/etc/ssh/sshd_config', (x) => x.replace('#Port 22', 'Port 2222'), true); const p = t.user; t.user = 'root'; t.unitStop('ssh'); t.unitStart('ssh'); t.unitStart('apache2'); t.user = p; },
      checks: [
        ['ufw est actif (et le restera au redémarrage)', (h) => ok(h.reboot().t.ufw().enabled, 'sudo ufw enable')],
        ['SSH 2222 accepté depuis le LAN, refusé depuis Internet', (h) => ok(h.allow('tcp', '192.168.1.10', 2222) && !h.allow('tcp', '203.0.113.9', 2222), h.allow('tcp', '192.168.1.10', 2222) ? 'SSH ouvert à Internet' : 'SSH bloqué depuis le LAN (tu te couperais l’accès !)')],
        ['HTTP et HTTPS ouverts à tous', (h) => ok(h.allow('tcp', '203.0.113.9', 80) && h.allow('tcp', '203.0.113.9', 443), 'le site web n’est pas joignable depuis Internet')],
        ['DNS ouvert au LAN seulement (udp et tcp)', (h) => ok(h.allow('udp', '192.168.1.10', 53) && h.allow('tcp', '192.168.1.10', 53) && !h.allow('udp', '203.0.113.9', 53), 'règle DNS absente ou trop large')],
        ['Le reste est refusé (ex : MariaDB 3306, Telnet 23)', (h) => ok(!h.allow('tcp', '192.168.1.10', 3306) && !h.allow('tcp', '203.0.113.9', 23), 'politique par défaut trop permissive')],
      ],
      hints: ['sudo apt install -y ufw', 'sudo ufw default deny incoming · sudo ufw default allow outgoing', 'sudo ufw allow from 192.168.1.0/24 to any port 2222 proto tcp', 'sudo ufw allow "Apache Full" · sudo ufw allow from 192.168.1.0/24 to any port 53', 'Ajoute les règles AVANT ufw enable (réponds y).'],
      sol: ['sudo apt install -y ufw', 'sudo ufw default deny incoming', 'sudo ufw default allow outgoing', 'sudo ufw allow from 192.168.1.0/24 to any port 2222 proto tcp', 'sudo ufw allow "Apache Full"', 'sudo ufw allow from 192.168.1.0/24 to any port 53', 'sudo ufw enable', 'y', 'sudo ufw status numbered'],
      explain: 'ufw est une façade simplifiée de netfilter (comme iptables et nftables). Règle d’or : autoriser l’accès d’administration AVANT d’activer le filtrage, et tester depuis une autre machine.',
    },
    {
      id: 'nftables', lvl: 3, cat: 'Sécurité', title: 'Pare-feu nftables persistant',
      goal: '/etc/nftables.conf, policy drop, ct state, sets { }, enable',
      brief: `Même politique qu’avec ufw, mais avec **nftables** directement, dans **/etc/nftables.conf** (table **inet filter**, chaîne **input**) :
- politique **drop** ;
- accepter **lo** et les connexions **établies / liées** ;
- **SSH 2222/tcp** depuis le **LAN 192.168.1.0/24** ;
- **HTTP/HTTPS (80, 443)** depuis partout ;
- **ping** (icmp echo-request) accepté.
Vérifie la syntaxe (\`sudo nft -c -f /etc/nftables.conf\`), charge les règles, et fais en sorte qu’elles soient **rechargées au démarrage** (service nftables).`,
      setup(t) { t.edit('/etc/ssh/sshd_config', (x) => x.replace('#Port 22', 'Port 2222'), true); const p = t.user; t.user = 'root'; t.unitStop('ssh'); t.unitStart('ssh'); t.unitStart('apache2'); t.user = p; },
      checks: [
        ['Les règles sont chargées et survivent au redémarrage', (h) => { h.reboot(); return ok(h.t.nft().tables.some((x) => x.fam === 'inet' && x.name === 'filter' && x.chains.some((c) => c.hook === 'input' && c.policy === 'drop')), 'après reboot, pas de chaîne input en policy drop : sudo systemctl enable nftables'); }],
        ['SSH 2222 depuis le LAN oui, depuis Internet non', (h) => { h.reboot(); return ok(h.allow('tcp', '192.168.1.10', 2222) && !h.allow('tcp', '203.0.113.9', 2222), 'règle SSH absente ou trop large'); }],
        ['HTTP et HTTPS ouverts à tous', (h) => { h.reboot(); return ok(h.allow('tcp', '203.0.113.9', 80) && h.allow('tcp', '203.0.113.9', 443), 'tcp dport { 80, 443 } accept'); }],
        ['Ping accepté, le reste refusé', (h) => { h.reboot(); return ok(h.allow('icmp', '203.0.113.9') && !h.allow('tcp', '192.168.1.10', 3306), 'icmp type echo-request accept · policy drop'); }],
        ['Les réponses aux connexions du serveur reviennent', (h) => { h.reboot(); return ok(h.t.allowIn({ proto: 'tcp', src: '93.184.216.34', dport: 51000, state: 'ESTABLISHED' }).accept && h.t.allowIn({ proto: 'tcp', src: '127.0.0.1', dport: 3306, iif: 'lo' }).accept, 'ct state established,related accept et iif lo accept'); }],
      ],
      hints: ['Base : le fichier fourni contient déjà la table inet filter et ses 3 chaînes.', 'Dans chain input : type filter hook input priority filter; policy drop;', 'iif lo accept · ct state established,related accept · ip saddr 192.168.1.0/24 tcp dport 2222 accept · tcp dport { 80, 443 } accept · icmp type echo-request accept', 'sudo systemctl enable --now nftables'],
      sol: [{ cmd: 'sudo nano /etc/nftables.conf', text: '#!/usr/sbin/nft -f\n\nflush ruleset\n\ntable inet filter {\n\tchain input {\n\t\ttype filter hook input priority filter; policy drop;\n\t\tiif lo accept\n\t\tct state established,related accept\n\t\tip saddr 192.168.1.0/24 tcp dport 2222 accept\n\t\ttcp dport { 80, 443 } accept\n\t\ticmp type echo-request accept\n\t}\n\tchain forward {\n\t\ttype filter hook forward priority filter; policy drop;\n\t}\n\tchain output {\n\t\ttype filter hook output priority filter;\n\t}\n}\n' }, 'sudo nft -c -f /etc/nftables.conf', 'sudo systemctl enable --now nftables', 'sudo nft list ruleset'],
      explain: 'nftables remplace iptables sur les Debian récents : une seule syntaxe pour IPv4 et IPv6 (famille inet), des ensembles { 80, 443 }, un fichier lu au démarrage par nftables.service.',
    },
  ];

  /* ---------------- moteur des labs ---------------- */
  function build(lab) { const t = base(); if (lab.setup) lab.setup(t); t.history = []; return t; }
  function check(lab, t) {
    const res = [];
    for (const [label, fn] of lab.checks) {
      let r;
      try { const c = t.clone(); r = fn(H(c)); } catch (e) { r = { ok: false, why: 'Erreur : ' + e.message }; }
      if (typeof r === 'boolean') r = { ok: r, why: '' };
      res.push({ label, ok: !!r.ok, why: r.ok ? '' : (r.why || '') });
    }
    return { ok: res.every((r) => r.ok), res };
  }
  // exécute la solution comme le ferait l'élève ; renvoie la transcription
  function solve(lab, t) {
    const out = [];
    for (const st of lab.sol) {
      if (typeof st === 'string') { out.push(t.prompt() + st, t.exec(st)); continue; }
      out.push(t.prompt() + st.cmd); const r = t.exec(st.cmd); if (r) out.push(r);
      const ed = t.takeEdit(); if (!ed) throw new Error('Solution ' + lab.id + ' : « ' + st.cmd + ' » n’a pas ouvert l’éditeur (' + r + ')');
      const text = st.text != null ? st.text : st.edit(ed.text);
      const s = t.saveEdit(ed, text); if (!s.ok) throw new Error('Solution ' + lab.id + ' : enregistrement refusé : ' + s.msg);
    }
    return out.join('\n');
  }
  // solution lisible (markdown) : commandes et contenu des fichiers édités
  function solText(lab) {
    const parts = []; let cmds = [];
    const flush = () => { if (cmds.length) { parts.push('~~~sh\n' + cmds.join('\n') + '\n~~~'); cmds = []; } };
    const sol = lab.sol;
    for (let i = 0; i < sol.length; i++) {
      const st = sol[i];
      if (typeof st === 'string') {
        // réponses aux invites (mots de passe, y) : affichées en commentaire
        if (i > 0 && typeof sol[i - 1] === 'string' && /passwd|ufw enable|ufw reset/.test(sol[i - 1]) || (i > 1 && /passwd/.test(sol[i - 2]) && typeof sol[i - 1] === 'string' && !/^sudo|^cat|^echo/.test(sol[i - 1]))) { cmds.push('#   (à l’invite, tape : ' + (/passwd/.test(sol[i - 1]) || /passwd/.test(sol[i - 2]) ? 'le mot de passe' : st) + ')'); continue; }
        cmds.push(st); continue;
      }
      cmds.push(st.cmd); flush();
      if (st.text != null) parts.push('Contenu de **' + st.cmd.split(' ').pop() + '** :\n~~~\n' + st.text.replace(/\n$/, '') + '\n~~~');
      else { const sh = st.show || ''; const nl = sh.indexOf('\n'); parts.push('Dans **' + st.cmd.split(' ').pop() + '** — ' + (nl > 0 ? sh.slice(0, nl) + '\n~~~\n' + sh.slice(nl + 1) + '\n~~~' : '\n~~~\n' + sh + '\n~~~')); }
    }
    flush();
    return parts.join('\n\n');
  }
  const CATS = ['Comptes et droits', 'Services et journaux', 'Scripts et tâches planifiées', 'Serveurs réseau', 'Serveurs web', 'Sécurité'];
  return { LABS, CATS, build, check, solve, solText, H };
});
