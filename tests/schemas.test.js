// Schémas à manipuler : on recalcule les numéros, les tailles et les adresses de toutes les situations possibles.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const D = require('../data/schemas.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const nombre = (s) => +String(s).replace(/\D/g, '');
const champ = (e, couche, nom) => { const c = (e.p || []).find((x) => x.n === couche), f = c && c.c.find((x) => x[0] === nom); return f && f[1]; };
// toutes les combinaisons d'options d'un schéma ; un curseur est essayé à ses bornes et autour des seuils
function tous(id) { return D.S[id].options.reduce((L, x) => L.flatMap((o) => (x.c ? x.c.map((c) => c[0]) : [x.min, 6, 18, 400, x.max]).map((v) => ({ ...o, [x.id]: v }))), [{}]); }

test('chaque situation se déroule du début à la fin, avec des postes et des questions cohérents', () => {
  let n = 0;
  for (const id of D.ORDRE) for (const o of tous(id)) {
    const S = D.S[id], P = S.postes(o).map((p) => p.id), E = S.etapes(o), ici = id + ' ' + JSON.stringify(o); n++;
    assert.ok(E.length >= 2, ici); assert.ok(!E[0].q, ici + ' : pas de question avant la première étape');
    E.forEach((e, k) => {
      const ou = ici + ' étape ' + (k + 1);
      assert.ok(e.t && e.d, ou); assert.doesNotMatch(e.t + e.d, /undefined|NaN|null|\bà le\b|\bde le\b/, ou);
      for (const x of [e.de, e.ici].concat(e.vers || [], e.par || []).filter(Boolean)) assert.ok(P.includes(x), ou + ' : ' + x);
      if (e.q) { assert.ok(e.q.c[e.q.b] && e.q.e, ou); assert.strictEqual(new Set(e.q.c).size, e.q.c.length, ou + ' : deux réponses identiques'); }
      if (e.m && S.vue === 'plan') [].concat(e.vers).forEach((v) => { const R = [e.de].concat(e.par || [], v); for (let j = 1; j < R.length; j++) assert.ok(S.liens.some((l) => l.includes(R[j]) && l.includes(R[j - 1])), ou + ' : pas de câble ' + R[j - 1] + ' ' + R[j]); });
    });
  }
  assert.ok(n > 70, n + ' situations');
});

test('encapsulation : tailles des en-têtes, bourrage, et ce que le routeur change', () => {
  for (const o of tous('encapsulation')) {
    const E = D.S.encapsulation.etapes(o), f = E[3].p, total = f.reduce((s, c) => s + c.o, 0), n = +o.taille, h = o.proto === 'dns' ? 8 : 20;
    assert.strictEqual(total, 18 + Math.max(46, 20 + h + n)); assert.ok(total >= 64 && total <= 1518, total);
    assert.strictEqual(nombre(/fait \*\*([^o]+)octets/.exec(E[3].d)[1]), total);
    const a = E[3], b = E[5];
    for (const k of ['IP source', 'IP destination']) assert.strictEqual(champ(a, 'IP', k), champ(b, 'IP', k));
    for (const k of ['MAC source', 'MAC destination']) assert.notStrictEqual(champ(a, 'Ethernet', k), champ(b, 'Ethernet', k));
    assert.strictEqual(+champ(a, 'IP', 'TTL') - 1, +champ(b, 'IP', 'TTL'));
  }
});

test('TCP : chaque Ack suit la règle « Seq reçu + octets, plus 1 pour SYN et FIN »', () => {
  for (const o of tous('tcp')) {
    const E = D.S.tcp.etapes(o).filter((e) => e.m), att = { cli: null, srv: null };
    for (const e of E) {
      const autre = e.de === 'cli' ? 'srv' : 'cli', seq = nombre(champ(e, 'TCP', 'Seq')), ack = champ(e, 'TCP', 'Ack'), don = e.p.find((c) => c.n === 'Données');
      if (ack !== 'absent') assert.strictEqual(nombre(ack), att[e.de], o.cas + ' : ' + e.t);
      if (!e.ko) att[autre] = seq + (don ? don.o : 0) + (/SYN|FIN/.test(e.m) ? 1 : 0);
    }
    assert.strictEqual(E.some((e) => e.ko), o.cas === 'perte');
  }
  const R = D.S.tcp.etapes({ cas: 'perte', octets: '500' }).filter((e) => e.m === 'PSH, ACK');
  assert.deepStrictEqual(R[0].p, R[1].p, 'la retransmission est identique');
});

