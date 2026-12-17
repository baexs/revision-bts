/* Content-Security-Policy de l'appli (balise meta de index.html, reprise par l'appli Windows).
   - scripts : uniquement les fichiers de l'appli + les scripts en ligne de index.html, autorisés
     un par un par leur empreinte SHA-256 (aucun script externe, aucun eval()).
   - 'wasm-unsafe-eval' : compilation WebAssembly des moteurs du Labo (Python, SQLite, Clang).
   - connect-src : l'appli elle-même et, si la connexion est configurée, le seul domaine Supabase du projet.
   Usage : require('./csp.js').build(html, contenuDeSyncConfig) puis inject(html, csp). */
const crypto = require('crypto');

function inlineScripts(html) {
  return [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
}
function supabaseOrigin(configSource) {
  const m = /SYNC_CONFIG\s*=\s*(\{[\s\S]*?\});/.exec(configSource || '');
  if (!m) return null;
  let cfg; try { cfg = JSON.parse(m[1]); } catch (e) { throw new Error('sync-config.js : le contenu entre accolades doit être du JSON valide'); }
  if (!cfg.url) return null;
  const u = new URL(cfg.url);
  if (u.protocol !== 'https:') throw new Error('sync-config.js : l’adresse Supabase doit être en https');
  return u.origin;
}
function build(html, configSource) {
  const hashes = inlineScripts(html).map((s) => "'sha256-" + crypto.createHash('sha256').update(s, 'utf8').digest('base64') + "'");
  const sb = supabaseOrigin(configSource);
  return [
    "default-src 'self'",
    "script-src 'self' " + hashes.join(' ') + " 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'" + (sb ? ' ' + sb : ''),
    "worker-src 'self'",
    "manifest-src 'self'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
}
function inject(html, csp) {
  const tag = '<meta http-equiv="Content-Security-Policy" content="' + csp + '">';
  if (/<meta http-equiv="Content-Security-Policy"[^>]*>/.test(html)) return html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, () => tag);
  return html.replace(/(<meta charset="[^"]*">)/i, (m) => m + '\n' + tag);
}
module.exports = { build, inject, inlineScripts, supabaseOrigin };
