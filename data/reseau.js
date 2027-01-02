/* Le réseau : dans quelle baie va chaque exercice, et la liste des secteurs, zones et baies.
   Fonctions pures, testées sous Node : ni 3D ni page ici. La salle et la liste lisent la même chose.

   Le rattachement est fait à la main, en lisant chaque énoncé et chaque correction. Aucun identifiant ne change :
   pour chaque chapitre (dans l'ordre du cours), les numéros des exercices du thème. « m » est la baie « Mélange » :
   l'exercice mêle plusieurs chapitres, ou aucun chapitre ne le couvre vraiment. */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f();
  else root.Reseau = f();
})(this, function () {
  'use strict';
  const RATTACHE = {
    proto: { c: [[1, 2, 5, 29], [3, 4, 7, 8, 20, 28, 31, 37], [9, 10, 19, 32], [17, 33, 35], [11, 12, 21, 27, 34, 36], [13, 14, 24, 25], [15, 16, 18, 22, 30, 38], [6, 26, 39], [41, 42, 43, 44, 45, 46]], m: [23, 40] },
  };
  const MAX = 14; // au-delà, un chapitre occupe deux baies : les voyants restent assez grands pour le doigt
  const ident = (t, n) => t + '-' + String(n).padStart(2, '0');

  // ce qui se lit de loin : le début du titre, sans la liste qui suit
  function abrege(h) { return String(h).replace(/\s*\([^)]*\)/g, '').split(/\s*:\s+/)[0].trim(); }

  function couper(b, out) {
    const n = Math.ceil(b.ex.length / MAX) || 1; if (n < 2) { out.push(b); return; }
    const p = Math.ceil(b.ex.length / n);
    for (let i = 0; i < n; i++) out.push(Object.assign({}, b, { nom: b.nom + ', partie ' + (i + 1), court: b.court + ' ' + (i + 1), ex: b.ex.slice(i * p, (i + 1) * p) }));
  }
  function baiesDe(t, prefixe) {
    const r = RATTACHE[t.id], n = t.ex.length, out = [];
    const c = r ? r.c : t.fiche.map((_, i) => Array.from({ length: n }, (_, k) => k + 1).slice(Math.round(i * n / t.fiche.length), Math.round((i + 1) * n / t.fiche.length)));
    t.fiche.forEach((f, i) => couper({ t: t.id, chap: i, nom: f.h, court: (r && r.n && r.n[i]) || abrege(f.h), ex: c[i].map((k) => ident(t.id, k)), provisoire: !r }, out));
    if (r && r.m && r.m.length) couper({ t: t.id, chap: -1, nom: prefixe ? 'Mélange, ' + prefixe : 'Mélange', court: 'Mélange', ex: r.m.map((k) => ident(t.id, k)) }, out);
    return out;
  }
  /* secteurs (épreuves) > zones (thèmes) > baies (chapitres) > ex (identifiants).
     Les petites épreuves n'ont que quelques chapitres par thème : chacune tient dans une seule zone, qui porte son nom. */
  function secteurs(REV, nom) {
    const T = REV.themes, ep = (e) => REV.epOrder.filter((id) => T[id].ep === e), oral = (id) => /^m-(oral|outils|prof)$/.test(id);
    const groupe = (id, n, L) => ({ id, nom: n, baies: [].concat(...L.map((x) => baiesDe(T[x], T[x].name))) });
    return [
      { id: 'e4', court: 'E4', nom: 'Étude et conception de réseaux', zones: REV.order.map((id) => ({ id, nom: nom ? nom(T[id]) : T[id].name, theme: id, baies: baiesDe(T[id]) })).concat([
        { id: 'blancs', nom: 'Sujets blancs', baies: [].concat(...REV.blancs.map((b) => { const L = []; couper({ blanc: b.id, chap: -1, nom: b.title, court: abrege(b.title).replace(/«\s*|\s*»/g, ''), ex: b.q.map((_, i) => ident('b' + b.id, i + 1)) }, L); return L; })) }]) },
      { id: 'u3', court: 'U3', nom: 'Mathématiques', zones: [groupe('u3', 'Maths', ep('u3').filter((x) => !oral(x))), groupe('u3o', 'Oral de maths', ep('u3').filter(oral))] },
      { id: 'u2', court: 'U2', nom: 'Anglais', zones: [groupe('u2', 'Anglais', ep('u2'))] },
      { id: 'oral', court: 'E5 E6', nom: 'Oraux', zones: [groupe('oral', 'Oraux E5 et E6', ep('oral'))] },
      { id: 'cge', court: 'CGE', nom: 'Culture générale et expression', zones: [groupe('cge', 'Culture générale', ep('cge'))] },
    ];
  }
  // 0 : jamais fait, 1 : à revoir, 2 : réussi. Même règle que les listes d'exercices : c'est le dernier essai qui compte.
  const etat = (s) => (!s ? 0 : s.last === 'ok' ? 2 : s.last === 'ko' ? 1 : 0);
  return { RATTACHE, MAX, ident, abrege, secteurs, etat };
});
