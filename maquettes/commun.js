/* Maquettes de la refonte 3.0 : socle commun aux trois directions (contenu réel, gestes, transitions).
   Jamais publié : dossier supprimé avant la 3.0.0. */
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search), root = document.documentElement;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // thème clair ou sombre ; ?iphone simule l'encoche et la barre d'accueil pour les captures
  const sys = matchMedia('(prefers-color-scheme: dark)');
  const theme = (t) => { root.dataset.theme = t; };
  theme(Q.get('theme') || (sys.matches ? 'dark' : 'light'));
  if (Q.has('iphone')) { root.style.setProperty('--sat', '54px'); root.style.setProperty('--sab', '26px'); }

  const I = {
    jour: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3.6"/>',
    cours: '<path d="M12 6.5C10 5 7.4 4.4 4 4.5v13.4c3.4-.1 6 .6 8 2.1 2-1.5 4.6-2.2 8-2.1V4.5c-3.4-.1-6 .5-8 2z"/><path d="M12 6.5V20"/>',
    exos: '<path d="M4 20l1-4.5L16.6 3.9a1.9 1.9 0 0 1 2.7 0l.8.8a1.9 1.9 0 0 1 0 2.7L8.5 19z"/><path d="M14.5 6l3.5 3.5"/>',
    labo: '<path d="M9 3.5h6M10 3.5v5.6L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9.1V3.5"/><path d="M7.4 14.5h9.2"/>',
    moi: '<circle cx="12" cy="8.2" r="3.9"/><path d="M4.5 20.2c1-3.7 3.9-5.7 7.5-5.7s6.5 2 7.5 5.7"/>',
    plan: '<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M3.5 10.5h8M11.5 3.5v17M11.5 14.5h9"/>',
    cherche: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="M20.5 20.5l-4.8-4.8"/>',
    retour: '<path d="M14.5 5l-7 7 7 7"/>', ferme: '<path d="M6 6l12 12M18 6L6 18"/>', ok: '<path d="M5 12.8l4.6 4.6L19.2 7"/>',
    aide: '<path d="M9.2 9.2a2.9 2.9 0 1 1 4.3 2.6c-1 .6-1.5 1.2-1.5 2.4"/><path d="M12 17.6v.1"/><circle cx="12" cy="12" r="9"/>',
    oeil: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.9"/>',
    replie: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M9 4.5v15"/>', lune: '<path d="M20 14.2A8 8 0 0 1 9.8 4 8.2 8.2 0 1 0 20 14.2z"/>',
  };
  const ico = (n, c) => `<svg class="ic ${c || ''}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

  /* contenu réel : exercice iot-24, question a déjà réussie, question b en cours */
  const C = {
    enonce: `<p>Un capteur LoRaWAN envoie ces 6 octets :</p><p class="trame" aria-label="FF CE 9B 0C 6C 01">${'FF CE 9B 0C 6C 01'.split(' ').map((x) => `<code>${x}</code>`).join('')}</p>