test('ARP : la question est un broadcast, la réponse non ; vers Internet on cherche la passerelle', () => {
  for (const cible of ['local', 'internet']) {
    const E = D.S.arp.etapes({ cible, cache: 'vide' }), fin = E[E.length - 1];
    assert.match(champ(E[1], 'Ethernet', 'MAC destination'), /^(FF:){5}FF$/);
    assert.strictEqual(champ(E[3], 'Ethernet', 'MAC destination'), champ(E[1], 'Ethernet', 'MAC source'));
    assert.strictEqual(champ(fin, 'Ethernet', 'MAC destination'), champ(E[3], 'Ethernet', 'MAC source'));
    assert.strictEqual(champ(fin, 'IP', 'IP destination'), cible === 'local' ? '192.168.1.30' : '203.0.113.80');
    assert.strictEqual(D.S.arp.etapes({ cible, cache: 'plein' }).some((e) => /ARP/.test(e.m || '')), false);
  }
});

test('DHCP : ordre D.O.R.A., ports, et rien ne passe le routeur sans relais', () => {
  const noms = (cas) => D.S.dhcp.etapes({ cas }).filter((e) => e.m).map((e) => e.m);
  assert.deepStrictEqual(noms('un'), ['Discover', 'Offer', 'Request', 'Ack', 'Request']);
  assert.deepStrictEqual(noms('deux'), ['Discover', 'Offer', 'Offer', 'Request', 'Ack', 'Request']);
  assert.deepStrictEqual(noms('relais'), ['Discover', 'Discover', 'Offer', 'Offer', 'Request', 'Request', 'Ack', 'Ack']);
  const S = D.S.dhcp.etapes({ cas: 'sans' }); assert.ok(S.filter((e) => e.m).every((e) => e.ko)); assert.match(S[S.length - 1].tab[0].l[0][0], /^169\.254\./);
  for (const cas of ['un', 'deux', 'relais']) for (const e of D.S.dhcp.etapes({ cas }).filter((x) => x.m)) {
    if (e.de === 'cli') assert.deepStrictEqual([champ(e, 'UDP', 'Port source'), champ(e, 'UDP', 'Port destination')], ['68', '67']);
    if ([].concat(e.vers).includes('cli')) assert.deepStrictEqual([champ(e, 'UDP', 'Port source'), champ(e, 'UDP', 'Port destination')], ['67', '68']);
  }
});

test('NAT : aucune adresse privée ne sort, et la table donne la bonne machine', () => {
  for (const cas of ['un', 'deux', 'frappe', 'redirection']) for (const e of D.S.nat.etapes({ cas }).filter((x) => x.m)) {
    const s = champ(e, 'IP', 'IP source'), d = champ(e, 'IP', 'IP destination');
    if (e.de === 'net' || e.vers === 'net') assert.ok(!/^192\.168/.test(s) && !/^192\.168/.test(d), cas + ' : ' + e.t);
    if (e.de === 'r' && e.vers !== 'net') { const pub = e.tab[0].l.find((l) => l[0] === d + ':' + champ(e, 'TCP', 'Port destination')); assert.ok(pub, cas + ' : ' + e.t); }
  }
});

test('VLAN : recalcul indépendant de qui reçoit le broadcast', () => {
  for (const o of tous('vlan')) {
    const sw = (k) => 'ab'.includes(k) ? 1 : 2, att = ['a', 'b', 'c', 'd'].filter((k) => k !== o.de && o[k] === o[o.de] && (sw(k) === sw(o.de) || o.trunk === 'tout' || o[o.de] === '10'));
    const E = D.S.vlan.etapes(o), livre = E.filter((e) => e.m).flatMap((e) => e.vers).filter((k) => k.length === 1);
    assert.deepStrictEqual(E[E.length - 1].bilan.oui, att); assert.deepStrictEqual([...new Set(livre)].sort(), att);
  }
});

test('schémas : reliés à un vrai chapitre, servis hors connexion et dans l’appli Windows, sans mouvement imposé', () => {
  const sw = lire('sw.js'), js = lire('schemas.js');
  for (const f of ['schemas.js', 'data/schemas.js']) { assert.ok(sw.includes("'./" + f + "'")); assert.ok(lire('index.html').includes('src="' + f + '?v=')); }
  assert.ok(JSON.parse(lire('package.json')).build.files.includes('schemas.js'));
  assert.deepStrictEqual([0, 1, 3, 4, 5, 6].map((c) => D.pour('proto', c).length), [1, 1, 1, 1, 1, 1]);
  assert.match(js, /prefers-reduced-motion/); assert.doesNotMatch(js, /setInterval|localStorage/);
});

test('les styles des schémas restent chez eux : aucune règle ne touche les petits boutons « .sm »', () => {
  const css = lire('app.css'), bloc = css.slice(css.indexOf('schémas à manipuler :')).replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of bloc.slice(bloc.indexOf('*/') + 2).matchAll(/([^{}]+)\{/g)) for (const s of m[1].split(',')) { const t = s.trim(); if (/^(@|from|to|:|max|min)/.test(t) || !t) continue; assert.match(t, /^(\.schema\b|\.plan |\.sm-)/, t); }
});
