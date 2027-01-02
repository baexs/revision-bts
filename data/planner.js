/* =====================================================================
   Planning de révision automatique (écran « Aujourd'hui »).
   Fonction pure, testée sous Node : à partir de la progression (erreurs,
   taux de réussite par thème, flashcards dues, date d'examen, durée voulue),
   elle calcule le programme du jour, déterministe pour une date donnée.
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f();
  else root.Planner = f();
})(this, function () {
  'use strict';
  const DAY = 864e5;
  const EX_MIN = { 1: 4, 2: 7, 3: 10 };     // durée moyenne d'un exercice selon le niveau
  const ERR_MIN = { 1: 4, 2: 6, 3: 8 };     // une erreur se refait plus vite (déjà vue)

  // générateur pseudo-aléatoire reproductible (même programme toute la journée)
  function rng(seed) {
    let h = 2166136261;
    for (const c of String(seed)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffled(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function daysUntil(now, exam) {
    const a = new Date(now); a.setHours(0, 0, 0, 0);
    const b = new Date(exam); b.setHours(0, 0, 0, 0);
    return Math.round((b - a) / DAY);
  }
  // Phase de révision selon le temps restant
  function phaseOf(days) {
    if (days < 0) return { id: 'apres', label: 'Après l’examen', why: 'L’examen est passé : on consolide pour la suite.' };
    if (days <= 3) return { id: 'sprint', label: 'Dernière ligne droite', why: 'Moins de 4 jours : on reprend les erreurs et on fixe les réflexes, sans ouvrir de nouveau chantier.' };
    if (days <= 21) return { id: 'final', label: 'Consolidation', why: 'Moins de 3 semaines : priorité aux thèmes faibles, au niveau examen.' };
    return { id: 'fond', label: 'Travail de fond', why: 'Il reste du temps : on couvre tous les thèmes, en commençant par les moins vus.' };
  }
  /* Date visée par le programme et le compte à rebours, sans rien écrire dans la progression :
     1. la prochaine épreuve E4 notée dans « Mes épreuves » (examen blanc ou BTS) ;
     2. sinon la date d'E4 réglée par l'élève (plan.btsDate) ;
     3. sinon un simple REPÈRE : le premier jour des écrits communs du BTS 2027.
     exact = false tant que l'élève n'a pas noté sa vraie date. */
  /* Dates nationales de la session 2027, seule source : Bulletin officiel de l'éducation nationale
     n° 38 du 8 octobre 2026. L'E4 n'y figure pas : sa date est sur la convocation, jamais inventée ici. */
  const OFFICIAL = [
    { k: 'cge', nom: 'Culture générale et expression', court: 'CGE', a: 'la CGE', d: '2027-05-11', h: '09:00', fin: '12:00', min: 180 },
    { k: 'u3', nom: 'Mathématiques, filière industrielle', court: 'Maths', a: 'les maths', d: '2027-05-14', h: '10:30', fin: '12:30', min: 120 },
  ];
  const WRITTEN = { first: OFFICIAL[0].d, last: OFFICIAL[OFFICIAL.length - 1].d };
  const ATTENTE = 14;  // jours après le dernier écrit commun où l'on attend encore la date d'E4 de l'élève
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  function at(iso, h) { const p = iso.split('-'), t = String(h || '08:00').split(':'); return new Date(+p[0], +p[1] - 1, +p[2], +t[0] || 0, +t[1] || 0, 0); }
  function target(plan, list, now) {
    now = now || Date.now();
    const own = (Array.isArray(list) ? list : []).filter((x) => x && (x.k === 'e4' || x.k === 'phys') && ISO.test(x.d))
      .map((x) => ({ x, t: at(x.d, x.h) })).filter((o) => daysUntil(now, o.t) >= 0).sort((a, b) => a.t - b.t)[0];
    if (own) return { exact: true, own: true, label: own.x.l || 'Épreuve E4', iso: own.x.d, date: own.t };
    const set = (plan && ISO.test(plan.btsDate || '')) ? plan.btsDate : '';
    if (set) return { exact: true, label: 'Épreuve E4', iso: set, date: at(set) };
    if (daysUntil(now, at(WRITTEN.first)) < 0 && daysUntil(now, at(WRITTEN.last)) >= -ATTENTE) {
      const d = new Date(now), fini = daysUntil(now, at(WRITTEN.last)) < 0; d.setHours(23, 59, 0, 0);
      return { exact: false, label: fini ? 'Date de ton E4 à noter' : 'Écrits du BTS en cours', iso: '', date: d };
    }
    return { exact: false, label: 'Début des écrits du BTS', iso: '', date: at(WRITTEN.first) };
  }
  // part du temps donnée à chaque activité
  const SHARE = {
    sprint: { err: 0.35, flash: 0.2, ex: 0.3, quiz: 0.15, lab: 0 },
    final: { err: 0.25, flash: 0.15, ex: 0.4, quiz: 0.1, lab: 0.1 },
    fond: { err: 0.15, flash: 0.15, ex: 0.45, quiz: 0.05, lab: 0.2 },
    apres: { err: 0.2, flash: 0.15, ex: 0.45, quiz: 0.05, lab: 0.15 },
  };
  const LEVELS = { sprint: [2, 3, 1], final: [2, 1, 3], fond: [1, 2, 3], apres: [2, 1, 3] };

  /* Score de faiblesse d'un thème : plus il est haut, plus il faut le travailler.
     rate : taux de réussite (0-100, null si jamais tenté) ; prog : progression (0-100) ;
     prio : nombre de notions « priorité examen » du thème. */
  function weakness(t) {
    const mastery = t.rate == null ? 0.35 : t.rate / 100;
    const cover = (t.prog || 0) / 100;
    return (1 - mastery) * 0.65 + (1 - cover) * 0.35 + Math.min(0.3, (t.prio || 0) * 0.06);
  }

  /* input :
     { now, exam, minutes,
       themes:    [{ id, name, rate, prog, prio }],
       exercises: [{ id, t, lvl, last: 'ok'|'ko'|undefined }],
       errors:    [{ id, t, lvl }],
       fcDue, fcNew, quiz: bool, labs: [{ id, title, tags, theme, done }] }
     sortie : { minutes, daysLeft, phase, steps: [{ kind, title, why, min, ids?, theme?, n?, href? }], focus: [themeId…] } */
  function plan(input) {
    const now = input.now || Date.now();
    const minutes = Math.max(20, Math.min(240, Math.round(input.minutes || 90)));
    const days = daysUntil(now, input.exam);
    const ph = phaseOf(days);
    const share = SHARE[ph.id];
    const r = rng(new Date(now).toDateString() + '|' + minutes);
    const themes = (input.themes || []).slice();
    const byId = {}; for (const t of themes) byId[t.id] = t;
    const ranked = themes.map((t) => ({ t, w: weakness(t) })).sort((a, b) => b.w - a.w || a.t.id.localeCompare(b.t.id));
    const steps = [];
    let used = 0;

    // 1. Erreurs à reprendre (les plus anciennes / les thèmes les plus faibles d'abord)
    const errors = (input.errors || []).slice().sort((a, b) => (weakness(byId[b.t] || {}) - weakness(byId[a.t] || {})) || (a.d || 0) - (b.d || 0));
    if (errors.length) {
      const budget = Math.max(8, Math.round(minutes * share.err));
      const ids = []; let m = 0;
      for (const e of errors) { const c = ERR_MIN[e.lvl] || 6; if (ids.length && m + c > budget) break; ids.push(e.id); m += c; }
      const th = [...new Set(ids.map((id) => (errors.find((e) => e.id === id) || {}).t))].map((id) => (byId[id] || { name: (errors.find((e) => e.t === id) || {}).n || id }).name);
      steps.push({ kind: 'err', title: 'Reprendre ' + ids.length + ' erreur' + (ids.length > 1 ? 's' : ''), why: 'Une erreur sort de la liste après 2 réussites. Thèmes : ' + th.join(', ') + '.', min: m, ids });
      used += m;
    }

    // 2. Flashcards dues (+ quelques nouvelles si le temps le permet)
    const due = input.fcDue || 0, nw = input.fcNew || 0;
    if (due + nw > 0) {
      const budget = Math.max(5, Math.round(minutes * share.flash));
      const nDue = Math.min(due, Math.floor(budget / 0.5));
      const nNew = ph.id === 'sprint' ? Math.min(nw, 5) : Math.min(nw, Math.max(0, Math.floor((budget - nDue * 0.5) / 1)));
      const n = nDue + nNew;
      if (n > 0) {
        const m = Math.max(3, Math.round(nDue * 0.5 + nNew));
        steps.push({ kind: 'flash', title: n + ' flashcard' + (n > 1 ? 's' : ''), why: (nDue ? nDue + ' à revoir aujourd’hui (répétition espacée)' : '') + (nDue && nNew ? ', ' : '') + (nNew ? nNew + ' nouvelle' + (nNew > 1 ? 's' : '') : '') + '.', min: m, n, due: nDue, fresh: nNew });
        used += m;
      }
    }

    // 3. Labo guidé (thèmes réseau faibles), hors dernière ligne droite
    const labBudget = Math.round(minutes * share.lab);
    if (labBudget >= 15 && (input.labs || []).length) {
      const weakIds = ranked.slice(0, 5).map((x) => x.t.id);
      const lab = (input.labs || []).filter((l) => !l.done && weakIds.indexOf(l.theme) >= 0)[0] || (input.labs || []).filter((l) => !l.done)[0];
      if (lab) { steps.push({ kind: 'lab', title: 'Lab : ' + lab.title, why: 'Mettre en pratique ' + ((byId[lab.theme] || {}).name || 'le réseau') + ' dans le simulateur (vérifié automatiquement).', min: 20, href: lab.href, id: lab.id }); used += 20; }
    }

    // 4. Quiz éclair en fin de séance (rappel actif)
    const quizMin = input.quiz === false ? 0 : (share.quiz * minutes >= 6 ? 8 : 0);

    // 5. Exercices sur les thèmes faibles : tout le temps restant
    const exBudget = Math.max(10, minutes - used - quizMin);
    const nThemes = ph.id === 'sprint' ? 2 : 3;
    const focus = ranked.slice(0, nThemes).map((x) => x.t);
    const errSet = new Set((input.errors || []).map((e) => e.id));
    const exs = input.exercises || [];
    const order = LEVELS[ph.id];
    const picked = {}; let m = 0;
    const pools = focus.map((t) => {
      const cand = exs.filter((e) => e.t === t.id && !errSet.has(e.id) && e.last !== 'ok');
      const lvl = (e) => order.indexOf(e.lvl) < 0 ? 9 : order.indexOf(e.lvl);
      // pas encore tentés d'abord, puis déjà ratés ; niveaux dans l'ordre de la phase
      return shuffled(cand, r).sort((a, b) => ((a.last === 'ko') - (b.last === 'ko')) || lvl(a) - lvl(b));
    });
    // répartition proportionnelle à la faiblesse, tour à tour
    let guard = 0, progress = true;
    while (m < exBudget && progress && guard++ < 200) {
      progress = false;
      for (let i = 0; i < pools.length; i++) {
        const e = pools[i].shift(); if (!e) continue;
        const c = EX_MIN[e.lvl] || 7;
        if (m + c > exBudget + 3) { pools[i].unshift(e); continue; }
        (picked[focus[i].id] = picked[focus[i].id] || []).push(e.id); m += c; progress = true;
        if (m >= exBudget) break;
      }
    }
    for (const t of focus) {
      const ids = picked[t.id]; if (!ids || !ids.length) continue;
      const mm = ids.reduce((s, id) => s + (EX_MIN[(exs.find((e) => e.id === id) || {}).lvl] || 7), 0);
      const reason = t.rate == null ? 'Aucun exercice tenté dans ce thème.' : 'Réussite actuelle : ' + t.rate + ' %.';
      steps.push({ kind: 'ex', title: ids.length + ' exercice' + (ids.length > 1 ? 's' : '') + ' : ' + t.name, why: reason, min: mm, ids, theme: t.id });
    }
    if (quizMin) steps.push({ kind: 'quiz', title: 'Quiz éclair (10 questions)', why: 'Se tester sans aide en fin de séance fixe ce que tu viens de revoir.', min: quizMin, theme: focus.length ? null : null });

    // ordre de la séance : erreurs, exercices, lab, flashcards, quiz
    const rank = { err: 0, ex: 1, lab: 2, flash: 3, quiz: 4 };
    steps.sort((a, b) => rank[a.kind] - rank[b.kind]);
    const total = steps.reduce((s, x) => s + x.min, 0);
    return { minutes, total, daysLeft: days, phase: ph, steps, focus: focus.map((t) => t.id) };
  }

  /* Séance courte (5 ou 15 minutes) : une seule pression et on commence. Mêmes données que plan().
     15 min : une erreur à reprendre (sinon un exercice court du thème le plus faible), puis cartes et quiz.
     5 min  : cartes dues, puis quelques questions. Tout se fait au téléphone, sans ordinateur. */
  const CARD_DUE = 0.5, CARD_NEW = 1, QUESTION = 0.8;
  function short(input, minutes) {
    const now = input.now || Date.now(), days = daysUntil(now, input.exam), ph = phaseOf(days);
    const themes = input.themes || [], byId = {}; for (const t of themes) byId[t.id] = t;
    const ranked = themes.map((t) => ({ t, w: weakness(t) })).sort((a, b) => b.w - a.w || a.t.id.localeCompare(b.t.id)).map((x) => x.t);
    const r = rng(new Date(now).toDateString() + '|court|' + minutes), steps = []; let left = minutes;
    if (minutes >= 10) {
      const room = minutes * 0.55, err = (input.errors || []).filter((e) => (ERR_MIN[e.lvl] || 6) <= room)
        .sort((a, b) => weakness(byId[b.t] || {}) - weakness(byId[a.t] || {}) || (a.d || 0) - (b.d || 0))[0];
      const known = new Set((input.errors || []).map((e) => e.id)); let ex = null;
      if (!err) for (const t of ranked) {
        ex = shuffled((input.exercises || []).filter((e) => e.t === t.id && e.last !== 'ok' && !known.has(e.id) && (EX_MIN[e.lvl] || 7) <= room), r)
          .sort((a, b) => (a.last === 'ko') - (b.last === 'ko') || a.lvl - b.lvl)[0]; if (ex) break;
      }
      const it = err || ex;
      if (it) {
        const m = (err ? ERR_MIN : EX_MIN)[it.lvl] || 6, name = (byId[it.t] || { name: it.n || it.t }).name;
        steps.push(err ? { kind: 'err', title: 'Reprendre une erreur : ' + name, why: 'Une erreur sort de la liste après 2 réussites.', min: m, ids: [it.id] }
          : { kind: 'ex', title: 'Un exercice court : ' + name, why: 'C’est le thème où tu as le plus à gagner.', min: m, ids: [it.id], theme: it.t });
        left -= m;
      }
    }
    const budget = Math.min(left, 5), nDue = Math.min(input.fcDue || 0, Math.floor(budget / CARD_DUE));
    const nNew = Math.max(0, Math.min(input.fcNew || 0, minutes >= 10 ? 3 : 2, Math.floor((budget - nDue * CARD_DUE) / CARD_NEW))), n = nDue + nNew;
    if (n) {
      const m = Math.max(1, Math.round(nDue * CARD_DUE + nNew * CARD_NEW));
      steps.push({ kind: 'flash', title: n + ' flashcard' + (n > 1 ? 's' : ''), why: nDue ? 'Celles que tu allais oublier : c’est le meilleur moment pour les revoir.' : 'Quelques nouvelles cartes.', min: m, n, due: nDue, fresh: nNew });
      left -= m;
    }
    const q = Math.min(10, Math.floor(left / QUESTION));
    if (input.quiz !== false && q >= 2) steps.push({ kind: 'quiz', title: 'Quiz : ' + q + ' questions', why: 'Sur les thèmes que tu maîtrises le moins.', min: Math.round(q * QUESTION), n: q });
    return { minutes, short: true, total: steps.reduce((s, x) => s + x.min, 0), daysLeft: days, phase: ph, steps, focus: ranked.slice(0, 3).map((t) => t.id) };
  }

  // Bilan d'une séance : à partir des compteurs enregistrés pendant la séance
  function summary(sess, now) {
    const min = Math.max(1, Math.round(((now || Date.now()) - sess.t0) / 60000));
    const L = sess.log || {};
    const tried = (L.ok || 0) + (L.ko || 0);
    const rate = tried ? Math.round(100 * (L.ok || 0) / tried) : null;
    const done = (sess.plan.steps || []).filter((s, i) => (sess.doneSteps || {})[i]).length;
    let advice;
    const graded = (sess.plan.steps || []).some((s) => s.kind === 'err' || s.kind === 'ex');
    if (!graded) advice = 'C’est fait. Quelques minutes souvent valent mieux qu’une longue séance de temps en temps.';
    else if (rate == null) advice = 'Aucun exercice noté pendant la séance : pense à toucher « J’ai réussi » ou « À refaire » après la correction.';
    else if (rate >= 80) advice = 'Très bonne séance. Demain, le programme passera à d’autres thèmes faibles.';
    else if (rate >= 50) advice = 'Séance correcte. Les exercices ratés sont dans « Mes erreurs » : ils reviendront en priorité demain.';
    else advice = 'Séance difficile : relis la fiche « En mots simples » des thèmes travaillés avant de refaire les erreurs.';
    return { min, planned: sess.plan.total, steps: done, of: (sess.plan.steps || []).length, ok: L.ok || 0, ko: L.ko || 0, rate, fc: L.fc || 0, quiz: L.quiz || null, errOut: L.errOut || 0, xp: Math.max(0, (sess.xpEnd || 0) - (sess.xp0 || 0)), advice };
  }

  return { plan, short, summary, weakness, daysUntil, phaseOf, target, at, OFFICIAL, rng, EX_MIN };
});