<p>Format, <b>poids fort en premier</b>.</p>
<table><thead><tr><th>Octets</th><th>Contenu</th></tr></thead><tbody>
<tr><td>0 et 1</td><td>température, entier <b>signé</b> 16 bits, en dixièmes de °C</td></tr>
<tr><td>2</td><td>humidité, entier non signé, en demi-pourcents</td></tr>
<tr><td>3 et 4</td><td>tension de la pile, entier non signé, en mV</td></tr>
<tr><td>5</td><td>état : bit 0 = porte ouverte, bit 1 = pile faible</td></tr></tbody></table>`,
    qa: 'Décoder les quatre informations.',
    ra: '−5,0 °C, 77,5 %, 3,18 V, porte ouverte',
    qb: 'Écrire la fonction Python <code>decoder(data)</code> qui renvoie ces valeurs, <code>data</code> étant de type <code>bytes</code>.',
    code: 'def decoder(data):\n    return {\n        "temp": int.from_bytes(\n            data[0:2], "big", signed=True) / 10,\n        "hum": ',
  };
  const CARTES = [
    ['ip', 'Broadcast de 192.168.1.130/26', '192.168.1.191', 'Bloc 128, donc de 128 à 191.'],
    ['ip', 'Nombre d’hôtes dans un /26', '62', '2⁶ − 2 : on retire le réseau et le broadcast.'],
    ['proto', 'EtherType 0x0806', 'ARP', '0x0800 pour IPv4, 0x86DD pour IPv6.'],
    ['proto', 'IPv6 remplace ARP par…', 'NDP', 'Neighbor Discovery, porté par ICMPv6.'],
  ];
  const NOTES = [['Encore', '10 min'], ['Difficile', '1 jour'], ['Bien', '3 jours'], ['Facile', '8 jours']];

  function fill() {
    $$('[data-t]').forEach((e) => { e.innerHTML = C[e.dataset.t]; });
    $$('[data-i]').forEach((e) => { e.insertAdjacentHTML('afterbegin', ico(e.dataset.i)); });
    $$('textarea[data-code]').forEach((e) => { e.value = C.code; });
  }

  /* écrans : #accueil, #exercice, #carte, avec une transition qui relie les éléments */
  const show = (id) => { $$('[data-ecran]').forEach((e) => { e.hidden = e.dataset.ecran !== id; }); root.dataset.vue = id; window.scrollTo(0, 0); window.dispatchEvent(new Event('ecran')); };
  function route() {
    const id = ({ accueil: 1, exercice: 1, carte: 1 })[location.hash.slice(1)] ? location.hash.slice(1) : 'accueil';
    if (document.startViewTransition && !calm && root.dataset.vue) document.startViewTransition(() => show(id)); else show(id);
  }

  /* ressort interruptible : on peut reprendre l'élément en plein mouvement */
  function spring(get, set, to, v0, done, k, c) {
    let x = get(), v = v0 || 0, t = performance.now(), id = 0, live = true; k = k || 260; c = c || 26;
    if (calm) { set(to); done && done(); return () => {}; }
    const step = (n) => { if (!live) return; let dt = Math.min(0.032, (n - t) / 1000); t = n; for (let i = 0; i < 2; i++) { v += (-k * (x - to) - c * v) * dt / 2; x += v * dt / 2; } set(x); if (Math.abs(x - to) < 0.4 && Math.abs(v) < 8) { set(to); done && done(); } else id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step); return () => { live = false; cancelAnimationFrame(id); return v; };
  }

  function flash(box) {
    let n = 0, recto = true, x = 0, stop = () => {}; const card = $('.fc', box), inn = $('.fc-in', box), num = $('[data-num]', box);
    const paint = () => { const c = CARTES[n % CARTES.length]; card.dataset.theme = c[0]; $('[data-q]', card).textContent = c[1]; $('[data-q2]', card).textContent = c[1]; $('[data-r]', card).textContent = c[2]; $('[data-r]', card).style.setProperty('--n', c[2].length); $('[data-x]', card).textContent = c[3]; if (num) num.textContent = 7 + n; window.dispatchEvent(new CustomEvent('carte', { detail: n })); };
    const flip = (v) => { recto = v === undefined ? !recto : v; box.classList.toggle('verso', !recto); card.setAttribute('aria-pressed', String(!recto)); };
    const put = (v) => { x = v; card.style.transform = `translate3d(${v}px,${Math.abs(v) * 0.05}px,0) rotate(${v * 0.045}deg)`; box.style.setProperty('--dx', Math.max(-1, Math.min(1, v / 120))); };
    const next = (dir) => { stop(); const w = innerWidth; stop = spring(() => x, put, dir * w, dir * 900, () => { n++; inn.style.transition = 'none'; flip(true); paint(); put(0); void inn.offsetWidth; inn.style.transition = ''; if (!calm) card.animate([{ transform: 'scale(.94)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); }, 120, 20); };
    let d = null;
    card.addEventListener('pointerdown', (e) => { stop(); d = { x: e.clientX - x, x0: e.clientX, t: e.timeStamp, v: 0, l: e.clientX, m: false }; card.setPointerCapture(e.pointerId); });
    card.addEventListener('pointermove', (e) => { if (!d) return; if (Math.abs(e.clientX - d.x0) > 6) d.m = true; const dt = Math.max(1, e.timeStamp - d.t); d.v = 0.7 * d.v + 0.3 * (e.clientX - d.l) / dt * 1000; d.l = e.clientX; d.t = e.timeStamp; if (d.m) put(e.clientX - d.x); });
    const up = () => { if (!d) return; const k = d; d = null; if (!k.m) return flip(); if (!recto && (Math.abs(x) > 110 || Math.abs(k.v) > 700)) next(Math.sign(x || k.v)); else stop = spring(() => x, put, 0, k.v); };
    card.addEventListener('pointerup', up); card.addEventListener('pointercancel', up);
    card.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } });
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-note]'); if (b) next(+b.dataset.note === 0 ? -1 : 1); });
    paint(); if (Q.get('face') === 'verso') flip(false);
  }

  /* panneau du bas : se tire et se pousse, le doigt garde la main */
  function sheet(el) {
    const grip = $('[data-poignee]', el), snaps = () => (el.dataset.crans || '0,1').split(',').map((r) => +r * Math.max(0, el.offsetHeight - (+el.dataset.reste || 90)));
    let y = 0, stop = () => {}, d = null; const put = (v) => { y = v; el.style.transform = `translate3d(0,${v}px,0)`; };
    const nearest = (p) => snaps().reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a));
    const go = (to, v) => { stop(); stop = spring(() => y, put, to, v, null, 320, 32); };
    grip.addEventListener('pointerdown', (e) => { if (innerWidth >= 900) return; stop(); d = { y: e.clientY - y, l: e.clientY, t: e.timeStamp, v: 0, m: 0 }; grip.setPointerCapture(e.pointerId); });
    grip.addEventListener('pointermove', (e) => { if (!d) return; d.m += Math.abs(e.clientY - d.l); const dt = Math.max(1, e.timeStamp - d.t); d.v = 0.7 * d.v + 0.3 * (e.clientY - d.l) / dt * 1000; d.l = e.clientY; d.t = e.timeStamp; const v = e.clientY - d.y; put(v < 0 ? v / 4 : v); });
    const up = () => { if (!d) return; const k = d; d = null; if (k.m < 6) { const s = snaps(); go(y > s[0] + 4 ? s[0] : s[s.length - 1]); } else go(nearest(y + k.v * 0.18), k.v); };
    grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
    const init = () => { stop(); if (innerWidth >= 900) { el.style.transform = ''; y = 0; } else put(snaps()[+el.dataset.debut || 0] || 0); };
    addEventListener('ecran', () => setTimeout(init)); addEventListener('resize', init); init();
  }

  window.M = { $, $$, Q, ico, spring, NOTES, CARTES, calm };
  addEventListener('DOMContentLoaded', () => {
    fill(); $$('[data-flash]').forEach(flash); show(({ exercice: 1, carte: 1 })[location.hash.slice(1)] ? location.hash.slice(1) : 'accueil'); $$('[data-feuille]').forEach(sheet);
    addEventListener('hashchange', route);
    $$('[data-nuit]').forEach((b) => b.addEventListener('click', () => theme(root.dataset.theme === 'dark' ? 'light' : 'dark')));
    document.fonts.ready.then(() => dispatchEvent(new Event('ecran')));
  });
})();
