// Sécurité de la connexion facultative : secrets, CSP, redirections, pont Windows, échappement
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

// fichiers du dépôt (suivis ou non ignorés), hors dépendances et binaires
function repoFiles() {
  let list;
  try { list = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n'); }
  catch (e) { list = []; }
  return list.filter((f) => f && !/(^|\/)node_modules\//.test(f) && /\.(js|mjs|cjs|json|html|md|css|sql|yml|yaml|txt|env|sh|ps1|toml|ini|cfg)$|(^|\/)\.env/.test(f) && fs.existsSync(path.join(root, f)));
}
function jwtPayload(t) { try { return JSON.parse(Buffer.from(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')); } catch (e) { return null; } }
const SECRET_PATTERNS = [
  // en-tête suivi d'un vrai contenu base64 (le labo SSH simulé fabrique des clés factices à l'exécution)
  ['clé privée', /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED |PGP )?PRIVATE KEY-----(?:\\n|\r?\n)[A-Za-z0-9+/=]{64,}/],
  ['clé secrète Supabase', /\bsb_secret_[A-Za-z0-9_-]{10,}/],
  ['secret OAuth Google', /\bGOCSPX-[A-Za-z0-9_-]{10,}/],
  ['jeton GitHub', /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{30,}/],
  ['secret client GitHub', /client_secret["'\s:=]+[0-9a-f]{40}\b/i],
  ['clé AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['mot de passe de base Postgres', /postgres(?:ql)?:\/\/[^:\s]+:[^@\s]{6,}@/i],
];

test('aucun secret dans le dépôt (clés privées, service_role, secrets OAuth)', () => {
  const files = repoFiles();
  assert.ok(files.length > 50, 'fichiers examinés');
  const found = [];
  for (const f of files) {
    const s = fs.readFileSync(path.join(root, f), 'utf8');
    for (const [name, re] of SECRET_PATTERNS) if (re.test(s)) found.push(name + ' dans ' + f);
    // jetons JWT : seuls les jetons « anon » sont tolérés (jamais service_role)
    for (const m of s.match(/eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g) || []) {
      const p = jwtPayload(m);
      if (p && p.role && p.role !== 'anon') found.push('jeton JWT de rôle « ' + p.role + ' » dans ' + f);
    }
  }
  assert.deepEqual(found, []);
});

test('le détecteur reconnaît bien les secrets (contrôle du test lui-même)', () => {
  const fake = (o) => 'eyJhbGciOiJIUzI1NiJ9.' + Buffer.from(JSON.stringify(o)).toString('base64url') + '.c2lnbmF0dXJlLWZhdXNzZQ';
  assert.equal(jwtPayload(fake({ role: 'service_role' })).role, 'service_role');
  assert.ok(SECRET_PATTERNS[0][1].test('-----BEGIN ' + 'PRIVATE KEY-----\n' + 'MIIEvQIBADANBgkqhkiG9w0BAQEFAASC'.repeat(3)));
  assert.ok(!SECRET_PATTERNS[0][1].test("'-----BEGIN OPENSSH PRIVATE KEY-----\\n' + ("), 'clé factice du labo SSH');
  assert.ok(SECRET_PATTERNS[1][1].test('sb_secret_' + 'abcdefghijklmnop'));
  assert.ok(SECRET_PATTERNS[2][1].test('GOCSPX-' + 'abcdefghijklmnop'));
});

test('configuration : uniquement l’URL https et une clé publique', () => {
  const src = read('sync-config.js');
  const cfg = JSON.parse(src.match(/SYNC_CONFIG\s*=\s*(\{[\s\S]*?\});/)[1]);
  if (cfg.url) assert.match(cfg.url, /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/);
  if (cfg.key) assert.ok(/^sb_publishable_/.test(cfg.key) || (jwtPayload(cfg.key) || {}).role === 'anon', 'clé publique uniquement');
  assert.deepEqual(cfg.redirects, ['https://baexs.github.io/revision-bts/', 'http://localhost:8765/']);
  assert.equal(cfg.desktopRedirect, 'https://baexs.github.io/revision-bts/connexion-appli.html');
  assert.deepEqual(cfg.providers, ['google', 'github']);
  // l'appli refuse une clé secrète même si quelqu'un l'y collait
  const cloud = read('sync-cloud.js');
  assert.match(cloud, /if \(\/\^sb_secret_\/\.test\(k\)\) return false;/);
  assert.match(cloud, /return jwtRole\(k\) === 'anon';/);
});

test('CSP stricte : pas de script externe ni inline non autorisé, connexions limitées à Supabase', () => {
  const html = read('index.html');
  const meta = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
  assert.ok(meta, 'balise CSP présente');
  const csp = meta[1], dir = Object.fromEntries(csp.split(';').map((d) => d.trim().split(/\s+/)).map((p) => [p[0], p.slice(1)]));
  assert.ok(!dir['script-src'].includes("'unsafe-inline'") && !dir['script-src'].includes("'unsafe-eval'"));
  assert.ok(dir['script-src'].every((x) => x === "'self'" || x === "'wasm-unsafe-eval'" || /^'sha256-/.test(x)), 'aucun domaine externe');
  // chaque script en ligne est autorisé par son empreinte exacte
  const { build, supabaseOrigin } = require('../scripts/csp.js');
  assert.equal(csp, build(html, read('sync-config.js')), 'CSP à jour (relancer scripts/sync-version.js)');
  // les empreintes dépendent des fins de ligne : index.html doit rester en LF même sur une copie Windows
  assert.match(read('.gitattributes'), /^index\.html text eol=lf\r?$/m);
  assert.ok(!html.includes('\r'), 'index.html en LF');
  const sb = supabaseOrigin(read('sync-config.js'));
  assert.deepEqual(dir['connect-src'], sb ? ["'self'", sb] : ["'self'"]);
  for (const k of ['object-src', 'frame-src']) assert.deepEqual(dir[k], ["'none'"]);
  assert.deepEqual(dir['base-uri'], ["'none'"]); assert.deepEqual(dir['form-action'], ["'none'"]);
  // aucun script chargé depuis un autre site
  assert.doesNotMatch(html, /<script[^>]+src="(?:https?:)?\/\//);
  assert.match(read('scripts/build-single.js'), /Content-Security-Policy/, 'version un fichier : CSP retirée (scripts intégrés, pas de connexion)');
  // appli Windows : même CSP que la page + frame-ancestors
  assert.match(read('desktop/main.js'), /headers\['Content-Security-Policy'\] = pageCSP\(\)/);
});

test('redirections : liste blanche stricte (égalité exacte), jamais d’adresse fournie par l’URL', () => {
  const cloud = read('sync-cloud.js');
  assert.match(cloud, /var here = location\.origin \+ location\.pathname\.replace\(\/\\\/index\\\.html\$\/, '\/'\);\s*return \(CFG\.redirects \|\| \[\]\)\.indexOf\(here\) >= 0 \? here : null;/);
  assert.match(cloud, /flowType: 'pkce'/);
  // le fournisseur est vérifié avant de quitter l'appli (pas de page d'erreur brute), sans cookie envoyé
  assert.match(cloud, /return providerEnabled\(provider\)\.then\(function \(\) \{\s*return client\.auth\.signInWithOAuth/);
  assert.match(cloud, /credentials: 'omit'/);
  assert.doesNotMatch(cloud, /searchParams\.get\('(?:next|redirect|returnTo|url)'\)/, 'pas de redirection pilotée par un paramètre');
  // exécution réelle de redirectTo() dans un faux navigateur
  const run = (href) => {
    const u = new URL(href);
    const ctx = { window: {}, location: { origin: u.origin, pathname: u.pathname, protocol: u.protocol, search: u.search, hash: u.hash }, console, URL, URLSearchParams, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, navigator: {}, document: { addEventListener() {} }, atob: (s) => Buffer.from(s, 'base64').toString('binary'), setTimeout, clearTimeout };
    ctx.window.SYNC_CONFIG = JSON.parse(read('sync-config.js').match(/SYNC_CONFIG\s*=\s*(\{[\s\S]*?\});/)[1]);
    vm.createContext(ctx); vm.runInContext(cloud, ctx);
    return ctx.window.SYNC.redirectTo();
  };
  assert.equal(run('https://baexs.github.io/revision-bts/'), 'https://baexs.github.io/revision-bts/');
  assert.equal(run('https://baexs.github.io/revision-bts/#t/ip'), 'https://baexs.github.io/revision-bts/');
  // appli installée (PWA) : start_url …/index.html → normalisée vers l'adresse EXACTE de la liste blanche
  assert.equal(run('https://baexs.github.io/revision-bts/index.html'), 'https://baexs.github.io/revision-bts/');
  assert.equal(run('https://baexs.github.io/revision-bts/index.html?source=pwa#t/ip'), 'https://baexs.github.io/revision-bts/');
  assert.equal(run('http://localhost:8765/index.html'), 'http://localhost:8765/');
  for (const bad of ['https://baexs.github.io/revision-bts/index.htm', 'https://baexs.github.io/revision-bts/autre.html', 'https://baexs.github.io/revision-bts/index.html/',
    'https://baexs.github.io/revision-bts//index.html', 'https://baexs.github.io/index.html', 'https://baexs.github.io/revision-bts/x/index.html', 'https://baexs.github.io/revision-btsx/index.html',
    'https://evil.github.io/revision-bts/index.html', 'https://baexs.github.io.evil.example/revision-bts/index.html', 'http://baexs.github.io/revision-bts/index.html',
    'https://baexs.github.io/REVISION-BTS/index.html', 'https://baexs.github.io/revision-bts/connexion-appli.html']) assert.equal(run(bad), null, bad);
  assert.equal(run('https://evil.example/revision-bts/'), null);
  assert.equal(run('https://baexs.github.io.evil.example/revision-bts/'), null);
  assert.equal(run('http://baexs.github.io/revision-bts/'), null);
});

test('appli Windows : connexion dans le navigateur du système, seule l’adresse d’autorisation du projet peut être ouverte', () => {
  const main = read('desktop/main.js'), pre = read('desktop/preload.js');
  assert.match(main, /shell\.openExternal\(url\)/);
  assert.doesNotMatch(main, /new BrowserWindow\([^)]*supabase/i, 'jamais de fenêtre de connexion intégrée');
  assert.match(main, /if \(!mainWin \|\| e\.sender !== mainWin\.webContents \|\| !isAllowedAuthUrl\(url\)\) return false;/);
  assert.match(pre, /open: \(url\) => ipcRenderer\.invoke\('auth:open', String\(url\)\)/);
  assert.deepEqual(require('../package.json').build.protocols[0].schemes, ['revision-e4']);
  // isAllowedAuthUrl et handleAuthUrl exécutées avec une configuration de test
  const body = main.slice(main.indexOf('function syncOrigin()'), main.search(/\r?\nconst MIME/));
  const sent = [];
  const ctx = { URL, Date, fs: { readFileSync: () => 'window.SYNC_CONFIG = {"url":"https://abcdefghij.supabase.co"};' }, path: { join: (...a) => a.join('/') }, ROOT: '.', AUTH_SCHEME: 'revision-e4', AUTH_CALLBACK: 'revision-e4://auth/callback', AUTH_RETURN: 'https://baexs.github.io/revision-bts/connexion-appli.html', mainWin: { isDestroyed: () => false, isMinimized: () => false, focus() {}, restore() {}, webContents: { send: (c, p) => sent.push(p) } } };
  vm.createContext(ctx); vm.runInContext(body + '; this.isAllowedAuthUrl = isAllowedAuthUrl; this.handleAuthUrl = handleAuthUrl; this.arm = () => { authPendingUntil = Date.now() + 60000; };', ctx);
  const ok = 'https://abcdefghij.supabase.co/auth/v1/authorize?provider=github&redirect_to=' + encodeURIComponent('https://baexs.github.io/revision-bts/connexion-appli.html') + '&code_challenge=abc&code_challenge_method=s256';
  assert.equal(ctx.isAllowedAuthUrl(ok), true);
  assert.equal(ctx.isAllowedAuthUrl(ok + '&prompt=select_account'), true, 'sélecteur de compte accepté (Google et GitHub)');
  assert.equal(ctx.isAllowedAuthUrl(ok.replace('abcdefghij.supabase.co', 'evil.example')), false);
  assert.equal(ctx.isAllowedAuthUrl(ok.replace('provider=github', 'provider=facebook')), false);
  assert.equal(ctx.isAllowedAuthUrl(ok.replace(encodeURIComponent('https://baexs.github.io/revision-bts/connexion-appli.html'), 'https%3A%2F%2Fevil.example')), false);
  assert.equal(ctx.isAllowedAuthUrl(ok.replace(encodeURIComponent('https://baexs.github.io/revision-bts/connexion-appli.html'), encodeURIComponent('revision-e4://auth/callback'))), false, 'ancien retour direct refusé');
  assert.equal(ctx.isAllowedAuthUrl(ok.replace('connexion-appli.html', 'connexion-appli.html.evil')), false, 'égalité exacte');
  assert.equal(ctx.isAllowedAuthUrl(ok.replace('&code_challenge=abc&code_challenge_method=s256', '')), false, 'PKCE obligatoire');
  assert.equal(ctx.isAllowedAuthUrl('file:///C:/Windows/System32/calc.exe'), false);
  // retour : ignoré si aucune connexion n'est en cours, seul un code bien formé est transmis
  ctx.handleAuthUrl('revision-e4://auth/callback?code=abcdefgh1234');
  assert.equal(sent.length, 0, 'retour non sollicité ignoré');
  ctx.arm(); ctx.handleAuthUrl('revision-e4://auth/callback?code=abcdefgh1234&access_token=volé');
  assert.deepEqual(JSON.parse(JSON.stringify(sent)), [{ code: 'abcdefgh1234' }], 'seul le code est transmis');
  ctx.arm(); ctx.handleAuthUrl('revision-e4://auth/callback?code=<script>');
  assert.deepEqual(JSON.parse(JSON.stringify(sent[1])), { error: true });
});

test('pages Compte et Confidentialité : données affichées échappées, aucun jeton exposé', () => {
  const js = read('app.js');
  const acct = js.slice(js.indexOf('function vCompte()'), js.indexOf('function vConfid()'));
  assert.match(acct, /<b>'\+esc\(acctLabel\(u\)\)\+'<\/b>/, 'e-mail ou pseudo échappé');
  assert.match(acct, /'<span class="muted small">@'\+esc\(u\.name\)\+'<\/span>'/, 'pseudo GitHub échappé');
  assert.match(js, /el\.innerHTML=u\?provLogo\(u\.provider\)\+'<span class="sc-t"><b>'\+esc\(acctLabel\(u\)\)\+'<\/b><small><i aria-hidden="true"><\/i>'\+esc\(syncLine\(st\)\)/, 'indicateur échappé');
  assert.match(acct, /esc\(Y\.error\)/);
  assert.doesNotMatch(acct, /access_token|refresh_token/);
  assert.match(js, /function syncPaint\(st\)[\s\S]*?esc\(t\)/);
  const cloud = read('sync-cloud.js');
  assert.doesNotMatch(cloud, /console\.log\(/, 'aucun jeton ni donnée dans la console');
  assert.match(cloud, /signOut\(\{ scope: 'local' \}\)/);
  assert.match(cloud, /client\.rpc\('delete_my_account'\)/);
  // GitHub et Google : aucune autorisation supplémentaire demandée (pas de dépôts, pas de Drive)
  assert.doesNotMatch(cloud, /scopes\s*:/);
});

test('fichiers de la connexion : hors ligne, dans l’appli Windows, licence de supabase-js', () => {
  const sw = read('sw.js');
  for (const f of ['vendor/supabase/supabase.js', 'sync-config.js', 'sync-core.js', 'sync-cloud.js']) assert.ok(sw.includes("'./" + f + "'"), f + ' en cache');
  const files = require('../package.json').build.files;
  for (const f of ['sync-config.js', 'sync-core.js', 'sync-cloud.js']) assert.ok(files.includes(f), f + ' empaqueté');
  assert.match(read('vendor/supabase/LICENSE.txt'), /MIT License/);
  const html = read('index.html');
  assert.ok(html.indexOf('src="sync-cloud.js') < html.indexOf('src="app.js'), 'chargés avant app.js');
  assert.ok(fs.existsSync(path.join(root, 'docs', 'configuration-connexion.md')));
});

test('appli Windows : en-têtes HTTP en ASCII (User-Agent sans « é », sinon Supabase refuse la session)', () => {
  const main = read('desktop/main.js');
  // réglé au démarrage, avant toute requête réseau (création de la fenêtre, mises à jour)
  const set = main.indexOf('app.userAgentFallback = asciiHeader(app.userAgentFallback);');
  assert.ok(set > 0 && set < main.indexOf('app.whenReady('), 'User-Agent corrigé avant le démarrage');
  const fn = main.match(/function asciiHeader\(v\) \{[^\n]*\}/)[0];
  const ctx = {}; vm.createContext(ctx); vm.runInContext(fn + '; this.asciiHeader = asciiHeader;', ctx);
  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) RévisionE4/2.0.0 Chrome/156.0 Electron/45.6.0 Safari/537.36';
  const out = ctx.asciiHeader(ua);
  assert.match(out, /^[\x20-\x7e]+$/, 'uniquement de l’ASCII imprimable');
  assert.match(out, / RevisionE4\/2\.0\.0 /, 'accent retiré, nom lisible');
  assert.equal(ctx.asciiHeader('Électron ç à ü\u0000 '), 'Electron c a u');
  // les mises à jour (electron-updater) imposent leur propre User-Agent ASCII
  assert.match(fs.readFileSync(path.join(root, 'node_modules', 'builder-util-runtime', 'out', 'httpExecutor.js'), 'utf8'), /headers\["User-Agent"\] = "electron-builder"/);
});

test('appli Windows : retour par la page connexion-appli.html (liste blanche exacte) et aucune fenêtre dans la copie qui transmet le lien', () => {
  const PAGE = 'https://baexs.github.io/revision-bts/connexion-appli.html';
  const cloud = read('sync-cloud.js');
  const run = (desktopRedirect) => {
    const ctx = { window: { desktop: { auth: {} } }, location: { origin: 'app://revision', pathname: '/index.html', protocol: 'app:', search: '', hash: '' }, console, URL, URLSearchParams,
      localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, navigator: {}, document: { addEventListener() {} }, atob: (s) => Buffer.from(s, 'base64').toString('binary'), setTimeout, clearTimeout };
    ctx.window.SYNC_CONFIG = Object.assign(JSON.parse(read('sync-config.js').match(/SYNC_CONFIG\s*=\s*(\{[\s\S]*?\});/)[1]), desktopRedirect === undefined ? {} : { desktopRedirect });
    vm.createContext(ctx); vm.runInContext(cloud, ctx);
    return [ctx.window.SYNC.desktop, ctx.window.SYNC.redirectTo()];
  };
  assert.deepEqual(run(), [true, PAGE], 'configuration actuelle');
  assert.deepEqual(run('revision-e4://auth/callback'), [true, null], 'ancien retour direct refusé');
  assert.deepEqual(run('https://evil.example/connexion-appli.html'), [true, null]);
  // la page de retour existe et ne transmet que vers revision-e4://auth/callback
  assert.match(read('connexion-appli.js'), /var APP = 'revision-e4:\/\/auth\/callback';/);
  // la copie lancée par Windows pour transmettre le lien ne crée aucune fenêtre
  const main = read('desktop/main.js');
  assert.match(main, /const GOT_LOCK = app\.requestSingleInstanceLock\(\);\s*if \(!GOT_LOCK\) \{\s*app\.quit\(\);\s*\}/);
  assert.match(main, /app\.whenReady\(\)\.then\(async \(\) => \{\s*if \(!GOT_LOCK\) return;/);
});
