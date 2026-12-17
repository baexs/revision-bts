/* Connexion facultative (Supabase). Ce fichier ne contient QUE des informations publiques :
   - url : adresse du projet Supabase (https://<identifiant>.supabase.co)
   - key : clé publique « anon » ou « publishable » (sb_publishable_…), protégée par les règles RLS.
   JAMAIS de clé « service_role », « sb_secret_… » ni de secret OAuth ici (un test le vérifie).
   Tant que url et key sont vides, la connexion est masquée et l'appli fonctionne comme avant.
   Le contenu entre accolades doit rester du JSON valide (relu par l'appli Windows et par les scripts). */
window.SYNC_CONFIG = {
  "url": "https://amkjspiktbgmnnabyuln.supabase.co",
  "key": "sb_publishable_iDrSeqGrtGt_CwV0yw84dQ_6n5Dd4Pm",
  "redirects": ["https://baexs.github.io/revision-bts/", "http://localhost:8765/"],
  "desktopRedirect": "https://baexs.github.io/revision-bts/connexion-appli.html",
  "providers": ["google", "github"]
};
