/* =====================================================================
   Éditeur UML simple (cas d'utilisation, séquence) : texte → dessin SVG,
   et vérification des relations (include, extend, héritage, ordre des messages).
   Le cœur (UmlCore) est testable sous Node.
   ===================================================================== */
(function (root) {
  'use strict';
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’'`]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  const strip = (s) => String(s || '').trim().replace(/^["(]|[")]$/g, '').replace(/^\(|\)$/g, '').trim();

  /* ---------------- analyse du texte ---------------- */
  function parse(text) {
    const m = { type: null, actors: [], ucs: [], assoc: [], include: [], extend: [], inherit: [], parts: [], msgs: [], frags: [], errors: [], alias: {} };
    const actor = (n) => { n = m.alias[n] || n; if (!m.actors.includes(n)) m.actors.push(n); return n; };
    const uc = (n) => { if (!m.ucs.includes(n)) m.ucs.push(n); return n; };
    const part = (n) => { n = m.alias[n] || n; if (!m.parts.includes(n)) m.parts.push(n); return n; };
    const node = (raw) => { const s = raw.trim(); if (/^\(.*\)$/.test(s)) return { k: 'uc', n: uc(strip(s)) }; return { k: 'actor', n: actor(strip(s)) }; };
    const stack = [];
    String(text).split('\n').forEach((line, i) => {
      const l = /^\s*'/.test(line) ? '' : line.trim(); if (!l || /^@(start|end)uml/.test(l) || /^[{}]$/.test(l) || /^(rectangle|package)\b/.test(l)) return;
      let r;
      if ((r = l.match(/^(?:actor|acteur)\s+("?)(.+?)\1(?:\s+as\s+(\w+))?(?:\s*<<.*>>)?$/i))) { const n = r[2]; if (r[3]) m.alias[r[3]] = n; if (m.type === 'seq' || m.parts.length) part(n); else actor(n); return; }
      if ((r = l.match(/^(?:participant|participante?)\s+("?)(.+?)\1(?:\s+as\s+(\w+))?$/i))) { m.type = 'seq'; const n = r[2]; if (r[3]) m.alias[r[3]] = n; part(n); return; }
      if ((r = l.match(/^(?:usecase|cas)\s+\(?("?)(.+?)\1\)?$/i))) { uc(strip(r[2])); return; }
      if ((r = l.match(/^(alt|opt|loop|par|break)\s*(.*)$/i))) { const f = { k: r[1].toLowerCase(), cond: r[2].replace(/^\[|\]$/g, ''), from: m.msgs.length, else: [] }; m.frags.push(f); stack.push(f); return; }
      if ((r = l.match(/^else\s*(.*)$/i))) { if (stack.length) stack[stack.length - 1].else.push({ at: m.msgs.length, cond: r[1].replace(/^\[|\]$/g, '') }); return; }
      if (/^end$/i.test(l)) { const f = stack.pop(); if (f) f.to = m.msgs.length; else m.errors.push('ligne ' + (i + 1) + ' : « end » sans fragment ouvert'); return; }
      // relations de cas d'utilisation
      if ((r = l.match(/^(.+?)\s*\.+>\s*(.+?)\s*:\s*<{0,2}\s*(include|extend)\s*>{0,2}\s*$/i))) { const a = node(r[1]), b = node(r[2]); m.type = m.type || 'uc'; m[r[3].toLowerCase()].push([a.n, b.n]); return; }
      if ((r = l.match(/^(.+?)\s*-+\|>\s*(.+)$/))) { const a = node(r[1]), b = node(r[2]); m.type = m.type || 'uc'; m.inherit.push([a.n, b.n]); return; }
      if ((r = l.match(/^(.+?)\s*<\|-+\s*(.+)$/))) { const a = node(r[1]), b = node(r[2]); m.inherit.push([b.n, a.n]); return; }
      // messages de séquence
      if ((r = l.match(/^("?)([^"<>:-]+?)\1\s*(-->|->>|->)\s*("?)([^":]+?)\4\s*:\s*(.*)$/)) && (m.type === 'seq' || !/\(/.test(l))) {
        m.type = 'seq'; const a = part(r[2].trim()), b = part(r[5].trim());
        m.msgs.push({ from: a, to: b, label: r[6].trim(), ret: r[3] === '-->' }); return;
      }
      if ((r = l.match(/^(.+?)\s*-{1,2}>?\s*(.+)$/)) && (/\(/.test(l))) { const a = node(r[1]), b = node(r[2]); m.type = m.type || 'uc'; m.assoc.push(a.k === 'actor' ? [a.n, b.n] : [b.n, a.n]); return; }
      m.errors.push('ligne ' + (i + 1) + ' : syntaxe non reconnue « ' + l + ' »');
    });
    if (stack.length) m.errors.push('fragment « ' + stack[stack.length - 1].k + ' » non fermé (end manquant)');
    if (!m.type) m.type = m.parts.length ? 'seq' : 'uc';
    return m;
  }

  /* ---------------- vérification ---------------- */
  const same = (a, b) => { const x = norm(a), y = norm(b); return x === y || (x.length > 3 && y.length > 3 && (x.includes(y) || y.includes(x))); };
  const has = (list, a) => list.some((x) => same(x, a));
  const hasPair = (list, a, b) => list.some(([x, y]) => same(x, a) && same(y, b));
  function check(spec, m) {
    const res = [];
    const add = (ok, label, why) => res.push({ ok, label, why: ok ? '' : why });
    if (m.errors.length) add(false, 'Syntaxe', m.errors.slice(0, 3).join(' ; '));
    if (spec.type === 'uc') {
      for (const a of spec.actors) add(has(m.actors, a), 'Acteur « ' + a + ' »', 'Acteur manquant (ou mal nommé)');
      for (const a of spec.notActors || []) add(!has(m.actors, a), '« ' + a + ' » n’est pas un acteur', 'C’est un élément INTERNE au système : il ne doit pas apparaître comme acteur');
      for (const [a, u] of spec.assoc || []) add(hasPair(m.assoc, a, u), a + ' — ' + u, 'Association manquante entre l’acteur et le cas');
      for (const kind of ['include', 'extend']) for (const [a, b] of spec[kind] || []) {
        const ok = hasPair(m[kind], a, b); const rev = hasPair(m[kind], b, a); const other = hasPair(m[kind === 'include' ? 'extend' : 'include'], a, b) || hasPair(m[kind === 'include' ? 'extend' : 'include'], b, a);
        add(ok, '«' + kind + '» de « ' + a + ' » vers « ' + b + ' »', rev ? 'La flèche est à l’envers : «' + kind + '» part de « ' + a + ' » et pointe vers « ' + b + ' »' : other ? 'Mauvaise relation : ici c’est un «' + kind + '» (' + (kind === 'include' ? 'obligatoire' : 'optionnel') + ')' : 'Relation manquante');
      }
      for (const [c, p] of spec.inherit || []) { const ok = hasPair(m.inherit, c, p); add(ok, '« ' + c + ' » hérite de « ' + p + ' »', hasPair(m.inherit, p, c) ? 'Héritage à l’envers : le triangle touche le PARENT (le plus général)' : 'Héritage manquant (Enfant --|> Parent)'); }
    } else {
      for (const p of spec.parts) add(has(m.parts, p), 'Participant « ' + p + ' »', 'Participant manquant');
      let pos = 0;
      for (const e of spec.msgs) {
        let found = -1; for (let i = pos; i < m.msgs.length; i++) { const x = m.msgs[i]; if (same(x.from, e.from) && same(x.to, e.to) && norm(x.label).includes(norm(e.kw))) { found = i; break; } }
        const anywhere = m.msgs.findIndex((x) => same(x.from, e.from) && same(x.to, e.to) && norm(x.label).includes(norm(e.kw)));
        const reversed = m.msgs.some((x) => same(x.from, e.to) && same(x.to, e.from) && norm(x.label).includes(norm(e.kw)));
        add(found >= 0, e.from + ' → ' + e.to + ' : ' + e.kw, reversed ? 'Le message est dans le mauvais sens' : anywhere >= 0 ? 'Message présent mais pas au bon moment (ordre)' : 'Message manquant');
        if (found >= 0) pos = found + 1;
      }
      for (const f of spec.frags || []) {
        const fr = m.frags.find((x) => x.k === f.k && (!f.kw || norm(x.cond).includes(norm(f.kw))));
        add(!!fr, 'Fragment ' + f.k + (f.kw ? ' [' + f.kw + ']' : ''), m.frags.some((x) => x.k === f.k) ? 'Fragment présent mais condition différente' : 'Fragment ' + f.k + ' manquant');
        if (fr && f.contains) { const inside = m.msgs.slice(fr.from, fr.to).some((x) => norm(x.label).includes(norm(f.contains))); add(inside, '« ' + f.contains + ' » est dans le fragment ' + f.k, 'Ce message doit être DANS le fragment'); }
        if (fr && f.else) add(fr.else.length > 0, 'Le fragment alt a un « else »', 'alt = si… sinon : ajoute « else »');
      }
    }
    return { ok: res.length > 0 && res.every((r) => r.ok), res };
  }

  const EXS = [
    { id: 'dab', type: 'uc', court: 'Billetterie', title: 'Distributeur de billets (include et extend)', enonce: 'Un **Client** peut **Retirer de l’argent** et **Consulter son solde**. Retirer et Consulter **incluent toujours** **S’authentifier**. Pendant un retrait, le client **peut** demander à **Imprimer un reçu**. La **Banque** (système externe) valide les retraits.\nUtilise exactement ces noms.',
      starter: "actor Client\nactor Banque\nClient -- (Retirer de l'argent)\n",
      spec: { type: 'uc', actors: ['Client', 'Banque'], assoc: [['Client', 'Retirer de l argent'], ['Client', 'Consulter son solde'], ['Banque', 'Retirer de l argent']], include: [['Retirer de l argent', 'S authentifier'], ['Consulter son solde', 'S authentifier']], extend: [['Imprimer un recu', 'Retirer de l argent']] },
      solution: "actor Client\nactor Banque\nClient -- (Retirer de l'argent)\nClient -- (Consulter son solde)\nBanque -- (Retirer de l'argent)\n(Retirer de l'argent) ..> (S'authentifier) : <<include>>\n(Consulter son solde) ..> (S'authentifier) : <<include>>\n(Imprimer un reçu) ..> (Retirer de l'argent) : <<extend>>" },
    { id: 'parking', type: 'uc', court: 'Parking', title: 'Parking connecté ParkNet (sujet type)', enonce: 'Cas : **Réserver une place** (nécessite toujours **S’identifier**), **Ajouter une recharge électrique** (optionnel pendant la réservation), **Payer par carte bancaire**, **Consulter ses factures**, **Consulter l’état des capteurs**.\nActeurs : **Automobiliste**, **Abonné** (un automobiliste particulier qui peut en plus consulter ses factures), **Service bancaire** (valide le paiement), **Technicien**. La **barrière** et les **capteurs** font partie du système.',
      starter: 'actor Automobiliste\n',
      spec: { type: 'uc', actors: ['Automobiliste', 'Abonné', 'Service bancaire', 'Technicien'], notActors: ['Barrière', 'Capteur'], assoc: [['Automobiliste', 'Réserver une place'], ['Automobiliste', 'Payer par carte bancaire'], ['Abonné', 'Consulter ses factures'], ['Service bancaire', 'Payer par carte bancaire'], ['Technicien', 'Consulter l état des capteurs']], include: [['Réserver une place', 'S identifier']], extend: [['Ajouter une recharge électrique', 'Réserver une place']], inherit: [['Abonné', 'Automobiliste']] },
      solution: "actor Automobiliste\nactor Abonné\nactor \"Service bancaire\"\nactor Technicien\nAbonné --|> Automobiliste\nAutomobiliste -- (Réserver une place)\nAutomobiliste -- (Payer par carte bancaire)\nAbonné -- (Consulter ses factures)\n\"Service bancaire\" -- (Payer par carte bancaire)\nTechnicien -- (Consulter l'état des capteurs)\n(Réserver une place) ..> (S'identifier) : <<include>>\n(Ajouter une recharge électrique) ..> (Réserver une place) : <<extend>>" },
    { id: 'badge', type: 'seq', court: 'Badge', title: 'Séquence : contrôle d’accès par badge', enonce: 'Participants : **Lecteur**, **Serveur**, **Base**, **Gâche**. Le lecteur envoie **verifier(uid)** au serveur, qui demande **chercherBadge(uid)** à la base et reçoit les **droits**. Le serveur répond **autorisé** ou **refusé** au lecteur. **Si** le badge est autorisé, le lecteur envoie **ouvrir()** à la gâche, **sinon** il allume sa LED rouge (**allumerLedRouge()** envoyé à lui-même).',
      starter: 'participant Lecteur\nparticipant Serveur\nLecteur -> Serveur : verifier(uid)\n',
      spec: { type: 'seq', parts: ['Lecteur', 'Serveur', 'Base', 'Gâche'], msgs: [{ from: 'Lecteur', to: 'Serveur', kw: 'verifier' }, { from: 'Serveur', to: 'Base', kw: 'chercherBadge' }, { from: 'Base', to: 'Serveur', kw: 'droits' }, { from: 'Lecteur', to: 'Gache', kw: 'ouvrir' }], frags: [{ k: 'alt', kw: 'autoris', contains: 'ouvrir', else: true }] },
      solution: 'participant Lecteur\nparticipant Serveur\nparticipant Base\nparticipant Gâche\nLecteur -> Serveur : verifier(uid)\nServeur -> Base : chercherBadge(uid)\nBase --> Serveur : droits\nServeur --> Lecteur : autorisé / refusé\nalt [badge autorisé]\n  Lecteur -> Gâche : ouvrir()\n  Gâche --> Lecteur : ok\nelse [refusé]\n  Lecteur -> Lecteur : allumerLedRouge()\nend' },
    { id: 'mqtt', type: 'seq', court: 'MQTT', title: 'Séquence : publication MQTT toutes les 60 s', enonce: 'Participants : **ESP32**, **Capteur**, **Broker**. **En boucle** (toutes les 60 s), l’ESP32 demande **lireTemperature()** au capteur, qui renvoie la **valeur** ; puis l’ESP32 envoie **publish(serres/2/temp)** au broker. **Seulement si** la température dépasse 30 °C, il publie aussi **publish(serres/2/alerte)**.',
      starter: 'participant ESP32\nparticipant Capteur\nparticipant Broker\n',
      spec: { type: 'seq', parts: ['ESP32', 'Capteur', 'Broker'], msgs: [{ from: 'ESP32', to: 'Capteur', kw: 'lireTemperature' }, { from: 'Capteur', to: 'ESP32', kw: 'valeur' }, { from: 'ESP32', to: 'Broker', kw: 'temp' }, { from: 'ESP32', to: 'Broker', kw: 'alerte' }], frags: [{ k: 'loop', kw: '60', contains: 'lireTemperature' }, { k: 'opt', kw: '30', contains: 'alerte' }] },
      solution: 'participant ESP32\nparticipant Capteur\nparticipant Broker\nloop [toutes les 60 s]\n  ESP32 -> Capteur : lireTemperature()\n  Capteur --> ESP32 : valeur\n  ESP32 -> Broker : publish(serres/2/temp)\n  opt [température > 30]\n    ESP32 -> Broker : publish(serres/2/alerte)\n  end\nend' },
  ];

  /* ---------------- dessin SVG ---------------- */
  const X = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function render(m) {
    const st = 'stroke="var(--tx)" fill="none" stroke-width="1.6"';
    const defs = '<defs><marker id="ua" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10" fill="none" stroke="var(--tx)" stroke-width="1.6"/></marker><marker id="uf" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L10,5 L0,10z" fill="var(--tx)"/></marker><marker id="ut" viewBox="0 0 14 14" refX="13" refY="7" markerWidth="14" markerHeight="14" orient="auto"><path d="M0,0 L13,7 L0,14z" fill="var(--cv)" stroke="var(--tx)" stroke-width="1.5"/></marker></defs>';
    if (m.type === 'seq') {
      const W = Math.max(520, m.parts.length * 170 + 40), H = 110 + m.msgs.length * 46 + 40;
      const px = (p) => 90 + m.parts.indexOf(p) * 170;
      let h = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">' + defs;
      for (const p of m.parts) h += '<rect x="' + (px(p) - 65) + '" y="14" width="130" height="34" rx="6" ' + st + '/><text x="' + px(p) + '" y="36" text-anchor="middle">' + X(p) + '</text><line x1="' + px(p) + '" y1="48" x2="' + px(p) + '" y2="' + (H - 16) + '" stroke="var(--l3)" stroke-dasharray="4 4"/>';
      const y = (i) => 84 + i * 46;
      for (const f of m.frags) {
        const y1 = y(f.from) - 26, y2 = y(f.to == null ? m.msgs.length : f.to) - 14;
        h += '<rect x="20" y="' + y1 + '" width="' + (W - 40) + '" height="' + Math.max(30, y2 - y1) + '" fill="color-mix(in srgb,var(--f-bleu) 9%,transparent)" stroke="var(--f-bleu)" stroke-width="1.2"/><text x="28" y="' + (y1 + 15) + '" style="font-weight:600;fill:var(--blue)">' + f.k + ' [' + X(f.cond) + ']</text>';
        for (const e of f.else) h += '<line x1="20" x2="' + (W - 20) + '" y1="' + (y(e.at) - 26) + '" y2="' + (y(e.at) - 26) + '" stroke="var(--f-bleu)" stroke-dasharray="5 4"/><text x="28" y="' + (y(e.at) - 12) + '" style="fill:var(--blue)">[' + X(e.cond) + ']</text>';
      }
      m.msgs.forEach((g, i) => {
        const a = px(g.from), b = px(g.to), yy = y(i);
        if (a === b) h += '<path d="M' + a + ' ' + (yy - 8) + ' h40 v16 h-40" ' + st + ' marker-end="url(#uf)"/><text x="' + (a + 46) + '" y="' + (yy + 4) + '">' + X(g.label) + '</text>';
        else h += '<line x1="' + a + '" y1="' + yy + '" x2="' + b + '" y2="' + yy + '" stroke="var(--tx)" stroke-width="1.6"' + (g.ret ? ' stroke-dasharray="6 4" marker-end="url(#ua)"' : ' marker-end="url(#uf)"') + '/><text x="' + ((a + b) / 2) + '" y="' + (yy - 7) + '" text-anchor="middle">' + X(g.label) + '</text>';
      });
      return h + '</svg>';
    }
    const W = 760, ucs = m.ucs, H = Math.max(260, 70 + ucs.length * 64);
    const left = m.actors.filter((a, i) => i % 2 === 0), right = m.actors.filter((a, i) => i % 2 === 1);
    const pos = {};
    left.forEach((a, i) => { pos['a:' + a] = { x: 70, y: 70 + i * ((H - 100) / Math.max(1, left.length - 1 || 1)) }; });
    right.forEach((a, i) => { pos['a:' + a] = { x: W - 70, y: 70 + i * ((H - 100) / Math.max(1, right.length - 1 || 1)) }; });
    ucs.forEach((u, i) => { pos['u:' + u] = { x: W / 2 + (i % 2 ? 60 : -60), y: 55 + i * 64 }; });
    const P = (n) => pos['u:' + n] || pos['a:' + n] || { x: W / 2, y: 30 };
    let h = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">' + defs + '<rect x="170" y="16" width="' + (W - 340) + '" height="' + (H - 32) + '" rx="10" ' + st + '/><text x="182" y="36" style="fill:var(--mut)">Système</text>';
    const edge = (a, b, attrs, label) => { const p = P(a), q = P(b); const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1; const sx = p.x + dx / d * (pos['u:' + a] ? 92 : 22), sy = p.y + dy / d * (pos['u:' + a] ? 26 : 22), ex = q.x - dx / d * (pos['u:' + b] ? 92 : 24), ey = q.y - dy / d * (pos['u:' + b] ? 26 : 24); return '<line x1="' + sx + '" y1="' + sy + '" x2="' + ex + '" y2="' + ey + '" ' + attrs + '/>' + (label ? '<text x="' + ((sx + ex) / 2) + '" y="' + ((sy + ey) / 2 - 5) + '" text-anchor="middle" style="fill:var(--blue);font-size:12px">' + label + '</text>' : ''); };
    for (const [a, u] of m.assoc) h += edge(a, u, 'stroke="var(--tx)" stroke-width="1.6"');
    for (const [a, b] of m.include) h += edge(a, b, 'stroke="var(--tx)" stroke-width="1.6" stroke-dasharray="6 4" marker-end="url(#ua)"', '«include»');
    for (const [a, b] of m.extend) h += edge(a, b, 'stroke="var(--tx)" stroke-width="1.6" stroke-dasharray="6 4" marker-end="url(#ua)"', '«extend»');
    for (const [a, b] of m.inherit) h += edge(a, b, 'stroke="var(--tx)" stroke-width="1.6" marker-end="url(#ut)"');
    for (const u of ucs) { const p = P(u); h += '<ellipse cx="' + p.x + '" cy="' + p.y + '" rx="92" ry="26" fill="var(--bg)" stroke="var(--tx)" stroke-width="1.6"/><text x="' + p.x + '" y="' + (p.y + 5) + '" text-anchor="middle" style="font-size:12.5px">' + X(u.length > 30 ? u.slice(0, 29) + '…' : u) + '</text>'; }
    for (const a of m.actors) { const p = P(a); h += '<g ' + st + '><circle cx="' + p.x + '" cy="' + (p.y - 22) + '" r="8"/><path d="M' + p.x + ' ' + (p.y - 14) + 'v18M' + (p.x - 13) + ' ' + (p.y - 6) + 'h26M' + p.x + ' ' + (p.y + 4) + 'l-10 13M' + p.x + ' ' + (p.y + 4) + 'l10 13"/></g><text x="' + p.x + '" y="' + (p.y + 34) + '" text-anchor="middle">' + X(a) + '</text>'; }
    return h + '</svg>';
  }
  const CORE = { parse, check, render, EXS, norm };
  if (typeof module === 'object' && module.exports && !root.LAB) { module.exports = CORE; return; }
  root.UmlCore = CORE;

  /* ============================== interface ============================== */
  const L = root.LAB; if (!L) return;
  const API = L.API, esc = API.esc, ico = API.ico;
  L.mods.uml = {
    render(args) {
      const ex = EXS.find((e) => e.id === args[1]) || null;
      const key = 'uml:' + (ex ? ex.id : 'libre');
      let h = L.head(ex ? ex.title : 'Éditeur UML', [['Outils', '#labo/outil/ip'], ['UML', '#labo/uml']]);
      h += '<div class="seg"><a href="#labo/uml" class="' + (!ex ? 'on' : '') + '">Libre</a>' + EXS.map((e) => '<a href="#labo/uml/' + e.id + '" class="' + (ex && ex.id === e.id ? 'on' : '') + '">' + esc(e.court) + (L.done('code:uml-' + e.id) ? ico('check', 'sm') : '') + '</a>').join('') + '</div>';
      if (ex) h += '<div class="call"><p>' + API.md(ex.enonce).replace(/^<p>|<\/p>$/g, '') + '</p></div>';
      h += '<div class="lb-uml"><section class="lb-panel"><header>Texte<span class="sp"></span>' + (ex ? '<button type="button" class="lb-btn pri" id="uchk">' + ico('check', 'sm') + 'Vérifier</button><button type="button" class="lb-btn" id="usol" disabled>' + ico('eye', 'sm') + 'Solution</button>' : '') + '</header><div class="body nu"><textarea class="lb-stdin lb-in mono" id="utext" aria-label="Texte du diagramme" spellcheck="false" style="min-height:360px">' + esc(L.store.get(key, ex ? ex.starter : "actor Client\nClient -- (Commander)\n(Commander) ..> (S'identifier) : <<include>>\n(Payer en ligne) ..> (Commander) : <<extend>>")) + '</textarea></div></section>' +
        '<section class="lb-panel"><header>Diagramme</header><div class="body" id="usvg"></div></section></div><div id="ures" style="margin-top:var(--e4)"></div>' +
        '<p class="lb-note">Syntaxe : <span class="lb-k">actor Nom</span> · <span class="lb-k">Nom -- (Cas)</span> · <span class="lb-k">(Base) ..&gt; (Inclus) : &lt;&lt;include&gt;&gt;</span> · <span class="lb-k">(Option) ..&gt; (Base) : &lt;&lt;extend&gt;&gt;</span> · <span class="lb-k">Enfant --|&gt; Parent</span><br>Séquence : <span class="lb-k">participant A</span> · <span class="lb-k">A -&gt; B : message()</span> · <span class="lb-k">B --&gt; A : retour</span> · <span class="lb-k">alt [cond] … else [cond] … end</span> · <span class="lb-k">loop [cond] … end</span> · <span class="lb-k">opt [cond] … end</span></p>';
      API.setView(h, 'UML');
      const ta = document.getElementById('utext'); let tries = 0;
      const draw = () => { L.store.set(key, ta.value); const m = parse(ta.value); document.getElementById('usvg').innerHTML = render(m) + (m.errors.length ? '<div class="lb-diag w">' + m.errors.slice(0, 4).map(esc).join('<br>') + '</div>' : ''); };
      ta.oninput = draw; draw();
      if (ex) {
        document.getElementById('uchk').onclick = () => {
          const r = check(ex.spec, parse(ta.value)); tries++; document.getElementById('usol').disabled = false;
          document.getElementById('ures').innerHTML = r.res.map((x) => '<div class="lb-check ' + (x.ok ? 'ok' : 'ko') + '"><span class="st"></span><div>' + esc(x.label) + (x.why ? '<div class="why">' + esc(x.why) + '</div>' : '') + '</div></div>').join('') + (r.ok ? '<div class="call tip"><p><b>Diagramme correct !</b></p></div>' : '');
          L.result('code:uml-' + ex.id, 'UML : ' + ex.title, r.ok, 25, '#labo/uml/' + ex.id);
        };
        document.getElementById('usol').onclick = () => { document.getElementById('ures').innerHTML += API.codeBlock(ex.solution, 'uml'); };
      }
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
