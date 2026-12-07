/* =====================================================================
   Serveur Linux simulé — 5/6 : serveurs web et certificats.
   Apache 2.4 (arborescence Debian : sites-available/-enabled, mods,
   a2ensite/a2enmod, apache2ctl configtest/-S, hôtes virtuels par nom,
   <Directory>, Require, Redirect, SSL), Nginx (nginx -t, blocs server,
   listen … ssl, return 301), openssl (certificat auto-signé), curl/wget
   (vérification du certificat, -k, -I, -L, -H), et « poste curl ».
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('../term.js'));
  else f(root.TermCore);
})(typeof window !== 'undefined' ? window : globalThis, function (TC) {
  'use strict';
  const P = TC.TermSim.prototype; const B = TC.BUILTIN; const opts = TC.opts;
  const UNITS = TC.UNITS, PKGS = TC.PKGS, CMD_PKG = TC.CMD_PKG;
  const { ip2n } = TC.ip;

  /* ------------------------------------------------------------------
     Certificats (PEM simulés : les métadonnées sont encodées dans le fichier)
     ------------------------------------------------------------------ */
  const b64 = (s) => (typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, 'utf8').toString('base64'));
  const unb64 = (s) => { try { return typeof atob === 'function' ? decodeURIComponent(escape(atob(s))) : Buffer.from(s, 'base64').toString('utf8'); } catch (e) { return null; } };
  const wrap = (s) => s.match(/.{1,64}/g).join('\n');
  function pem(kind, meta) { return '-----BEGIN ' + kind + '-----\n' + wrap(b64('SIM' + JSON.stringify(meta))) + '\n-----END ' + kind + '-----\n'; }
  function readPem(text, kind) {
    if (!text) return null; const m = text.match(new RegExp('-----BEGIN ' + kind + '-----\\n([\\s\\S]*?)\\n-----END ' + kind + '-----'));
    if (!m) return null; const s = unb64(m[1].replace(/\s+/g, '')); if (!s || !s.startsWith('SIM')) return null;
    try { return JSON.parse(s.slice(3)); } catch (e) { return null; }
  }
  TC.pem = { make: pem, read: readPem };
  P.certInfo = function (path) { const n = this.node(path); return n ? readPem(n.c, 'CERTIFICATE') : null; };
  P.keyInfo = function (path) { const n = this.node(path); if (!n) return null; return readPem(n.c, 'PRIVATE KEY') || readPem(n.c, 'ENCRYPTED PRIVATE KEY'); };
  const subjStr = (s) => Object.keys(s).map((k) => k + ' = ' + s[k]).join(', ');
  P.c_openssl = function (a) {
    const sub = a[0]; const rest = a.slice(1);
    const val = (k) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : null; };
    const has = (k) => rest.indexOf(k) >= 0;
    if (sub === 'version') return { out: 'OpenSSL 3.0.15 3 Sep 2024 (Library: OpenSSL 3.0.15 3 Sep 2024)' };
    if (sub === 'rand') return { out: Array.from({ length: +(rest.filter((x) => /^\d+$/.test(x))[0] || 16) }, (x, i) => ((TC.h32(String(this.now() + i)) % 256).toString(16).padStart(2, '0'))).join('') };
    if (sub === 'req') {
      if (!has('-x509') && !has('-new')) return { err: 'openssl req : ↳ Labo : certificat auto-signé → openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout FICHIER.key -out FICHIER.crt -subj "/CN=nom.du.site"', code: 1 };
      const keyout = val('-keyout'), out = val('-out'), days = +(val('-days') || 30), subj = val('-subj');
      const newkey = val('-newkey'); const key = val('-key');
      if (!out) return { err: 'openssl req : précisez -out FICHIER (le certificat)', code: 1 };
      if (!key && !keyout) return { err: 'openssl req : précisez -keyout FICHIER (la clé privée) ou -key CLÉ_EXISTANTE', code: 1 };
      const d = { keyout, out, days, x509: has('-x509'), nodes: has('-nodes') || has('-noenc'), bits: newkey ? (newkey.split(':')[1] || '2048') : '2048', key, san: val('-addext') };
      if (subj != null) return this.opensslMake(d, parseSubj(subj));
      this.ask('Country Name (2 letter code) [AU]:', 'osl', { d, i: 0, subj: {} });
      return { out: 'You are about to be asked to enter information that will be incorporated\ninto your certificate request.\nWhat you are about to enter is what is called a Distinguished Name or a DN.\nThere are quite a few fields but you can leave some blank\nFor some fields there will be a default value,\nIf you enter \'.\', the field will be left blank.\n-----' };
    }
    if (sub === 'x509') {
      const f = val('-in'); if (!f) return { err: 'openssl x509 : précisez -in FICHIER.crt', code: 1 };
      const n = this.node(f); if (!n) return { err: 'Could not open file or uri for loading certificate from ' + f, code: 1 };
      if (!this.can(n, 4)) return { err: 'Could not open file or uri for loading certificate from ' + f + '\n40D7D9F6E87F0000:error:8000000D:system library:file_open:Permission denied', code: 1 };
      const c = readPem(n.c, 'CERTIFICATE'); if (!c) return { err: 'Could not read certificate from ' + f + '\nUnable to load certificate', code: 1 };
      const o = [];
      if (has('-subject') || has('-text')) o.push('subject=' + subjStr(c.subj));
      if (has('-issuer') || has('-text')) o.push('issuer=' + subjStr(c.issuer || c.subj));
      if (has('-dates') || has('-startdate')) o.push('notBefore=' + TC.strftime('%b %e %T %Y GMT', c.nb));
      if (has('-dates') || has('-enddate')) o.push('notAfter=' + TC.strftime('%b %e %T %Y GMT', c.na));
      if (has('-text')) o.push('Validity: ' + c.days + ' jours', 'Public-Key: (' + c.bits + ' bit)', c.san ? 'X509v3 Subject Alternative Name: ' + c.san : 'Pas d\'extension subjectAltName', (c.self ? 'Certificat AUTO-SIGNÉ (émetteur = sujet)' : ''));
      if (has('-fingerprint')) o.push('SHA256 Fingerprint=' + (c.id.toString(16).toUpperCase().padStart(8, '0') + 'A1B2C3D4E5F6').match(/../g).join(':'));
      if (!o.length && !has('-noout')) return { out: n.c, raw: true };
      return { out: o.join('\n') };
    }
    if (sub === 'genrsa' || sub === 'genpkey') {
      const outp = val('-out'); const bits = rest.filter((x) => /^\d+$/.test(x))[0] || '2048';
      const k = pem('PRIVATE KEY', { id: TC.h32(String(this.now()) + outp), bits: +bits });
      if (!outp) return { out: k, raw: true };
      const um = this.sys.umask[this.user]; this.sys.umask[this.user] = 0o077; const e = this.writeFile(outp, k, false); this.sys.umask[this.user] = um;
      return e ? { err: 'Could not open file or uri for loading private key\n' + e.replace('bash: ', ''), code: 1 } : { out: '' };
    }
    if (sub === 's_client') {
      const c = val('-connect') || ''; const [h, port] = c.split(':'); const r = this.webFetch({ scheme: 'https', host: h, port: +(port || 443), path: '/', method: 'HEAD', insecure: true, src: '127.0.0.1' }, true);
      if (r.err) return { out: 'connect:errno=111\n' + r.err, code: 1 };
      return { out: 'CONNECTED(00000003)\ndepth=0 ' + subjStr(r.cert.subj) + '\nverify error:num=' + (r.cert.self ? '18:self-signed certificate' : '0:ok') + '\nverify return:1\n---\nCertificate chain\n 0 s:' + subjStr(r.cert.subj) + '\n   i:' + subjStr(r.cert.issuer || r.cert.subj) + '\n---\nServer certificate\nsubject=' + subjStr(r.cert.subj) + '\nissuer=' + subjStr(r.cert.issuer || r.cert.subj) + '\n---\nSSL handshake has read 1462 bytes\nVerification error: ' + (r.cert.self ? 'self-signed certificate' : 'ok') + '\n---' };
    }
    return { err: 'Invalid command \'' + (sub || '') + '\'; type "help" for a list.\n↳ Labo : openssl req -x509 … · openssl x509 -in CERT -noout -subject -dates · openssl genrsa · openssl s_client -connect hôte:443', code: 1 };
  };
  function parseSubj(s) { const o = {}; for (const p of String(s).split('/').filter(Boolean)) { const k = p.indexOf('='); if (k > 0) o[p.slice(0, k)] = p.slice(k + 1); } return o; }
  const OSL_Q = [['C', 'Country Name (2 letter code) [AU]:'], ['ST', 'State or Province Name (full name) [Some-State]:'], ['L', 'Locality Name (eg, city) []:'], ['O', 'Organization Name (eg, company) [Internet Widgits Pty Ltd]:'], ['OU', 'Organizational Unit Name (eg, section) []:'], ['CN', 'Common Name (e.g. server FQDN or YOUR name) []:'], ['emailAddress', 'Email Address []:']];
  P.ask_osl = function (ans, d) {
    const k = OSL_Q[d.i][0]; const v = ans.trim();
    if (v && v !== '.') d.subj[k] = v; else if (!v && k === 'C') d.subj.C = 'AU'; else if (!v && k === 'ST') d.subj.ST = 'Some-State'; else if (!v && k === 'O') d.subj.O = 'Internet Widgits Pty Ltd';
    if (d.i + 1 < OSL_Q.length) { this.ask(OSL_Q[d.i + 1][1], 'osl', { d: d.d, i: d.i + 1, subj: d.subj }); return ''; }
    const r = this.opensslMake(d.d, d.subj); return (r.out || '') + (r.err ? (r.out ? '\n' : '') + r.err : '');
  };
  P.opensslMake = function (d, subj) {
    if (d.nodes === false && !d.key) { this.ask('Enter PEM pass phrase:', 'oslpass', { d, subj }, true); return { out: d.x509 ? '' : '' }; }
    return this.opensslWrite(d, subj, false);
  };
  P.ask_oslpass = function (pw, x) {
    if (!x.first) { if (pw.length < 4) return 'Enter PEM pass phrase: phrase is too short, needs to be at least 4 chars\n↳ Labo : relance la commande (ajoute -nodes pour une clé SANS phrase de passe, nécessaire pour un serveur web qui démarre seul)'; this.ask('Verifying - Enter PEM pass phrase:', 'oslpass', Object.assign({}, x, { first: pw }), true); return ''; }
    if (pw !== x.first) return 'Verify failure\nbad password read';
    const r = this.opensslWrite(x.d, x.subj, true); return (r.out || '') + (r.err || '');
  };
  P.opensslWrite = function (d, subj, encrypted) {
    if (!subj.CN) subj.CN = subj.CN || '';
    let keyMeta;
    if (d.key) { keyMeta = this.keyInfo(d.key); if (!keyMeta) return { err: 'Could not open file or uri for loading private key from ' + d.key, code: 1 }; }
    else {
      keyMeta = { id: TC.h32(JSON.stringify(subj) + this.now() + d.keyout), bits: +d.bits, enc: encrypted };
      const um = this.sys.umask[this.user]; this.sys.umask[this.user] = 0o077;
      const e = this.writeFile(d.keyout, pem(encrypted ? 'ENCRYPTED PRIVATE KEY' : 'PRIVATE KEY', keyMeta), false);
      this.sys.umask[this.user] = um;
      if (e) return { err: 'req: Can\'t open "' + d.keyout + '" for writing, Permission denied' + (this.user !== 'root' ? '\n↳ Labo : /etc/ssl/private n’est accessible qu’à root → sudo openssl …' : ''), code: 1 };
    }
    const san = d.san && /subjectAltName\s*=\s*(.+)/.exec(d.san) ? /subjectAltName\s*=\s*(.+)/.exec(d.san)[1] : null;
    const cert = { id: keyMeta.id, subj, issuer: subj, self: true, days: d.days, nb: this.now() - 3600, na: this.now() - 3600 + d.days * 86400, bits: keyMeta.bits, san };
    const e2 = this.writeFile(d.out, d.x509 ? pem('CERTIFICATE', cert) : pem('CERTIFICATE REQUEST', { subj, id: keyMeta.id }), false);
    if (e2) return { err: 'req: Can\'t open "' + d.out + '" for writing, Permission denied', code: 1 };
    this.tick(2);
    return { out: d.key ? '' : '.+.....+.......+...+..+.+++++++++++++++++++++++++++++++++++++++*..+....+...+.....+++++\n.....+.+..+.......+++++++++++++++++++++++++++++++++++++++*..+...+..+++++\n-----' };
  };
  // vérification façon curl : renvoie null si le certificat est accepté, sinon le message
  function certVerify(c, host, trusted) {
    if (!c) return 'curl: (35) OpenSSL/3.0.15: error:0A000126:SSL routines::unexpected eof while reading';
    const names = [c.subj.CN].concat(c.san ? c.san.split(',').map((x) => x.trim().replace(/^DNS:/, '')) : []).filter(Boolean).map((x) => x.toLowerCase());
    const hostOk = names.some((n) => n === host.toLowerCase() || (n.startsWith('*.') && host.toLowerCase().endsWith(n.slice(1)) && host.split('.').length === n.split('.').length));
    if (c.self && !trusted) return 'curl: (60) SSL certificate problem: self-signed certificate\nMore details here: https://curl.se/docs/sslcerts.html\n\ncurl failed to verify the legitimacy of the server and therefore could not\nestablish a secure connection to it. To learn more about this situation and\nhow to fix it, please visit the web page mentioned above.';
    if (!hostOk) return 'curl: (60) SSL: no alternative certificate subject name matches target host name \'' + host + '\'\nMore details here: https://curl.se/docs/sslcerts.html';
    return null;
  }

  /* ------------------------------------------------------------------
     Apache 2.4
     ------------------------------------------------------------------ */
  const MODS_DEFAULT = ['access_compat', 'alias', 'auth_basic', 'authn_core', 'authn_file', 'authz_core', 'authz_host', 'authz_user', 'autoindex', 'deflate', 'dir', 'env', 'filter', 'mime', 'mpm_event', 'negotiation', 'reqtimeout', 'setenvif', 'status'];
  const MODS_AVAIL = MODS_DEFAULT.concat(['ssl', 'socache_shmcb', 'rewrite', 'headers', 'proxy', 'proxy_http', 'userdir', 'cgi', 'info', 'mpm_prefork', 'php8.2']);
  const MOD_DEPS = { ssl: ['setenvif', 'mime', 'socache_shmcb'], proxy_http: ['proxy'] };
  const DIRECTIVES = { // directive → module requis (null = cœur)
    ServerRoot: null, Mutex: null, PidFile: null, Timeout: null, KeepAlive: null, MaxKeepAliveRequests: null, KeepAliveTimeout: null, User: null, Group: null, HostnameLookups: null, ErrorLog: null, LogLevel: null,
    Include: null, IncludeOptional: null, Listen: null, AccessFileName: null, LogFormat: 'log_config', CustomLog: 'log_config', ServerName: null, ServerAlias: null, ServerAdmin: null, DocumentRoot: null,
    Options: null, AllowOverride: null, Require: 'authz_core', DirectoryIndex: 'dir', Redirect: 'alias', RedirectMatch: 'alias', RedirectPermanent: 'alias', Alias: 'alias', ErrorDocument: null,
    LoadModule: null, AddType: 'mime', TypesConfig: 'mime', AddDefaultCharset: null, ServerTokens: null, ServerSignature: null, TraceEnable: null, Order: 'access_compat', Allow: 'access_compat', Deny: 'access_compat',
    AuthType: 'auth_basic', AuthName: 'auth_basic', AuthUserFile: 'authn_file', AuthBasicProvider: 'auth_basic', SetEnvIf: 'setenvif', BrowserMatch: 'setenvif', Protocols: null, AddHandler: 'mime', AddOutputFilterByType: 'filter',
    SSLEngine: 'ssl', SSLCertificateFile: 'ssl', SSLCertificateKeyFile: 'ssl', SSLCertificateChainFile: 'ssl', SSLProtocol: 'ssl', SSLCipherSuite: 'ssl', SSLHonorCipherOrder: 'ssl', SSLOptions: 'ssl', SSLRandomSeed: 'ssl', SSLSessionCache: 'ssl', SSLSessionCacheTimeout: 'ssl', SSLPassPhraseDialog: 'ssl', SSLMutex: 'ssl', SSLStaplingCache: 'ssl', SSLUseStapling: 'ssl', SSLSessionTickets: 'ssl', SSLCompression: 'ssl', SSLCryptoDevice: 'ssl', SSLPassPhrase: 'ssl',
    RewriteEngine: 'rewrite', RewriteRule: 'rewrite', RewriteCond: 'rewrite', Header: 'headers', RequestHeader: 'headers', ProxyPass: 'proxy', ProxyPassReverse: 'proxy', ProxyPreserveHost: 'proxy',
    IndexOptions: 'autoindex', IndexIgnore: 'autoindex', AddIcon: 'autoindex', AddIconByType: 'autoindex', AddIconByEncoding: 'autoindex', DefaultIcon: 'autoindex', ReadmeName: 'autoindex', HeaderName: 'autoindex', AddDescription: 'autoindex', IndexStyleSheet: 'autoindex',
    AddLanguage: 'mime', AddCharset: 'mime', LanguagePriority: 'negotiation', ForceLanguagePriority: 'negotiation', AddEncoding: 'mime', AddOutputFilter: 'mime', DeflateCompressionLevel: 'deflate',
    StartServers: 'mpm_event', MinSpareThreads: 'mpm_event', MaxSpareThreads: 'mpm_event', ThreadLimit: 'mpm_event', ThreadsPerChild: 'mpm_event', MaxRequestWorkers: 'mpm_event', MaxConnectionsPerChild: 'mpm_event',
    RequestReadTimeout: 'reqtimeout', ExtendedStatus: 'status', SetHandler: null, UserDir: 'userdir', ScriptAlias: 'alias', php_value: 'php8.2', DefaultType: null, EnableSendfile: null, FileETag: null, LimitRequestBody: null, Define: null, UseCanonicalName: null,
  };
  const SECTIONS = ['VirtualHost', 'Directory', 'DirectoryMatch', 'Files', 'FilesMatch', 'Location', 'LocationMatch', 'IfModule', 'IfDefine', 'IfVersion', 'Proxy', 'Limit', 'LimitExcept', 'RequireAll', 'RequireAny'];
  P.apacheMods = function () { const d = this.node('/etc/apache2/mods-enabled'); const m = new Set(); if (d) for (const k in d.ch) { const mm = k.match(/^(.+)\.load$/); if (mm && this.node('/etc/apache2/mods-enabled/' + k)) m.add(mm[1]); } m.add('log_config'); m.add('core'); return m; };
  // configuration complète d'Apache : { listens, vhosts, dirs, errors, warns }
  P.apacheConf = function () {
    const mods = this.apacheMods(); const errors = []; const warns = [];
    const env = { APACHE_LOG_DIR: '/var/log/apache2', APACHE_RUN_USER: 'www-data', APACHE_RUN_GROUP: 'www-data', APACHE_RUN_DIR: '/var/run/apache2', APACHE_LOCK_DIR: '/var/lock/apache2', APACHE_PID_FILE: '/var/run/apache2/apache2.pid' };
    const cfg = { listens: [], vhosts: [], dirs: [], global: { docroot: '/var/www/html', index: ['index.html'] }, serverName: null, mods: [...mods] };
    const modOk = (arg) => { const a = arg.replace(/^!/, ''); const name = a.replace(/^mod_/, '').replace(/\.c$/, '').replace(/_module$/, ''); const on = mods.has(name) || (name === 'ssl' && mods.has('ssl')) || name === 'core' || name === 'log_config' || (name === 'mpm_event' && mods.has('mpm_event')); return arg[0] === '!' ? !on : on; };
    const stack = [];
    const syn = (file, line, msg) => { errors.push('AH00526: Syntax error on line ' + line + ' of ' + file + ':\n' + msg); };
    const readFile = (file, depth) => {
      if (depth > 6) return; const text = this.read(file); if (text == null) return;
      const lines = text.split('\n');
      for (let i = 0; i < lines.length && !errors.length; i++) {
        let l = lines[i]; const ln = i + 1;
        while (/\\$/.test(l) && i + 1 < lines.length) l = l.slice(0, -1) + ' ' + lines[++i];
        l = l.trim(); if (!l || l[0] === '#') continue;
        l = l.replace(/\$\{(\w+)\}/g, (m, v) => env[v] != null ? env[v] : m);
        const sk = stack.filter((s) => s.skip).length > 0;
        let m;
        if ((m = l.match(/^<\/(\w+)\s*>$/))) {
          const top = stack[stack.length - 1];
          if (!top || top.name.toLowerCase() !== m[1].toLowerCase()) { syn(file, ln, '</' + m[1] + '> without matching <' + m[1] + '> section'); return; }
          stack.pop();
          if (top.vh && !top.skip) cfg.vhosts.push(top.vh);
          if (top.dir && !top.skip) (top.parentVh ? top.parentVh.dirs : cfg.dirs).push(top.dir);
          continue;
        }
        if ((m = l.match(/^<(\w+)(?:\s+([^>]*))?>$/))) {
          const name = m[1]; const arg = (m[2] || '').replace(/^["']|["']$/g, '').trim();
          if (SECTIONS.indexOf(name) < 0) { syn(file, ln, 'Invalid command \'<' + name + '\', perhaps misspelled or defined by a module not included in the server configuration'); return; }
          const fr = { name, file, line: ln, skip: sk };
          if (name === 'IfModule') fr.skip = sk || !modOk(arg);
          if (name === 'IfDefine' || name === 'IfVersion') fr.skip = sk;
          const vh = stack.slice().reverse().find((s) => s.vh);
          if (name === 'VirtualHost') {
            if (vh) { syn(file, ln, '<VirtualHost> cannot occur within <VirtualHost> section'); return; }
            const addrs = arg.split(/\s+/).filter(Boolean); if (!addrs.length) { syn(file, ln, '<VirtualHost> directive requires additional arguments'); return; }
            const port = +((addrs[0].match(/:(\d+)$/) || [])[1] || 80);
            fr.vh = { addr: addrs[0], port, names: [], aliases: [], docroot: null, ssl: false, cert: null, key: null, redirects: [], dirs: [], file, line: ln, index: null, log: null };
          }
          if (name === 'Directory' || name === 'Location') { fr.dir = { path: arg.replace(/\/$/, '') || '/', kind: name, require: null, options: [] }; fr.parentVh = vh ? vh.vh : null; }
          stack.push(fr); continue;
        }
        if (sk) continue;
        const toks = l.match(/"[^"]*"|\S+/g).map((x) => x.replace(/^"|"$/g, '')); const d = toks[0]; const args = toks.slice(1);
        const dirName = Object.keys(DIRECTIVES).find((k) => k.toLowerCase() === d.toLowerCase());
        if (!dirName) { syn(file, ln, 'Invalid command \'' + d + '\', perhaps misspelled or defined by a module not included in the server configuration'); return; }
        const need = DIRECTIVES[dirName]; if (need && !mods.has(need) && need !== 'log_config' && !(need === 'mpm_event')) { syn(file, ln, 'Invalid command \'' + d + '\', perhaps misspelled or defined by a module not included in the server configuration'); return; }
        const vhFr = stack.slice().reverse().find((s) => s.vh); const vh = vhFr && vhFr.vh; const dirFr = stack.slice().reverse().find((s) => s.dir); const dir = dirFr && dirFr.dir;
        switch (dirName) {
          case 'Include': case 'IncludeOptional': {
            const pat = args[0].startsWith('/') ? args[0] : '/etc/apache2/' + args[0];
            const files = /[*?]/.test(pat) ? this.glob(pat) : [pat];
            if (!files.length && dirName === 'Include' && !/[*?]/.test(pat)) { syn(file, ln, 'Could not open configuration file ' + pat + ': No such file or directory'); return; }
            for (const f of files) { const n = this.node(f); if (n && n.t === 'f') readFile(f, depth + 1); }
            break;
          }
          case 'Listen': { const p = +((args[0] || '').match(/(\d+)$/) || [])[1]; if (!p) { syn(file, ln, 'Listen requires 1 or 2 arguments.'); return; } if (cfg.listens.indexOf(p) < 0) cfg.listens.push(p); break; }
          case 'ServerName': if (vh) vh.names.push(args[0].toLowerCase().replace(/^https?:\/\//, '').replace(/:\d+$/, '')); else cfg.serverName = args[0]; break;
          case 'ServerAlias': if (!vh) { syn(file, ln, 'ServerAlias only used in <VirtualHost>'); return; } vh.aliases.push(...args.map((x) => x.toLowerCase())); break;
          case 'DocumentRoot': { const p = args[0].replace(/\/$/, ''); if (!this.node(p)) warns.push('AH00112: Warning: DocumentRoot [' + args[0] + '] does not exist'); if (vh) vh.docroot = p; else cfg.global.docroot = p; break; }
          case 'DirectoryIndex': if (vh) vh.index = args; else cfg.global.index = args; break;
          case 'Require': if (dir) dir.require = args.join(' '); break;
          case 'Options': if (dir) dir.options = args; break;
          case 'Redirect': case 'RedirectPermanent': {
            let code = 302, a2 = args.slice(); if (dirName === 'RedirectPermanent') code = 301; else if (/^(permanent|temp|seeother|gone|\d{3})$/.test(a2[0])) { const s = a2.shift(); code = s === 'permanent' ? 301 : s === 'temp' ? 302 : s === 'seeother' ? 303 : /^\d+$/.test(s) ? +s : 410; }
            if (!a2[0] || !a2[0].startsWith('/') || (code !== 410 && !/^https?:\/\//.test(a2[1] || ''))) { syn(file, ln, 'Redirect to non-URL'); return; }
            (vh ? vh.redirects : (cfg.redirects = cfg.redirects || [])).push({ path: a2[0], url: a2[1], code }); break;
          }
          case 'SSLEngine': if (vh) vh.ssl = /^on$/i.test(args[0]); break;
          case 'SSLCertificateFile': case 'SSLCertificateKeyFile': {
            const n = this.node(args[0]);
            if (!n || n.t !== 'f' || !n.c) { syn(file, ln, dirName + ': file \'' + args[0] + '\' does not exist or is empty'); return; }
            if (vh) { if (dirName === 'SSLCertificateFile') vh.cert = args[0]; else vh.key = args[0]; }
            break;
          }
          case 'CustomLog': if (vh) vh.log = args[0]; break;
          case 'ErrorLog': if (vh) vh.errlog = args[0]; break;
          case 'LoadModule': break;
        }
      }
    };
    readFile('/etc/apache2/apache2.conf', 0);
    if (!errors.length && stack.length) { const top = stack[stack.length - 1]; errors.push('AH00526: Syntax error on line ' + top.line + ' of ' + top.file + ':\n<' + top.name + '> was not closed.'); }
    if (!errors.length) {
      // certificat / clé
      for (const vh of cfg.vhosts) if (vh.ssl) {
        if (!vh.cert) { errors.push('AH02572: Failed to configure at least one certificate and key for ' + (vh.names[0] || 'srv-ciel') + ':' + vh.port); break; }
        const c = this.certInfo(vh.cert); const k = this.keyInfo(vh.key || vh.cert);
        if (!c) { errors.push('AH02561: Failed to configure certificate ' + (vh.names[0] || 'srv-ciel') + ':' + vh.port + ':0, check ' + vh.cert); break; }
        if (!k) { errors.push('AH02565: Certificate and private key ' + (vh.names[0] || 'srv-ciel') + ':' + vh.port + ':0 from ' + vh.cert + ' and ' + (vh.key || vh.cert) + ' do not match'); break; }
        if (k.enc) { errors.push('AH02580: Init: Pass phrase incorrect for key ' + (vh.names[0] || 'srv-ciel') + ':' + vh.port + ':0', 'AH02311: Fatal error initialising mod_ssl, exiting.', '↳ Labo : la clé privée est protégée par une phrase de passe : le service ne peut pas démarrer seul (recrée-la avec -nodes)'); break; }
        if (k.id !== c.id) { errors.push('AH02565: Certificate and private key ' + (vh.names[0] || 'srv-ciel') + ':' + vh.port + ':0 from ' + vh.cert + ' and ' + vh.key + ' do not match'); break; }
      }
    }
    if (!cfg.serverName) warns.unshift('AH00558: apache2: Could not reliably determine the server\'s fully qualified domain name, using 127.0.1.1. Set the \'ServerName\' directive globally to suppress this message');
    cfg.errors = errors; cfg.warns = warns;
    return cfg;
  };
  const APACHE_CONF = '# Fichier de configuration principal d\'Apache (Debian).\n# Il inclut les autres fichiers :\n#\n#\t/etc/apache2/\n#\t|-- apache2.conf\n#\t|\t`--  ports.conf\n#\t|-- mods-enabled\n#\t|\t|-- *.load\n#\t|\t`-- *.conf\n#\t|-- conf-enabled\n#\t|\t`-- *.conf\n#\t`-- sites-enabled\n#\t\t`-- *.conf\n#\n# Activez un site ou un module avec a2ensite / a2enmod (pas en copiant à la main).\n\nDefaultRuntimeDir ${APACHE_RUN_DIR}\nPidFile ${APACHE_PID_FILE}\nTimeout 300\nKeepAlive On\nMaxKeepAliveRequests 100\nKeepAliveTimeout 5\n\nUser ${APACHE_RUN_USER}\nGroup ${APACHE_RUN_GROUP}\n\nHostnameLookups Off\nErrorLog ${APACHE_LOG_DIR}/error.log\nLogLevel warn\n\n# Modules activés\nIncludeOptional mods-enabled/*.load\nIncludeOptional mods-enabled/*.conf\n\n# Ports d\'écoute\nInclude ports.conf\n\n# Sécurité par défaut : rien n\'est servi en dehors de /var/www et /usr/share\n<Directory />\n\tOptions FollowSymLinks\n\tAllowOverride None\n\tRequire all denied\n</Directory>\n\n<Directory /usr/share>\n\tAllowOverride None\n\tRequire all granted\n</Directory>\n\n<Directory /var/www/>\n\tOptions Indexes FollowSymLinks\n\tAllowOverride None\n\tRequire all granted\n</Directory>\n\nAccessFileName .htaccess\n\nLogFormat "%h %l %u %t \\"%r\\" %>s %O \\"%{Referer}i\\" \\"%{User-Agent}i\\"" combined\n\nIncludeOptional conf-enabled/*.conf\n\n# Sites (hôtes virtuels) activés\nIncludeOptional sites-enabled/*.conf\n';
  APACHE_CONF.replace('DefaultRuntimeDir ${APACHE_RUN_DIR}\n', '');
  PKGS.apache2 = { ver: '2.4.62-1~deb12u2', units: ['apache2'], desc: 'serveur HTTP Apache', purge: ['/etc/apache2'],
    files(t) {
      const put = (p, c) => { if (!t.node(p)) t.put(p, c); };
      t.mkdirs('/etc/apache2/sites-available'); t.mkdirs('/etc/apache2/sites-enabled'); t.mkdirs('/etc/apache2/mods-available'); t.mkdirs('/etc/apache2/mods-enabled'); t.mkdirs('/etc/apache2/conf-available'); t.mkdirs('/etc/apache2/conf-enabled');
      const ac = t.read('/etc/apache2/apache2.conf'); if (ac == null || /^ServerRoot "\/etc\/apache2"\nListen 80\n$/.test(ac)) t.put('/etc/apache2/apache2.conf', APACHE_CONF.replace('DefaultRuntimeDir ${APACHE_RUN_DIR}\n', ''));
      put('/etc/apache2/ports.conf', '# Si vous changez de port ou en ajoutez un, pensez à modifier aussi\n# les <VirtualHost> de /etc/apache2/sites-enabled/\n\nListen 80\n\n<IfModule ssl_module>\n\tListen 443\n</IfModule>\n\n<IfModule mod_gnutls.c>\n\tListen 443\n</IfModule>\n');
      put('/etc/apache2/envvars', 'export APACHE_RUN_USER=www-data\nexport APACHE_RUN_GROUP=www-data\nexport APACHE_LOG_DIR=/var/log/apache2$SUFFIX\n');
      put('/etc/apache2/sites-available/000-default.conf', '<VirtualHost *:80>\n\t# ServerName : nom du site (en-tête Host) traité par cet hôte virtuel.\n\t# Le premier hôte virtuel d\'un port est aussi celui « par défaut ».\n\t#ServerName www.example.com\n\n\tServerAdmin webmaster@localhost\n\tDocumentRoot /var/www/html\n\n\tErrorLog ${APACHE_LOG_DIR}/error.log\n\tCustomLog ${APACHE_LOG_DIR}/access.log combined\n</VirtualHost>\n');
      put('/etc/apache2/sites-available/default-ssl.conf', '<VirtualHost *:443>\n\tServerAdmin webmaster@localhost\n\n\tDocumentRoot /var/www/html\n\n\tErrorLog ${APACHE_LOG_DIR}/error.log\n\tCustomLog ${APACHE_LOG_DIR}/access.log combined\n\n\t# Chiffrement : à activer avec le module ssl (a2enmod ssl)\n\tSSLEngine on\n\n\t# Certificat et clé du serveur (ici le certificat « snakeoil » de test)\n\tSSLCertificateFile\t/etc/ssl/certs/ssl-cert-snakeoil.pem\n\tSSLCertificateKeyFile /etc/ssl/private/ssl-cert-snakeoil.key\n</VirtualHost>\n');
      for (const m of MODS_AVAIL) { put('/etc/apache2/mods-available/' + m + '.load', 'LoadModule ' + m.replace(/[.-]/g, '_') + '_module /usr/lib/apache2/modules/mod_' + m + '.so\n'); }
      put('/etc/apache2/mods-available/ssl.conf', '<IfModule mod_ssl.c>\n\tSSLRandomSeed startup builtin\n\tSSLRandomSeed connect builtin\n\tSSLPassPhraseDialog  exec:/usr/share/apache2/ask-for-passphrase\n\tSSLSessionCache\t\tshmcb:${APACHE_RUN_DIR}/ssl_scache(512000)\n\tSSLSessionCacheTimeout  300\n\tSSLCipherSuite HIGH:!aNULL\n\tSSLProtocol all -SSLv3\n</IfModule>\n');
      put('/etc/apache2/mods-available/dir.conf', '<IfModule mod_dir.c>\n\tDirectoryIndex index.html index.cgi index.pl index.php index.xhtml index.htm\n</IfModule>\n');
      if (!Object.keys(t.node('/etc/apache2/mods-enabled').ch).length) { for (const m of MODS_DEFAULT) t.symlink('../mods-available/' + m + '.load', '/etc/apache2/mods-enabled/' + m + '.load'); t.symlink('../mods-available/dir.conf', '/etc/apache2/mods-enabled/dir.conf'); }
      if (!t.lnode('/etc/apache2/sites-enabled/000-default.conf') && !Object.keys(t.node('/etc/apache2/sites-enabled').ch).length) t.symlink('../sites-available/000-default.conf', '/etc/apache2/sites-enabled/000-default.conf');
      t.mkdirs('/var/www/html'); put('/var/www/html/index.html', '<h1>Serveur du labo</h1>\n');
      t.mkdirs('/var/log/apache2', 0o750, 'root', 'adm'); put('/var/log/apache2/access.log', ''); put('/var/log/apache2/error.log', '');
      for (const f of ['access.log', 'error.log']) { const n = t.node('/var/log/apache2/' + f); n.mode = 0o640; n.group = 'adm'; }
    } };
  const a2 = (kind, on) => function (a) {
    if (this.user !== 'root') return { err: 'ERROR: ' + (kind === 'site' ? 'Site' : 'Module') + ' ' + (a[0] || '') + ' : permission denied\n↳ Labo : sudo a2' + (on ? 'en' : 'dis') + kind + ' ' + (a[0] || ''), code: 1 };
    const names = a.filter((x) => x[0] !== '-'); if (!names.length) return { err: 'Which ' + kind + '(s) do you want to ' + (on ? 'enable' : 'disable') + ' (wildcards ok)?\n↳ Labo : précise le nom, ex : sudo a2' + (on ? 'en' : 'dis') + kind + ' ' + (kind === 'site' ? 'intranet' : 'ssl'), code: 1 };
    const out = [];
    for (let nm of names) {
      nm = nm.replace(/\.(conf|load)$/, '');
      if (kind === 'site') {
        const src = '/etc/apache2/sites-available/' + nm + '.conf'; const dst = '/etc/apache2/sites-enabled/' + nm + '.conf';
        if (on) { if (!this.node(src)) return { err: 'ERROR: Site ' + nm + ' does not exist!' + (this.node('/etc/apache2/sites-available/' + nm) ? '\n↳ Labo : le fichier doit se terminer par .conf (' + nm + '.conf)' : ''), code: 1 }; if (this.lnode(dst)) { out.push('Site ' + nm + ' already enabled'); continue; } this.symlink('../sites-available/' + nm + '.conf', dst); out.push('Enabling site ' + nm + '.\nTo activate the new configuration, you need to run:\n  systemctl reload apache2'); }
        else { if (!this.lnode(dst)) { out.push('Site ' + nm + ' already disabled'); continue; } delete this.node('/etc/apache2/sites-enabled').ch[nm + '.conf']; out.push('Site ' + nm + ' disabled.\nTo activate the new configuration, you need to run:\n  systemctl reload apache2'); }
      } else {
        if (!this.node('/etc/apache2/mods-available/' + nm + '.load')) return { err: 'ERROR: Module ' + nm + ' does not exist!', code: 1 };
        const en = (m) => { const d = '/etc/apache2/mods-enabled/' + m + '.load'; if (this.lnode(d)) return false; this.symlink('../mods-available/' + m + '.load', d); if (this.node('/etc/apache2/mods-available/' + m + '.conf')) this.symlink('../mods-available/' + m + '.conf', '/etc/apache2/mods-enabled/' + m + '.conf'); return true; };
        if (on) {
          for (const dep of MOD_DEPS[nm] || []) { out.push('Considering dependency ' + dep + ' for ' + nm + ':'); out.push(en(dep) ? 'Enabling module ' + dep + '.' : 'Module ' + dep + ' already enabled'); }
          out.push(en(nm) ? 'Enabling module ' + nm + '.' + (nm === 'ssl' ? '\nSee /usr/share/doc/apache2/README.Debian.gz on how to configure SSL and create self-signed certificates.' : '') + '\nTo activate the new configuration, you need to run:\n  systemctl restart apache2' : 'Module ' + nm + ' already enabled');
        } else { const d = this.node('/etc/apache2/mods-enabled'); if (!d.ch[nm + '.load']) { out.push('Module ' + nm + ' already disabled'); continue; } delete d.ch[nm + '.load']; delete d.ch[nm + '.conf']; out.push('Module ' + nm + ' disabled.\nTo activate the new configuration, you need to run:\n  systemctl restart apache2'); }
      }
    }
    return { out: out.join('\n') };
  };
  P.c_a2ensite = a2('site', true); P.c_a2dissite = a2('site', false); P.c_a2enmod = a2('mod', true); P.c_a2dismod = a2('mod', false);
  P.c_a2query = function (a) { if (a[0] === '-m') return { out: [...this.apacheMods()].filter((m) => m !== 'core' && m !== 'log_config').sort().map((m) => m + ' (enabled by maintainer script)').join('\n') }; if (a[0] === '-s') return { out: Object.keys((this.node('/etc/apache2/sites-enabled') || { ch: {} }).ch).map((k) => k.replace(/\.conf$/, '') + ' (enabled by site administrator)').join('\n') }; return { err: 'a2query -m | -s', code: 1 }; };
  Object.assign(CMD_PKG, { a2ensite: 'apache2', a2dissite: 'apache2', a2enmod: 'apache2', a2dismod: 'apache2', a2query: 'apache2', apache2ctl: 'apache2', apachectl: 'apache2', apache2: 'apache2', nginx: 'nginx' });
  P.c_apache2ctl = function (a) {
    const sub = a[0];
    if (sub === 'configtest' || sub === '-t') {
      if (this.user !== 'root') { /* lecture seule : autorisée */ }
      const c = this.apacheConf();
      if (c.errors.length) return { err: c.errors.join('\n') + '\nAction \'configtest\' failed.\nThe Apache error log may have more information.', code: 1 };
      return { out: '', err: c.warns.concat(['Syntax OK']).join('\n'), code: 0 };
    }
    if (sub === '-S') {
      const c = this.apacheConf(); if (c.errors.length) return { err: c.errors.join('\n'), code: 1 };
      const byPort = {}; for (const v of c.vhosts) (byPort[v.addr.replace(/^\*:/, '*:')] = byPort[v.addr] || []).push(v);
      const out = ['VirtualHost configuration:'];
      for (const k of Object.keys(byPort).sort()) { const L = byPort[k]; out.push(k.padEnd(22) + 'is a NameVirtualHost'); L.forEach((v, i) => { out.push('         ' + (i === 0 ? 'default server ' : 'port ' + v.port + ' namevhost ') + (v.names[0] || 'srv-ciel') + ' (' + v.file + ':' + v.line + ')'); for (const al of v.aliases) out.push('                 alias ' + al); }); }
      out.push('ServerRoot: "/etc/apache2"', 'Main DocumentRoot: "/var/www/html"', 'Main ErrorLog: "/var/log/apache2/error.log"', 'Define: DUMP_VHOSTS', 'User: name="www-data" id=33', 'Group: name="www-data" id=33');
      return { out: out.join('\n') };
    }
    if (sub === '-M') return { out: 'Loaded Modules:\n' + [...this.apacheMods()].sort().map((m) => ' ' + m + '_module (' + (m === 'core' ? 'static' : 'shared') + ')').join('\n') };
    if (sub === 'graceful' || sub === 'restart' || sub === 'start' || sub === 'stop') return this.c_systemctl([sub === 'graceful' ? 'reload' : sub, 'apache2']);
    if (sub === '-v') return { out: 'Server version: Apache/2.4.62 (Debian)\nServer built:   2024-10-04T15:21:08' };
    return { err: 'Usage: apache2ctl configtest | -t | -S | -M | -v | graceful | restart', code: 1 };
  };
  P.c_apachectl = P.c_apache2ctl;
  P.c_apache2 = function (a) { if (a[0] === '-v') return this.c_apache2ctl(['-v']); return { err: '↳ Labo : Apache se pilote avec systemctl (sudo systemctl restart apache2) ou apache2ctl', code: 1 }; };
  UNITS.apache2 = {
    pkg: 'apache2', desc: 'The Apache HTTP Server', docs: 'https://httpd.apache.org/docs/2.4/', proc: 'apache2', exec: '/usr/sbin/apache2 -k start', ident: 'apachectl', workers: 2, workerUser: 'www-data', tasks: 55, mem: '11.2M', order: 60,
    check(t) {
      const c = t.apacheConf();
      if (c.errors.length) { t.log('apache2', c.errors.join(' ').replace(/\n/g, ' '), { pid: false, unit: 'apache2', prio: 3, file: '/var/log/apache2/error.log' }); return { errors: c.errors.concat(['Action \'start\' failed.', 'The Apache error log may have more information.']) }; }
      return { errors: [], warn: c.warns };
    },
    bindErr: (p) => '(98)Address already in use: AH00072: make_sock: could not bind to address 0.0.0.0:' + p + '\nno listening sockets available, shutting down\nAH00015: Unable to open logs',
    load: (t) => t.apacheConf(),
    ports: (t, cfg) => (cfg.listens || []).map((p) => ({ proto: 'tcp', port: p, addr: '0.0.0.0' })),
    onStart(t) { const n = t.node('/var/log/apache2/error.log'); if (n) n.c += '[' + TC.strftime('%a %b %d %T.000000 %Y', t.now()) + '] [mpm_event:notice] [pid ' + t.pidOf('apache2') + ':tid 140] AH00489: Apache/2.4.62 (Debian) configured -- resuming normal operations\n'; },
  };

  /* ------------------------------------------------------------------
     Nginx
     ------------------------------------------------------------------ */
  const NGX_DIRS = ['user', 'worker_processes', 'pid', 'include', 'error_log', 'events', 'worker_connections', 'multi_accept', 'http', 'sendfile', 'tcp_nopush', 'tcp_nodelay', 'types_hash_max_size', 'server_tokens', 'default_type', 'ssl_protocols', 'ssl_prefer_server_ciphers', 'ssl_ciphers', 'access_log', 'gzip', 'gzip_vary', 'server', 'listen', 'server_name', 'root', 'index', 'location', 'try_files', 'return', 'proxy_pass', 'proxy_set_header', 'alias', 'deny', 'allow', 'ssl_certificate', 'ssl_certificate_key', 'error_page', 'add_header', 'client_max_body_size', 'rewrite', 'autoindex', 'keepalive_timeout', 'ssl_session_cache', 'ssl_session_timeout', 'types', 'charset', 'expires', 'auth_basic', 'auth_basic_user_file', 'load_module', 'fastcgi_pass', 'resolver'];
  P.nginxConf = function () {
    const errors = []; const servers = []; const E = (file, line, msg) => { errors.push('nginx: [emerg] ' + msg + ' in ' + file + ':' + line); };
    const load = (file, depth, ctx) => {
      if (depth > 5 || errors.length) return;
      const n = this.node(file); if (!n) { errors.push('nginx: [emerg] open() "' + file + '" failed (2: No such file or directory)'); return; }
      const pr = TC.parseBrace(n.c, 'nginx', file);
      if (pr.err) { E(file, pr.err.line, pr.err.msg); return; }
      const walk = (stmts, where, srv) => {
        for (const st of stmts) {
          if (errors.length) return;
          const d = st.words[0].v; const args = st.words.slice(1).map((w) => w.v);
          if (NGX_DIRS.indexOf(d) < 0) { E(file, st.line, 'unknown directive "' + d + '"'); return; }
          if (d === 'include') { const pat = args[0].startsWith('/') ? args[0] : '/etc/nginx/' + args[0]; const files = /[*?]/.test(pat) ? this.glob(pat) : [pat]; for (const f of files) { const nn = this.node(f); if (nn && nn.t === 'f') load(f, depth + 1, where); else if (!/[*?]/.test(pat)) { errors.push('nginx: [emerg] open() "' + f + '" failed (2: No such file or directory) in ' + file + ':' + st.line); return; } } continue; }
          if (d === 'server') { if (where !== 'http') { E(file, st.line, '"server" directive is not allowed here'); return; } const s = { listens: [], names: [], root: '/var/www/html', index: ['index.html', 'index.htm'], ret: null, locs: [], cert: null, key: null, file, line: st.line }; walk(st.block || [], 'server', s); if (!s.listens.length) s.listens.push({ port: 80, ssl: false, def: false }); servers.push(s); continue; }
          if (d === 'http' || d === 'events') { walk(st.block || [], d, null); continue; }
          if (!srv) continue;
          if (d === 'listen') { const m = (args[0] || '').match(/(?:\[::\]:|[\d.]+:)?(\d+)$/); if (!m) { E(file, st.line, 'invalid port in "' + args[0] + '" of the "listen" directive'); return; } if (/^\[::\]/.test(args[0])) continue; srv.listens.push({ port: +m[1], ssl: args.indexOf('ssl') >= 0, def: args.indexOf('default_server') >= 0, line: st.line }); continue; }
          if (d === 'server_name') { srv.names.push(...args.map((x) => x.toLowerCase())); continue; }
          if (d === 'root') { if (where === 'server') srv.root = args[0].replace(/\/$/, ''); else if (srv.curLoc) srv.curLoc.root = args[0].replace(/\/$/, ''); continue; }
          if (d === 'index') { srv.index = args; continue; }
          if (d === 'return') { const code = +args[0]; const r = { code, url: args[1] || '' }; if (where === 'server') srv.ret = r; else if (srv.curLoc) srv.curLoc.ret = r; continue; }
          if (d === 'ssl_certificate' || d === 'ssl_certificate_key') { const nn = this.node(args[0]); if (!nn) { errors.push('nginx: [emerg] cannot load certificate' + (d === 'ssl_certificate_key' ? ' key' : '') + ' "' + args[0] + '": BIO_new_file() failed (SSL: error:80000002:system library::No such file or directory:calling fopen(' + args[0] + ', r) error:10000080:BIO routines::no such file)'); return; } if (d === 'ssl_certificate') srv.cert = args[0]; else srv.key = args[0]; continue; }
          if (d === 'location') { const loc = { path: args[args.length - 1], deny: false, ret: null, root: null }; srv.locs.push(loc); const prev = srv.curLoc; srv.curLoc = loc; walk(st.block || [], 'location', srv); srv.curLoc = prev; continue; }
          if (d === 'deny' && args[0] === 'all' && srv.curLoc) { srv.curLoc.deny = true; continue; }
        }
      };
      walk(pr.stmts, ctx || 'main', null);
    };
    load('/etc/nginx/nginx.conf', 0, 'main');
    if (!errors.length) for (const s of servers) { const sl = s.listens.find((l) => l.ssl); if (sl && !s.cert) { errors.push('nginx: [emerg] no "ssl_certificate" is defined for the "listen ... ssl" directive in ' + s.file + ':' + (sl.line || s.line)); break; } if (sl) { const c = this.certInfo(s.cert), k = this.keyInfo(s.key || s.cert); if (!c || !k || k.id !== c.id) { errors.push('nginx: [emerg] SSL_CTX_use_PrivateKey("' + (s.key || s.cert) + '") failed (SSL: error:05800074:x509 certificate routines::key values mismatch)'); break; } if (k.enc) { errors.push('nginx: [emerg] cannot load certificate key "' + s.key + '": PEM_read_bio_PrivateKey() failed (SSL: error:1400006B:UI routines::processing error:while reading strings)'); break; } } }
    return { errors, servers, listens: [...new Set(servers.flatMap((s) => s.listens.map((l) => l.port)))] };
  };
  PKGS.nginx = { ver: '1.22.1-9+deb12u1', deps: ['nginx-common'], units: ['nginx'], desc: 'serveur web Nginx', purge: ['/etc/nginx'],
    files(t) {
      const put = (p, c) => { if (!t.node(p)) t.put(p, c); };
      t.mkdirs('/etc/nginx/sites-available'); t.mkdirs('/etc/nginx/sites-enabled'); t.mkdirs('/etc/nginx/conf.d'); t.mkdirs('/etc/nginx/snippets'); t.mkdirs('/var/log/nginx', 0o755, 'root', 'adm');
      put('/etc/nginx/nginx.conf', 'user www-data;\nworker_processes auto;\npid /run/nginx.pid;\nerror_log /var/log/nginx/error.log;\ninclude /etc/nginx/modules-enabled/*.conf;\n\nevents {\n\tworker_connections 768;\n}\n\nhttp {\n\tsendfile on;\n\ttcp_nopush on;\n\ttypes_hash_max_size 2048;\n\n\tinclude /etc/nginx/mime.types;\n\tdefault_type application/octet-stream;\n\n\tssl_protocols TLSv1 TLSv1.1 TLSv1.2 TLSv1.3;\n\tssl_prefer_server_ciphers on;\n\n\taccess_log /var/log/nginx/access.log;\n\n\tgzip on;\n\n\t# Sites : un fichier par site dans sites-available, activé par un lien dans sites-enabled\n\tinclude /etc/nginx/conf.d/*.conf;\n\tinclude /etc/nginx/sites-enabled/*;\n}\n');
      put('/etc/nginx/mime.types', 'types {\n    text/html                             html htm shtml;\n    text/css                              css;\n    application/javascript                js;\n    image/png                             png;\n}\n');
      t.mkdirs('/etc/nginx/modules-enabled');
      put('/etc/nginx/sites-available/default', '# Site par défaut de Nginx\nserver {\n\tlisten 80 default_server;\n\tlisten [::]:80 default_server;\n\n\troot /var/www/html;\n\n\t# index.php à ajouter si PHP est utilisé\n\tindex index.html index.htm index.nginx-debian.html;\n\n\tserver_name _;\n\n\tlocation / {\n\t\t# fichier, puis dossier, sinon erreur 404\n\t\ttry_files $uri $uri/ =404;\n\t}\n}\n');
      if (!Object.keys(t.node('/etc/nginx/sites-enabled').ch).length) t.symlink('/etc/nginx/sites-available/default', '/etc/nginx/sites-enabled/default');
      put('/var/www/html/index.nginx-debian.html', '<!DOCTYPE html>\n<html>\n<head>\n<title>Welcome to nginx!</title>\n</head>\n<body>\n<h1>Welcome to nginx!</h1>\n</body>\n</html>\n');
      put('/var/log/nginx/access.log', ''); put('/var/log/nginx/error.log', '');
    } };
  PKGS['nginx-common'] = { ver: '1.22.1-9+deb12u1', units: [], desc: 'fichiers communs de Nginx' };
  UNITS.nginx = {
    pkg: 'nginx', desc: 'A high performance web server and a reverse proxy server', docs: 'man:nginx(8)', proc: 'nginx', exec: 'nginx: master process /usr/sbin/nginx -g daemon on; master_process on;', ident: 'nginx', workers: 2, workerUser: 'www-data', tasks: 3, mem: '3.9M', order: 61,
    check(t) { const c = t.nginxConf(); if (c.errors.length) return { errors: c.errors.concat(['nginx: configuration file /etc/nginx/nginx.conf test failed']) }; return { errors: [] }; },
    bindErr: (p) => 'nginx: [emerg] bind() to 0.0.0.0:' + p + ' failed (98: Address already in use)\nnginx: [emerg] still could not bind()',
    load: (t) => t.nginxConf(),
    ports: (t, cfg) => (cfg.listens || []).map((p) => ({ proto: 'tcp', port: p, addr: '0.0.0.0' })),
  };
  P.c_nginx = function (a) {
    if (a.indexOf('-v') >= 0 || a.indexOf('-V') >= 0) return { err: 'nginx version: nginx/1.22.1', code: 0 };
    if (a.indexOf('-t') >= 0 || a.indexOf('-T') >= 0) {
      if (this.user !== 'root') return { err: 'nginx: [alert] could not open error log file: open() "/var/log/nginx/error.log" failed (13: Permission denied)\n' + this.nginxConfTest(), code: 1 };
      return this.nginxConfTestR();
    }
    const s = a.indexOf('-s'); if (s >= 0) return this.c_systemctl([a[s + 1] === 'reload' ? 'reload' : a[s + 1] === 'stop' ? 'stop' : 'restart', 'nginx']);
    return { err: '↳ Labo : Nginx se pilote avec systemctl (sudo systemctl restart nginx) ; test de la configuration : sudo nginx -t', code: 1 };
  };
  P.nginxConfTest = function () { const c = this.nginxConf(); return c.errors.length ? c.errors.join('\n') + '\nnginx: configuration file /etc/nginx/nginx.conf test failed' : 'nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful'; };
  P.nginxConfTestR = function () { const c = this.nginxConf(); return c.errors.length ? { err: this.nginxConfTest(), code: 1 } : { err: this.nginxConfTest(), code: 0 }; };

  /* ------------------------------------------------------------------
     Traitement d'une requête HTTP(S) par le serveur local
     ------------------------------------------------------------------ */
  const STATUS = { 200: 'OK', 301: 'Moved Permanently', 302: 'Found', 303: 'See Other', 400: 'Bad Request', 403: 'Forbidden', 404: 'Not Found', 410: 'Gone', 500: 'Internal Server Error' };
  const ERRPAGE = (code, msg, srv, port) => srv === 'nginx' ? '<html>\n<head><title>' + code + ' ' + STATUS[code] + '</title></head>\n<body>\n<center><h1>' + code + ' ' + STATUS[code] + '</h1></center>\n<hr><center>nginx/1.22.1</center>\n</body>\n</html>\n' : '<!DOCTYPE HTML PUBLIC "-//IETF//DTD HTML 2.0//EN">\n<html><head>\n<title>' + code + ' ' + STATUS[code] + '</title>\n</head><body>\n<h1>' + STATUS[code] + '</h1>\n<p>' + msg + '</p>\n<hr>\n<address>Apache/2.4.62 (Debian) Server at srv-ciel Port ' + port + '</address>\n</body></html>\n';
  // le compte www-data peut-il lire ce fichier (droits sur le fichier et traversée des dossiers) ?
  P.wwwCan = function (path) {
    const prev = this.user; this.user = 'www-data';
    try {
      const parts = path.split('/').filter(Boolean); let cur = '';
      for (let i = 0; i < parts.length - 1; i++) { cur += '/' + parts[i]; const d = this.node(cur); if (!d || !this.can(d, 1)) return { ok: false, at: cur }; }
      const n = this.node(path); return { ok: !!n && this.can(n, 4), at: path };
    } finally { this.user = prev; }
  };
  P.serveFile = function (root, path, index, srvName, port, extra) {
    const clean = TC.norm(decodeURIComponent(path.split('?')[0]));
    let fp = (root === '/' ? '' : root) + clean; let n = this.node(fp);
    if (n && n.t === 'd') {
      if (!clean.endsWith('/') && clean !== '/') return { status: 301, headers: { Location: 'http://' + (extra.host || 'srv-ciel') + clean + '/' }, body: '' };
      const idx = (index || ['index.html']).map((x) => fp.replace(/\/$/, '') + '/' + x).find((x) => { const y = this.node(x); return y && y.t === 'f'; });
      if (!idx) {
        if (extra.autoindex) { const w = this.wwwCan(fp + '/x'); if (!w.ok) return { status: 403, body: ERRPAGE(403, 'You don\'t have permission to access this resource.', srvName, port) }; return { status: 200, body: '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 3.2 Final//EN">\n<html>\n <head>\n  <title>Index of ' + clean + '</title>\n </head>\n <body>\n<h1>Index of ' + clean + '</h1>\n<ul>' + Object.keys(n.ch).sort().map((k) => '<li><a href="' + k + '">' + k + '</a></li>').join('') + '</ul>\n</body></html>\n', ctype: 'text/html;charset=UTF-8' }; }
        return { status: srvName === 'nginx' ? 403 : 403, body: ERRPAGE(403, 'You don\'t have permission to access this resource.', srvName, port), log: 'AH01276: Cannot serve directory ' + fp + '/: No matching DirectoryIndex (' + (index || []).join(',') + ') found, and server-generated directory index forbidden by Options directive' };
      }
      fp = idx; n = this.node(fp);
    }
    if (!n) return { status: 404, body: ERRPAGE(404, 'The requested URL was not found on this server.', srvName, port) };
    const w = this.wwwCan(fp);
    if (!w.ok) return { status: 403, body: ERRPAGE(403, 'You don\'t have permission to access this resource.', srvName, port), log: srvName === 'nginx' ? 'open() "' + fp + '" failed (13: Permission denied)' : 'AH00132: file permissions deny server access: ' + fp };
    const ext = fp.split('.').pop();
    return { status: 200, body: n.c, ctype: { html: 'text/html', htm: 'text/html', css: 'text/css', js: 'application/javascript', txt: 'text/plain', json: 'application/json', png: 'image/png' }[ext] || 'text/plain', file: fp };
  };
  // req : { scheme, host, port, path, method, src } → { status, headers, body, server, cert } | { err }
  P.httpServe = function (req) {
    const port = req.port; const tls = req.scheme === 'https';
    const ap = this.svc.apache2 && this.svc.apache2.active ? this.unitCfg('apache2') : null;
    const ng = this.svc.nginx && this.svc.nginx.active ? this.unitCfg('nginx') : null;
    const hostL = String(req.host || '').toLowerCase();
    if (ap && ap.listens.indexOf(port) >= 0) {
      const cands = ap.vhosts.filter((v) => v.port === port || v.addr === '*');
      let vh = cands.find((v) => v.names.indexOf(hostL) >= 0 || v.aliases.some((x) => x === hostL || (x.startsWith('*.') && hostL.endsWith(x.slice(1))))) || cands[0];
      if (!vh) vh = { docroot: ap.global.docroot, names: [], aliases: [], ssl: false, redirects: ap.redirects || [], dirs: [], index: null, port };
      if (tls && !vh.ssl) return { err: 'curl: (35) OpenSSL/3.0.15: error:0A00010B:SSL routines::wrong version number', why: 'le port ' + port + ' ne parle pas TLS (SSLEngine on absent dans cet hôte virtuel)' };
      const res = { server: 'Apache/2.4.62 (Debian)', vh, headers: {} };
      if (vh.ssl) res.cert = this.certInfo(vh.cert);
      if (vh.ssl && !tls) { res.status = 400; res.body = '<!DOCTYPE HTML PUBLIC "-//IETF//DTD HTML 2.0//EN">\n<html><head>\n<title>400 Bad Request</title>\n</head><body>\n<h1>Bad Request</h1>\n<p>Your browser sent a request that this server could not understand.<br />\nReason: You\'re speaking plain HTTP to an SSL-enabled server port.<br />\n Instead use the HTTPS scheme to access this URL, please.<br />\n</p>\n</body></html>\n'; return this.httpLog(req, res, '/var/log/apache2/' + (vh.log ? vh.log.split('/').pop() : 'other_vhosts_access.log')); }
      const red = (vh.redirects || []).find((r) => req.path === r.path || req.path.startsWith(r.path.replace(/\/?$/, '/')) || r.path === '/');
      if (red) { res.status = red.code; res.headers.Location = red.url.replace(/\/$/, '') + (req.path.slice(red.path.replace(/\/$/, '').length) || '/'); res.body = ERRPAGE(red.code, 'The document has moved <a href="' + res.headers.Location + '">here</a>.', 'apache', port); return this.httpLog(req, res, vh.log); }
      const docroot = vh.docroot || ap.global.docroot;
      // <Directory> : la règle la plus précise l'emporte
      const dirs = ap.dirs.concat(vh.dirs || []).filter((d) => d.kind === 'Directory' && d.require);
      const target = TC.norm(docroot + '/' + req.path.split('?')[0]);
      const best = dirs.filter((d) => target === d.path || target.startsWith(d.path === '/' ? '/' : d.path + '/')).sort((x, y) => y.path.length - x.path.length)[0];
      const opt = ap.dirs.concat(vh.dirs || []).filter((d) => d.kind === 'Directory' && d.options.length && (target === d.path || target.startsWith(d.path === '/' ? '/' : d.path + '/'))).sort((x, y) => y.path.length - x.path.length)[0];
      if (best && /all denied/.test(best.require)) { res.status = 403; res.body = ERRPAGE(403, 'You don\'t have permission to access this resource.', 'apache', port); this.log('apache2', '[authz_core:error] [client ' + req.src + '] AH01630: client denied by server configuration: ' + target, { pid: false, unit: 'apache2', prio: 3, file: '/var/log/apache2/error.log' }); return this.httpLog(req, res, vh.log); }
      const r = this.serveFile(docroot, req.path, vh.index || ap.global.index, 'apache', port, { host: req.host, autoindex: !!(opt && opt.options.indexOf('Indexes') >= 0 && opt.options.indexOf('-Indexes') < 0) });
      if (r.log) this.log('apache2', '[core:error] [client ' + req.src + '] ' + r.log, { pid: false, unit: 'apache2', prio: 3, file: '/var/log/apache2/error.log' });
      Object.assign(res, r, { headers: Object.assign(res.headers, r.headers || {}) });
      return this.httpLog(req, res, vh.log);
    }
    if (ng && ng.listens.indexOf(port) >= 0) {
      const cands = ng.servers.filter((s) => s.listens.some((l) => l.port === port));
      const sv = cands.find((s) => s.names.some((n) => n === hostL || (n.startsWith('*.') && hostL.endsWith(n.slice(1))))) || cands.find((s) => s.listens.some((l) => l.port === port && l.def)) || cands[0];
      const li = sv.listens.find((l) => l.port === port);
      if (tls && !li.ssl) return { err: 'curl: (35) OpenSSL/3.0.15: error:0A00010B:SSL routines::wrong version number', why: 'le bloc server ne déclare pas « listen ' + port + ' ssl »' };
      const res = { server: 'nginx/1.22.1', headers: {}, cert: li.ssl ? this.certInfo(sv.cert) : null };
      if (li.ssl && !tls) { res.status = 400; res.body = '<html>\n<head><title>400 The plain HTTP request was sent to HTTPS port</title></head>\n<body>\n<center><h1>400 Bad Request</h1></center>\n<center>The plain HTTP request was sent to HTTPS port</center>\n<hr><center>nginx/1.22.1</center>\n</body>\n</html>\n'; return this.httpLog(req, res, '/var/log/nginx/access.log'); }
      const retOf = (r) => { res.status = r.code; if (r.code >= 300 && r.code < 400) res.headers.Location = r.url.replace(/\$host/g, req.host).replace(/\$server_name/g, sv.names[0] || req.host).replace(/\$request_uri/g, req.path); res.body = ERRPAGE(r.code, '', 'nginx', port); return this.httpLog(req, res, '/var/log/nginx/access.log'); };
      if (sv.ret) return retOf(sv.ret);
      const loc = sv.locs.filter((l) => req.path.startsWith(l.path)).sort((x, y) => y.path.length - x.path.length)[0];
      if (loc && loc.ret) return retOf(loc.ret);
      if (loc && loc.deny) { res.status = 403; res.body = ERRPAGE(403, '', 'nginx', port); return this.httpLog(req, res, '/var/log/nginx/access.log'); }
      const r = this.serveFile((loc && loc.root) || sv.root, req.path, sv.index, 'nginx', port, { host: req.host });
      if (r.log) this.log('nginx', '*1 ' + r.log + ', client: ' + req.src + ', server: ' + (sv.names[0] || '_') + ', request: "GET ' + req.path + ' HTTP/1.1"', { pid: false, unit: 'nginx', prio: 3, file: '/var/log/nginx/error.log' });
      Object.assign(res, r, { headers: Object.assign(res.headers, r.headers || {}) });
      return this.httpLog(req, res, '/var/log/nginx/access.log');
    }
    return { err: 'curl: (7) Failed to connect to ' + req.host + ' port ' + port + ' after 0 ms: Couldn\'t connect to server', why: 'aucun serveur web n’écoute sur le port ' + port + (ap || ng ? ' (ports ouverts : ' + [].concat(ap ? ap.listens : [], ng ? ng.listens : []).join(', ') + ')' : ' (apache2/nginx arrêté ?)'), refused: true };
  };
  P.httpLog = function (req, res, file) {
    const f = file && file.startsWith('/') ? file : '/var/log/apache2/' + (file || 'access.log');
    const n = this.node(f); const line = req.src + ' - - [' + TC.strftime('%d/%b/%Y:%T +0100', this.now()).replace(/\/(déc\.|déc)\//, '/Dec/') + '] "' + (req.method || 'GET') + ' ' + req.path + ' HTTP/1.1" ' + res.status + ' ' + (res.body || '').length + ' "-" "' + (req.ua || 'curl/7.88.1') + '"\n';
    if (n) { n.c += line; n.mt = this.now(); }
    return res;
  };
  function parseUrl(u) {
    const m = String(u).match(/^(?:(https?):\/\/)?([^/:?#]+)(?::(\d+))?([^#]*)/i); if (!m) return null;
    const scheme = (m[1] || 'http').toLowerCase();
    return { scheme, host: m[2], port: m[3] ? +m[3] : scheme === 'https' ? 443 : 80, path: m[4] || '/' };
  }
  // récupération côté client (depuis le serveur lui-même ou depuis « poste ») : { status, headers, body, cert } | { err }
  P.webFetch = function (req, skipVerify) {
    const ip = req.ip || req.host;
    if (!this.isMe(ip) && ip !== this.myIp()) {
      if (ip === '93.184.216.34') return { status: 200, server: 'ECS (nyb/1D20)', headers: {}, body: '<!doctype html>\n<html>\n<head><title>Example Domain</title></head>\n<body><h1>Example Domain</h1></body>\n</html>\n', cert: { subj: { CN: 'www.example.org' }, san: 'DNS:www.exemple.com', self: false } };
      return { err: 'curl: (7) Failed to connect to ' + req.host + ' port ' + req.port + ' after 3 ms: Couldn\'t connect to server' };
    }
    const src = req.src || '127.0.0.1';
    const fw = this.allowIn({ proto: 'tcp', src, dport: req.port, iif: this.isMe(src) ? 'lo' : 'eth0' });
    if (!fw.accept) return fw.verdict === 'reject' ? { err: 'curl: (7) Failed to connect to ' + req.host + ' port ' + req.port + ' after 1 ms: Couldn\'t connect to server', why: 'refusé par le pare-feu (' + fw.why + ')' } : { err: 'curl: (28) Failed to connect to ' + req.host + ' port ' + req.port + ' after 3001 ms: Timeout was reached', why: 'paquets ignorés par le pare-feu (' + fw.why + ')' };
    const r = this.httpServe(req);
    if (r.err) return r;
    if (req.scheme === 'https' && !skipVerify) { const v = certVerify(r.cert, req.host, req.insecure || (req.cacert && r.cert && this.certInfo(req.cacert) && this.certInfo(req.cacert).id === r.cert.id)); if (v && !req.insecure) return { err: v, cert: r.cert }; }
    return r;
  };
  P.curlRun = function (a, from) {
    const o = { insecure: false, head: false, inc: false, follow: false, silent: false, verbose: false, out: null, hdrHost: null, ua: 'curl/7.88.1', cacert: null, method: 'GET' }; let url = null;
    for (let i = 0; i < a.length; i++) {
      const x = a[i];
      if (x === '-k' || x === '--insecure') o.insecure = true; else if (x === '-I' || x === '--head') o.head = true; else if (x === '-i' || x === '--include') o.inc = true;
      else if (x === '-L' || x === '--location') o.follow = true; else if (x === '-s' || x === '--silent' || x === '-sS' || x === '-S') o.silent = true; else if (x === '-v' || x === '--verbose') o.verbose = true;
      else if (x === '-o' || x === '--output') o.out = a[++i]; else if (x === '-O') o.out = '__O';
      else if (x === '-H' || x === '--header') { const h = a[++i] || ''; const m = h.match(/^host:\s*(.+)$/i); if (m) o.hdrHost = m[1].trim(); }
      else if (x === '-A' || x === '--user-agent') o.ua = a[++i]; else if (x === '--cacert') o.cacert = a[++i]; else if (x === '-X') o.method = a[++i];
      else if (/^-(sk|ks|kI|Ik|kL|Lk|skL|kLs|sL|Ls|ksI|kIs)$/.test(x)) { if (x.includes('k')) o.insecure = true; if (x.includes('s')) o.silent = true; if (x.includes('I')) o.head = true; if (x.includes('L')) o.follow = true; }
      else if (x === '--resolve' || x === '-m' || x === '--max-time' || x === '--connect-timeout' || x === '-w') i++;
      else if (x[0] !== '-') url = x;
    }
    if (!url) return { err: 'curl: try \'curl --help\' or \'curl --manual\' for more information', code: 2 };
    let hops = 0; let u = parseUrl(url); const trace = [];
    for (;;) {
      if (!u) return { err: 'curl: (3) URL using bad/illegal format or missing URL', code: 3 };
      const rh = from ? this.posteResolve(from, u.host) : this.resolveHost(u.host);
      if (!rh.ip) return { err: 'curl: (6) Could not resolve host: ' + u.host + (rh.err && from ? '\n↳ Labo : ' + rh.err : ''), code: 6 };
      const req = { scheme: u.scheme, host: o.hdrHost || u.host, port: u.port, path: u.path || '/', method: o.head ? 'HEAD' : o.method, ip: rh.ip, src: from ? from.ip : (this.isMe(rh.ip) ? '127.0.0.1' : this.myIp()), insecure: o.insecure, cacert: o.cacert, ua: o.ua };
      if (o.verbose) trace.push('*   Trying ' + rh.ip + ':' + u.port + '...', '* Connected to ' + u.host + ' (' + rh.ip + ') port ' + u.port);
      const r = this.webFetch(req);
      if (r.err) return { out: o.verbose ? trace.join('\n') : '', err: r.err + (r.why ? '\n↳ Labo : ' + r.why : ''), code: +(r.err.match(/\((\d+)\)/) || [0, 7])[1] };
      const hdr = ['HTTP/1.1 ' + r.status + ' ' + (STATUS[r.status] || ''), 'Date: ' + TC.strftime('%a, %d %b %Y %T GMT', this.now() - 3600).replace(/^\w+\./, (d) => ({ 'lun.': 'Mon', 'mar.': 'Tue', 'mer.': 'Wed', 'jeu.': 'Thu', 'ven.': 'Fri', 'sam.': 'Sat', 'dim.': 'Sun' })[d] || d), 'Server: ' + r.server];
      for (const k in (r.headers || {})) hdr.push(k + ': ' + r.headers[k]);
      hdr.push('Content-Length: ' + (r.body || '').length, 'Content-Type: ' + (r.ctype || 'text/html; charset=iso-8859-1'));
      if (o.verbose) trace.push(...(u.scheme === 'https' ? ['* SSL connection using TLSv1.3 / TLS_AES_256_GCM_SHA384', '* Server certificate:', '*  subject: CN=' + ((r.cert && r.cert.subj.CN) || '?'), '*  issuer: CN=' + ((r.cert && (r.cert.issuer || r.cert.subj).CN) || '?'), r.cert && r.cert.self ? '*  SSL certificate verify result: self-signed certificate (18), continuing anyway.' : '*  SSL certificate verify ok.'] : []), '> ' + req.method + ' ' + req.path + ' HTTP/1.1', '> Host: ' + req.host, '> User-Agent: ' + o.ua, '>', ...hdr.map((h) => '< ' + h), '<');
      if (o.follow && r.status >= 300 && r.status < 400 && r.headers && r.headers.Location && hops++ < 5) { u = parseUrl(r.headers.Location); o.hdrHost = null; continue; }
      let body = o.head ? hdr.join('\n') + '\n' : (o.inc ? hdr.join('\n') + '\n\n' : '') + (req.method === 'HEAD' ? '' : r.body || '');
      if (o.out) { const f = o.out === '__O' ? (u.path.split('/').pop() || 'index.html') : o.out; const e = this.writeFile(f, r.body || '', false); if (e) return { err: 'curl: (23) Failure writing output to destination', code: 23 }; body = o.silent ? '' : '  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current\n100  ' + (r.body || '').length + '  100  ' + (r.body || '').length + '    0     0   ' + (r.body || '').length * 10 + '      0 --:--:-- --:--:-- --:--:--  ' + (r.body || '').length * 10; }
      return { out: (o.verbose ? trace.join('\n') + '\n' : '') + body, raw: true, status: r.status, res: r };
    }
  };
  P.c_curl = function (a) { const r = this.curlRun(a, null); if (r.raw && r.out && !/\n$/.test(r.out)) r.out += '\n'; return r; };
  P.c_wget = function (a) {
    const qO = a.indexOf('-qO-') >= 0 || (a.indexOf('-q') >= 0 && a.indexOf('-O') >= 0 && a[a.indexOf('-O') + 1] === '-') || a.indexOf('-O-') >= 0;
    const url = a.filter((x) => x[0] !== '-' && x !== '-')[0];
    const r = this.curlRun([].concat(a.indexOf('--no-check-certificate') >= 0 ? ['-k'] : [], [url]), null);
    if (r.err) return { err: '--' + TC.fmt.iso(this.now()) + '--  ' + url + '\n' + r.err.replace(/^curl: \(\d+\) /, 'ERREUR : ').replace('SSL certificate problem: self-signed certificate', 'le certificat de « ' + (parseUrl(url) || {}).host + ' » n\'est pas de confiance (auto-signé).\nPour vous connecter à ' + (parseUrl(url) || {}).host + ' de manière non sécurisée, utilisez « --no-check-certificate ».'), code: 4 };
    if (qO) return r;
    const f = (parseUrl(url).path.split('/').pop()) || 'index.html'; this.writeFile(f, r.res.body || '', false);
    return { err: '--' + TC.fmt.iso(this.now()) + '--  ' + url + '\nRésolution de ' + parseUrl(url).host + '... ok\nRequête HTTP transmise, en attente de la réponse… ' + r.res.status + ' ' + (STATUS[r.res.status] || '') + '\nSauvegarde en : « ' + f + ' »\n\n« ' + f + ' » sauvegardé [' + (r.res.body || '').length + ']', code: 0 };
  };
  P.posteCurl = function (o, args) {
    const r = this.curlRun(args, o);
    const head = '[' + o.name + ' ' + o.ip + '] ';
    if (r.err) return { out: head + 'curl ' + args.join(' ') + '\n' + r.err, code: r.code || 1 };
    return { out: head + 'curl ' + args.join(' ') + '\n' + r.out, code: 0 };
  };

  TC.HELP.push('Web      : apache2ctl configtest | -S · a2ensite / a2dissite / a2enmod ssl · /etc/apache2/sites-available/ · nginx -t · /etc/nginx/sites-available/',
    'HTTPS    : openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout CLÉ -out CERT -subj "/CN=nom" · openssl x509 -in CERT -noout -subject -dates',
    'Client   : curl [-k] [-I] [-L] [-v] [-H "Host: nom"] URL · wget -qO- URL');
  TC.INIT.push((t, sys) => {
    if (sys.pkgs.apache2) PKGS.apache2.files(t);
    // certificat « snakeoil » du paquet ssl-cert
    if (!t.node('/etc/ssl/certs/ssl-cert-snakeoil.pem')) {
      t.mkdirs('/etc/ssl/certs'); t.mkdirs('/etc/ssl/private', 0o710, 'root', 'ssl-cert');
      const id = 424242; t.put('/etc/ssl/private/ssl-cert-snakeoil.key', pem('PRIVATE KEY', { id, bits: 2048 }), 0o640, 'root', 'ssl-cert');
      t.put('/etc/ssl/certs/ssl-cert-snakeoil.pem', pem('CERTIFICATE', { id, subj: { CN: 'srv-ciel' }, issuer: { CN: 'srv-ciel' }, self: true, days: 3650, nb: t.now() - 86400 * 30, na: t.now() + 86400 * 3600, bits: 2048 }));
    }
    if (t.svc.apache2 && t.svc.apache2.port == null) t.svc.apache2.port = 80;
  });
  return TC;
});
