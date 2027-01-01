/* =====================================================================
   Gestes et mouvements : ressort interruptible, feuille qui monte du bas
   et se ferme en glissant, carte que l'on pousse du doigt.
   Aucune donnée de l'élève ici : seulement des éléments et des chiffres.
   ===================================================================== */
(function (root) {
  'use strict';
  const calme = () => !!(root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const large = () => innerWidth >= 900;

  /* Ressort : part de la position et de la vitesse actuelles, et peut être repris à tout moment.
     Renvoie une fonction qui l'arrête et donne la vitesse atteinte. */
  function ressort(lire, poser, vers, v0, fin, raideur, frein) {
    let x = lire(), v = v0 || 0, t = performance.now(), id = 0, actif = true;
    const k = raideur || 260, c = frein || 26;
    if (calme()) { poser(vers); if (fin) fin(); return () => 0; }
    const pas = (n) => {
      if (!actif) return;
      const dt = Math.min(0.032, Math.max(0, (n - t) / 1000)); t = n;
      for (let i = 0; i < 2; i++) { v += (-k * (x - vers) - c * v) * dt / 2; x += v * dt / 2; }
      if (Math.abs(x - vers) < 0.4 && Math.abs(v) < 8) { actif = false; poser(vers); if (fin) fin(); return; }
      poser(x); id = requestAnimationFrame(pas);
    };
    id = requestAnimationFrame(pas);
    return () => { actif = false; cancelAnimationFrame(id); return v; };
  }

  // vitesse du doigt, lissée (px par seconde)
  function suivi(axe) {
    let l = 0, t = 0, v = 0;
    return {
      debut(e) { l = e[axe]; t = e.timeStamp; v = 0; },
      bouge(e) { const dt = Math.max(1, e.timeStamp - t); v = 0.7 * v + 0.3 * (e[axe] - l) / dt * 1000; l = e[axe]; t = e.timeStamp; },
      fin(e) { return e.timeStamp - t > 90 ? 0 : v; },
    };
  }

  /* ---------- feuille : monte du bas sur téléphone, fenêtre centrée sur PC ---------- */
  // Une feuille ouverte occupe une étape d'historique : le geste « retour » la ferme. Cette étape est rendue
  // à la fermeture, sauf si une autre feuille la reprend aussitôt (question puis confirmation).
  let ouverte = null, enRecul = false;
  const marque = () => !!(history.state && history.state.feuille);
  function rend() {
    if (ouverte || enRecul || !marque()) return;
    enRecul = true;
    addEventListener('popstate', () => { enRecul = false; if (ouverte) ouverte.empile(); }, { once: true });
    history.back();
  }
  // étape restée vide (on est parti ailleurs depuis une feuille) : on la saute
  addEventListener('popstate', () => { if (!ouverte && !enRecul && marque()) history.back(); });
  function feuille(o) {
    if (ouverte) ouverte.ferme({ vite: true });
    const avant = document.activeElement, voile = document.createElement('div'), el = document.createElement('section');
    voile.className = 'voile'; el.className = 'feuille'; el.tabIndex = -1;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'feT');
    el.innerHTML = '<div class="fe-p"></div><div class="fe-t"><h2 id="feT"></h2><button type="button" class="rond" data-ferme aria-label="Fermer"><svg class="i" aria-hidden="true"><use href="#i-x"/></svg></button></div><div class="fe-c"></div>';
    el.querySelector('h2').textContent = o.titre || ''; const corps = el.querySelector('.fe-c'); corps.innerHTML = o.html || '';
    document.body.append(voile, el); document.documentElement.classList.add('feuille-on');
    let y = 0, stop = () => 0, fermee = false;
    const haut = () => el.offsetHeight + 20;
    const poser = (v) => { y = v; el.style.transform = large() ? '' : 'translate3d(0,' + Math.max(-40, v) + 'px,0)'; voile.style.setProperty('--o', String(Math.max(0, Math.min(1, 1 - v / haut())))); };
    const retire = () => { voile.remove(); el.remove(); };
    function ferme(p) {
      if (fermee) return; fermee = true; ouverte = null; p = p || {};
      document.documentElement.classList.remove('feuille-on'); document.removeEventListener('keydown', clavier, true); removeEventListener('popstate', recul);
      if (!p.nav && !p.recul) setTimeout(rend, 0);
      stop(); el.inert = true; el.removeAttribute('aria-modal');
      if (p.vite || calme() || large()) retire(); else ressort(() => y, poser, haut(), p.v || 0, retire, 210, 28);
      if (o.fermee) o.fermee();
      if (!p.nav && avant && avant.focus && document.contains(avant)) { try { avant.focus({ preventScroll: true }); } catch (e) { /* élément parti */ } }
    }
    // le geste « retour » du téléphone ferme la feuille au lieu de quitter l'écran
    const recul = () => ferme({ recul: true });
    const empile = () => { try { if (!marque()) history.pushState({ feuille: 1 }, ''); addEventListener('popstate', recul); } catch (e) { /* page locale : pas d'historique */ } };
    if (!enRecul) empile();
    function clavier(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ferme(); return; }
      if (e.key !== 'Tab') return;
      const f = [...el.querySelectorAll('button,a[href],input,select,textarea,summary')].filter((x) => !x.disabled && x.offsetParent !== null); if (!f.length) return;
      const a = document.activeElement;
      if (!el.contains(a)) { e.preventDefault(); f[0].focus(); } else if (e.shiftKey && (a === f[0] || a === el)) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
    document.addEventListener('keydown', clavier, true);
    if (o.dur) el.querySelector('.fe-t [data-ferme]').remove();       // choix important : pas de fermeture par mégarde
    else voile.addEventListener('click', () => ferme());
    el.addEventListener('click', (e) => { if (e.target.closest('[data-ferme]')) ferme(); else { const a = e.target.closest('a[href^="#"]'); if (a) { ferme({ nav: true, vite: true }); if (marque()) { e.preventDefault(); location.replace(a.getAttribute('href')); } } } });
    // glisser : par la poignée et le titre, ou par le contenu quand il est déjà tout en haut
    const s = suivi('clientY'); let d = null;
    const lache = (e) => { if (!d) return; d = null; const v = s.fin(e); if (!o.dur && (y > 110 || v > 650)) ferme({ v }); else stop = ressort(() => y, poser, 0, v, null, 320, 32); };
    for (const g of [el.querySelector('.fe-p'), el.querySelector('.fe-t')]) {
      g.addEventListener('pointerdown', (e) => { if (large() || e.target.closest('button')) return; stop(); d = { y: e.clientY - y }; s.debut(e); g.setPointerCapture(e.pointerId); });
      g.addEventListener('pointermove', (e) => { if (!d) return; s.bouge(e); const v = e.clientY - d.y; poser(v < 0 ? v / 5 : v); });
      g.addEventListener('pointerup', lache); g.addEventListener('pointercancel', lache);
    }
    let t0 = null;
    corps.addEventListener('touchstart', (e) => { t0 = !large() && corps.scrollTop <= 0 && e.touches.length === 1 ? { y: e.touches[0].clientY, x: e.touches[0].clientX } : null; }, { passive: true });
    corps.addEventListener('touchmove', (e) => {
      if (!t0) return; const p = e.touches[0], dy = p.clientY - t0.y; const f = { clientY: p.clientY, timeStamp: e.timeStamp };
      if (!d) { if (dy < 8 || Math.abs(p.clientX - t0.x) > dy) { if (dy < -4) t0 = null; return; } stop(); d = { y: p.clientY - y }; s.debut(f); }
      e.preventDefault(); s.bouge(f); poser(Math.max(0, p.clientY - d.y));
    }, { passive: false });
    const finT = (e) => { t0 = null; lache({ timeStamp: e.timeStamp }); };
    corps.addEventListener('touchend', finT); corps.addEventListener('touchcancel', finT);
    if (large()) poser(0); else { poser(haut()); stop = ressort(() => y, poser, 0, 0, null, 250, 29); }
    (el.querySelector('[data-autofocus]') || el).focus({ preventScroll: true });
    ouverte = { el, corps, ferme, empile, titre: (t) => { el.querySelector('h2').textContent = t; } };
    return ouverte;
  }

  /* ---------- carte à balayer. o = { touche(), peut(), sort(sens), bouge(−1..1) } ---------- */
  function balaye(carte, o) {
    let x = 0, stop = () => 0, d = null; const s = suivi('clientX');
    const poser = (v) => { x = v; carte.style.transform = v ? 'translate3d(' + v + 'px,' + Math.abs(v) * 0.05 + 'px,0) rotate(' + v * 0.04 + 'deg)' : ''; if (o.bouge) o.bouge(Math.max(-1, Math.min(1, v / 120))); };
    const part = (sens, v) => { stop(); carte.style.pointerEvents = 'none'; if (calme()) { o.sort(sens); return; } const but = sens * (innerWidth / 2 + carte.offsetWidth * 0.75); let fait = false; const fin = () => { if (!fait) { fait = true; o.sort(sens); } }; stop = ressort(() => x, (p) => { poser(p); if (Math.abs(p) > Math.abs(but) * 0.82) { stop(); fin(); } }, but * 1.3, v || sens * 900, fin, 120, 19); };
    carte.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('button,a')) return; stop(); d = { x: e.clientX - x, x0: e.clientX, y0: e.clientY, m: false }; s.debut(e); });
    carte.addEventListener('pointermove', (e) => {
      if (!d) return; s.bouge(e);
      if (!d.m && Math.abs(e.clientX - d.x0) > 7 && Math.abs(e.clientX - d.x0) > Math.abs(e.clientY - d.y0)) { d.m = true; try { carte.setPointerCapture(e.pointerId); } catch (err) { /* pointeur déjà parti */ } }
      if (d.m) { const v = e.clientX - d.x; poser(o.peut() ? v : v / 4); }
    });
    const fin = (e) => {
      if (!d) return; const k = d, v = s.fin(e); d = null;
      if (!k.m) { if (e.type === 'pointerup' && Math.abs(e.clientY - k.y0) < 8) o.touche(); return; }
      if (o.peut() && (Math.abs(x) > 105 || (Math.abs(v) > 650 && Math.sign(v) === Math.sign(x)))) part(Math.sign(x), v); else stop = ressort(() => x, poser, 0, v);
    };
    carte.addEventListener('pointerup', fin); carte.addEventListener('pointercancel', fin);
    return { part };
  }

  // nombre qui monte jusqu'à sa valeur (bilan de séance, note d'examen)
  function monte(el, vers, dec) {
    const ecrit = (v) => { el.textContent = v.toFixed(dec || 0).replace('.', ','); };
    if (calme() || !vers) { ecrit(vers); return; }
    const t0 = performance.now(), pas = (n) => { const p = Math.min(1, (n - t0) / 900), e = 1 - Math.pow(1 - p, 4); if (!document.contains(el)) return; ecrit(vers * e); if (p < 1) requestAnimationFrame(pas); };
    ecrit(0); requestAnimationFrame(pas);
  }

  root.UI = { ressort, feuille, balaye, monte, calme, large, ferme: (p) => { if (ouverte) ouverte.ferme(p); }, ouverte: () => ouverte };
})(window);
