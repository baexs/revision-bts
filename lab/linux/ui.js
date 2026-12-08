/* =====================================================================
   Serveur Linux simulé — interface : terminal (mots de passe masqués,
   Ctrl+C, complétion), éditeur nano simplifié avec coloration selon le
   type de fichier, pages des labs d'administration Linux.
   ===================================================================== */
(function (root) {
  'use strict';
  const TC = root.TermCore; const L = root.LAB; if (!TC || !L) return;
  const API = L.API, esc = API.esc, ico = API.ico;

  /* ------------------------------------------------------------------
     Coloration syntaxique (fichiers de configuration courants)
     ------------------------------------------------------------------ */
  const KW = {
    sh: 'if then elif else fi for in do done while until case esac function return exit local export echo printf read test true false break continue source set unset shift cd',
    dhcp: 'option subnet netmask range host hardware ethernet fixed-address default-lease-time max-lease-time authoritative ddns-update-style routers domain-name domain-name-servers broadcast-address subnet-mask pool shared-network group deny allow',
    bind: 'zone type master primary slave secondary file options directory forwarders recursion allow-query allow-recursion allow-transfer listen-on listen-on-v6 include dnssec-validation hint',
    zone: 'IN SOA NS A AAAA CNAME MX PTR TXT SRV $TTL $ORIGIN',
    apache: 'ServerName ServerAlias ServerAdmin DocumentRoot DirectoryIndex Options AllowOverride Require Redirect RedirectMatch Alias ErrorLog CustomLog LogLevel Listen Include IncludeOptional SSLEngine SSLCertificateFile SSLCertificateKeyFile SSLProtocol Header RewriteEngine RewriteRule RewriteCond User Group LoadModule',
    nginx: 'server listen server_name root index location try_files return ssl_certificate ssl_certificate_key include user worker_processes events http access_log error_log proxy_pass deny allow default_server ssl',
    sshd: 'Port ListenAddress PermitRootLogin PasswordAuthentication PubkeyAuthentication PermitEmptyPasswords AllowUsers AllowGroups DenyUsers MaxAuthTries StrictModes AuthorizedKeysFile Include Match UsePAM X11Forwarding KbdInteractiveAuthentication Subsystem AcceptEnv PrintMotd Banner LoginGraceTime',
    sudoers: 'ALL NOPASSWD PASSWD Defaults Cmnd_Alias User_Alias Runas_Alias Host_Alias',
    nft: 'table chain type filter hook input output forward priority policy accept drop reject ct state established related new invalid iif oif iifname oifname ip saddr daddr tcp udp dport sport icmp counter log flush ruleset inet',
    cron: '',
    conf: 'listener allow_anonymous password_file persistence include_dir log_dest INTERFACESv4 INTERFACESv6 nameserver search domain',
  };
  const SETS = {}; for (const k in KW) SETS[k] = new Set(KW[k].split(' ').filter(Boolean).map((x) => k === 'apache' || k === 'sshd' ? x.toLowerCase() : x));
  TC.modeOf = function (path) {
    const p = String(path || ''); const b = p.split('/').pop();
    if (/\.sh$|\/\.bashrc$|\/\.profile$|\/etc\/profile$|\/usr\/local\/s?bin\//.test(p)) return 'sh';
    if (/crontab|\/etc\/cron\.d\//.test(p)) return 'cron';
    if (/dhcpd\.conf$/.test(p)) return 'dhcp';
    if (/\/etc\/bind\/named\.conf/.test(p)) return 'bind';
    if (/\/etc\/bind\/db\.|\.zone$/.test(p)) return 'zone';
    if (/\/etc\/apache2\//.test(p)) return 'apache';
    if (/\/etc\/nginx\//.test(p)) return 'nginx';
    if (/sshd_config/.test(p)) return 'sshd';
    if (/sudoers/.test(p)) return 'sudoers';
    if (/nftables\.conf$|\.nft$/.test(p)) return 'nft';
    if (/^#!.*(bash|sh)/.test(b)) return 'sh';
    return 'conf';
  };
  TC.highlight = function (text, mode) {
    const set = SETS[mode] || SETS.conf; const ci = mode === 'apache' || mode === 'sshd';
    const lineDirective = mode === 'apache' || mode === 'sshd' || mode === 'conf';
    return String(text).split('\n').map((line) => {
      // commentaire (hors guillemets)
      let q = null, cut = -1;
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (q) { if (c === q) q = null; continue; }
        if (c === '"' || (c === "'" && mode === 'sh')) { q = c; continue; }
        if (c === '#' && (i === 0 || /\s/.test(line[i - 1]) || mode !== 'sh')) { if (mode === 'sh' && line[i + 1] === '!' && i === 0) { cut = -2; break; } cut = i; break; }
        if (mode === 'zone' && c === ';') { cut = i; break; }
        if (mode === 'bind' && c === '/' && line[i + 1] === '/') { cut = i; break; }
      }
      if (cut === -2) return '<span class="nx-c">' + esc(line) + '</span>';
      const code = cut >= 0 ? line.slice(0, cut) : line; const com = cut >= 0 ? line.slice(cut) : '';
      let first = true;
      const out = code.replace(/("(?:[^"\\]|\\.)*"?|'[^']*'?)|(<\/?[A-Za-z][^>]*>)|(\$\{[^}]*\}|\$\(|\$\w+|\$[?#@*0-9])|(\b\d{1,3}(?:\.\d{1,3}){3}(?:\/\d{1,2})?\b|\b(?:[0-9a-f]{2}:){5}[0-9a-f]{2}\b)|(\b\d+[smhdw]?\b)|([A-Za-z_@%][\w.-]*)|([{}();=|&<>\\]+)|(\s+)|([^\s])/gi, (m, str, tag, v, ip, num, word, punct, sp) => {
        if (sp) return m;
        const isFirst = first; first = false;
        if (str) return '<span class="nx-s">' + esc(m) + '</span>';
        if (tag) return '<span class="nx-t">' + esc(m) + '</span>';
        if (v) return '<span class="nx-v">' + esc(m) + '</span>';
        if (ip) return '<span class="nx-n">' + esc(m) + '</span>';
        if (num) return '<span class="nx-n">' + esc(m) + '</span>';
        if (word) {
          const w = ci ? m.toLowerCase() : m;
          if (set.has(w) || (mode === 'zone' && set.has(m.toUpperCase()) && /^[A-Za-z$]+$/.test(m) && m === m.toUpperCase())) return '<span class="nx-k">' + esc(m) + '</span>';
          if (lineDirective && isFirst) return '<span class="nx-d">' + esc(m) + '</span>';
          if (mode === 'cron' && isFirst) return esc(m);
          return esc(m);
        }
        if (punct) return '<span class="nx-p">' + esc(m) + '</span>';
        return esc(m);
      });
      return out + (com ? '<span class="nx-c">' + esc(com) + '</span>' : '');
    }).join('\n');
  };

  /* ------------------------------------------------------------------
     Éditeur nano simplifié
     ------------------------------------------------------------------ */
  // host : élément où dessiner ; ed : description venant de takeEdit() ; done(saved) à la fermeture
  TC.openNano = function (host, ed, t, done) {
    const mode = TC.modeOf(ed.display || ed.path);
    host.innerHTML = '<div class="nano" role="dialog" aria-label="Éditeur nano">' +
      '<div class="nano-top"><span>GNU nano 7.2</span><b class="nano-file"></b><span class="nano-mod"></span></div>' +
      '<div class="nano-body"><div class="nano-gutter" aria-hidden="true"></div><div class="nano-area"><pre class="nano-hl" aria-hidden="true"></pre><textarea class="nano-ta" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Contenu du fichier ' + esc(ed.path) + '"></textarea></div></div>' +
      '<div class="nano-msg" role="status" aria-live="polite"></div>' +
      '<div class="nano-keys">' + [['save', '^O', 'Écrire'], ['exit', '^X', 'Quitter'], ['find', '^W', 'Chercher'], ['cut', '^K', 'Couper'], ['paste', '^U', 'Coller'], ['help', '^G', 'Aide']].map(([a, k, l]) => '<button type="button" data-a="' + a + '"><kbd>' + k + '</kbd> ' + l + '</button>').join('') + '</div></div>';
    const $ = (s) => host.querySelector(s);
    const ta = $('.nano-ta'), hl = $('.nano-hl'), gut = $('.nano-gutter'), msg = $('.nano-msg');
    $('.nano-file').textContent = ed.display || ed.path;
    let saved = ed.text; let clip = ''; let closing = false;
    ta.value = ed.text;
    const paint = () => {
      hl.innerHTML = TC.highlight(ta.value, mode) + '\n';
      const n = ta.value.split('\n').length; let g = ''; for (let i = 1; i <= n; i++) g += i + '\n'; gut.textContent = g;
      $('.nano-mod').textContent = ta.value !== saved ? 'Modifié' : '';
      sync();
    };
    const sync = () => { hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft; gut.scrollTop = ta.scrollTop; };
    const say = (s, kind) => { msg.textContent = s || ''; msg.className = 'nano-msg' + (kind ? ' ' + kind : ''); };
    const pos = () => { const before = ta.value.slice(0, ta.selectionStart); const l = before.split('\n'); return { line: l.length, col: l[l.length - 1].length + 1 }; };
    if (ed.ro && ed.user !== 'root') say('[ Avertissement : pas de droit d’écriture sur ce fichier — ouvre-le avec sudo nano ]', 'warn');
    else if (ed.isNew) say('[ Nouveau fichier ]');
    else say('[ ' + ed.text.split('\n').length + ' lignes lues ]');
    const save = () => {
      const r = t.saveEdit(ed, ta.value);
      if (r.ok) { saved = ta.value; say(r.msg, 'ok'); paint(); if (r.close) finish(true); return true; }
      say(r.msg, 'err'); return false;
    };
    const finish = (did) => { closing = true; done(did); };
    const exit = () => {
      if (ta.value === saved) return finish(false);
      msg.className = 'nano-msg ask';
      msg.innerHTML = 'Écrire le tampon modifié ? <button type="button" data-q="o">O Oui</button> <button type="button" data-q="n">N Non</button> <button type="button" data-q="c">^C Annuler</button>';
      const btns = msg.querySelectorAll('button');
      const onKey = (e) => { const k = e.key.toLowerCase(); if (k === 'o' || k === 'y') pick('o'); else if (k === 'n') pick('n'); else if (k === 'escape' || (e.ctrlKey && k === 'c')) pick('c'); else return; e.preventDefault(); };
      const pick = (q) => { ta.removeEventListener('keydown', onKey, true); if (q === 'o') { if (save()) finish(true); } else if (q === 'n') finish(false); else { say(''); ta.focus(); } };
      btns.forEach((b) => { b.onclick = () => pick(b.dataset.q); });
      ta.addEventListener('keydown', onKey, true);
      btns[0].focus();
    };
    const cut = () => { const v = ta.value; const s = ta.selectionStart; const a = v.lastIndexOf('\n', s - 1) + 1; let b = v.indexOf('\n', s); b = b < 0 ? v.length : b + 1; clip = v.slice(a, b); ta.value = v.slice(0, a) + v.slice(b); ta.selectionStart = ta.selectionEnd = a; paint(); say('[ Ligne coupée ]'); };
    const paste = () => { if (!clip) return; const v = ta.value; const s = ta.selectionStart; const a = v.lastIndexOf('\n', s - 1) + 1; ta.value = v.slice(0, a) + clip + v.slice(a); ta.selectionStart = ta.selectionEnd = a + clip.length; paint(); };
    const find = () => {
      msg.className = 'nano-msg ask'; msg.innerHTML = 'Rechercher : <input type="text" class="nano-q" aria-label="Texte à chercher">';
      const q = msg.querySelector('input'); q.focus();
      q.onkeydown = (e) => {
        if (e.key === 'Enter') { e.preventDefault(); const s = q.value; if (!s) return say(''); const from = ta.selectionEnd; let i = ta.value.indexOf(s, from); if (i < 0) i = ta.value.indexOf(s); if (i < 0) { say('[ « ' + s + ' » introuvable ]', 'warn'); ta.focus(); return; } ta.focus(); ta.setSelectionRange(i, i + s.length); const line = ta.value.slice(0, i).split('\n').length; ta.scrollTop = Math.max(0, (line - 4) * 21); sync(); say(''); }
        else if (e.key === 'Escape') { say(''); ta.focus(); }
      };
    };
    const help = () => say('^O enregistrer (aussi Ctrl+S) · ^X quitter · ^W ou Ctrl+F chercher · ^K couper la ligne · ^U coller · Tab insère une tabulation. Ligne ' + pos().line + ', colonne ' + pos().col + '.');
    ta.addEventListener('input', paint);
    ta.addEventListener('scroll', sync);
    ta.addEventListener('keydown', (e) => {
      if (closing) return;
      const k = e.key.toLowerCase();
      if (e.key === 'Tab' && !e.ctrlKey && !e.altKey) { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('\t', s, ta.selectionEnd, 'end'); paint(); return; }
      if (!e.ctrlKey || e.altKey) return;
      if (k === 'o' || k === 's') { e.preventDefault(); save(); }
      else if (k === 'x') { e.preventDefault(); exit(); }
      else if (k === 'k') { e.preventDefault(); cut(); }
      else if (k === 'u') { e.preventDefault(); paste(); }
      else if (k === 'w' || k === 'f') { e.preventDefault(); find(); }
      else if (k === 'g') { e.preventDefault(); help(); }
    });
    host.querySelector('.nano-keys').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; ({ save, exit, find, cut, paste, help })[b.dataset.a](); if (b.dataset.a !== 'find' && b.dataset.a !== 'exit') ta.focus(); };
    paint();
    setTimeout(() => ta.focus({ preventScroll: true }), 30);
    return { close: () => finish(false) };
  };

  /* ------------------------------------------------------------------
     Terminal Linux (console + éditeur dans le même panneau)
     ------------------------------------------------------------------ */
  TC.mount = function (host, getT, opts) {
    opts = opts || {};
    host.innerHTML = '<div class="lx-term"></div><div class="lx-nano" hidden></div>';
    const tbox = host.querySelector('.lx-term'), nbox = host.querySelector('.lx-nano');
    let term = null;
    const after = () => {
      const t = getT();
      if (opts.onExec) opts.onExec();
      const ed = t.takeEdit();
      if (ed) {
        tbox.hidden = true; nbox.hidden = false;
        TC.openNano(nbox, ed, t, () => { nbox.hidden = true; nbox.innerHTML = ''; tbox.hidden = false; if (opts.onExec) opts.onExec(); term.refresh(); term.focus(); });
      }
    };
    const completeT = (line) => {
      const t = getT(); const parts = line.split(' '); const last = parts[parts.length - 1];
      if (parts.length === 1 || (parts.length === 2 && parts[0] === 'sudo')) {
        const names = new Set(Object.getOwnPropertyNames(TC.TermSim.prototype).filter((k) => k.startsWith('c_')).map((k) => k.slice(2).replace(/_/g, '-')).concat(Object.keys(TC.BUILTIN)).filter((k) => !(TC.HIDE_CMD && TC.HIDE_CMD(t, k))));
        const c = [...names].filter((k) => k.startsWith(last)).sort();
        if (c.length === 1) { parts[parts.length - 1] = c[0] + ' '; return parts.join(' '); }
        if (c.length > 1 && c.length < 40) term.print(c.join('  '), 'dim');
        return line;
      }
      const dir = last.includes('/') ? last.slice(0, last.lastIndexOf('/') + 1) : ''; const base = last.slice(dir.length);
      const n = t.node(dir || '.'); if (!n || n.t !== 'd') return line;
      const hits = Object.keys(n.ch).filter((k) => k.startsWith(base) && (base[0] === '.' || k[0] !== '.')).sort();
      if (hits.length === 1) { parts[parts.length - 1] = dir + hits[0] + (t.node((dir || './') + hits[0]) && t.node((dir || './') + hits[0]).t === 'd' ? '/' : ' '); return parts.join(' '); }
      if (hits.length > 1) { let p = hits[0]; for (const h of hits) while (!h.startsWith(p)) p = p.slice(0, -1); if (p.length > base.length) { parts[parts.length - 1] = dir + p; return parts.join(' '); } term.print(hits.join('  '), 'dim'); }
      return line;
    };
    term = L.term(tbox, {
      prompt: () => getT().prompt(),
      exec: (l) => { const r = getT().exec(l); setTimeout(after, 0); return r; },
      password: () => getT().hiddenInput(),
      complete: completeT,
      interrupt: () => { getT().cancelInput(); },
    }, { welcome: opts.welcome, history: opts.history || [], onHistory: opts.onHistory });
    // fichier ouvert dans nano avant un rechargement de la page
    setTimeout(after, 0);
    return term;
  };

  /* ------------------------------------------------------------------
     Labs d'administration Linux
     ------------------------------------------------------------------ */
  const XP = { 1: 20, 2: 35, 3: 50 };
  let S = null;
  L.mods.linux = {
    render(args) {
      const LX = root.LinuxLabs; if (!LX) throw new Error('labs Linux absents');
      const id = args[1]; const lab = id && LX.LABS.find((l) => l.id === id);
      if (!lab) return hub(LX);
      open(LX, lab);
    },
    leave() { if (S) save(); S = null; },
  };
  function hub(LX) {
    const done = LX.LABS.filter((l) => L.done('linux:' + l.id)).length;
    let h = L.head('Administration Linux', [['Linux', '#labo/linux']], '<a class="lb-btn" href="#labo/terminal">' + ico('keyboard', 'sm') + 'Terminal libre</a>');
    h += '<p class="lead" style="margin-top:0">' + LX.LABS.length + ' labs sur un serveur Debian simulé : comptes et droits, services et journaux, scripts et cron, DHCP, DNS, Apache/Nginx, HTTPS, SSH, pare-feu. Chaque lab part d’une machine préparée ; la vérification lit l’état réel du système (et teste depuis un PC du réseau). <b>' + done + ' / ' + LX.LABS.length + '</b> réussis.</p>';
    for (const cat of LX.CATS) {
      const L2 = LX.LABS.filter((l) => l.cat === cat); if (!L2.length) continue;
      h += '<h3 style="margin:18px 0 6px">' + esc(cat) + '</h3><div class="tw"><table class="tbl" style="width:100%"><tbody>' +
        L2.map((l) => '<tr><td><a href="#labo/linux/' + l.id + '"><b>' + esc(l.title) + '</b></a><br><small class="muted">' + esc(l.goal) + '</small></td><td style="width:1%;white-space:nowrap">' + API.lvlChip(l.lvl) + '</td><td style="width:1%;white-space:nowrap">' + (L.done('linux:' + l.id) ? '<span class="chip ok">' + ico('check', 'sm') + 'réussi</span>' : '') + '</td></tr>').join('') + '</tbody></table></div>';
    }
    h += '<p class="lb-note">Dans le terminal : <span class="lb-k">help</span> liste les commandes, <span class="lb-k">nano FICHIER</span> ouvre l’éditeur, <span class="lb-k">poste …</span> simule un PC du réseau, <span class="lb-k">avance 1j</span> fait passer le temps (cron). Un serveur Linux peut aussi être ajouté dans le simulateur réseau (onglet Services d’un serveur).</p>';
    API.setView(h, 'Administration Linux');
  }
  function save() { if (S) L.store.set(S.key, { snap: S.t.snapshot(), hist: S.hist.slice(-200) }); }
  function open(LX, lab) {
    const key = 'linux:' + lab.id;
    const st = L.store.get(key);
    let t;
    if (st && st.snap) { t = new TC.TermSim(); t.restore(st.snap); } else t = LX.build(lab);
    S = { key, lab, LX, t, hist: (st && st.hist) || [], hint: 0, showSol: false, last: null, tries: 0 };
    let h = L.head(lab.title, [['Linux', '#labo/linux']], API.lvlChip(lab.lvl) + '<button type="button" class="lb-btn" id="lxreset">' + ico('reset', 'sm') + 'Machine neuve</button>');
    h += '<div class="lb-code with-ex lx-lab" style="grid-template-rows:minmax(0,1fr)"><section class="lb-panel lb-ex"><header>Consignes<span class="sp"></span><span class="lb-status">' + esc(lab.cat) + '</span></header><div class="body" id="lxex"></div></section>';
    h += '<section class="lb-panel" style="grid-column:span 2"><header>srv-ciel — Debian 12 (simulation)<span class="sp"></span><span class="lb-status">help · nano · poste</span></header><div class="body" id="lxterm" style="padding:0;display:flex;flex-direction:column;min-height:0"></div></section></div>';
    API.setView(h, lab.title);
    S.term = TC.mount(document.getElementById('lxterm'), () => S.t, {
      welcome: 'Serveur Debian SIMULÉ — rien n’agit sur ton ordinateur. Utilisateur « etudiant » (sudo). « help » pour les commandes.\n',
      history: S.hist, onHistory: (hh) => { S.hist = hh; }, onExec: save,
    });
    setTimeout(() => S && S.term && S.term.focus(), 60);
    document.getElementById('lxreset').onclick = () => { if (confirm('Repartir de la machine de départ du lab ? Toutes tes modifications sur ce serveur seront perdues.')) { L.store.set(key, undefined); L.mods.linux.leave(); open(LX, lab); } };
    panel();
  }
  function panel() {
    const box = document.getElementById('lxex'); if (!box || !S) return;
    const lab = S.lab, r = S.last;
    let h = '<div class="rt">' + API.md(lab.brief) + '</div><h4 style="margin:12px 0 4px">Critères</h4>';
    h += lab.checks.map((c, i) => '<div class="lb-check' + (r ? (r.res[i].ok ? ' ok' : ' ko') : '') + '"><span class="st" aria-hidden="true"></span><div>' + esc(c[0]) + (r && !r.res[i].ok && r.res[i].why ? '<div class="why">' + esc(r.res[i].why) + '</div>' : '') + '<span class="sr-only">' + (r ? (r.res[i].ok ? ' : réussi' : ' : à faire') : '') + '</span></div></div>').join('');
    h += '<p style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="lb-btn pri" id="lxchk">' + ico('check', 'sm') + 'Vérifier</button><button type="button" class="lb-btn" id="lxhint"' + (S.hint >= lab.hints.length ? ' disabled' : '') + '>' + ico('bulb', 'sm') + 'Indice</button><button type="button" class="lb-btn" id="lxsol"' + (S.tries ? '' : ' disabled title="Vérifie au moins une fois"') + '>' + ico('eye', 'sm') + (S.showSol ? 'Masquer la solution' : 'Solution') + '</button></p>';
    if (S.hint) h += '<div class="call tip"><p>' + lab.hints.slice(0, S.hint).map((x) => '💡 ' + esc(x)).join('<br>') + '</p></div>';
    if (r && r.ok) h += '<div class="call tip"><p><b>Réussi !</b> ' + esc(lab.explain || '') + '</p></div>';
    else if (S.showSol) h += '<div class="rt">' + API.md(S.LX.solText(lab)) + '</div><p class="lb-note">' + esc(lab.explain || '') + '</p>';
    box.innerHTML = h;
    document.getElementById('lxchk').onclick = () => {
      S.last = S.LX.check(lab, S.t); S.tries++;
      L.result('linux:' + lab.id, 'Linux : ' + lab.title, S.last.ok, XP[lab.lvl] || 30, '#labo/linux/' + lab.id);
      panel();
    };
    document.getElementById('lxhint').onclick = () => { S.hint = Math.min(lab.hints.length, S.hint + 1); panel(); };
    document.getElementById('lxsol').onclick = () => { S.showSol = !S.showSol; panel(); };
  }
})(typeof window !== 'undefined' ? window : globalThis);
