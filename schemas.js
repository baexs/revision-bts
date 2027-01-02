/* Les schémas à manipuler : l'affichage. Ce qui se passe à chaque étape est calculé dans data/schemas.js.
   Rien ne bouge tout seul : une animation ne part que quand l'élève avance, et elle s'efface si l'appareil demande moins d'animations. */
(function () {
  'use strict';
  const A = () => window.REVAPI, esc = (s) => A().esc(s), D = window.Schemas;
  const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = {
    pc: '<rect x="7" y="9" width="34" height="23" rx="2.5"/><path d="M24 32v7M15 39.500h18"/>',
    serveur: '<rect x="13" y="6" width="22" height="36" rx="2.500"/><path d="M13 16h22M13 26h22M18 11h5M18 21h5M18 31h5"/>',
    routeur: '<circle cx="24" cy="24" r="17"/><path d="M24 21v-10M20.500 14.500 24 11l3.500 3.500M24 27v10M20.500 33.500 24 37l3.500-3.500M11 24h9M16.500 20.500 20 24l-3.500 3.500M37 24h-9M31.500 20.500 28 24l3.500 3.500"/>',
    switch: '<rect x="5" y="13" width="38" height="22" rx="2.500"/><path d="M12 20h22M30.500 16.800l3.500 3.200-3.500 3.200M36 28.500H14M17.500 25.300 14 28.500l3.500 3.200"/>',
    nuage: '<path d="M14 36a8 8 0 0 1-1-15.900 11.500 11.500 0 0 1 22-2.100A9 9 0 0 1 35.500 36z"/>',
  };
  const dessin = (g) => '<svg class="sm-g" viewBox="0 0 48 48" aria-hidden="true">' + G[g] + '</svg>';
  const liste = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

  function monte(el, id) {
    const S = D.S[id]; if (!S || el._sm) return; el._sm = 1;
    let o = D.defaut(id), E = S.etapes(o), i = 0, choix = {}, anims = [];
    const uid = 'sm-' + id, $ = (s) => el.querySelector(s);
    el.classList.add('schema'); el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Schéma à manipuler : ' + S.titre);
    el.innerHTML = '<p class="sm-in">' + esc(S.intro) + '</p><div class="sm-op"></div><div class="sm-sc"></div>' +
      '<div class="sm-nav"><button type="button" class="btn" data-sm="-1">Précédent</button><span class="sm-n"></span><button type="button" class="btn pri" data-sm="1"></button></div>' +
      '<div class="sm-tx" aria-live="polite"></div><div class="sm-q"></div><div class="sm-de"></div>';

    function options() {
      $('.sm-op').innerHTML = S.options.filter((x) => !x.poste && (!x.si || x.si(o))).map((x) => x.c
        ? '<div class="sm-o" role="group" aria-label="' + esc(x.nom) + '"><span class="sm-l">' + esc(x.nom) + '</span><div class="sm-ch">' + x.c.map((c) => '<button type="button" data-o="' + x.id + '" data-v="' + c[0] + '" aria-pressed="' + (String(o[x.id]) === c[0]) + '">' + esc(c[1]) + '</button>').join('') + '</div></div>'
        : '<div class="sm-o"><label class="sm-l" for="' + uid + x.id + '">' + esc(x.nom) + '</label><div class="sm-ra"><input type="range" id="' + uid + x.id + '" data-r="' + x.id + '" min="' + x.min + '" max="' + x.max + '" value="' + o[x.id] + '"><output>' + valeur(x) + '</output></div></div>').join('');
    }
    const valeur = (x) => Number(o[x.id]).toLocaleString('fr-FR') + ' ' + x.u;

    /* ---------- la scène : un plan, ou une échelle de messages ---------- */
    function scene() {
      const P = S.postes(o), sc = $('.sm-sc');
      if (S.vue === 'plan') {
        const pos = {}; P.forEach((p) => { pos[p.id] = p; });
        sc.className = 'sm-sc plan'; sc.style.height = S.haut + 'px';
        sc.innerHTML = '<svg class="sm-li" aria-hidden="true">' + S.liens.map((l) => { const a = pos[l[0]], b = pos[l[1]]; return '<line data-l="' + l[0] + ' ' + l[1] + '" x1="' + a.x + '%" y1="' + a.y + '" x2="' + b.x + '%" y2="' + b.y + '"' + (l[2] ? ' class="gros"' : '') + '/>'; }).join('') + '</svg>' +
          P.map((p) => { const t = p.opt ? 'button' : 'div'; return '<' + t + (p.opt ? ' type="button" data-poste="' + p.opt + '" aria-label="' + esc(p.n + ', ' + p.s + '. Changer de VLAN') + '"' : '') + ' class="sm-p' + (p.v ? ' v' + p.v : '') + '" data-p="' + p.id + '" style="left:' + p.x + '%;top:' + p.y + 'px">' + dessin(p.g) + '<b>' + esc(p.n) + '</b>' + (p.s ? '<small>' + esc(p.s) + '</small>' : '') + '</' + t + '>'; }).join('');
      } else {
        sc.className = 'sm-sc echelle'; sc.style.height = ''; sc.style.setProperty('--c', P.length);
        const col = {}; P.forEach((p, k) => { col[p.id] = k; });
        sc.innerHTML = '<div class="sm-tete">' + P.map((p) => '<div class="sm-p" data-p="' + p.id + '">' + dessin(p.g) + '<b>' + esc(p.n) + '</b>' + (p.s ? '<small>' + esc(p.s) + '</small>' : '') + '</div>').join('') + '</div><ol class="sm-ms">' +
          E.map((e, k) => { if (!e.m) return ''; const a = col[e.de], V = liste(e.vers).map((v) => col[v]), z = V.reduce((m, v) => (Math.abs(v - a) > Math.abs(m - a) ? v : m), V[0]), g = Math.min(a, z), n = Math.abs(z - a);
            return '<li data-k="' + k + '"><button type="button" class="' + (z < a ? 'ga' : 'dr') + (e.ko ? (e.ko === 1 ? ' ko' : ' ko bout') : '') + '" data-va="' + k + '" style="left:' + ((g + 0.5) / P.length * 100) + '%;width:' + (n / P.length * 100) + '%"><span>' + esc(e.m) + '</span><i></i>' + V.filter((v) => v !== z).map((v) => '<u style="left:' + (Math.abs(v - g) / n * 100) + '%"></u>').join('') + '</button></li>'; }).join('') + '</ol>';
      }
    }

    /* ---------- une étape ---------- */
    function tableau(t) { return '<div class="sm-tb"><h4>' + esc(t.n) + '</h4>' + (t.l.length ? '<table><thead><tr>' + t.h.map((h) => '<th scope="col">' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + t.l.map((l) => '<tr>' + l.map((c) => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table>' : '<p class="muted">Vide pour l’instant.</p>') + '</div>'; }
    function trame(p) { return '<h4>Dans la trame</h4><div class="sm-tr">' + p.map((c) => '<section><h5>' + esc(c.n) + (c.o ? ' <small>' + Number(c.o).toLocaleString('fr-FR') + ' octet' + (c.o > 1 ? 's' : '') + '</small>' : '') + '</h5><dl>' + c.c.map((f) => '<div' + (f[2] ? ' class="neuf"' : '') + '><dt>' + esc(f[0]) + (f[2] ? '<span class="sr">, modifié</span>' : '') + '</dt><dd>' + esc(f[1]) + '</dd></div>').join('') + '</dl></section>').join('') + '</div>'; }
    function bande(p) { if (p.some((c) => !c.o)) return ''; return '<div class="sm-ba" aria-hidden="true">' + p.map((c) => '<i style="flex-grow:' + Math.max(1, Math.sqrt(c.o)).toFixed(1) + '">' + esc(c.n.split(' ')[0]) + '</i>').join('') + '</div>'; }
    function montre(avance) {
      const e = E[i], suiv = E[i + 1], fin = i === E.length - 1; anims.forEach((a) => a.cancel()); anims = [];
      $('.sm-tx').innerHTML = '<h3>' + esc(e.t) + '</h3>' + A().md(e.d);
      $('.sm-n').textContent = 'Étape ' + (i + 1) + ' sur ' + E.length;
      $('[data-sm="-1"]').disabled = i === 0; $('[data-sm="1"]').textContent = fin ? 'Recommencer' : 'Suivant';
      const q = suiv && suiv.q, r = choix[i + 1];
      $('.sm-q').innerHTML = q ? '<h4>À ton avis, avant de continuer</h4><p>' + esc(q.t) + '</p><div class="sm-re">' + q.c.map((c, k) => '<button type="button" data-rep="' + k + '"' + (r != null ? ' aria-pressed="' + (k === r) + '"' + (k === q.b ? ' class="ok"' : k === r ? ' class="ko"' : '') : '') + '>' + esc(c) + (r != null && k === q.b ? '<span class="sr">, bonne réponse</span>' : '') + '</button>').join('') + '</div>' + (r != null ? '<p class="sm-ex" role="status"><b>' + (r === q.b ? 'Oui.' : 'Pas tout à fait.') + '</b> ' + esc(q.e) + '</p>' : '') : '';
      $('.sm-de').innerHTML = (e.p && S.bande ? bande(e.p) : '') + (e.tab ? '<div class="sm-tbs">' + e.tab.map(tableau).join('') + '</div>' : '') + (e.p ? trame(e.p) : '');
      const V = liste(e.vers);
      el.querySelectorAll('.sm-p').forEach((n) => { const k = n.dataset.p, b = e.bilan; n.classList.toggle('actif', k === e.de || k === e.ici || V.indexOf(k) >= 0); n.classList.toggle('recu', !!(b && b.oui.indexOf(k) >= 0)); n.classList.toggle('non', !!(b && b.non.indexOf(k) >= 0)); });
      if (S.vue === 'echelle') el.querySelectorAll('.sm-ms li').forEach((l) => { const k = +l.dataset.k, b = l.firstChild; l.classList.toggle('vu', k <= i); l.classList.toggle('ici', k === i); b.disabled = k > i; b.setAttribute('aria-label', k > i ? 'Message à venir' : E[k].t); if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); if (k === i) { const M = l.parentNode; M.scrollTop = Math.max(0, Math.ceil((l.offsetTop - M.clientHeight) / l.offsetHeight + 2) * l.offsetHeight); } });
      else pastilles(e, avance && !calme());
    }
    // le message voyage d'un poste à l'autre ; en mode calme, il est posé à l'arrivée
    function pastilles(e, anime) {
      const sc = $('.sm-sc'), pos = {}; sc.querySelectorAll('.sm-m').forEach((x) => x.remove());
      S.postes(o).forEach((p) => { pos[p.id] = [p.x / 100 * sc.clientWidth, p.y]; });
      sc.querySelectorAll('line').forEach((l) => l.classList.remove('on'));
      const pose = (txt, xy, ko) => { const m = document.createElement('span'); m.className = 'sm-m' + (ko ? ' ko' : ''); m.textContent = txt; m.style.left = xy[0] + 'px'; m.style.top = xy[1] + 'px'; sc.appendChild(m); return m; };
      // un nom ou une adresse ne doit jamais être caché : la pastille glisse le long du câble jusqu'au premier endroit libre
      const gene = (m) => { const a = m.getBoundingClientRect(); return [...sc.querySelectorAll('.sm-p b,.sm-p small')].some((b) => { const r = b.getBoundingClientRect(); return Math.min(a.right, r.right) - Math.max(a.left, r.left) > 1 && Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top) > 1; }); };
      if (e.ko && !e.m) { pose('Jeté', pos[e.ko].map((v, k) => v + (k ? -46 : 0)), 1); return; }
      if (!e.m) return;
      liste(e.vers).forEach((v) => {
        const C = [e.de].concat(e.par || [], [v]).map((k) => pos[k]), bout = C[C.length - 1], av = C[C.length - 2], d = Math.hypot(bout[0] - av[0], bout[1] - av[1]) || 1, arr = Math.min(120, d * 0.5), fin = [bout[0] - (bout[0] - av[0]) / d * arr, bout[1] - (bout[1] - av[1]) / d * arr];
        const nom = (a, b) => sc.querySelector('line[data-l="' + a + ' ' + b + '"],line[data-l="' + b + ' ' + a + '"]'); [e.de].concat(e.par || []).forEach((k, n) => { const l = nom(k, (e.par || []).concat([v])[n]); if (l) l.classList.add('on'); });
        const m = pose(e.m, fin); for (let n = 1, k; n < 60 && gene(m); n++) { k = arr + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 4; if (k < 26 || k > d - 26) continue; fin[0] = bout[0] - (bout[0] - av[0]) / d * k; fin[1] = bout[1] - (bout[1] - av[1]) / d * k; m.style.left = fin[0] + 'px'; m.style.top = fin[1] + 'px'; }
        if (!anime) return;
        const T = C.slice(0, -1).concat([fin]); let tot = 0; const L = T.map((p, k) => (k ? (tot += Math.hypot(p[0] - T[k - 1][0], p[1] - T[k - 1][1])) : 0));
        anims.push(m.animate(T.map((p, k) => ({ transform: 'translate(-50%,-50%) translate(' + (p[0] - fin[0]) + 'px,' + (p[1] - fin[1]) + 'px)', offset: tot ? L[k] / tot : k / (T.length - 1) })), { duration: 420 * (T.length - 1) + 260, easing: 'cubic-bezier(.45,.05,.3,1)' }));
      });
    }

    // au téléphone, le schéma et son explication doivent tenir ensemble : on remonte la scène en haut de l'écran
    function cadre() { const a = $('.sm-sc').getBoundingClientRect(), b = $('.sm-tx').getBoundingClientRect(); if (b.bottom > innerHeight - 76 && a.top > 80) window.scrollBy({ top: Math.min(a.top - 70, b.bottom - innerHeight + 84), behavior: calme() ? 'auto' : 'smooth' }); }

    const change = () => { E = S.etapes(o); i = 0; choix = {}; options(); scene(); montre(); };
    el.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b || !el.contains(b)) return; const x = b.dataset;
      if (x.sm) { const s = +x.sm; if (s > 0 && i === E.length - 1) i = 0, choix = {}; else i = Math.max(0, Math.min(E.length - 1, i + s)); montre(s > 0 && i > 0); cadre(); }
      else if (x.va) { i = +x.va; montre(); }
      else if (x.rep) { if (choix[i + 1] == null) { choix[i + 1] = +x.rep; montre(); const n = $('[data-sm="1"]'); if (n) n.focus({ preventScroll: true }); } }
      else if (x.o) { o[x.o] = x.v; change(); const n = el.querySelector('[data-o="' + x.o + '"][data-v="' + x.v + '"]'); if (n) n.focus({ preventScroll: true }); }
      else if (x.poste) { o[x.poste] = o[x.poste] === '10' ? '20' : '10'; change(); const n = el.querySelector('[data-poste="' + x.poste + '"]'); if (n) n.focus({ preventScroll: true }); }
    });
    // le curseur garde l'étape en cours : on voit les octets changer sous ses yeux
    el.addEventListener('input', (ev) => { const r = ev.target.dataset && ev.target.dataset.r; if (!r) return; o[r] = +ev.target.value; ev.target.nextElementSibling.textContent = valeur(S.options.find((x) => x.id === r)); E = S.etapes(o); montre(); });
    options(); scene(); montre();
    let l0 = el.clientWidth; if (S.vue === 'plan' && window.ResizeObserver) new ResizeObserver(() => { if (el.clientWidth !== l0) { l0 = el.clientWidth; pastilles(E[i], false); } }).observe(el);
  }

  const figure = (id) => '<figure class="diag"><figcaption>À manipuler : ' + esc(D.S[id].titre.charAt(0).toLowerCase() + D.S[id].titre.slice(1)) + '</figcaption><div data-schema="' + id + '"></div></figure>';
  window.SchemasVue = { figure, monte: (racine) => racine.querySelectorAll('[data-schema]').forEach((e) => monte(e, e.dataset.schema)),
    page: (id) => { const S = D.S[id]; if (!S) return false; A().setView(A().tete(S.titre) + '<div data-schema="' + id + '"></div><h2>Et ensuite</h2><div class="liste">' + A().lig('#t/' + S.t + '/cours/1/' + S.chap, 'Lire le cours', esc(A().S && window.REV.themes[S.t].fiche[S.chap].h), { ic: 'book' }) + '</div><h2>Les autres schémas</h2><div class="liste">' + D.ORDRE.filter((x) => x !== id).map((x) => A().lig('#schema/' + x, esc(D.S[x].titre), '', { ic: 'expand' })).join('') + '</div>', 'Schéma'); window.SchemasVue.monte(document.getElementById('view')); return true; } };
})();
