/* =====================================================================
   Code Lab : éditeur + exécution (Python, C, C++, SQL), exercices
   auto-corrigés, ouverture des exercices de l'appli dans le labo.
   ===================================================================== */
(function () {
  'use strict';
  const L = window.LAB, API = L.API, esc = API.esc, ico = API.ico;
  const RUN = window.Runners, EX = window.CodeEx, DB = window.SqlDB;
  const LANG = { python: 'Python 3', c: 'C (C11)', cpp: 'C++ (C++17)', sql: 'SQL (SQLite)' };
  const EXT = { python: 'py', c: 'c', cpp: 'cpp', sql: 'sql' };
  const STARTER = {
    python: 'nom = input("Ton prénom ? ")\nprint("Bonjour", nom)\n\nfor i in range(1, 4):\n    print(i, "x 7 =", i * 7)\n',
    c: '#include <stdio.h>\n\nint main(void) {\n    int n;\n    printf("Un entier ? ");\n    if (scanf("%d", &n) != 1) return 1;\n    printf("\\n%d au carré = %d\\n", n, n * n);\n    return 0;\n}\n',
    cpp: '#include <iostream>\n#include <vector>\nusing namespace std;\n\nclass Capteur {\n    string nom;\n    vector<double> mesures;\npublic:\n    Capteur(string n) : nom(n) {}\n    void ajouter(double v) { mesures.push_back(v); }\n    double moyenne() const {\n        double s = 0;\n        for (double v : mesures) s += v;\n        return mesures.empty() ? 0 : s / mesures.size();\n    }\n};\n\nint main() {\n    Capteur t("T1");\n    t.ajouter(21.5); t.ajouter(23.1); t.ajouter(19.8);\n    cout << "Moyenne : " << t.moyenne() << endl;\n    return 0;\n}\n',
    sql: '-- Base « serres » : tables Serre, Capteur, Mesure\nSELECT Serre.nom, Capteur.type, COUNT(*) AS nbMesures\nFROM Mesure\nJOIN Capteur ON Mesure.idCapteur = Capteur.idCapteur\nJOIN Serre ON Capteur.idSerre = Serre.idSerre\nGROUP BY Serre.nom, Capteur.type;\n',
  };
  let S = null;

  L.mods.code = {
    render(args) {
      if (args[0] === 'ex') return openAppExercise(args[1]);
      if (args[1] === 'ex' && !args[2]) return exList();
      if (args[1] === 'ex') return openWorkbench({ ex: EX.LIST.find((e) => e.id === args[2]) });
      const lang = LANG[args[1]] ? args[1] : 'python';
      openWorkbench({ lang });
    },
    leave() { if (S) { saveCode(); if (S.ed) S.ed.destroy(); } S = null; },
  };

  /* ---------------- liste des exercices ---------------- */
  function exList() {
    const groups = { python: [], c: [], cpp: [], sql: [] };
    EX.LIST.forEach((e) => groups[e.lang].push(e));
    let h = L.head('Exercices de code auto-corrigés', [['Programmer']]);
    h += '<p class="lead" style="margin-top:0">Ton code est exécuté sur des <b>tests</b> (dont des tests cachés). Chaque test raté donne un indice ciblé ; la solution se débloque après une première tentative.</p>';
    for (const [k, title] of [['python', 'Python'], ['cpp', 'C++'], ['c', 'C'], ['sql', 'SQL']]) {
      if (!groups[k].length) continue;
      h += '<h2>' + title + '</h2><div class="tw"><table class="tbl" style="width:100%"><tbody>';
      for (const e of groups[k]) {
        const ok = L.done('code:' + e.id);
        h += '<tr><td style="width:40%"><a href="#labo/code/ex/' + e.id + '"><b>' + esc(e.title) + '</b></a></td><td>' + API.lvlChip(e.lvl) + '</td><td><small>' + esc(e.theme) + '</small></td><td>' + (ok ? '<span class="chip ok">' + ico('check', 'sm') + 'réussi</span>' : '') + '</td></tr>';
      }
      h += '</tbody></table></div>';
    }
    API.setView(h, 'Exercices de code');
  }

  /* ---------------- exercice existant de l'appli ---------------- */
  function firstBlock(text, langs) {
    const re = new RegExp('~~~(' + langs.join('|') + ')\\s*\\n([\\s\\S]*?)\\n\\s*~~~');
    const m = String(text || '').match(re); return m ? m[2] : '';
  }
  function openAppExercise(id) {
    const e = API.EXI[id];
    if (!e) return exList();
    const kind = API.labKind(e);
    if (kind === 'term') { location.hash = '#labo/terminal/app/' + id; return; }
    const lang = kind || 'python';
    const sol = firstBlock(e.sol, lang === 'python' ? ['py', 'python'] : lang === 'sql' ? ['sql'] : lang === 'c' ? ['c'] : ['cpp', 'c']);
    const app = { id, title: e.title, html: API.md(e.ctx || '', e.docs) + API.md(e.q, e.docs), sol, theme: API.theme(e.t) };
    openWorkbench({ lang, app, db: lang === 'sql' ? DB.guess((e.ctx || '') + e.q + e.sol) : null });
  }

  /* ---------------- établi (éditeur + console) ---------------- */
  function openWorkbench(o) {
    const ex = o.ex || null, app = o.app || null;
    const lang = ex ? ex.lang : o.lang;
    const key = ex ? 'code:ex:' + ex.id : app ? 'code:app:' + app.id : 'code:free:' + lang;
    S = { lang, ex, app, key, db: null, dbKey: (ex && ex.db) || o.db || L.store.get('code:db', 'serre'), wasm: null, wasmSrc: null, tries: 0, showSol: false, running: false, stdin: L.store.get('code:stdin:' + lang, '') };
    const title = ex ? ex.title : app ? app.title : 'Éditeur ' + LANG[lang];
    const crumbs = ex ? [['Programmer'], ['Exercices', '#labo/code/ex']] : app ? [['Exercice de l’appli', '#ex/' + app.id]] : [['Programmer']];
    let h = L.head(title, crumbs, ex ? API.lvlChip(ex.lvl) : '');
    const side = !!(ex || app);
    h += '<div class="lb-code' + (side ? ' with-ex' : '') + '">';
    h += '<div class="lb-bar" id="cbar"></div>';
    if (side) h += '<section class="lb-panel lb-ex"><header>' + (ex ? 'Énoncé' : 'Exercice') + '</header><div class="body" id="cex"></div></section>';
    h += '<section class="lb-panel"><header><span id="cfile"></span><span class="sp"></span><span class="lb-status" id="csave"></span></header><div class="body lb-ed" id="ced" style="padding:0"></div></section>';
    h += '<div class="lb-right' + (side ? ' stack' : '') + '" id="cright"></div>';
    h += '</div>';
    API.setView(h, title);
    bar(); right(); if (side) exPanel();
    const code = L.store.get(S.key, ex ? ex.starter : app ? starterFor(app) : STARTER[lang]);
    S.ed = window.LabCM.create({ parent: document.getElementById('ced'), doc: code, lang: lang === 'c' ? 'cpp' : lang, onChange: () => { clearTimeout(S.st); S.st = setTimeout(saveCode, 400); const c = document.getElementById('csave'); if (c) c.textContent = 'modifié'; }, onRun: () => (ex ? test() : run()) });
    fileLabel();
    if (lang === 'sql') loadDb();
  }
  function starterFor(app) {
    if (S.lang === 'sql') return '-- ' + app.title + '\n-- Base : ' + DB.DBS[S.dbKey].label + '\n\n';
    if (S.lang === 'python') return '# ' + app.title + '\n\n';
    if (S.lang === 'c') return '#include <stdio.h>\n\nint main(void) {\n    \n    return 0;\n}\n';
    return '#include <iostream>\nusing namespace std;\n\nint main() {\n    \n    return 0;\n}\n';
  }
  function saveCode() { if (!S || !S.ed) return; L.store.set(S.key, S.ed.get()); const c = document.getElementById('csave'); if (c) c.textContent = 'enregistré'; }
  function fileLabel() { const f = document.getElementById('cfile'); if (f) f.textContent = (S.ex ? S.ex.id : 'programme') + '.' + EXT[S.lang]; }

  function bar() {
    const b = document.getElementById('cbar'); if (!b) return;
    const isC = S.lang === 'c' || S.lang === 'cpp';
    let h = '';
    if (!S.ex && !S.app) h += '<select class="lb-sel" id="clang">' + Object.keys(LANG).map((k) => '<option value="' + k + '"' + (k === S.lang ? ' selected' : '') + '>' + LANG[k] + '</option>').join('') + '</select>';
    else h += '<span class="chip">' + LANG[S.lang] + '</span>';
    if (S.lang === 'sql') h += '<select class="lb-sel" id="cdb">' + Object.keys(DB.DBS).map((k) => '<option value="' + k + '"' + (k === S.dbKey ? ' selected' : '') + '>' + esc(DB.DBS[k].label) + '</option>').join('') + '</select><button type="button" class="lb-btn" data-c="dbreset" title="Recharger la base d’origine">' + ico('reset', 'sm') + 'Base d’origine</button>';
    h += '<span class="sp"></span>';
    if (S.ex) h += '<button type="button" class="lb-btn pri" data-c="test" title="Ctrl+Entrée">' + ico('check', 'sm') + 'Tester mon code</button>';
    if (isC) h += '<button type="button" class="lb-btn" data-c="compile">' + ico('sync', 'sm') + 'Compiler</button>';
    h += '<button type="button" class="lb-btn' + (S.ex ? '' : ' pri') + '" data-c="run" title="' + (S.ex ? '' : 'Ctrl+Entrée') + '">' + ico('play', 'sm') + 'Exécuter</button>';
    h += '<button type="button" class="lb-btn warn" data-c="stop" id="cstop" disabled>' + ico('pause', 'sm') + 'Arrêter</button>';
    if (S.app && S.app.sol) h += '<button type="button" class="lb-btn" data-c="cmp">' + ico('eye', 'sm') + 'Comparer avec la correction</button>';
    h += '<button type="button" class="lb-btn" data-c="reset" title="Remettre le code de départ">' + ico('reset', 'sm') + '</button><button type="button" class="lb-btn" data-c="dl" title="Télécharger le code">' + ico('install', 'sm') + '</button>';
    b.innerHTML = h;
    b.onclick = (e) => { const t = e.target.closest('[data-c]'); if (t) act(t.getAttribute('data-c')); };
    const ls = document.getElementById('clang'); if (ls) ls.onchange = () => { saveCode(); location.hash = '#labo/code/' + ls.value; };
    const dbs = document.getElementById('cdb'); if (dbs) dbs.onchange = () => { S.dbKey = dbs.value; L.store.set('code:db', S.dbKey); loadDb(); };
  }
  function act(c) {
    if (c === 'run') run();
    else if (c === 'test') test();
    else if (c === 'compile') compile(true);
    else if (c === 'stop') { RUN.python.stop(); RUN.cpp.stop(); }
    else if (c === 'reset') { if (confirm('Remettre le code de départ ? Ton code actuel sera remplacé.')) { S.ed.set(S.ex ? S.ex.starter : S.app ? starterFor(S.app) : STARTER[S.lang]); saveCode(); } }
    else if (c === 'dl') L.dl((S.ex ? S.ex.id : 'programme') + '.' + EXT[S.lang], S.ed.get());
    else if (c === 'dbreset') loadDb(true);
    else if (c === 'cmp') compare();
  }

  /* ---------------- panneau de droite : console, entrée, tests ---------------- */
  function right() {
    const r = document.getElementById('cright'); if (!r) return;
    const isSql = S.lang === 'sql';
    let h = '<section class="lb-panel"><header>' + (isSql ? 'Résultat' : 'Console') + '<span class="sp"></span><span class="lb-status" id="cstat"></span><button type="button" class="lb-btn" id="cclr" title="Effacer">' + ico('x', 'sm') + '</button></header><div class="body" id="cout" style="padding:0;display:flex;flex-direction:column"></div></section>';
    if (S.ex) h += '<section class="lb-panel"><header>Tests</header><div class="body" id="ctests"><p class="muted" style="font-size:13.5px">Clique « Tester mon code » (Ctrl+Entrée). Les tests cachés vérifient les cas limites.</p></div></section>';
    else if (isSql) h += '<section class="lb-panel"><header>Schéma de la base</header><div class="body lb-schema" id="cschema"></div></section>';
    else h += '<section class="lb-panel"><header>Entrée standard <small style="text-transform:none;letter-spacing:0;font-weight:500">' + (RUN.ISO ? '(facultatif : saisie interactive dans la console)' : '(une ligne par input() / cin)') + '</small></header><div class="body" style="padding:0"><textarea class="lb-in mono" id="cstdin" style="width:100%;height:100%;min-height:80px;border:0;border-radius:0;resize:none" placeholder="Lignes envoyées au programme">' + esc(S.stdin) + '</textarea></div></section>';
    r.innerHTML = h;
    const out = document.getElementById('cout');
    if (isSql) { out.innerHTML = '<div class="lb-sqlres" id="csql" style="padding:10px 12px;overflow:auto;flex:1"></div>'; }
    else { S.con = L.term(out, { prompt: () => S.awaitInput ? '' : '', exec: (l) => { if (S.awaitInput) { const f = S.awaitInput; S.awaitInput = null; f(l); } return ''; } }, {}); S.con.input.placeholder = 'saisie (quand le programme attend une valeur)'; }
    document.getElementById('cclr').onclick = () => { if (S.con) S.con.clear(); const q = document.getElementById('csql'); if (q) q.innerHTML = ''; };
    const sd = document.getElementById('cstdin'); if (sd) sd.oninput = () => { S.stdin = sd.value; L.store.set('code:stdin:' + S.lang, sd.value); };
  }
  function status(t, cls) { const s = document.getElementById('cstat'); if (s) { s.textContent = t || ''; s.className = 'lb-status ' + (cls || ''); } }
  function busy(on) { S.running = on; const b = document.getElementById('cstop'); if (b) b.disabled = !on; }
  function print(t, cls) { if (S.con) S.con.print(t, cls); }
  function ask() {                      // saisie interactive (page isolée)
    return new Promise((res) => { status('le programme attend une saisie…', 'run'); S.awaitInput = (v) => { status('exécution…', 'run'); res(v); }; S.con.refresh(); S.con.focus(); });
  }
  // flux de sortie : on écrit au fil de l'eau dans la console
  function streamer() {
    let buf = '';
    const flush = () => { if (buf) { const parts = buf.split('\n'); buf = parts.pop(); if (parts.length) print(parts.join('\n')); } };
    return { out: (s) => { buf += s; flush(); }, err: (s) => { flushAll(); print(s.replace(/\n$/, ''), 'err'); }, end: () => flushAll() };
    function flushAll() { if (buf) { print(buf); buf = ''; } }
  }

  /* ---------------- exécution libre ---------------- */
  async function run() {
    if (S.running) return;
    saveCode();
    const code = S.ed.get();
    if (S.lang === 'sql') return runSql(code);
    if (S.lang === 'python') return runPy(code);
    const ok = await compile(false); if (!ok) return;
    return runC();
  }
  async function runPy(code) {
    busy(true); print('▶ python programme.py', 'dim'); status('exécution…', 'run');
    const st = streamer();
    const r = await RUN.python.run(code, {
      stdin: RUN.ISO ? (S.stdin || '') : (S.stdin || ''), onOut: st.out, onErr: st.err, onEcho: (s) => print(s.replace(/\n$/, ''), 'stdin'),
      onInput: RUN.ISO ? () => { st.end(); return ask(); } : null, onStatus: (t) => status(t, 'run'),
    }).catch((e) => ({ ok: false, error: e.message }));
    st.end(); busy(false);
    if (r.ok) status('terminé en ' + r.ms + ' ms', 'ok');
    else { status(r.timeout ? 'délai dépassé' : r.stopped ? 'arrêté' : 'erreur', 'ko'); print(explainPy(r.error || ''), 'err'); if (/EOFError/.test(r.error || '')) print('↳ Le programme demande une saisie (input) : remplis la zone « Entrée standard » (une ligne par valeur).', 'hint'); }
    gotoPyLine(r.error);
  }
  function explainPy(err) {
    const tips = [[/IndentationError/, 'indentation incorrecte : aligne les blocs avec 4 espaces'], [/NameError: name '(\w+)'/, 'variable ou fonction inconnue (faute de frappe ? pas encore définie ?)'], [/TypeError: can only concatenate str/, 'on ne colle pas un texte et un nombre : utilise str() ou une f-string'], [/ValueError: invalid literal for int/, 'int() reçoit un texte qui n’est pas un entier'], [/ZeroDivisionError/, 'division par zéro'], [/IndexError/, 'indice hors de la liste'], [/KeyError/, 'clé absente du dictionnaire'], [/SyntaxError/, 'erreur de syntaxe : parenthèse, deux-points ou guillemet oublié ?']];
    const t = tips.find(([re]) => re.test(err));
    return err + (t ? '\n↳ ' + t[1] : '');
  }
  function gotoPyLine(err) {
    const m = String(err || '').match(/File "programme\.py", line (\d+)/g); if (!m) return;
    const n = +m[m.length - 1].match(/(\d+)$/)[1]; if (n) S.ed.goto(n);
  }
  async function compile(show) {
    const code = S.ed.get();
    if (S.wasm && S.wasmSrc === code) { if (show) { print('✔ Déjà compilé (aucune modification).', 'okl'); } return true; }
    if (!RUN.cpp.loaded && !API.desk() && !L.store.get('cc:ok')) {
      if (!confirm('Première compilation : le compilateur Clang (≈ 96 Mo, environ 27 Mo compressés) va être téléchargé puis gardé pour le hors-ligne. Continuer ?')) return false;
      L.store.set('cc:ok', 1);
    }
    busy(true); status('compilation…', 'run');
    print('▶ ' + (S.lang === 'c' ? 'clang -std=c11 -Wall main.c' : 'clang++ -std=c++17 -Wall main.cpp') + ' -o programme', 'dim');
    const r = await RUN.cpp.compile(code, S.lang, (d, t) => status('téléchargement du compilateur ' + Math.round(100 * d / (t || 1)) + ' %', 'run'));
    busy(false);
    showDiags(r);
    if (!r.ok) { status('compilation échouée', 'ko'); S.wasm = null; return false; }
    S.wasm = r.wasm; S.wasmSrc = code;
    status('compilé en ' + r.ms + ' ms', 'ok');
    if (show) print('✔ Compilation réussie (' + Math.round(r.wasm.length / 1024) + ' Ko).', 'okl');
    return true;
  }
  function showDiags(r) {
    if (!r.stderr && (!r.diags || !r.diags.length)) return;
    const box = document.getElementById('cout'); const lines = (r.stderr || '').trim();
    if (r.diags && r.diags.length) {
      const wrap = document.createElement('div'); wrap.style.cssText = 'padding:6px 12px';
      for (const d of r.diags.filter((x) => x.type !== 'note').slice(0, 12)) {
        const el = document.createElement('div'); el.className = 'lb-diag' + (d.type === 'warning' ? ' w' : '');
        el.textContent = 'ligne ' + d.line + ', col. ' + d.col + ' — ' + (d.type === 'error' ? 'erreur' : 'avertissement') + ' : ' + d.msg + diagTip(d.msg);
        el.title = 'Aller à la ligne ' + d.line; el.onclick = () => S.ed.goto(d.line);
        wrap.appendChild(el);
      }
      const out = box.querySelector('.out'); (out || box).appendChild(wrap);
      if (!r.ok) S.ed.goto(r.diags.find((d) => d.type === 'error') ? r.diags.find((d) => d.type === 'error').line : r.diags[0].line);
    } else if (lines) print(lines, r.ok ? 'dim' : 'err');
  }
  function diagTip(msg) {
    const tips = [[/expected ';'/, ' → point-virgule manquant à la fin de l’instruction précédente'], [/use of undeclared identifier '(\w+)'/, ' → variable non déclarée (faute de frappe, ou « using namespace std; » oublié ?)'], [/no member named/, ' → méthode ou attribut inexistant (vérifie le nom)'], [/unused variable/, ' → variable déclarée mais jamais utilisée'], [/expected '}'/, ' → accolade fermante manquante'], [/cannot initialize|invalid conversion|incompatible/, ' → types incompatibles']];
    const t = tips.find(([re]) => re.test(msg)); return t ? t[1] : '';
  }
  async function runC() {
    busy(true); print('▶ ./programme', 'dim'); status('exécution…', 'run');
    const st = streamer();
    const r = await RUN.cpp.run(S.wasm, { stdin: S.stdin || '', onOut: st.out, onErr: st.err, onEcho: (s) => print(s.replace(/\n$/, ''), 'stdin'), onInput: RUN.ISO ? () => { st.end(); return ask(); } : null });
    st.end(); busy(false);
    if (r.ok) status('terminé (code 0) en ' + r.ms + ' ms', 'ok');
    else if (r.error) { status(r.timeout ? 'délai dépassé' : r.stopped ? 'arrêté' : 'erreur d’exécution', 'ko'); print(r.error, 'err'); }
    else status('terminé avec le code ' + r.code, 'ko');
  }
  /* ---------------- SQL ---------------- */
  async function loadDb(reset) {
    status('chargement de SQLite…', 'run');
    try {
      const SQL = await RUN.sql.ready();
      const saved = !reset && L.store.get('sql:' + S.dbKey);
      if (S.db) S.db.close();
      S.db = new SQL.Database();
      S.db.exec(DB.DBS[S.dbKey].sql);
      if (saved && saved.log) { for (const q of saved.log) { try { S.db.exec(q); } catch (e) { /* ignoré */ } } }
      S.dbLog = (saved && saved.log) || [];
      if (reset) L.store.set('sql:' + S.dbKey, undefined);
      status('base « ' + DB.DBS[S.dbKey].name + ' » prête' + (S.dbLog.length ? ' (' + S.dbLog.length + ' modification(s) conservée(s))' : ''), 'ok');
      schemaPanel(); if (reset) sqlOut('<p class="muted">Base rechargée avec ses données d’origine.</p>');
    } catch (e) { status(e.message, 'ko'); }
  }
  function schemaPanel() {
    const box = document.getElementById('cschema'); if (!box || !S.db) return;
    box.innerHTML = DB.schema(S.db).map((t) => '<div style="margin-bottom:6px"><b>' + esc(t.name) + '</b> (' + t.cols.map((c) => (c.pk ? '<u>' + esc(c.name) + '</u>' : esc(c.name)) + (t.fks.some((f) => f.from === c.name) ? ' → ' + esc(t.fks.find((f) => f.from === c.name).table) : '')).join(', ') + ')</div>').join('') + '<div class="muted" style="font-family:var(--sans);margin-top:6px">Souligné = clé primaire · → = clé étrangère</div>';
  }
  function sqlOut(html) { const q = document.getElementById('csql'); if (q) q.innerHTML = html; }
  function sqlTable(sets) {
    if (!sets.length) return '<p class="muted">Requête exécutée (aucun résultat à afficher).</p>';
    return sets.map((s) => '<div class="meta">' + s.values.length + ' ligne(s)</div><table><tr>' + s.columns.map((c) => '<th>' + esc(c) + '</th>').join('') + '</tr>' + s.values.slice(0, 300).map((r) => '<tr>' + r.map((v) => '<td>' + (v === null ? '<i class="muted">NULL</i>' : esc(v)) + '</td>').join('') + '</tr>').join('') + '</table>' + (s.values.length > 300 ? '<p class="muted">… 300 premières lignes affichées</p>' : '')).join('');
  }
  async function runSql(code) {
    if (!S.db) await loadDb();
    const r = RUN.sql.run(S.db, code);
    if (!r.ok) { status('erreur SQL', 'ko'); sqlOut('<div class="lb-diag">' + esc(r.error) + esc(sqlTip(r.error)) + '</div>'); return r; }
    if (/^\s*(insert|update|delete|create|drop|alter)/im.test(code)) { S.dbLog.push(code); L.store.set('sql:' + S.dbKey, { log: S.dbLog.slice(-40) }); schemaPanel(); }
    status((r.changes && !r.sets.length ? r.changes + ' ligne(s) modifiée(s) · ' : '') + r.ms + ' ms', 'ok');
    sqlOut(sqlTable(r.sets));
    return r;
  }
  function sqlTip(e) {
    const tips = [[/no such table/, ' → nom de table inconnu : regarde le schéma (majuscules comprises).'], [/no such column/, ' → colonne inconnue : préfixe-la par sa table (Table.colonne) ou vérifie le nom.'], [/ambiguous column/, ' → colonne présente dans deux tables : écris Table.colonne.'], [/syntax error/, ' → erreur de syntaxe : virgule en trop ou manquante, mot-clé mal placé ?'], [/UNIQUE constraint|PRIMARY KEY/, ' → la clé primaire existe déjà.'], [/FOREIGN KEY/, ' → la clé étrangère ne correspond à aucune ligne.']];
    const t = tips.find(([re]) => re.test(e)); return t ? t[1] : '';
  }

  /* ---------------- exercices auto-corrigés ---------------- */
  function exPanel() {
    const box = document.getElementById('cex'); if (!box) return;
    if (S.app) {
      box.innerHTML = '<div class="rt">' + S.app.html + '</div><p class="lb-note">Écris et exécute ta réponse dans l’éditeur. ' + (S.app.sol ? '« Comparer avec la correction » exécute aussi la correction de l’exercice pour vérifier ton résultat.' : '') + (S.lang === 'sql' ? '<br>Base utilisée : <b>' + esc(DB.DBS[S.dbKey].label) + '</b> (changeable dans la barre d’outils).' : '') + '</p><p><a class="lb-btn" href="#ex/' + esc(S.app.id) + '">' + ico('back', 'sm') + 'Retour à l’exercice</a></p>';
      return;
    }
    const ex = S.ex;
    let h = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><span class="chip">' + esc(ex.theme) + '</span>' + (L.done('code:' + ex.id) ? '<span class="chip ok">' + ico('check', 'sm') + 'réussi</span>' : '') + '</div>';
    h += '<div class="rt">' + API.md(ex.enonce) + '</div>';
    h += '<h4 style="margin:12px 0 4px">Objectifs</h4><ul style="margin:0;padding-left:20px;font-size:14px">' + ex.goals.map((g) => '<li>' + esc(g) + '</li>').join('') + '</ul>';
    if (ex.files) h += '<h4 style="margin:12px 0 4px">Fichier fourni</h4>' + Object.keys(ex.files).map((f) => '<div class="lb-frame"><b>' + esc(f) + '</b>\n' + esc(ex.files[f]) + '</div>').join('');
    if (ex.lang === 'sql') h += '<p class="lb-note">Base : <b>' + esc(DB.DBS[ex.db].label) + '</b></p>';
    h += '<p style="margin-top:12px"><button type="button" class="lb-btn" id="csol"' + (S.tries ? '' : ' disabled title="Disponible après une première tentative"') + '>' + ico('eye', 'sm') + (S.showSol ? 'Masquer la solution' : 'Voir une solution') + '</button></p>';
    if (S.showSol) h += API.codeBlock(ex.solution, ex.lang === 'python' ? 'py' : ex.lang === 'sql' ? 'sql' : 'cpp') + '<p class="lb-note">' + esc(ex.explain) + '</p>';
    box.innerHTML = h;
    const b = document.getElementById('csol'); if (b) b.onclick = () => { S.showSol = !S.showSol; exPanel(); };
  }
  function rtBrowser() {
    return {
      python: (code, o) => RUN.python.run(code, { stdin: o.stdin, files: o.files, interactive: false, timeout: 6000, onStatus: (t) => status(t, 'run') }),
      compile: (code, lang) => RUN.cpp.compile(code, lang, (d, t) => status('téléchargement du compilateur ' + Math.round(100 * d / (t || 1)) + ' %', 'run')),
      run: (wasm, o) => RUN.cpp.run(wasm, { stdin: o.stdin, files: o.files, interactive: false, timeout: 4000 }),
      sqlFresh: async (k) => { const SQL = await RUN.sql.ready(); const d = new SQL.Database(); d.exec(DB.DBS[k].sql); return d; },
      sqlExec: (db, sql) => RUN.sql.run(db, sql),
    };
  }
  async function test() {
    if (S.running) return;
    saveCode();
    const ex = S.ex; const code = S.ed.get();
    if ((ex.lang === 'c' || ex.lang === 'cpp') && !RUN.cpp.loaded && !API.desk() && !L.store.get('cc:ok')) {
      if (!confirm('Première compilation : le compilateur Clang (≈ 96 Mo, environ 27 Mo compressés) va être téléchargé puis gardé pour le hors-ligne. Continuer ?')) return;
      L.store.set('cc:ok', 1);
    }
    busy(true); status('tests en cours…', 'run');
    const box = document.getElementById('ctests'); box.innerHTML = '<p class="muted">Exécution des tests…</p>';
    let r;
    try { r = await EX.grade(ex, code, rtBrowser()); } catch (e) { r = { ok: false, res: [], compileError: e.message }; }
    busy(false); S.tries++;
    if (r.compileError != null) {
      status('compilation échouée', 'ko');
      box.innerHTML = '<div class="lb-test ko"><b>Le code ne compile pas</b><div class="why">Corrige les erreurs ci-dessous (clique pour aller à la ligne).</div></div>';
      showDiags({ ok: false, stderr: r.compileError, diags: r.diags || [] });
    } else {
      const n = r.res.filter((x) => x.ok).length;
      status(n + '/' + r.res.length + ' tests réussis', r.ok ? 'ok' : 'ko');
      box.innerHTML = '<div class="lb-tests">' + r.res.map((t) => '<div class="lb-test ' + (t.ok ? 'ok' : 'ko') + '"><b>' + (t.ok ? '✔ ' : '✖ ') + esc(t.name) + '</b>' +
        (!t.ok ? '<div class="why">💡 ' + esc(t.timeout ? 'Le programme ne s’est pas terminé à temps : boucle infinie ? ' + (t.hint || '') : (t.why ? t.why + ' — ' : '') + (t.hint || '')) + '</div>' +
          (!t.hidden ? (t.stdin ? '<pre>Entrée :\n' + esc(t.stdin.trim()) + '</pre>' : '') + '<pre>Attendu :\n' + esc(String(t.expect || '').trim()) + '\n\nObtenu :\n' + esc(String(t.got || '').trim() || '(rien)') + (t.err ? '\n\n' + esc(String(t.err).trim().slice(0, 400)) : '') + '</pre>' : '') : '') + '</div>').join('') + '</div>' +
        (r.ok ? '<div class="call tip"><p><b>Bravo, tous les tests passent !</b> ' + esc(ex.explain) + '</p></div>' : '');
    }
    L.result('code:' + ex.id, 'Code : ' + ex.title, !!r.ok, { 1: 20, 2: 30, 3: 45 }[ex.lvl] || 25, '#labo/code/ex/' + ex.id);
    exPanel();
  }

  /* ---------------- comparaison avec la correction (exercices de l'appli) ---------------- */
  async function compare() {
    const sol = S.app.sol; if (!sol) return;
    if (S.lang === 'sql') {
      const SQL = await RUN.sql.ready();
      const mk = () => { const d = new SQL.Database(); d.exec(DB.DBS[S.dbKey].sql); return d; };
      const a = RUN.sql.run(mk(), S.ed.get()), b = RUN.sql.run(mk(), sol);
      if (!b.ok) { sqlOut('<div class="lb-diag w">La correction ne s’exécute pas sur la base « ' + esc(DB.DBS[S.dbKey].label) + ' » (' + esc(b.error) + '). Elle utilise peut-être d’autres tables : choisis une autre base, ou compare à la lecture.</div>' + API.codeBlock(sol, 'sql')); return; }
      if (!a.ok) { sqlOut('<div class="lb-diag">Ta requête : ' + esc(a.error) + '</div>'); return; }
      const key = (r) => JSON.stringify((r.sets[r.sets.length - 1] || { values: [] }).values.map((x) => JSON.stringify(x)).sort());
      const same = key(a) === key(b);
      sqlOut('<div class="call ' + (same ? 'tip' : 'warn') + '"><p>' + (same ? '✔ Même résultat que la correction.' : '✖ Résultat différent de la correction.') + '</p></div><h4>Ton résultat</h4>' + sqlTable(a.sets) + '<h4>Résultat de la correction</h4>' + sqlTable(b.sets) + API.codeBlock(sol, 'sql'));
      return;
    }
    print('— Exécution de la correction —', 'dim');
    if (S.lang === 'python') {
      const r = await RUN.python.run(sol, { stdin: S.stdin || '', interactive: false, timeout: 6000 });
      print(r.out || '(aucune sortie)'); if (r.error) print(r.error, 'err');
    } else {
      const c = await RUN.cpp.compile(sol, S.lang);
      if (!c.ok) { print('La correction seule ne compile pas (c’est sans doute un extrait de programme) :\n' + sol, 'dim'); return; }
      const r = await RUN.cpp.run(c.wasm, { stdin: S.stdin || '', interactive: false });
      print(r.out || '(aucune sortie)'); if (r.error) print(r.error, 'err');
    }
  }
})();
