/* =====================================================================
   Connexion facultative et synchronisation (Supabase Auth + table « progress »)
   - Sans configuration (sync-config.js vide) ou sans connexion : rien ne change,
     la progression reste dans le localStorage « btsE4rev.v1 ».
   - Connexion Google ou GitHub en PKCE. Site : retour uniquement vers une adresse
     de la liste blanche. Appli Windows : navigateur du système + protocole revision-e4://.
   - Envoi automatique regroupé, hors ligne pris en charge, fusion par élément.
   ===================================================================== */
(function () {
  'use strict';
  var CFG = window.SYNC_CONFIG || {}, Core = window.SyncCore;
  var K = { meta: 'btsE4sync.meta', snap: 'btsE4sync.snap', linked: 'btsE4sync.linked', backup: 'btsE4sync.backup', last: 'btsE4sync.last', popup: 'btsE4sync.popup' };
  var DESK = !!(window.desktop && window.desktop.auth && location.protocol === 'app:');
  var DESK_RETURN = 'https://baexs.github.io/revision-bts/connexion-appli.html';   // page de retour (transmet le code par revision-e4://)
  // appli ajoutée à l'écran d'accueil d'un iPhone/iPad (propriété propre à iOS)
  var IOS_HOME = !DESK && window.navigator && window.navigator.standalone === true;
  var DELAY = 6000, RETRY = 60000, REFRESH = 120000, POPUP_TTL = 10 * 60000;
  var SYNC = window.SYNC = { status: 'off', user: null, configured: false, last: 0, error: '', notice: '', desktop: DESK, iosHome: IOS_HOME, popupReturn: false };
  var listeners = [], app = null, client = null, tPush = null, tRetry = null, running = false, dirty = false, meta = {}, snap = null;

  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } return null; }
  function lsJSON(k) { try { return JSON.parse(ls(k) || 'null'); } catch (e) { return null; } }

  /* ---------- la configuration ne doit contenir QUE des éléments publics ---------- */
  function jwtRole(k) { try { var p = k.split('.')[1]; return JSON.parse(atob(p.replace(/-/g, '+').replace(/_/g, '/'))).role; } catch (e) { return null; } }
  function publicKey(k) {
    if (typeof k !== 'string' || !k) return false;
    if (/^sb_secret_/.test(k)) return false;
    if (/^sb_publishable_[\w-]+$/.test(k)) return true;
    return jwtRole(k) === 'anon';
  }
  function projectUrl(u) { try { var x = new URL(u); return x.protocol === 'https:' && (x.pathname === '/' || x.pathname === '') && !x.search && !x.hash ? x.origin : null; } catch (e) { return null; } }
  var ORIGIN = projectUrl(CFG.url);
  SYNC.configured = !!(ORIGIN && publicKey(CFG.key) && window.supabase && Core && location.protocol !== 'file:');
  if (CFG.key && !publicKey(CFG.key)) { console.error('sync-config.js : la clé fournie n’est pas une clé publique (anon / publishable). Connexion désactivée.'); }

  /* ---------- adresse de retour : liste blanche stricte ---------- */
  function redirectTo() {
    if (DESK) return CFG.desktopRedirect === DESK_RETURN ? DESK_RETURN : null;
    // l'appli installée (PWA) démarre sur …/index.html (start_url du manifeste) : même page que …/
    // On ne retire QUE ce nom de fichier exact ; paramètres et ancre sont ignorés ; le résultat doit
    // être égal, caractère pour caractère, à une adresse de la liste blanche (aucun joker).
    var here = location.origin + location.pathname.replace(/\/index\.html$/, '/');
    return (CFG.redirects || []).indexOf(here) >= 0 ? here : null;
  }
  SYNC.redirectTo = redirectTo;

  function setStatus(s, err) { SYNC.status = s; SYNC.error = err || ''; listeners.forEach(function (fn) { try { fn(s); } catch (e) { /* ignoré */ } }); }
  SYNC.onStatus = function (fn) { listeners.push(fn); fn(SYNC.status); };

  /* ---------- document local (progression + labo) et suivi des modifications ---------- */
  function localDoc() { var d = app.get(); return Core.makeDoc(d.state, d.lab, meta); }
  function retrack(doc) { var r = Core.track(doc, null, Object.assign({}, doc.meta || meta), Date.now()); meta = r.meta; snap = r.snap; ls(K.meta, JSON.stringify(meta)); ls(K.snap, JSON.stringify(snap)); }
  SYNC.changed = function () {
    if (!SYNC.configured || !app) return;
    var r = Core.track(localDoc(), snap, meta, Date.now());
    meta = r.meta; snap = r.snap;
    if (r.changed) { ls(K.meta, JSON.stringify(meta)); ls(K.snap, JSON.stringify(snap)); if (SYNC.user) { dirty = true; schedule(DELAY); } }
  };
  function schedule(ms) { clearTimeout(tPush); tPush = setTimeout(function () { SYNC.syncNow(); }, ms); }

  /* ---------- démarrage ---------- */
  SYNC.attach = function (hooks) {
    app = hooks;
    if (!SYNC.configured) { setStatus('off'); return; }
    meta = lsJSON(K.meta) || {}; snap = lsJSON(K.snap);
    var r = Core.track(localDoc(), snap, meta, Date.now()); meta = r.meta; snap = r.snap;
    ls(K.meta, JSON.stringify(meta)); ls(K.snap, JSON.stringify(snap));
    SYNC.last = +ls(K.last) || 0;
    client = window.supabase.createClient(ORIGIN, CFG.key, {
      auth: { flowType: 'pkce', detectSessionInUrl: !DESK, persistSession: true, autoRefreshToken: true, storageKey: 'btsE4auth' }
    });
    setStatus('out');
    client.auth.onAuthStateChange(function (event, session) {
      // pas d'appel réseau directement dans ce rappel (recommandation Supabase) : on diffère
      setTimeout(function () { onSession(event, session); }, 0);
    });
    if (DESK) window.desktop.auth.onCallback(function (r) {
      if (!r || r.error) { app.toast('Connexion annulée ou refusée'); return; }
      client.auth.exchangeCodeForSession(r.code).then(function (res) { if (res.error) app.toast('Connexion impossible : ' + res.error.message); });
    });
    window.addEventListener('online', function () { if (SYNC.user) SYNC.syncNow(); });
    window.addEventListener('offline', function () { if (SYNC.user) setStatus('offline'); });
    document.addEventListener('visibilitychange', function () {
      if (!SYNC.user) return;
      if (document.visibilityState === 'hidden') { SYNC.changed(); if (dirty) SYNC.syncNow(); }   // y compris les labos, enregistrés à part
      if (document.visibilityState === 'visible' && Date.now() - SYNC.last > REFRESH) SYNC.syncNow();
    });
    var q = new URLSearchParams(location.search);
    if (q.get('error')) { app.toast('Connexion refusée'); cleanUrl(); }
    // autre fenêtre de la même appli connectée (fenêtre de connexion iPhone) : si BroadcastChannel manque
    window.addEventListener('storage', function (e) {
      if (e.key === 'btsE4auth' && e.newValue && !SYNC.user && !SYNC.popupReturn) client.auth.getSession().then(function (r) { var s = r && r.data && r.data.session; if (s) onSession('SIGNED_IN', s); });
    });
    if (!DESK && q.get('code')) {
      var started = +ls(K.popup) || 0;
      SYNC.popupReturn = started > 0 && Date.now() - started < POPUP_TTL;   // fenêtre ouverte par l'appli iPhone
      client.auth.initialize().then(function (res) {
        cleanUrl();                                                        // le code ne reste jamais dans l'adresse
        if (res && res.error) return failed(res.error);
        // supabase-js n'échange le code QUE s'il trouve le secret PKCE dans ce stockage : sinon, ni session
        // ni erreur. Code reçu sans session = connexion commencée dans une autre fenêtre (Safari ≠ écran d'accueil).
        return client.auth.getSession().then(function (g) {
          if (!(g && g.data && g.data.session)) return failed({ name: 'AuthPKCECodeVerifierMissingError', message: 'code verifier absent' });
          if (SYNC.popupReturn) { ls(K.popup, null); popupDone(); }
        });
      });
    }
  };
  function failed(e) {
    ls(K.popup, null); SYNC.popupReturn = false;
    var lost = e.name === 'AuthPKCECodeVerifierMissingError' || /code verifier/i.test(String(e.message));
    SYNC.notice = lost
      ? 'La connexion s’est terminée dans une autre fenêtre que celle où tu l’as commencée. Sur iPhone, Safari et l’appli ajoutée à l’écran d’accueil ne partagent pas leurs données. Recommence « Continuer avec Google » ou « Continuer avec GitHub » depuis cette fenêtre-ci.'
      : 'Connexion impossible pour le moment. Réessaie dans un instant.';
    setStatus('out'); location.hash = '#compte';
  }
  function cleanUrl() { try { if (/[?&](code|error|state)=/.test(location.search)) history.replaceState(history.state, '', location.pathname + location.hash); } catch (e) { /* ignoré */ } }
  // fenêtre de connexion ouverte par l'appli iPhone : la session est enregistrée (stockage commun),
  // l'appli est prévenue par supabase-js (BroadcastChannel) ; cette fenêtre ne synchronise rien et se ferme
  function popupDone() {
    var d = document.createElement('div'); d.className = 'palette'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.hidden = false;
    var box = document.createElement('div'); box.className = 'pal-box askbox';
    var h = document.createElement('h2'); h.style.marginTop = '0'; h.textContent = 'Connexion réussie';
    var p = document.createElement('p'); p.textContent = 'Tu peux fermer cette fenêtre et revenir dans l’appli Révision E4.';
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn pri'; b.textContent = 'Fermer cette fenêtre';
    b.addEventListener('click', function () { try { window.close(); } catch (e) { /* refusé */ } });
    box.appendChild(h); box.appendChild(p); box.appendChild(b); d.appendChild(box); document.body.appendChild(d);
    setTimeout(function () { try { window.close(); } catch (e) { /* refusé */ } }, 800);
  }

  function onSession(event, session) {
    var u = session && session.user;
    if (!u) { SYNC.user = null; setStatus('out'); return; }
    var first = !SYNC.user || SYNC.user.id !== u.id;
    var um = u.user_metadata || {};
    SYNC.user = { id: u.id, email: u.email || '', provider: (u.app_metadata && u.app_metadata.provider) || '', name: String(um.user_name || um.preferred_username || '') };
    SYNC.notice = '';
    if (app && app.wait) app.wait(false);
    if (SYNC.popupReturn) { setStatus('ok'); return; }                  // la fenêtre principale s'en charge
    if (first) SYNC.syncNow({ first: ls(K.linked) !== u.id });
  }

  /* ---------- synchronisation : récupérer, fusionner, renvoyer ---------- */
  function uid() { return SYNC.user && SYNC.user.id; }
  function fetchRemote() {
    return client.from('progress').select('data, updated_at').eq('user_id', uid()).maybeSingle().then(function (r) {
      if (r.error) throw r.error;
      if (!r.data) return null;
      var v = Core.validate(r.data.data);
      if (!v.ok) { var e = new Error('Données du compte illisibles (' + v.reason + ')'); e.fatal = true; throw e; }
      return r.data.data;
    });
  }
  function upload(doc) {
    var v = Core.validate(doc);
    if (!v.ok) { var e = new Error(v.reason === 'taille' ? 'Progression trop volumineuse pour être synchronisée (512 Ko au plus)' : 'Format invalide'); e.fatal = true; return Promise.reject(e); }
    return client.from('progress').upsert({ user_id: uid(), data: doc }, { onConflict: 'user_id' }).then(function (r) { if (r.error) throw r.error; });
  }
  SYNC.syncNow = function (opt) {
    opt = opt || {};
    if (!SYNC.configured || !uid()) return Promise.resolve(false);
    if (running) { dirty = true; return Promise.resolve(false); }
    clearTimeout(tPush); clearTimeout(tRetry);
    if (navigator.onLine === false) { setStatus('offline'); dirty = true; return Promise.resolve(false); }
    running = true; setStatus('syncing');
    var local = localDoc(), remote = null;
    return fetchRemote().then(function (rd) {
      remote = rd;
      if (!remote) return { doc: local };
      var res = Core.merge(local, remote);
      if (opt.first && Core.needsConfirm(local, remote, res.stats)) {
        return app.ask(res.stats).then(function (choice) {
          ls(K.backup, JSON.stringify({ at: Date.now(), device: local, account: remote }));
          if (choice === 'local') return { doc: Core.makeDoc(local.state, local.lab, bump(local.meta)) };
          if (choice === 'remote') return { doc: Core.merge(Core.makeDoc({}, {}, {}), remote).doc };   // copie nettoyée (clés interdites retirées)
          if (choice === 'merge') return res;
          return { cancel: true };
        });
      }
      return res;
    }).then(function (res) {
      if (res.cancel) { running = false; return SYNC.logout().then(function () { return false; }); }
      var doc = res.doc;
      if (!Core.sameContent(doc, local)) { app.set(doc); }
      retrack(doc);
      var p = (!remote || !Core.sameContent(doc, remote) || opt.force) ? upload(doc) : Promise.resolve();
      return p.then(function () {
        dirty = false; SYNC.last = Date.now(); ls(K.last, String(SYNC.last)); ls(K.linked, uid());
        running = false; setStatus('ok');
        if (dirty) schedule(DELAY);
        return true;
      });
    }).catch(function (e) {
      running = false; dirty = true;
      var offline = navigator.onLine === false || /fetch|network|Failed/i.test(String(e && e.message));
      setStatus(offline ? 'offline' : 'error', e && e.fatal ? e.message : (offline ? '' : 'Synchronisation impossible pour le moment'));
      if (!(e && e.fatal)) tRetry = setTimeout(function () { SYNC.syncNow(); }, RETRY);
      return false;
    });
  };
  // « garder cet appareil » : ses éléments deviennent les plus récents
  function bump(m) { var o = {}, now = Date.now(); Object.keys(m || {}).forEach(function (p) { o[p] = m[p] < 0 ? -now : now; }); return o; }

  /* ---------- connexion / déconnexion ---------- */
  var NAMES = { google: 'Google', github: 'GitHub' };
  function providerEnabled(provider) {
    if (navigator.onLine === false) return Promise.reject(new Error('Hors ligne : connecte-toi à Internet pour te connecter'));
    return fetch(ORIGIN + '/auth/v1/settings', { headers: { apikey: CFG.key }, cache: 'no-store', credentials: 'omit' })
      .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
      .catch(function () { throw new Error('Service de connexion injoignable pour le moment, réessaie plus tard'); })
      .then(function (s) {
        if (!(s && s.external && s.external[provider] === true)) throw new Error('La connexion avec ' + NAMES[provider] + ' n’est pas encore activée');
      });
  }
  // Vérifications communes (aucune fenêtre n'est ouverte si elles échouent)
  function prepare(provider) {
    if (!SYNC.configured) throw new Error('Connexion non activée');
    if ((CFG.providers || []).indexOf(provider) < 0 || ['google', 'github'].indexOf(provider) < 0) throw new Error('Fournisseur non autorisé');
    var to = redirectTo();
    if (!to) throw new Error('Cette adresse n’est pas autorisée pour la connexion');
    return to;
  }
  // iPhone, appli de l'écran d'accueil : une redirection normale partirait dans une vue Safari qui
  // n'a pas le secret PKCE. On ouvre donc, PENDANT le toucher (avant toute attente), une fenêtre de
  // l'appli ; la connexion s'y déroule et y revient, avec le même stockage que l'appli.
  function openPopup() {
    var popup = null;
    if (IOS_HOME) { try { popup = window.open('about:blank', '_blank'); } catch (e) { popup = null; } }
    if (popup) ls(K.popup, String(Date.now()));
    return popup;
  }
  function startLogin(provider, to, popup) {
    // sélecteur de compte à chaque connexion (Google et GitHub acceptent prompt=select_account) :
    // après une déconnexion, on ne se reconnecte jamais au même compte sans le choisir
    var opts = { redirectTo: to, queryParams: { prompt: 'select_account' } };
    if (DESK || popup) opts.skipBrowserRedirect = true;
    // avant de quitter l'appli : le fournisseur est-il activé dans le projet ? (évite une page d'erreur brute)
    return providerEnabled(provider).then(function () {
      return client.auth.signInWithOAuth({ provider: provider, options: opts });
    }).then(function (r) {
      if (r.error) throw r.error;
      if (popup) { popup.location.href = r.data.url; if (app && app.wait) app.wait(true); return; }
      if (DESK) return window.desktop.auth.open(r.data.url).then(function (ok) { if (!ok) throw new Error('Ouverture du navigateur refusée'); });
    }).catch(function (e) {
      if (popup) { try { popup.close(); } catch (x) { /* ignoré */ } ls(K.popup, null); }
      throw e;
    });
  }
  SYNC.login = function (provider) {
    var to; try { to = prepare(provider); } catch (e) { return Promise.reject(e); }
    if (app && app.flush) app.flush();
    return startLogin(provider, to, openPopup());
  };
  // « Changer de compte » : déconnexion de cet appareil puis nouvelle connexion avec le sélecteur
  SYNC.switchAccount = function (provider) {
    var to; try { to = prepare(provider); } catch (e) { return Promise.reject(e); }
    if (app && app.flush) app.flush();
    var popup = openPopup();                                             // pendant le toucher (iPhone)
    return SYNC.logout().then(function () { return startLogin(provider, to, popup); });
  };
  SYNC.logout = function () {
    if (!client) return Promise.resolve();
    clearTimeout(tPush); clearTimeout(tRetry);
    return client.auth.signOut({ scope: 'local' }).catch(function () { /* déjà déconnecté */ }).then(function () {
      SYNC.user = null; ls(K.linked, null); setStatus('out');
    });
  };
  SYNC.deleteAccount = function () {
    if (!uid()) return Promise.reject(new Error('Non connecté'));
    return client.rpc('delete_my_account').then(function (r) {
      if (r.error) throw r.error;
      return SYNC.logout();
    });
  };
  SYNC.exportData = function () {
    var out = { app: 'btsE4rev', exportedAt: new Date().toISOString(), account: SYNC.user ? { id: SYNC.user.id, email: SYNC.user.email, provider: SYNC.user.provider } : null, device: localDoc(), cloud: null };
    if (!uid()) return Promise.resolve(out);
    return fetchRemote().then(function (r) { out.cloud = r; return out; }, function () { return out; });
  };
})();
