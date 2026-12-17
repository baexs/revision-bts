/* =====================================================================
   Synchronisation : moteur de fusion (sans réseau, testable sous Node)
   - La progression est découpée en « éléments » (un exercice, une flashcard,
     une note de thème, un réglage…). Chaque élément a une date de modification.
   - Fusion : élément par élément, la version la plus récente gagne ; une
     suppression récente gagne sur une ancienne valeur ; les compteurs gardent
     le maximum ; les historiques (listes datées) sont réunis : rien n'est perdu.
   ===================================================================== */
(function (root) {
  'use strict';
  var APP = 'btsE4rev', V = 2, MAX_BYTES = 512 * 1024;
  // sous-objets découpés un niveau plus loin (beaucoup d'entrées indépendantes)
  var DEEP = { 'state/fc/cards': 1, 'state/gen/by': 1, 'state/lab/done': 1, 'state/lab/att': 1, 'state/lab/fails': 1, 'state/chr': 1 };
  // compteurs qui ne font qu'augmenter : on garde le maximum
  var COUNTERS = { 'state/g/xp': 1, 'state/g/errOut': 1, 'state/g/quizDone': 1, 'state/g/quizPerfect': 1, 'state/g/fcRev': 1, 'state/g/pomoDone': 1,
    'state/gen/n': 1, 'state/gen/ok': 1, 'state/msujet/n': 1, 'state/msujet/ok': 1 };

  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function safeKey(k) { return typeof k === 'string' && k !== '__proto__' && k !== 'constructor' && k !== 'prototype'; }   // pas de pollution de prototype
  function key(parts) { return parts.join('/'); }
  function json(v) { return JSON.stringify(v); }

  // { state, lab } → { chemin : valeur }
  function flatten(doc) {
    var out = {};
    ['state', 'lab'].forEach(function (ns) {
      var o = doc && doc[ns];
      if (!isObj(o)) return;
      Object.keys(o).forEach(function (k) {
        if (!safeKey(k)) return;
        var v = o[k], p1 = [ns, k];
        if (isObj(v) && Object.keys(v).length) {
          Object.keys(v).forEach(function (c) {
            if (!safeKey(c)) return;
            var w = v[c], p2 = p1.concat(c), k2 = key(p2);
            if (DEEP[k2] && isObj(w) && Object.keys(w).length) {
              Object.keys(w).forEach(function (d) { if (safeKey(d)) out[key(p2.concat(d))] = w[d]; });
            } else out[k2] = w;
          });
        } else out[key(p1)] = v;
      });
    });
    return out;
  }
  // { chemin : valeur } → { state, lab }
  function unflatten(flat) {
    var doc = { state: {}, lab: {} };
    var paths = Object.keys(flat).sort(function (a, b) { return a.split('/').length - b.split('/').length; });
    paths.forEach(function (p) {
      var parts = p.split('/');
      if (!parts.every(safeKey) || (parts[0] !== 'state' && parts[0] !== 'lab')) return;
      var cur = doc;
      for (var i = 0; i < parts.length - 1; i++) {
        if (!isObj(cur[parts[i]])) cur[parts[i]] = {};
        cur = cur[parts[i]];
      }
      var last = parts[parts.length - 1];
      if (isObj(cur[last]) && isObj(flat[p]) && !Object.keys(flat[p]).length) return;   // objet vide déjà rempli par ses enfants
      cur[last] = flat[p];
    });
    return doc;
  }
  // date « interne » d'un élément quand on n'a jamais suivi ses modifications
  function innerTime(v) {
    if (!isObj(v)) return 0;
    var best = 0;
    ['at', 't', 'd', 'ts', 'due', 'rev', 'last'].forEach(function (k) { var x = v[k]; if (typeof x === 'number' && x > 1e12 && x < 1e13 && x > best) best = x; });
    return best;
  }
  function timeOf(meta, p, v) { var m = meta && meta[p]; return typeof m === 'number' ? Math.abs(m) : innerTime(v); }
  function isDead(meta, p) { return !!(meta && typeof meta[p] === 'number' && meta[p] < 0); }

  // liste de « fiches » datées ou identifiées (historiques) → union sans doublon
  function recId(x) { return isObj(x) ? (x.id != null ? 'i' + x.id : x.d != null ? 'd' + x.d : x.at != null ? 'a' + x.at : null) : null; }
  function isRecList(a) { return Array.isArray(a) && a.every(function (x) { return recId(x) !== null; }); }
  function unionRecs(a, b) {
    var m = {}, order = [];
    a.concat(b).forEach(function (x) { var id = recId(x); if (!(id in m)) order.push(id); m[id] = x; });
    var out = order.map(function (id) { return m[id]; });
    out.sort(function (x, y) { var tx = x.d || x.at || 0, ty = y.d || y.at || 0; return tx - ty; });
    return out;
  }
  // objet « plat » (réglages, statistiques d'un exercice) : union des clés, la plus récente l'emporte
  function unionObj(older, newer) { var o = {}; Object.keys(older).forEach(function (k) { if (safeKey(k)) o[k] = older[k]; }); Object.keys(newer).forEach(function (k) { if (safeKey(k)) o[k] = newer[k]; }); return o; }

  /* Fusion de deux documents { state, lab, meta } (A = cet appareil, B = le compte). */
  function merge(A, B) {
    var fa = flatten(A), fb = flatten(B), ma = (A && A.meta) || {}, mb = (B && B.meta) || {};
    var all = {}; [fa, fb, ma, mb].forEach(function (o) { Object.keys(o).forEach(function (p) { all[p] = 1; }); });
    var out = {}, meta = {}, st = { onlyA: 0, onlyB: 0, conflicts: 0, same: 0, fromA: 0, fromB: 0, total: 0 };
    Object.keys(all).forEach(function (p) {
      var aLive = p in fa && !isDead(ma, p), bLive = p in fb && !isDead(mb, p);
      var ta = timeOf(ma, p, fa[p]), tb = timeOf(mb, p, fb[p]);
      if (!aLive && !bLive) {                               // supprimé des deux côtés (ou jamais vu)
        var td = Math.max(ta, tb); if (td) meta[p] = -td; return;
      }
      st.total++;
      if (aLive && bLive) {
        var a = fa[p], b = fb[p];
        if (json(a) === json(b)) { out[p] = a; meta[p] = Math.max(ta, tb) || 1; st.same++; return; }
        st.conflicts++;
        if (COUNTERS[p] && typeof a === 'number' && typeof b === 'number') { out[p] = Math.max(a, b); }
        else if (isRecList(a) && isRecList(b)) { out[p] = unionRecs(a, b); }
        else if (isObj(a) && isObj(b)) { out[p] = tb > ta ? unionObj(a, b) : unionObj(b, a); }
        else { out[p] = tb > ta ? b : a; }
        if (tb > ta) st.fromB++; else st.fromA++;
        meta[p] = Math.max(ta, tb) || 1;
        return;
      }
      if (aLive) {                                          // seulement ici : on garde, sauf suppression plus récente là-bas
        if (isDead(mb, p) && tb > ta) { meta[p] = -tb; st.total--; return; }
        out[p] = fa[p]; meta[p] = ta || 1; st.onlyA++; return;
      }
      if (isDead(ma, p) && ta > tb) { meta[p] = -ta; st.total--; return; }
      out[p] = fb[p]; meta[p] = tb || 1; st.onlyB++;
    });
    var doc = unflatten(out);
    return { doc: { app: APP, v: V, at: Date.now(), state: doc.state, lab: doc.lab, meta: meta }, stats: st };
  }
  // Faut-il demander confirmation ? (deux progressions bien remplies et très différentes)
  function needsConfirm(A, B, stats) {
    var na = Object.keys(flatten(A)).length, nb = Object.keys(flatten(B)).length;
    if (na < 15 || nb < 15) return false;
    var diff = stats.onlyA + stats.onlyB + stats.conflicts;
    return diff / Math.max(1, stats.total) > 0.3;
  }

  /* Suivi des modifications locales : empreinte par élément → date de modification. */
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  function track(doc, prev, meta, now) {
    var flat = flatten(doc), snap = {}, changed = false;
    meta = meta || {}; prev = prev || null;
    Object.keys(flat).forEach(function (p) {
      var h = hash(json(flat[p])); snap[p] = h;
      if (!prev) { if (!(p in meta) || meta[p] < 0) meta[p] = innerTime(flat[p]) || 1; return; }
      if (prev[p] !== h) { meta[p] = now; changed = true; }
    });
    if (prev) Object.keys(prev).forEach(function (p) { if (!(p in snap)) { meta[p] = -now; changed = true; } });
    return { snap: snap, meta: meta, changed: changed };
  }

  /* Validation d'un document avant envoi ou après réception. */
  function byteSize(s) { if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s).length; return unescape(encodeURIComponent(s)).length; }
  function validate(doc) {
    if (!isObj(doc)) return { ok: false, reason: 'format' };
    if (doc.app !== APP || doc.v !== V) return { ok: false, reason: 'version' };
    if (!isObj(doc.state) || !isObj(doc.meta) || (doc.lab != null && !isObj(doc.lab))) return { ok: false, reason: 'format' };
    for (var p in doc.meta) if (typeof doc.meta[p] !== 'number' || !isFinite(doc.meta[p])) return { ok: false, reason: 'format' };
    var n = byteSize(JSON.stringify(doc));
    if (n > MAX_BYTES) return { ok: false, reason: 'taille', bytes: n };
    return { ok: true, bytes: n };
  }
  function makeDoc(state, lab, meta) { return { app: APP, v: V, at: Date.now(), state: state || {}, lab: lab || {}, meta: meta || {} }; }
  function sameContent(a, b) { return json(flatten(a)) === json(flatten(b)); }

  var API = { APP: APP, V: V, MAX_BYTES: MAX_BYTES, flatten: flatten, unflatten: unflatten, merge: merge, needsConfirm: needsConfirm, track: track, validate: validate, makeDoc: makeDoc, sameContent: sameContent, hash: hash };
  if (typeof module === 'object' && module.exports) module.exports = API; else root.SyncCore = API;
})(typeof window !== 'undefined' ? window : globalThis);
