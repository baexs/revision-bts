/* Page de retour de la connexion depuis l'appli Windows (connexion-appli.html).
   Supabase y renvoie le navigateur avec ?code=… (PKCE : ce code est inutilisable sans le secret
   gardé par l'appli). La page le transmet à l'appli par revision-e4://auth/callback, efface le code
   de la barre d'adresse et de l'historique, puis affiche un message : plus d'onglet qui charge sans fin. */
(function () {
  'use strict';
  var APP = 'revision-e4://auth/callback';
  var q = new URLSearchParams(location.search);
  var code = q.get('code') || '';
  var failed = !!q.get('error') || !/^[A-Za-z0-9._~-]{8,512}$/.test(code);
  // le code ne reste ni dans la barre d'adresse ni dans l'historique du navigateur
  try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignoré */ }
  var target = failed ? APP + '?error=1' : APP + '?code=' + encodeURIComponent(code);
  code = '';

  document.getElementById('wait').hidden = true;
  document.getElementById(failed ? 'ko' : 'ok').hidden = false;
  document.getElementById(failed ? 'again-ko' : 'again').setAttribute('href', target);
  ['close', 'close-ko'].forEach(function (id) {
    document.getElementById(id).addEventListener('click', function () { window.close(); });
  });

  // ouvre l'appli (le navigateur peut demander « Ouvrir Révision E4 ? »)
  location.href = target;
  // tentative de fermeture : la plupart des navigateurs la refusent pour un onglet qu'ils n'ont pas
  // ouvert par script ; le message ci-dessus reste alors affiché
  setTimeout(function () { try { window.close(); } catch (e) { /* ignoré */ } }, 8000);
})();
