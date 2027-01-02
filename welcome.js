/* =====================================================================
   Écran de bienvenue (une seule fois par appareil, mémorisé en local)
   - jamais affiché si l'appareil est déjà connecté ;
   - la connexion reste FACULTATIVE : « Continuer sans compte » a la même taille et le même poids
     visuel que Google / GitHub, et ne contacte aucun serveur ;
   - logique pure (testée sous Node) ; l'affichage et le clavier sont branchés dans app.js.
   ===================================================================== */
(function (root) {
  'use strict';
  var KEY = 'btsE4welcome.v2';
  var STEPS = 3;

  // Logos officiels simplifiés, en SVG intégré (aucune image chargée depuis un autre domaine)
  var LOGO = {
    google: '<svg class="lg" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
    github: '<svg class="lg" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>'
  };

  // les cinq onglets, dans l'ordre de la barre : la visite et la navigation disent la même chose
  var ONGLETS = [
    ['jour', 'Aujourd’hui', 'Une seule chose à faire : continuer là où tu en étais.'],
    ['cours', 'Cours', 'Les douze thèmes de l’E4, la physique, les maths, l’anglais et la culture générale.'],
    ['exos', 'S’exercer', 'Exercices corrigés, quiz, cartes et sujets blancs.'],
    ['flask', 'Labo', 'Réseau, code, Linux, trames et objets connectés, corrigés automatiquement.'],
    ['moi', 'Moi', 'Ta progression, les dates de tes épreuves, tes notes et les réglages.']
  ];
  // une baie en exemple : trois exercices réussis, un à revoir, deux à faire
  var LEDS = ['ok', 'ok', 'ko', 'ok', 'non', 'non'];

  // À afficher ? (jamais si déjà vu sur cet appareil, jamais si l'appareil est connecté)
  function shouldShow(get, connected) {
    if (connected) return false;
    try { return !get(KEY); } catch (e) { return false; }   // stockage indisponible : on ne dérange pas
  }
  function markSeen(set) { try { set(KEY, String(Date.now())); } catch (e) { /* ignoré */ } }

  function dots(step) {
    var h = '<div class="wb-dots" aria-hidden="true">';
    for (var i = 0; i < STEPS; i++) h += '<i' + (i === step ? ' class="on"' : '') + '></i>';
    return h + '</div>';
  }

  // Contenu d'une étape (texte fixe : aucune donnée de l'utilisateur n'y entre)
  function html(step, o) {
    o = o || {};
    var ico = o.ico || function () { return ''; };
    var h = '<div class="wb-top"><span class="wb-count" aria-live="polite">Étape ' + (step + 1) + ' sur ' + STEPS + '</span>' +
      '<button type="button" class="btn ghost wb-skip" data-w="skip">Passer</button></div><div class="wb-step">';
    if (step === 0) {
      h += '<div class="bandeau lu wb-baie" aria-hidden="true"><b>DNS et DHCP</b><div class="leds" style="--n:6">' + LEDS.map(function (c, i) { return '<i class="' + c + '" style="--k:' + i + '"></i>'; }).join('') + '</div></div>' +
        '<h2 id="welT">Bienvenue dans Révision E4</h2>' +
        '<p class="lead">Tout le BTS CIEL option A au même endroit. L’appli te dit quoi réviser aujourd’hui, et te mène jusqu’au jour de tes épreuves.</p>' +
        '<p>La salle, c’est ta progression. Chaque baie est un chapitre : son bandeau s’allume quand tu as lu le cours. Chaque voyant est un exercice, turquoise s’il est réussi, corail s’il est à revoir.</p>' +
        '<p class="muted small">Gratuit, sans publicité, utilisable sans connexion. Si tu t’en servais déjà, ta progression est conservée.</p>';
    } else if (step === 1) {
      h += '<h2 id="welT">Cinq onglets, c’est tout</h2><ul class="wb-news">';
      ONGLETS.forEach(function (n) { h += '<li>' + ico(n[0]) + '<span><b>' + n[1] + '</b><small>' + n[2] + '</small></span></li>'; });
      h += '</ul>';
    } else {
      h += '<h2 id="welT">Retrouve ta progression partout</h2>' +
        '<p>Avec un compte Google ou GitHub que tu as déjà, ta progression te suit sur tous tes appareils. <b>C’est facultatif</b> : sans compte, tout reste sur cet appareil, exactement comme avant.</p>';
      if (o.configured) {
        h += '<div class="wb-choices">' +
          '<button type="button" class="btn wb-choice" data-w="google">' + LOGO.google + 'Continuer avec Google</button>' +
          '<button type="button" class="btn wb-choice" data-w="github">' + LOGO.github + 'Continuer avec GitHub</button>' +
          '<button type="button" class="btn wb-choice" data-w="nologin">Continuer sans compte</button>' +
          '</div>' +
          (o.desktop ? '<p class="muted small">La connexion s’ouvrira dans ton navigateur habituel.</p>' : '');
      } else {
        h += '<p class="muted small">La connexion n’est pas disponible dans cette version de l’appli : ta progression reste sur cet appareil.</p>' +
          '<div class="wb-choices"><button type="button" class="btn wb-choice" data-w="nologin">Continuer</button></div>';
      }
      h += '<p class="small"><a href="#confidentialite" data-w="privacy">Ce qui est stocké, où, et comment tout supprimer</a></p>';
    }
    h += '</div><div class="wb-foot">' + dots(step) + '<span class="sp"></span>' +
      (step > 0 ? '<button type="button" class="btn" data-w="prev">Retour</button>' : '') +
      (step < STEPS - 1 ? '<button type="button" class="btn pri" data-w="next" data-autofocus>' + (step === 0 ? 'Découvrir' : 'Suivant') + '</button>' : '') +
      '</div>';
    return h;
  }

  // Effet de chaque bouton. d = { render, close, seen, login(provider), go(hash) }
  function act(a, st, d) {
    switch (a) {
      case 'next': st.step = Math.min(st.step + 1, STEPS - 1); d.render(); return 'next';
      case 'prev': st.step = Math.max(st.step - 1, 0); d.render(); return 'prev';
      case 'skip': case 'nologin': d.seen(); d.close(); return a;            // aucun appel réseau
      case 'google': case 'github': d.seen(); d.close(); d.login(a); return a;
      case 'privacy': d.seen(); d.close(); d.go('#confidentialite'); return a;
      default: return null;
    }
  }

  var API = { KEY: KEY, STEPS: STEPS, LOGO: LOGO, ONGLETS: ONGLETS, shouldShow: shouldShow, markSeen: markSeen, html: html, act: act };
  if (typeof module === 'object' && module.exports) module.exports = API; else root.Welcome = API;
})(typeof window !== 'undefined' ? window : globalThis);
