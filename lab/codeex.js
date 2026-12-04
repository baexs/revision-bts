/* =====================================================================
   Exercices de code auto-corrigés (Python, C, C++, SQL).
   Chaque exercice : énoncé, objectifs, code de départ, tests (dont des tests
   cachés), indice ciblé par test, solution, explication après réussite.
   grade() est indépendant de l'interface : il reçoit le moteur d'exécution
   (navigateur ou Node pour les tests automatiques).
   ===================================================================== */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.CodeEx = f(); })(this, function () {
  'use strict';
  const T = (stdin, expect, hint, hidden) => ({ stdin, expect, hint, hidden: !!hidden });
  const LIST = [
    /* ============================== PYTHON ============================== */
    { id: 'py-bonjour', lang: 'python', lvl: 1, theme: 'Variables, input / print', title: 'Bonjour et âge',
      goals: ['Lire une saisie avec input()', 'Convertir une chaîne en entier avec int()', 'Afficher un résultat avec print()'],
      enonce: 'Le programme lit un **prénom** puis un **âge** (deux lignes) et affiche exactement :\n~~~text\nBonjour Alice, tu auras 21 ans l’an prochain.\n~~~\n(pour Alice, 20 ans).',
      starter: 'prenom = input()\nage = input()\n# à compléter\n',
      tests: [T('Alice\n20\n', 'Bonjour Alice, tu auras 21 ans l’an prochain.', 'input() renvoie toujours une chaîne : utilise int(age) avant d’ajouter 1.'), T('Bob\n17\n', 'Bonjour Bob, tu auras 18 ans l’an prochain.', 'Vérifie la ponctuation exacte (virgule, point final, apostrophe ’).', true)],
      solution: 'prenom = input()\nage = int(input())\nprint("Bonjour " + prenom + ", tu auras " + str(age + 1) + " ans l’an prochain.")\n',
      explain: 'input() lit du texte ; int() le convertit. Pour concaténer un nombre à une chaîne il faut str(), ou une f-string : f"Bonjour {prenom}, …".' },
    { id: 'py-conditions', lang: 'python', lvl: 1, theme: 'Conditions', title: 'Seuils de température',
      goals: ['Enchaîner if / elif / else', 'Gérer les valeurs limites'],
      enonce: 'Lire une température (nombre réel) et afficher :\n- **GEL** si elle est strictement inférieure à 0 ;\n- **FROID** si elle est inférieure à 15 ;\n- **OK** si elle est inférieure ou égale à 25 ;\n- **CHAUD** sinon.',
      starter: 't = float(input())\n',
      tests: [T('-3\n', 'GEL', 'Le premier test doit être t < 0.'), T('10.5\n', 'FROID', 'Après le cas GEL, un elif t < 15.'), T('25\n', 'OK', '25 doit donner OK : utilise <= 25.'), T('0\n', 'FROID', '0 n’est pas strictement inférieur à 0.', true), T('25.1\n', 'CHAUD', 'Au-dessus de 25 : CHAUD.', true)],
      solution: 't = float(input())\nif t < 0:\n    print("GEL")\nelif t < 15:\n    print("FROID")\nelif t <= 25:\n    print("OK")\nelse:\n    print("CHAUD")\n',
      explain: 'Les conditions sont testées dans l’ordre : dès qu’une est vraie, les suivantes sont ignorées. Les tests aux limites (0, 15, 25) sont ceux qui piègent.' },
    { id: 'py-moyenne', lang: 'python', lvl: 1, theme: 'Boucles', title: 'Moyenne, minimum, maximum',
      goals: ['Boucle for avec range()', 'Accumuler une somme', 'Formater un nombre à 2 décimales'],
      enonce: 'La première ligne contient **n**, puis viennent **n** mesures (une par ligne). Afficher :\n~~~text\nmoyenne=21.37\nmin=18.20\nmax=24.80\n~~~\nAvec **2 décimales** (format f-string `{x:.2f}`).',
      starter: 'n = int(input())\n',
      tests: [T('3\n21.5\n18.2\n24.8\n', 'moyenne=21.50\nmin=18.20\nmax=24.80', 'Lis les n valeurs dans une boucle et convertis-les avec float().'), T('1\n7\n', 'moyenne=7.00\nmin=7.00\nmax=7.00', 'Avec une seule valeur, min = max = moyenne : initialise min et max avec la première valeur.', true), T('4\n-1\n-5\n2\n0\n', 'moyenne=-1.00\nmin=-5.00\nmax=2.00', 'Les valeurs négatives : n’initialise pas max à 0.', true)],
      solution: 'n = int(input())\nvaleurs = [float(input()) for _ in range(n)]\nprint(f"moyenne={sum(valeurs) / n:.2f}")\nprint(f"min={min(valeurs):.2f}")\nprint(f"max={max(valeurs):.2f}")\n',
      explain: 'Une liste et les fonctions sum(), min(), max() évitent les erreurs d’initialisation. Le format :.2f arrondit à 2 décimales.' },
    { id: 'py-masque', lang: 'python', lvl: 2, theme: 'Fonctions, réseau', title: 'CIDR vers masque décimal',
      goals: ['Écrire une fonction avec return', 'Manipuler des bits (<<, &, >>)'],
      enonce: 'Écrire la fonction **cidr_vers_masque(n)** qui renvoie le masque en notation décimale pointée. Exemples : `cidr_vers_masque(24)` → `"255.255.255.0"`, `cidr_vers_masque(20)` → `"255.255.240.0"`.\nNe lis rien au clavier : les tests appellent ta fonction.',
      starter: 'def cidr_vers_masque(n):\n    # à compléter\n    return ""\n',
      tests: [{ after: 'print(cidr_vers_masque(24))', expect: '255.255.255.0', hint: 'Construis un entier de 32 bits dont les n bits de gauche valent 1 : (0xFFFFFFFF << (32 - n)) & 0xFFFFFFFF.' },
        { after: 'print(cidr_vers_masque(20))', expect: '255.255.240.0', hint: 'Découpe ensuite l’entier en 4 octets : (m >> 24) & 255, (m >> 16) & 255…' },
        { after: 'print(cidr_vers_masque(0))', expect: '0.0.0.0', hint: 'Cas /0 : aucun bit à 1.', hidden: true },
        { after: 'print(cidr_vers_masque(32))', expect: '255.255.255.255', hint: 'Cas /32 : tous les bits à 1.', hidden: true },
        { after: 'print(cidr_vers_masque(27))', expect: '255.255.255.224', hint: '/27 : 3 bits à 1 dans le dernier octet → 128 + 64 + 32 = 224.', hidden: true }],
      solution: 'def cidr_vers_masque(n):\n    m = (0xFFFFFFFF << (32 - n)) & 0xFFFFFFFF\n    return ".".join(str((m >> d) & 255) for d in (24, 16, 8, 0))\n',
      explain: 'Un masque /n = n bits à 1 suivis de 32 − n bits à 0. Le décalage à gauche puis le masque & 0xFFFFFFFF le construisent ; on extrait ensuite chaque octet.' },
    { id: 'py-filtre', lang: 'python', lvl: 2, theme: 'Listes', title: 'Écarter les mesures aberrantes',
      goals: ['Parcourir une liste', 'Construire une nouvelle liste'],
      enonce: 'Écrire **filtrer(mesures, mini, maxi)** qui renvoie la liste des mesures comprises entre mini et maxi **inclus**, dans le même ordre.\nExemple : `filtrer([21.5, -99, 22.1, 85, 23], 0, 50)` → `[21.5, 22.1, 23]`.',
      starter: 'def filtrer(mesures, mini, maxi):\n    resultat = []\n    # à compléter\n    return resultat\n',
      tests: [{ after: 'print(filtrer([21.5, -99, 22.1, 85, 23], 0, 50))', expect: '[21.5, 22.1, 23]', hint: 'Ajoute avec resultat.append(m) les mesures qui vérifient mini <= m <= maxi.' },
        { after: 'print(filtrer([0, 50, 50.1], 0, 50))', expect: '[0, 50]', hint: 'Les bornes sont incluses : <= et non <.', hidden: true },
        { after: 'print(filtrer([], 0, 10))', expect: '[]', hint: 'Une liste vide doit donner une liste vide.', hidden: true }],
      solution: 'def filtrer(mesures, mini, maxi):\n    return [m for m in mesures if mini <= m <= maxi]\n',
      explain: 'La compréhension de liste [m for m in mesures if …] est l’écriture courte d’une boucle avec append.' },
    { id: 'py-glissante', lang: 'python', lvl: 2, theme: 'Filtrage numérique', title: 'Moyenne glissante',
      goals: ['Parcourir une liste par fenêtres', 'Arrondir avec round()'],
      enonce: 'Écrire **moyenne_glissante(valeurs, n)** qui renvoie la liste des moyennes des n valeurs consécutives, arrondies à 2 décimales.\nExemple : `moyenne_glissante([20, 21, 35, 22], 3)` → `[25.33, 26.0]`.',
      starter: 'def moyenne_glissante(valeurs, n):\n    sorties = []\n    # à compléter\n    return sorties\n',
      tests: [{ after: 'print(moyenne_glissante([20, 21, 35, 22], 3))', expect: '[25.33, 26.0]', hint: 'Il y a len(valeurs) − n + 1 fenêtres : for i in range(len(valeurs) - n + 1).' },
        { after: 'print(moyenne_glissante([1, 2, 3, 4, 5, 6], 2))', expect: '[1.5, 2.5, 3.5, 4.5, 5.5]', hint: 'Fenêtre : valeurs[i:i+n].', hidden: true },
        { after: 'print(moyenne_glissante([5, 5], 3))', expect: '[]', hint: 'Moins de n valeurs : aucune moyenne.', hidden: true }],
      solution: 'def moyenne_glissante(valeurs, n):\n    return [round(sum(valeurs[i:i + n]) / n, 2) for i in range(len(valeurs) - n + 1)]\n',
      explain: 'C’est le filtre passe-bas du cours de physique : chaque sortie lisse n mesures. Le découpage valeurs[i:i+n] donne la fenêtre courante.' },
    { id: 'py-json', lang: 'python', lvl: 2, theme: 'JSON, IoT', title: 'Lire un message JSON d’un capteur',
      goals: ['Utiliser le module json', 'Accéder aux clés d’un dictionnaire'],
      enonce: 'Chaque ligne lue est un message JSON publié par un capteur, par exemple `{"id": "S2", "t": 31.5, "h": 40}`. La dernière ligne vaut `FIN`.\nPour chaque message, afficher `S2 : 31.5 °C, 40 %` puis, si t > 30, une ligne `ALERTE S2`.',
      starter: 'import json\n\nligne = input()\nwhile ligne != "FIN":\n    # à compléter\n    ligne = input()\n',
      tests: [T('{"id": "S1", "t": 21.5, "h": 55}\nFIN\n', 'S1 : 21.5 °C, 55 %', 'json.loads(ligne) renvoie un dictionnaire : d["id"], d["t"], d["h"].'),
        T('{"id": "S2", "t": 31.5, "h": 40}\n{"id": "S3", "t": 30, "h": 41}\nFIN\n', 'S2 : 31.5 °C, 40 %\nALERTE S2\nS3 : 30 °C, 41 %', 'Alerte seulement si t est STRICTEMENT supérieure à 30.', true)],
      solution: 'import json\n\nligne = input()\nwhile ligne != "FIN":\n    d = json.loads(ligne)\n    print(f"{d[\'id\']} : {d[\'t\']} °C, {d[\'h\']} %")\n    if d["t"] > 30:\n        print("ALERTE", d["id"])\n    ligne = input()\n',
      explain: 'json.loads transforme le texte JSON en dictionnaire Python ; json.dumps fait l’inverse. C’est ce que fait un abonné MQTT qui reçoit des mesures.' },
    { id: 'py-erreurs', lang: 'python', lvl: 2, theme: 'Gestion des erreurs', title: 'Ignorer les valeurs invalides',
      goals: ['Intercepter une exception avec try / except', 'Continuer malgré une erreur'],
      enonce: 'Lire des valeurs jusqu’à la ligne `fin`. Chaque valeur valide (nombre) est ajoutée à la somme ; une valeur invalide affiche `valeur ignorée : xxx`. À la fin, afficher `somme=` suivi de la somme avec 1 décimale.',
      starter: 'somme = 0\nligne = input()\nwhile ligne != "fin":\n    # à compléter\n    ligne = input()\n',
      tests: [T('12\n3.5\nfin\n', 'somme=15.5', 'Convertis avec float(ligne) et ajoute à la somme.'), T('12\nabc\n3\nfin\n', 'valeur ignorée : abc\nsomme=15.0', 'Entoure la conversion d’un try: … except ValueError: …'), T('x\n\nfin\n', 'valeur ignorée : x\nvaleur ignorée : \nsomme=0.0', 'Une ligne vide est aussi invalide.', true)],
      solution: 'somme = 0\nligne = input()\nwhile ligne != "fin":\n    try:\n        somme += float(ligne)\n    except ValueError:\n        print("valeur ignorée :", ligne)\n    ligne = input()\nprint(f"somme={somme:.1f}")\n',
      explain: 'Sans try/except, la première valeur invalide arrête tout le programme (ValueError). On n’intercepte que l’erreur attendue, pas toutes les erreurs.' },
    { id: 'py-fichier', lang: 'python', lvl: 2, theme: 'Fichiers', title: 'Analyser un fichier CSV de mesures',
      goals: ['Ouvrir un fichier avec with open()', 'Découper une ligne avec split()'],
      enonce: 'Le fichier **mesures.csv** contient une ligne d’en-tête `date;valeur` puis une mesure par ligne. Afficher le nombre de mesures et la mesure maximale avec sa date :\n~~~text\n3 mesures\nmax 24.8 le 2026-12-01 10:00\n~~~',
      starter: 'with open("mesures.csv", encoding="utf-8") as f:\n    lignes = f.read().splitlines()\n# à compléter\n',
      files: { 'mesures.csv': 'date;valeur\n2026-12-01 08:00;21.5\n2026-12-01 09:00;23.1\n2026-12-01 10:00;24.8\n' },
      tests: [{ expect: '3 mesures\nmax 24.8 le 2026-12-01 10:00', hint: 'Ignore la première ligne (en-tête) : lignes[1:]. Chaque ligne : date, valeur = l.split(";").' },
        { files: { 'mesures.csv': 'date;valeur\n2026-12-02 14:00;30.2\n2026-12-02 15:00;31.0\n2026-12-02 16:00;29.9\n2026-12-02 17:00;12\n' }, expect: '4 mesures\nmax 31.0 le 2026-12-02 15:00', hint: 'Compare des nombres (float), pas des chaînes : "12" > "100" est vrai en texte !', hidden: true }],
      solution: 'with open("mesures.csv", encoding="utf-8") as f:\n    lignes = f.read().splitlines()\ndonnees = [l.split(";") for l in lignes[1:] if l]\nprint(len(donnees), "mesures")\ndate, val = max(donnees, key=lambda x: float(x[1]))\nprint("max", val, "le", date)\n',
      explain: 'with open(...) ferme le fichier automatiquement. Comparer des chaînes de chiffres donne l’ordre alphabétique : on convertit toujours en float avant de comparer.' },
    { id: 'py-crc', lang: 'python', lvl: 3, theme: 'Modbus, bits', title: 'Calculer le CRC Modbus RTU',
      goals: ['Implémenter un algorithme bit à bit', 'Utiliser ^, >> et & sur des entiers'],
      enonce: 'Écrire **crc16_modbus(octets)** (liste d’entiers 0-255) qui renvoie le CRC-16 Modbus :\n1. crc = 0xFFFF ;\n2. pour chaque octet : crc ^= octet, puis 8 fois : si le bit 0 vaut 1, crc = (crc >> 1) ^ 0xA001, sinon crc >>= 1.\nExemple : trame `01 03 00 00 00 0A` → CRC **0xCDC5** (transmis C5 puis CD).',
      starter: 'def crc16_modbus(octets):\n    crc = 0xFFFF\n    # à compléter\n    return crc\n',
      tests: [{ after: 'print(hex(crc16_modbus([0x01, 0x03, 0x00, 0x00, 0x00, 0x0A])))', expect: '0xcdc5', hint: 'Pour chaque octet : crc ^= o, puis une boucle de 8 tours.' },
        { after: 'print(hex(crc16_modbus([0x11, 0x03, 0x00, 0x6B, 0x00, 0x03])))', expect: '0x8776', hint: 'Teste le bit 0 avec crc & 1 AVANT de décaler.', hidden: true },
        { after: 'print(hex(crc16_modbus([])))', expect: '0xffff', hint: 'Sans octet, le CRC reste à sa valeur initiale.', hidden: true }],
      solution: 'def crc16_modbus(octets):\n    crc = 0xFFFF\n    for o in octets:\n        crc ^= o\n        for _ in range(8):\n            if crc & 1:\n                crc = (crc >> 1) ^ 0xA001\n            else:\n                crc >>= 1\n    return crc\n',
      explain: 'Le CRC est envoyé octet de poids faible en premier : 0xCDC5 → C5 CD en fin de trame. Le récepteur recalcule le CRC : s’il diffère, la trame est rejetée.' },
    { id: 'py-mqtt', lang: 'python', lvl: 3, theme: 'MQTT', title: 'Correspondance des jokers MQTT',
      goals: ['Découper une chaîne avec split("/")', 'Raisonner niveau par niveau'],
      enonce: 'Écrire **correspond(filtre, topic)** qui renvoie True si le topic correspond au filtre d’abonnement MQTT : `+` remplace exactement un niveau, `#` (en dernier) remplace tous les niveaux restants (y compris aucun).',
      starter: 'def correspond(filtre, topic):\n    f = filtre.split("/")\n    t = topic.split("/")\n    # à compléter\n    return False\n',
      tests: [{ after: 'print(correspond("serres/+/temp", "serres/2/temp"), correspond("serres/+/temp", "serres/2/hum"))', expect: 'True False', hint: 'Compare niveau par niveau : égal, ou « + ».' },
        { after: 'print(correspond("serres/#", "serres/2/vanne/cmd"), correspond("serres/#", "serres"))', expect: 'True True', hint: '« # » accepte tout ce qui reste, même rien.' },
        { after: 'print(correspond("serres/+", "serres/2/temp"), correspond("a/b", "a/b/c"))', expect: 'False False', hint: 'Sans #, il faut exactement le même nombre de niveaux.', hidden: true },
        { after: 'print(correspond("+/1/#", "serres/1/temp"), correspond("#", "x/y"))', expect: 'True True', hint: 'Le # seul accepte tout.', hidden: true }],
      solution: 'def correspond(filtre, topic):\n    f = filtre.split("/")\n    t = topic.split("/")\n    for i, niv in enumerate(f):\n        if niv == "#":\n            return True\n        if i >= len(t) or (niv != "+" and niv != t[i]):\n            return False\n    return len(f) == len(t)\n',
      explain: 'C’est l’algorithme qu’applique le broker pour chaque abonnement. Remarque : « serres/# » reçoit aussi le topic « serres » lui-même.' },
    { id: 'py-classe', lang: 'python', lvl: 3, theme: 'Classes', title: 'Classe Capteur',
      goals: ['Définir une classe et son constructeur __init__', 'Écrire des méthodes qui utilisent self'],
      enonce: 'Écrire la classe **Capteur** :\n- constructeur `Capteur(nom, seuil)` ; une liste `mesures` vide ;\n- `ajouter(v)` ajoute une mesure ;\n- `moyenne()` renvoie la moyenne (0 si aucune mesure) ;\n- `alertes()` renvoie le nombre de mesures **strictement** supérieures au seuil.',
      starter: 'class Capteur:\n    def __init__(self, nom, seuil):\n        pass\n',
      tests: [{ after: 'c = Capteur("T1", 30)\nfor v in (21, 31, 35):\n    c.ajouter(v)\nprint(c.nom, round(c.moyenne(), 2), c.alertes())', expect: 'T1 29.0 2', hint: 'Dans __init__ : self.nom = nom, self.seuil = seuil, self.mesures = [].' },
        { after: 'print(Capteur("X", 10).moyenne(), Capteur("X", 10).alertes())', expect: '0 0', hint: 'Sans mesure, évite la division par zéro : return 0.', hidden: true },
        { after: 'a = Capteur("A", 0)\nb = Capteur("B", 0)\na.ajouter(5)\nprint(len(a.mesures), len(b.mesures))', expect: '1 0', hint: 'La liste doit être créée dans __init__ (une par objet), pas en attribut de classe.', hidden: true }],
      solution: 'class Capteur:\n    def __init__(self, nom, seuil):\n        self.nom = nom\n        self.seuil = seuil\n        self.mesures = []\n\n    def ajouter(self, v):\n        self.mesures.append(v)\n\n    def moyenne(self):\n        return sum(self.mesures) / len(self.mesures) if self.mesures else 0\n\n    def alertes(self):\n        return sum(1 for v in self.mesures if v > self.seuil)\n',
      explain: 'Chaque objet a ses propres attributs (self.mesures). Le piège classique : une liste déclarée au niveau de la classe serait partagée par tous les capteurs.' },

    /* ============================== C / C++ ============================== */
    { id: 'cpp-types', lang: 'cpp', lvl: 1, theme: 'Variables et types', title: 'Division entière et réelle',
      goals: ['Lire avec cin, afficher avec cout', 'Distinguer int et double'],
      enonce: 'Lire deux entiers **a** et **b** (b ≠ 0) et afficher sur 4 lignes : la somme, le produit, la **division entière** a / b et la **division réelle** avec 2 décimales.\nPour 7 et 2 :\n~~~text\n9\n14\n3\n3.50\n~~~',
      starter: '#include <iostream>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    int a, b;\n    cin >> a >> b;\n    // à compléter\n    return 0;\n}\n',
      tests: [T('7 2\n', '9\n14\n3\n3.50', 'Pour la division réelle, convertis : (double)a / b. Format : fixed << setprecision(2).'), T('-9 4\n', '-5\n-36\n-2\n-2.25', 'La division entière tronque vers zéro : -9 / 4 = -2.', true)],
      solution: '#include <iostream>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    int a, b;\n    cin >> a >> b;\n    cout << a + b << endl;\n    cout << a * b << endl;\n    cout << a / b << endl;\n    cout << fixed << setprecision(2) << (double)a / b << endl;\n    return 0;\n}\n',
      explain: 'Entre deux int, / est une division entière. Il suffit qu’un opérande soit double pour obtenir une division réelle.' },
    { id: 'cpp-mention', lang: 'cpp', lvl: 1, theme: 'Conditions', title: 'Mention au BTS',
      goals: ['if / else if / else', 'Opérateurs de comparaison'],
      enonce: 'Lire une note sur 20 (réel) et afficher : `Ajourne` (< 10), `Passable` (< 12), `Assez bien` (< 14), `Bien` (< 16), `Tres bien` sinon.',
      starter: '#include <iostream>\nusing namespace std;\n\nint main() {\n    double note;\n    cin >> note;\n    // à compléter\n    return 0;\n}\n',
      tests: [T('9.5\n', 'Ajourne', 'note < 10 → Ajourne.'), T('12\n', 'Assez bien', '12 n’est pas < 12 : c’est Assez bien.'), T('16\n', 'Tres bien', '16 → Tres bien.', true), T('15.99\n', 'Bien', '15.99 < 16 → Bien.', true)],
      solution: '#include <iostream>\nusing namespace std;\n\nint main() {\n    double note;\n    cin >> note;\n    if (note < 10) cout << "Ajourne" << endl;\n    else if (note < 12) cout << "Passable" << endl;\n    else if (note < 14) cout << "Assez bien" << endl;\n    else if (note < 16) cout << "Bien" << endl;\n    else cout << "Tres bien" << endl;\n    return 0;\n}\n',
      explain: 'Chaque else if n’est testé que si les conditions précédentes sont fausses : inutile d’écrire note >= 10 && note < 12.' },
    { id: 'cpp-table', lang: 'cpp', lvl: 1, theme: 'Boucles', title: 'Table de multiplication',
      goals: ['Boucle for', 'Affichage formaté'],
      enonce: 'Lire un entier n et afficher sa table de 1 à 10 au format `3 x 4 = 12`, une ligne par produit.',
      starter: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    // à compléter\n    return 0;\n}\n',
      tests: [T('3\n', '3 x 1 = 3\n3 x 2 = 6\n3 x 3 = 9\n3 x 4 = 12\n3 x 5 = 15\n3 x 6 = 18\n3 x 7 = 21\n3 x 8 = 24\n3 x 9 = 27\n3 x 10 = 30', 'for (int i = 1; i <= 10; i++)'), T('7\n', '7 x 1 = 7\n7 x 2 = 14\n7 x 3 = 21\n7 x 4 = 28\n7 x 5 = 35\n7 x 6 = 42\n7 x 7 = 49\n7 x 8 = 56\n7 x 9 = 63\n7 x 10 = 70', 'La boucle va jusqu’à 10 inclus (<=).', true)],
      solution: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    for (int i = 1; i <= 10; i++)\n        cout << n << " x " << i << " = " << n * i << endl;\n    return 0;\n}\n',
      explain: 'La boucle for regroupe initialisation, condition et incrémentation. Attention à < 10 qui oublierait la dernière ligne.' },
    { id: 'cpp-pgcd', lang: 'cpp', lvl: 2, theme: 'Fonctions', title: 'Fonction PGCD (algorithme d’Euclide)',
      goals: ['Déclarer une fonction avec paramètres et valeur de retour', 'Boucle while'],
      enonce: 'Écrire la fonction **int pgcd(int a, int b)** (algorithme d’Euclide : tant que b ≠ 0, (a, b) ← (b, a % b)). Le main lit deux entiers et affiche le PGCD.',
      starter: '#include <iostream>\nusing namespace std;\n\nint pgcd(int a, int b) {\n    // à compléter\n    return a;\n}\n\nint main() {\n    int a, b;\n    cin >> a >> b;\n    cout << pgcd(a, b) << endl;\n    return 0;\n}\n',
      tests: [T('48 18\n', '6', 'while (b != 0) { int r = a % b; a = b; b = r; }'), T('17 5\n', '1', 'Nombres premiers entre eux → 1.', true), T('0 9\n', '9', 'pgcd(0, 9) = 9.', true)],
      solution: '#include <iostream>\nusing namespace std;\n\nint pgcd(int a, int b) {\n    while (b != 0) {\n        int r = a % b;\n        a = b;\n        b = r;\n    }\n    return a;\n}\n\nint main() {\n    int a, b;\n    cin >> a >> b;\n    cout << pgcd(a, b) << endl;\n    return 0;\n}\n',
      explain: 'Une variable temporaire (r) est indispensable : sinon on écrase a avant de l’utiliser.' },
    { id: 'cpp-tableau', lang: 'cpp', lvl: 2, theme: 'Tableaux', title: 'Maximum et position dans un tableau',
      goals: ['Remplir un tableau', 'Parcourir avec un indice'],
      enonce: 'Lire n (≤ 100) puis n entiers dans un tableau. Afficher `max=… indice=…` (premier indice du maximum, en partant de 0).',
      starter: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int n, t[100];\n    cin >> n;\n    for (int i = 0; i < n; i++) cin >> t[i];\n    // à compléter\n    return 0;\n}\n',
      tests: [T('5\n3 9 2 9 1\n', 'max=9 indice=1', 'Garde le premier maximum : utilise > et non >=.'), T('3\n-5 -2 -8\n', 'max=-2 indice=1', 'Initialise le max avec t[0], pas avec 0.', true), T('1\n42\n', 'max=42 indice=0', 'Un seul élément.', true)],
      solution: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int n, t[100];\n    cin >> n;\n    for (int i = 0; i < n; i++) cin >> t[i];\n    int im = 0;\n    for (int i = 1; i < n; i++)\n        if (t[i] > t[im]) im = i;\n    cout << "max=" << t[im] << " indice=" << im << endl;\n    return 0;\n}\n',
      explain: 'Mémoriser l’indice suffit : la valeur se retrouve avec t[im]. Initialiser le maximum à 0 est faux dès que toutes les valeurs sont négatives.' },
    { id: 'c-pointeurs', lang: 'c', lvl: 2, theme: 'Pointeurs (C)', title: 'Échanger deux variables par pointeurs',
      goals: ['Passer l’adresse d’une variable (&)', 'Déréférencer un pointeur (*)'],
      enonce: 'En **C**, écrire **void echanger(int *a, int *b)** qui échange les valeurs pointées. Le main lit deux entiers, appelle echanger(&x, &y) et affiche `x=… y=…`.',
      starter: '#include <stdio.h>\n\nvoid echanger(int *a, int *b) {\n    // à compléter\n}\n\nint main(void) {\n    int x, y;\n    scanf("%d %d", &x, &y);\n    echanger(&x, &y);\n    printf("x=%d y=%d\\n", x, y);\n    return 0;\n}\n',
      tests: [T('3 8\n', 'x=8 y=3', 'int tmp = *a; *a = *b; *b = tmp;'), T('-1 0\n', 'x=0 y=-1', 'Échange aussi les négatifs.', true)],
      solution: '#include <stdio.h>\n\nvoid echanger(int *a, int *b) {\n    int tmp = *a;\n    *a = *b;\n    *b = tmp;\n}\n\nint main(void) {\n    int x, y;\n    scanf("%d %d", &x, &y);\n    echanger(&x, &y);\n    printf("x=%d y=%d\\n", x, y);\n    return 0;\n}\n',
      explain: 'En C les paramètres sont copiés : pour modifier les variables de l’appelant, on transmet leurs adresses. *a désigne la variable pointée.' },
    { id: 'cpp-references', lang: 'cpp', lvl: 2, theme: 'Références (C++)', title: 'Conversion de température par références',
      goals: ['Passage par référence (&)', 'Renvoyer plusieurs résultats'],
      enonce: 'Écrire **void convertir(double c, double &f, double &k)** : f = c × 9/5 + 32 et k = c + 273.15. Le main lit c et affiche `F=… K=…` avec 2 décimales.',
      starter: '#include <iostream>\n#include <iomanip>\nusing namespace std;\n\nvoid convertir(double c, double &f, double &k) {\n    // à compléter\n}\n\nint main() {\n    double c, f, k;\n    cin >> c;\n    convertir(c, f, k);\n    cout << fixed << setprecision(2) << "F=" << f << " K=" << k << endl;\n    return 0;\n}\n',
      tests: [T('100\n', 'F=212.00 K=373.15', 'f = c * 9 / 5 + 32 ; avec c double, la division est réelle.'), T('-40\n', 'F=-40.00 K=233.15', '−40 °C = −40 °F.', true)],
      solution: '#include <iostream>\n#include <iomanip>\nusing namespace std;\n\nvoid convertir(double c, double &f, double &k) {\n    f = c * 9 / 5 + 32;\n    k = c + 273.15;\n}\n\nint main() {\n    double c, f, k;\n    cin >> c;\n    convertir(c, f, k);\n    cout << fixed << setprecision(2) << "F=" << f << " K=" << k << endl;\n    return 0;\n}\n',
      explain: 'Une référence est un autre nom pour la variable de l’appelant : même effet qu’un pointeur, sans * ni &.' },
    { id: 'cpp-struct', lang: 'cpp', lvl: 2, theme: 'Structures', title: 'Structure Mesure',
      goals: ['Définir une struct', 'Utiliser un tableau de structures'],
      enonce: 'Définir `struct Mesure { string capteur; double valeur; };`. Lire n puis n couples « nom valeur » et afficher la mesure maximale : `T2 31.5`.',
      starter: '#include <iostream>\n#include <string>\nusing namespace std;\n\nstruct Mesure {\n    string capteur;\n    double valeur;\n};\n\nint main() {\n    int n;\n    cin >> n;\n    // à compléter\n    return 0;\n}\n',
      tests: [T('3\nT1 21.5\nT2 31.5\nT3 19\n', 'T2 31.5', 'Mesure m[50]; puis cin >> m[i].capteur >> m[i].valeur;'), T('2\nA -3\nB -7\n', 'A -3', 'Initialise le max avec la première mesure.', true)],
      solution: '#include <iostream>\n#include <string>\nusing namespace std;\n\nstruct Mesure {\n    string capteur;\n    double valeur;\n};\n\nint main() {\n    int n;\n    cin >> n;\n    Mesure m[50];\n    for (int i = 0; i < n; i++) cin >> m[i].capteur >> m[i].valeur;\n    Mesure best = m[0];\n    for (int i = 1; i < n; i++)\n        if (m[i].valeur > best.valeur) best = m[i];\n    cout << best.capteur << " " << best.valeur << endl;\n    return 0;\n}\n',
      explain: 'Une struct regroupe des données liées ; l’affectation best = m[i] copie tous les champs d’un coup.' },
    { id: 'cpp-thermostat', lang: 'cpp', lvl: 3, theme: 'Classes', title: 'Classe Thermostat (TOR avec hystérésis)',
      goals: ['Écrire une classe avec attributs privés', 'Constructeur et méthodes', 'Modéliser une régulation'],
      enonce: 'Écrire la classe **Thermostat** : constructeur `Thermostat(double consigne, double h)` ; méthode `bool maj(double t)` qui renvoie l’état de la chauffe : elle **s’allume** si t < consigne − h, **s’éteint** si t > consigne + h, et sinon **garde son état** (éteinte au départ).\nLe main (fourni) lit la consigne, h, n puis n températures et affiche ON / OFF pour chacune.',
      starter: '#include <iostream>\nusing namespace std;\n\nclass Thermostat {\n    // à compléter\n};\n\nint main() {\n    double c, h; int n;\n    cin >> c >> h >> n;\n    Thermostat th(c, h);\n    for (int i = 0; i < n; i++) {\n        double t; cin >> t;\n        cout << (th.maj(t) ? "ON" : "OFF") << endl;\n    }\n    return 0;\n}\n',
      tests: [T('20 0.5 5\n19 19.8 20.6 20.2 19.4\n', 'ON\nON\nOFF\nOFF\nON', 'Un attribut bool chauffe (false au départ) mémorise l’état entre deux appels.'), T('20 1 3\n20 20 21.5\n', 'OFF\nOFF\nOFF', 'Entre les deux seuils, l’état ne change pas.', true)],
      solution: '#include <iostream>\nusing namespace std;\n\nclass Thermostat {\n    double consigne, h;\n    bool chauffe;\npublic:\n    Thermostat(double c, double hy) : consigne(c), h(hy), chauffe(false) {}\n    bool maj(double t) {\n        if (t < consigne - h) chauffe = true;\n        else if (t > consigne + h) chauffe = false;\n        return chauffe;\n    }\n};\n\nint main() {\n    double c, h; int n;\n    cin >> c >> h >> n;\n    Thermostat th(c, h);\n    for (int i = 0; i < n; i++) {\n        double t; cin >> t;\n        cout << (th.maj(t) ? "ON" : "OFF") << endl;\n    }\n    return 0;\n}\n',
      explain: 'L’objet garde son état (chauffe) entre deux appels : c’est la mémoire qui crée l’hystérésis du thermostat tout-ou-rien.' },
    { id: 'cpp-dynamique', lang: 'cpp', lvl: 3, theme: 'Allocation mémoire', title: 'Tableau dynamique avec new / delete[]',
      goals: ['Allouer un tableau de taille choisie à l’exécution', 'Libérer la mémoire'],
      enonce: 'Lire n, **allouer** un tableau de n double avec `new`, lire les n valeurs, afficher la moyenne (2 décimales) puis **libérer** la mémoire avec `delete[]`.',
      starter: '#include <iostream>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    // double *t = …\n    return 0;\n}\n',
      tests: [T('4\n1 2 3 4\n', '2.50', 'double *t = new double[n]; … delete[] t;'), T('3\n10 20 33\n', '21.00', 'cout << fixed << setprecision(2)', true)],
      check: (code) => /new\s+double\s*\[/.test(code) && /delete\s*\[\]/.test(code) ? null : 'Utilise new double[n] pour l’allocation ET delete[] pour la libération.',
      solution: '#include <iostream>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    double *t = new double[n];\n    double s = 0;\n    for (int i = 0; i < n; i++) { cin >> t[i]; s += t[i]; }\n    cout << fixed << setprecision(2) << s / n << endl;\n    delete[] t;\n    return 0;\n}\n',
      explain: 'new[] réserve la mémoire sur le tas ; chaque new[] doit avoir son delete[] sinon c’est une fuite mémoire. En C++ moderne on préfère vector<double>.' },
    { id: 'c-bits', lang: 'c', lvl: 2, theme: 'Opérations bit à bit', title: 'Masques sur un registre',
      goals: ['Tester, mettre à 1 et à 0 un bit', 'Afficher en hexadécimal'],
      enonce: 'Lire un octet `r` (0-255, en décimal). Afficher l’état du **bit 3**, puis mettre le **bit 6 à 1**, le **bit 0 à 0**, et afficher le registre en hexadécimal sur 2 chiffres :\n~~~text\nbit3=1\nr=0x48\n~~~\n(pour r = 9).',
      starter: '#include <stdio.h>\n\nint main(void) {\n    unsigned int r;\n    scanf("%u", &r);\n    // à compléter\n    return 0;\n}\n',
      tests: [T('9\n', 'bit3=1\nr=0x48', '(r >> 3) & 1 donne le bit 3 ; r |= (1 << 6) ; r &= ~1u.'), T('255\n', 'bit3=1\nr=0xFE', 'Le bit 6 était déjà à 1 : |= ne change rien.', true), T('0\n', 'bit3=0\nr=0x40', 'printf("r=0x%02X\\n", r & 0xFF)', true)],
      solution: '#include <stdio.h>\n\nint main(void) {\n    unsigned int r;\n    scanf("%u", &r);\n    printf("bit3=%u\\n", (r >> 3) & 1);\n    r |= (1u << 6);\n    r &= ~1u;\n    printf("r=0x%02X\\n", r & 0xFF);\n    return 0;\n}\n',
      explain: 'OU (|) met à 1, ET avec le complément (& ~) met à 0, décalage + ET 1 lit un bit : c’est le quotidien de la programmation des microcontrôleurs.' },
    { id: 'cpp-assert', lang: 'cpp', lvl: 2, theme: 'Assertions et tests unitaires', title: 'Valider une adresse Modbus (assert)',
      goals: ['Écrire une fonction testable', 'Comprendre assert'],
      enonce: 'Écrire **bool adresseValide(int a)** : une adresse d’esclave Modbus est valide de **1 à 247**. **N’écris pas de main** : les tests ajoutent un main qui utilise `assert(...)` (le programme s’arrête si une assertion est fausse).',
      starter: '#include <cassert>\n#include <iostream>\nusing namespace std;\n\nbool adresseValide(int a) {\n    // à compléter\n    return false;\n}\n',
      tests: [{ harness: 'int main() { assert(adresseValide(1)); assert(adresseValide(247)); std::cout << "OK" << std::endl; }', expect: 'OK', hint: 'return a >= 1 && a <= 247;' },
        { harness: 'int main() { assert(!adresseValide(0)); assert(!adresseValide(248)); assert(!adresseValide(-3)); std::cout << "OK" << std::endl; }', expect: 'OK', hint: '0 est l’adresse de diffusion et 248-255 sont réservées : invalides.', hidden: true }],
      solution: '#include <cassert>\n#include <iostream>\nusing namespace std;\n\nbool adresseValide(int a) {\n    return a >= 1 && a <= 247;\n}\n',
      explain: 'assert(condition) arrête le programme si la condition est fausse : c’est la base des tests unitaires. Les valeurs limites (0, 1, 247, 248) sont les plus importantes à tester.' },
    { id: 'cpp-fichier', lang: 'cpp', lvl: 3, theme: 'Fichiers', title: 'Lire un fichier de mesures (ifstream)',
      goals: ['Ouvrir un fichier avec ifstream', 'Lire jusqu’à la fin du fichier', 'Gérer un fichier absent'],
      enonce: 'Le fichier **mesures.txt** contient une mesure par ligne. Afficher `n=…` puis `moyenne=…` (1 décimale). Si le fichier ne s’ouvre pas, afficher `ERREUR fichier` et renvoyer 1.',
      starter: '#include <iostream>\n#include <fstream>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    ifstream f("mesures.txt");\n    // à compléter\n    return 0;\n}\n',
      files: { 'mesures.txt': '21.5\n23\n19.5\n' },
      tests: [{ expect: 'n=3\nmoyenne=21.3', hint: 'while (f >> v) { s += v; n++; }' },
        { files: { 'mesures.txt': '10\n20\n' }, expect: 'n=2\nmoyenne=15.0', hint: 'fixed << setprecision(1).', hidden: true },
        { files: {}, expect: 'ERREUR fichier', hint: 'if (!f) { cout << "ERREUR fichier" << endl; return 1; }', hidden: true, anyExit: true }],
      solution: '#include <iostream>\n#include <fstream>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    ifstream f("mesures.txt");\n    if (!f) { cout << "ERREUR fichier" << endl; return 1; }\n    double v, s = 0; int n = 0;\n    while (f >> v) { s += v; n++; }\n    cout << "n=" << n << endl;\n    cout << fixed << setprecision(1) << "moyenne=" << (n ? s / n : 0) << endl;\n    return 0;\n}\n',
      explain: 'while (f >> v) s’arrête à la fin du fichier ou sur une valeur illisible. Toujours tester l’ouverture : un fichier absent est une erreur courante en production.' },

    /* ============================== SQL ============================== */
    { id: 'sql-select', lang: 'sql', db: 'serre', lvl: 1, theme: 'SELECT, WHERE, ORDER BY', title: 'Capteurs de température',
      goals: ['Choisir des colonnes', 'Filtrer avec WHERE', 'Trier avec ORDER BY'],
      enonce: 'Afficher l’**idCapteur** et l’**adresseModbus** des capteurs de type **temperature**, triés par adresse croissante.',
      starter: 'SELECT \nFROM Capteur\n;',
      tests: [{ kind: 'query', expectSql: "SELECT idCapteur, adresseModbus FROM Capteur WHERE type = 'temperature' ORDER BY adresseModbus", ordered: true, hint: "WHERE type = 'temperature' (texte entre apostrophes) puis ORDER BY adresseModbus." }],
      solution: "SELECT idCapteur, adresseModbus\nFROM Capteur\nWHERE type = 'temperature'\nORDER BY adresseModbus;",
      explain: 'Les chaînes s’écrivent entre apostrophes. ORDER BY trie en croissant par défaut (ASC).' },
    { id: 'sql-recent', lang: 'sql', db: 'serre', lvl: 1, theme: 'ORDER BY, LIMIT', title: 'Les 3 dernières mesures du capteur 1',
      goals: ['Tri décroissant', 'Limiter le nombre de lignes'],
      enonce: 'Afficher la **valeur** et l’**horodatage** des **3 mesures les plus récentes** du capteur 1.',
      starter: 'SELECT valeur, horodatage\nFROM Mesure\n;',
      tests: [{ kind: 'query', expectSql: 'SELECT valeur, horodatage FROM Mesure WHERE idCapteur = 1 ORDER BY horodatage DESC LIMIT 3', ordered: true, hint: 'ORDER BY horodatage DESC puis LIMIT 3.' }],
      solution: 'SELECT valeur, horodatage\nFROM Mesure\nWHERE idCapteur = 1\nORDER BY horodatage DESC\nLIMIT 3;',
      explain: 'DESC = décroissant (du plus récent au plus ancien). LIMIT (MySQL, SQLite) garde les premières lignes du résultat trié.' },
    { id: 'sql-count', lang: 'sql', db: 'badge', lvl: 1, theme: 'COUNT', title: 'Nombre de passages refusés',
      goals: ['Compter des lignes avec COUNT(*)'],
      enonce: 'Combien de **passages refusés** (autorise = 0) ont été enregistrés ? Une seule valeur attendue.',
      starter: 'SELECT \nFROM Passage\n;',
      tests: [{ kind: 'query', expectSql: 'SELECT COUNT(*) FROM Passage WHERE autorise = 0', hint: 'SELECT COUNT(*) FROM Passage WHERE autorise = 0;' }],
      solution: 'SELECT COUNT(*) AS refus\nFROM Passage\nWHERE autorise = 0;',
      explain: 'COUNT(*) compte les lignes qui restent après le WHERE. AS donne un nom lisible à la colonne.' },
    { id: 'sql-join', lang: 'sql', db: 'serre', lvl: 2, theme: 'JOIN', title: 'Mesures chaudes avec le nom de la serre',
      goals: ['Joindre trois tables', 'Utiliser les clés étrangères'],
      enonce: 'Afficher le **nom de la serre**, la **valeur** et l’**horodatage** des mesures de **température** supérieures à **20**.',
      starter: 'SELECT Serre.nom, Mesure.valeur, Mesure.horodatage\nFROM Mesure\n;',
      tests: [{ kind: 'query', expectSql: "SELECT Serre.nom, Mesure.valeur, Mesure.horodatage FROM Mesure JOIN Capteur ON Mesure.idCapteur = Capteur.idCapteur JOIN Serre ON Capteur.idSerre = Serre.idSerre WHERE Capteur.type = 'temperature' AND Mesure.valeur > 20", hint: 'Deux JOIN … ON (Mesure → Capteur → Serre), et ne garde que les capteurs de type « temperature » : sinon l’humidité (65 %) et le CO2 (850 ppm) passent aussi le filtre > 20.' }],
      solution: "SELECT Serre.nom, Mesure.valeur, Mesure.horodatage\nFROM Mesure\nJOIN Capteur ON Mesure.idCapteur = Capteur.idCapteur\nJOIN Serre ON Capteur.idSerre = Serre.idSerre\nWHERE Capteur.type = 'temperature' AND Mesure.valeur > 20;",
      explain: 'Chaque JOIN suit une clé étrangère. Sans la condition sur le type, les mesures d’humidité (65, 62…) ou de CO2 seraient aussi retenues.' },
    { id: 'sql-group', lang: 'sql', db: 'serre', lvl: 2, theme: 'GROUP BY, AVG', title: 'Moyenne par type de capteur',
      goals: ['Regrouper avec GROUP BY', 'Calculer une moyenne avec AVG'],
      enonce: 'Afficher pour chaque **type** de capteur la **moyenne** de ses mesures, arrondie à 1 décimale (ROUND), triée par type.',
      starter: 'SELECT Capteur.type, \nFROM Mesure\nJOIN Capteur ON Mesure.idCapteur = Capteur.idCapteur\n;',
      tests: [{ kind: 'query', expectSql: 'SELECT Capteur.type, ROUND(AVG(Mesure.valeur), 1) FROM Mesure JOIN Capteur ON Mesure.idCapteur = Capteur.idCapteur GROUP BY Capteur.type ORDER BY Capteur.type', ordered: true, hint: 'GROUP BY Capteur.type, et ROUND(AVG(Mesure.valeur), 1).' }],
      solution: 'SELECT Capteur.type, ROUND(AVG(Mesure.valeur), 1) AS moyenne\nFROM Mesure\nJOIN Capteur ON Mesure.idCapteur = Capteur.idCapteur\nGROUP BY Capteur.type\nORDER BY Capteur.type;',
      explain: 'GROUP BY fabrique un groupe par type ; AVG calcule une moyenne par groupe. Toute colonne affichée hors fonction d’agrégat doit figurer dans le GROUP BY.' },
    { id: 'sql-refus', lang: 'sql', db: 'badge', lvl: 2, theme: 'JOIN', title: 'Qui a été refusé, et à quelle porte ?',
      goals: ['Joindre quatre tables', 'Trier un journal'],
      enonce: 'Afficher **nom**, **prénom**, **libellé de la porte** et **dateHeure** de chaque passage **refusé**, du plus ancien au plus récent.',
      starter: 'SELECT Salarie.nom, Salarie.prenom, Porte.libelle, Passage.dateHeure\nFROM Passage\n;',
      tests: [{ kind: 'query', expectSql: 'SELECT Salarie.nom, Salarie.prenom, Porte.libelle, Passage.dateHeure FROM Passage JOIN Badge ON Passage.uid = Badge.uid JOIN Salarie ON Badge.idSalarie = Salarie.idSalarie JOIN Porte ON Passage.idPorte = Porte.idPorte WHERE Passage.autorise = 0 ORDER BY Passage.dateHeure', ordered: true, hint: 'Passage → Badge (uid) → Salarie (idSalarie), et Passage → Porte (idPorte).' }],
      solution: 'SELECT Salarie.nom, Salarie.prenom, Porte.libelle, Passage.dateHeure\nFROM Passage\nJOIN Badge ON Passage.uid = Badge.uid\nJOIN Salarie ON Badge.idSalarie = Salarie.idSalarie\nJOIN Porte ON Passage.idPorte = Porte.idPorte\nWHERE Passage.autorise = 0\nORDER BY Passage.dateHeure;',
      explain: 'C’est la requête d’audit d’un contrôle d’accès : elle relie le journal (Passage) aux personnes via le badge.' },
    { id: 'sql-insert', lang: 'sql', db: 'serre', lvl: 2, theme: 'INSERT', title: 'Enregistrer une nouvelle mesure',
      goals: ['Insérer une ligne', 'Laisser la base générer la clé (AUTO_INCREMENT)'],
      enonce: 'Le capteur **1** vient de mesurer **22.4** le **2026-12-03 08:00:00**. Insérer cette mesure (sans préciser idMesure).',
      starter: 'INSERT INTO Mesure \n;',
      tests: [{ kind: 'state', checkSql: 'SELECT valeur, horodatage, idCapteur FROM Mesure ORDER BY idMesure DESC LIMIT 1', hint: "INSERT INTO Mesure (valeur, horodatage, idCapteur) VALUES (22.4, '2026-12-03 08:00:00', 1);" },
        { kind: 'state', checkSql: 'SELECT COUNT(*) FROM Mesure', hint: 'Une seule ligne doit être ajoutée.', hidden: true }],
      solution: "INSERT INTO Mesure (valeur, horodatage, idCapteur)\nVALUES (22.4, '2026-12-03 08:00:00', 1);",
      explain: 'Nommer les colonnes rend l’INSERT indépendant de l’ordre des colonnes et permet de laisser idMesure à la base.' },
    { id: 'sql-update', lang: 'sql', db: 'badge', lvl: 2, theme: 'UPDATE', title: 'Désactiver un badge',
      goals: ['Modifier des lignes ciblées', 'Utiliser une sous-requête'],
      enonce: 'Le salarié **Petit** a perdu son badge : passer son badge à **actif = 0**, sans connaître son uid à l’avance (sous-requête sur Salarie).',
      starter: 'UPDATE Badge\nSET \n;',
      tests: [{ kind: 'state', checkSql: 'SELECT uid, actif FROM Badge ORDER BY uid', hint: "UPDATE Badge SET actif = 0 WHERE idSalarie = (SELECT idSalarie FROM Salarie WHERE nom = 'Petit');" }],
      solution: "UPDATE Badge\nSET actif = 0\nWHERE idSalarie = (SELECT idSalarie FROM Salarie WHERE nom = 'Petit');",
      explain: 'Sans WHERE, UPDATE modifie TOUTES les lignes : c’est l’erreur la plus dangereuse en SQL. Le test vérifie que seuls les badges de Petit changent.' },
    { id: 'sql-delete', lang: 'sql', db: 'parc', lvl: 2, theme: 'DELETE', title: 'Purger les petites interventions',
      goals: ['Supprimer des lignes avec une condition'],
      enonce: 'Supprimer les interventions de **moins de 15 minutes**.',
      starter: 'DELETE FROM Intervention\n;',
      tests: [{ kind: 'state', checkSql: 'SELECT idInter FROM Intervention ORDER BY idInter', hint: 'DELETE FROM Intervention WHERE duree < 15;' }],
      solution: 'DELETE FROM Intervention\nWHERE duree < 15;',
      explain: 'Comme pour UPDATE, toujours écrire le WHERE (et le tester d’abord avec un SELECT … WHERE identique).' },
    { id: 'sql-having', lang: 'sql', db: 'parc', lvl: 3, theme: 'GROUP BY, HAVING', title: 'Techniciens les plus sollicités',
      goals: ['Filtrer des groupes avec HAVING', 'Joindre puis agréger'],
      enonce: 'Afficher le **nom** des techniciens et leur **temps total** d’intervention (SUM(duree)), seulement s’il dépasse **60 minutes**, du plus grand au plus petit.',
      starter: 'SELECT Technicien.nom, SUM(Intervention.duree)\nFROM Intervention\n;',
      tests: [{ kind: 'query', expectSql: 'SELECT Technicien.nom, SUM(Intervention.duree) FROM Intervention JOIN Technicien ON Intervention.idTech = Technicien.idTech GROUP BY Technicien.idTech, Technicien.nom HAVING SUM(Intervention.duree) > 60 ORDER BY SUM(Intervention.duree) DESC', ordered: true, hint: 'WHERE filtre les lignes AVANT le regroupement, HAVING filtre les groupes APRÈS.' }],
      solution: 'SELECT Technicien.nom, SUM(Intervention.duree) AS total\nFROM Intervention\nJOIN Technicien ON Intervention.idTech = Technicien.idTech\nGROUP BY Technicien.idTech, Technicien.nom\nHAVING SUM(Intervention.duree) > 60\nORDER BY total DESC;',
      explain: 'HAVING s’applique au résultat de l’agrégat (SUM) : impossible de l’écrire dans le WHERE.' },
    { id: 'sql-encours', lang: 'sql', db: 'emprunts', lvl: 3, theme: 'NULL, JOIN', title: 'Matériel non rendu',
      goals: ['Tester une valeur absente avec IS NULL', 'Joindre trois tables'],
      enonce: 'Afficher la **désignation** du matériel, le **nom** du technicien et la **dateSortie** des emprunts **pas encore rendus**.',
      starter: 'SELECT Materiel.designation, Technicien.nom, Emprunt.dateSortie\nFROM Emprunt\n;',
      tests: [{ kind: 'query', expectSql: 'SELECT Materiel.designation, Technicien.nom, Emprunt.dateSortie FROM Emprunt JOIN Materiel ON Emprunt.idMateriel = Materiel.idMateriel JOIN Technicien ON Emprunt.idTech = Technicien.idTech WHERE Emprunt.dateRetour IS NULL', hint: '« = NULL » ne fonctionne jamais : il faut écrire IS NULL.' }],
      solution: 'SELECT Materiel.designation, Technicien.nom, Emprunt.dateSortie\nFROM Emprunt\nJOIN Materiel ON Emprunt.idMateriel = Materiel.idMateriel\nJOIN Technicien ON Emprunt.idTech = Technicien.idTech\nWHERE Emprunt.dateRetour IS NULL;',
      explain: 'NULL signifie « valeur inconnue » : toute comparaison avec = NULL est fausse. On utilise IS NULL / IS NOT NULL.' },
    { id: 'sql-create', lang: 'sql', db: 'serre', lvl: 3, theme: 'CREATE TABLE', title: 'Créer la table Alerte',
      goals: ['Choisir les types', 'Déclarer clé primaire et clé étrangère'],
      enonce: 'Créer la table **Alerte** : `idAlerte` (entier, clé primaire), `seuil` (réel), `message` (texte de 100 caractères max), `dateAlerte` (date et heure), `idCapteur` (clé étrangère vers Capteur).',
      starter: 'CREATE TABLE Alerte (\n\n);',
      tests: [{ kind: 'check', hint: 'Les 5 colonnes doivent exister avec ces noms exacts.', fn: (rows) => { const n = rows.map((r) => r.name); return ['idAlerte', 'seuil', 'message', 'dateAlerte', 'idCapteur'].every((c) => n.indexOf(c) >= 0) ? null : 'Colonnes trouvées : ' + n.join(', '); }, sql: "SELECT name, type, pk FROM pragma_table_info('Alerte')" },
        { kind: 'check', hint: 'idAlerte INT PRIMARY KEY (ou INTEGER PRIMARY KEY).', fn: (rows) => rows.some((r) => r.name === 'idAlerte' && r.pk) ? null : 'idAlerte n’est pas clé primaire', sql: "SELECT name, type, pk FROM pragma_table_info('Alerte')" },
        { kind: 'check', hint: 'FOREIGN KEY (idCapteur) REFERENCES Capteur(idCapteur)', fn: (rows) => rows.some((r) => r.from === 'idCapteur' && r.table === 'Capteur') ? null : 'Pas de clé étrangère idCapteur → Capteur', sql: "SELECT \"from\" AS \"from\", \"table\" AS \"table\" FROM pragma_foreign_key_list('Alerte')" },
        { kind: 'check', hint: 'message VARCHAR(100)', hidden: true, fn: (rows) => rows.some((r) => r.name === 'message' && /CHAR|TEXT/i.test(r.type)) ? null : 'message doit être de type texte (VARCHAR)', sql: "SELECT name, type, pk FROM pragma_table_info('Alerte')" }],
      solution: 'CREATE TABLE Alerte (\n  idAlerte INT PRIMARY KEY,\n  seuil FLOAT,\n  message VARCHAR(100),\n  dateAlerte DATETIME,\n  idCapteur INT,\n  FOREIGN KEY (idCapteur) REFERENCES Capteur(idCapteur)\n);',
      explain: 'La clé étrangère garantit qu’une alerte concerne un capteur existant (intégrité référentielle).' },
  ];

  /* ============================== correction ============================== */
  const normOut = (s) => String(s || '').replace(/\r/g, '').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
  // chaque ligne attendue doit apparaître, dans l'ordre (les invites des input() sont tolérées)
  function outMatch(expected, actual) {
    const exp = normOut(expected).split('\n'); const act = normOut(actual);
    let pos = 0;
    for (const line of exp) {
      if (!line) continue;
      const i = act.indexOf(line, pos);
      if (i < 0) return false;
      pos = i + line.length;
    }
    // pas de ligne en trop après la dernière attendue (hors espaces)
    return act.slice(pos).trim() === '';
  }
  function normCell(v) { if (typeof v === 'number') return Math.round(v * 10000) / 10000; if (v == null) return null; return String(v).trim(); }
  function rowsKey(sets, ordered) {
    const last = sets && sets.length ? sets[sets.length - 1] : { values: [] };
    const rows = last.values.map((r) => JSON.stringify(r.map(normCell)));
    return ordered ? rows : rows.slice().sort();
  }
  function table(sets) { const last = sets && sets.length ? sets[sets.length - 1] : null; return last ? last.columns.join(' | ') + '\n' + last.values.slice(0, 8).map((r) => r.join(' | ')).join('\n') + (last.values.length > 8 ? '\n…' : '') : '(aucun résultat)'; }

  // rt : { python(code, {stdin, files}), compile(code, lang), run(wasm, {stdin, files}), sqlFresh(dbKey), sqlExec(db, sql) }
  async function grade(ex, code, rt) {
    const res = [];
    if (ex.check) { const w = ex.check(code); if (w) res.push({ name: 'Consigne', ok: false, why: w, hint: w }); }
    if (ex.lang === 'python') {
      for (let i = 0; i < ex.tests.length; i++) {
        const t = ex.tests[i];
        const r = await rt.python(code + (t.after ? '\n\n' + t.after + '\n' : ''), { stdin: t.stdin || '', files: t.files || ex.files });
        const ok = !r.error && outMatch(t.expect, r.out);
        res.push({ name: t.hidden ? 'Test caché ' + (i + 1) : 'Test ' + (i + 1), hidden: t.hidden, ok, stdin: t.stdin, expect: t.expect, got: r.out, err: r.error || r.err, hint: t.hint, timeout: r.timeout });
      }
    } else if (ex.lang === 'cpp' || ex.lang === 'c') {
      let wasm = null; const cache = {};
      for (let i = 0; i < ex.tests.length; i++) {
        const t = ex.tests[i]; const src = code + (t.harness ? '\n' + t.harness + '\n' : '');
        if (!cache[src]) {
          const c = await rt.compile(src, ex.lang);
          if (!c.ok) return { ok: false, compileError: c.stderr, diags: c.diags, res };
          cache[src] = c.wasm;
        }
        wasm = cache[src];
        const r = await rt.run(wasm, { stdin: t.stdin || '', files: t.files || ex.files });
        const exitOk = t.anyExit ? !r.error || r.code > 0 : r.ok;
        const ok = exitOk && outMatch(t.expect, r.out);
        res.push({ name: t.hidden ? 'Test caché ' + (i + 1) : 'Test ' + (i + 1), hidden: t.hidden, ok, stdin: t.stdin, expect: t.expect, got: r.out, err: r.error, hint: t.hint, timeout: r.timeout });
      }
    } else if (ex.lang === 'sql') {
      for (let i = 0; i < ex.tests.length; i++) {
        const t = ex.tests[i];
        const db = await rt.sqlFresh(ex.db);
        const mine = rt.sqlExec(db, code);
        let ok = false, why = '', got = '', expect = '';
        if (!mine.ok) why = mine.error;
        else if (t.kind === 'query') {
          const ref = rt.sqlExec(await rt.sqlFresh(ex.db), t.expectSql);
          ok = JSON.stringify(rowsKey(mine.sets, t.ordered)) === JSON.stringify(rowsKey(ref.sets, t.ordered));
          got = table(mine.sets); expect = table(ref.sets);
          if (!ok && mine.sets.length && ref.sets.length && mine.sets[mine.sets.length - 1].values.length === ref.sets[0].values.length && t.ordered && JSON.stringify(rowsKey(mine.sets, false)) === JSON.stringify(rowsKey(ref.sets, false))) why = 'Les bonnes lignes, mais pas dans le bon ordre.';
        } else if (t.kind === 'state') {
          const after = rt.sqlExec(db, t.checkSql);
          const db2 = await rt.sqlFresh(ex.db); rt.sqlExec(db2, ex.solution);
          const ref = rt.sqlExec(db2, t.checkSql);
          ok = JSON.stringify(rowsKey(after.sets, true)) === JSON.stringify(rowsKey(ref.sets, true));
          got = table(after.sets); expect = table(ref.sets);
        } else if (t.kind === 'check') {
          const r = rt.sqlExec(db, t.sql);
          const rows = r.ok && r.sets.length ? r.sets[0].values.map((v) => Object.fromEntries(r.sets[0].columns.map((c, k) => [c, v[k]]))) : [];
          const w = t.fn(rows); ok = !w; why = w || '';
        }
        res.push({ name: t.hidden ? 'Test caché ' + (i + 1) : 'Test ' + (i + 1), hidden: t.hidden, ok, why, got, expect, hint: t.hint });
      }
    }
    return { ok: res.length > 0 && res.every((r) => r.ok), res };
  }

  return { LIST, grade, outMatch, normOut };
});
