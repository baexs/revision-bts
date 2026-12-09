# Configurer la connexion facultative (Supabase + Google + GitHub)

La connexion sert **uniquement** à retrouver sa progression sur plusieurs appareils. Sans elle,
l’appli marche exactement comme avant. Ce guide se fait **une seule fois**, dans cet ordre.
Durée : environ 30 minutes.

> **Règle d’or** : seules deux informations publiques iront dans l’appli : l’**URL du projet** et
> la **clé publique** (*publishable* ou *anon*). Tout le reste (clé `service_role` / `sb_secret_…`,
> secrets Google et GitHub, mot de passe de la base) reste **uniquement** dans les tableaux de bord.
> Ne les colle jamais dans le code, un fichier du dépôt, un message ou une capture d’écran.
> (Un test de l’appli échoue si un secret apparaît dans le dépôt.)

Dans ce guide, remplace `<ref>` par l’identifiant de ton projet Supabase (il apparaît dans son URL,
par exemple `abcdefghijklmnop` dans `https://abcdefghijklmnop.supabase.co`).

## Les adresses exactes à utiliser

| À quoi ça sert | Adresse exacte |
|---|---|
| Retour de Google et de GitHub vers Supabase (« callback ») | `https://<ref>.supabase.co/auth/v1/callback` |
| Site de l’appli (Site URL de Supabase) | `https://baexs.github.io/revision-bts/` |
| Retour vers l’appli Windows | `revision-e4://auth/callback` |
| Tests sur ton PC (facultatif, à retirer ensuite) | `http://localhost:8765/` |

---

## Étape 1 — Créer le projet Supabase

1. Va sur <https://supabase.com>, crée un compte (bouton *Start your project*).
2. *New project* :
   - **Name** : `revision-e4` ;
   - **Database Password** : clique sur *Generate a password* et range-le dans ton gestionnaire de mots
     de passe (on n’en aura pas besoin dans l’appli) ;
   - **Region** : choisis une région **en Europe** (par exemple *West EU (Paris)* ou *Central EU
     (Frankfurt)*) : les données restent dans l’Union européenne (RGPD).
3. Attends la fin de la création (1 à 2 minutes).
4. Note l’**URL du projet** : *Project Settings → Data API* (ou *API*), champ **Project URL**
   (`https://<ref>.supabase.co`).

## Étape 2 — Créer la table et les règles de sécurité (SQL)

1. Menu de gauche : **SQL Editor** → *New query*.
2. Copie **tout** le contenu du fichier [`supabase/schema.sql`](../supabase/schema.sql) du dépôt, colle-le,
   puis clique sur **Run**. Le message attendu est *Success. No rows returned*.
3. Vérifie : **Table Editor** → table `progress` → le badge **RLS enabled** doit être affiché, avec
   4 règles (*policies*) : `progress_select_own`, `progress_insert_own`, `progress_update_own`,
   `progress_delete_own`.

Ce que fait ce script, en mots simples :

- une table `progress` avec **une ligne par compte** : l’identifiant du compte, la progression (JSON),
  la date de mise à jour ;
- **Row Level Security** forcée : un compte ne peut **lire, créer, modifier ou supprimer que sa propre
  ligne** ; sans connexion, on ne peut rien lire du tout ;
- une limite de **512 Ko** et une vérification du format de la progression ;
- la fonction `delete_my_account()` utilisée par le bouton *Supprimer mon compte et mes données* :
  elle efface le compte **de la personne connectée uniquement**, et sa ligne.

## Étape 3 — Créer l’application OAuth Google

1. Va sur <https://console.cloud.google.com/> et crée un projet (*Select a project → New project*),
   nom : `Révision E4`.
2. Menu **Google Auth Platform** (ou *APIs & Services → OAuth consent screen*) → *Get started* :
   - **App name** : `Révision E4` ; **User support email** : ton adresse ;
   - **Audience** : *External* ;
   - **Contact information** : ton adresse ; accepte la politique des données utilisateur.
3. **Data access** (*Scopes*) → *Add or remove scopes* : coche **uniquement** `openid`,
   `.../auth/userinfo.email` et `.../auth/userinfo.profile`. **Rien d’autre** (pas de Drive, pas de
   contacts).
4. **Clients** → *Create client* :
   - **Application type** : *Web application* ; **Name** : `Supabase Révision E4` ;
   - **Authorized JavaScript origins** : `https://baexs.github.io` ;
   - **Authorized redirect URIs** : `https://<ref>.supabase.co/auth/v1/callback` (exactement).
5. Clique sur *Create* : Google affiche un **Client ID** et un **Client secret**. Garde la fenêtre
   ouverte pour l’étape 5 (le secret ne va **que** dans Supabase).
6. **Audience** → *Publish app* (passer « en production ») pour que toute la classe puisse se
   connecter. Avec ces trois autorisations de base, Google ne demande pas de vérification spéciale.

L’appli Windows ouvre la connexion dans **le navigateur habituel de l’ordinateur**, jamais dans une
fenêtre intégrée : c’est ce que demandent les règles de Google.

## Étape 4 — Créer l’application OAuth GitHub

1. Va sur <https://github.com/settings/developers> → **OAuth Apps** → *New OAuth App*.
2. Remplis :
   - **Application name** : `Révision E4` ;
   - **Homepage URL** : `https://baexs.github.io/revision-bts/` ;
   - **Authorization callback URL** : `https://<ref>.supabase.co/auth/v1/callback` (exactement) ;
   - ne coche **pas** *Enable Device Flow*.
3. *Register application*, puis *Generate a new client secret*. Note le **Client ID** et le **Client
   secret** pour l’étape 5 (le secret ne va **que** dans Supabase).

Supabase ne demande à GitHub que l’adresse e-mail et le profil public : **aucun accès aux dépôts**.

## Étape 5 — Activer Google et GitHub dans Supabase

1. Supabase → **Authentication → Sign In / Providers** (ou *Providers*) :
   - **Email** : désactive-le (pas de mot de passe chez nous) ;
   - **Google** : *Enable*, colle le **Client ID** et le **Client secret** de l’étape 3, *Save* ;
   - **GitHub** : *Enable*, colle le **Client ID** et le **Client secret** de l’étape 4, *Save*.
   Laisse *Allow new users to sign up* activé : c’est ce qui permet la première connexion avec Google
   ou GitHub.
2. **Authentication → URL Configuration** :
   - **Site URL** : `https://baexs.github.io/revision-bts/` ;
   - **Redirect URLs** : ajoute **exactement** ces adresses, sans étoile :
     - `https://baexs.github.io/revision-bts/`
     - `revision-e4://auth/callback`
     - `http://localhost:8765/` (pour les tests sur ton PC ; tu pourras la retirer ensuite)

   Supabase refusera tout retour vers une autre adresse.

## Étape 6 — Me donner les deux informations publiques

*Project Settings → API Keys* (ou *Data API*) :

- l’**URL du projet** : `https://<ref>.supabase.co` ;
- la **clé publique** : *Publishable key* (`sb_publishable_…`) ou, à défaut, la clé **anon**
  (*Legacy API keys → anon public*).

Ne me donne **jamais** la clé *service_role* ni une clé `sb_secret_…` : elles contournent toutes les
règles de sécurité. Je les mettrai dans `sync-config.js` ; la CSP de l’appli n’autorisera alors que ce
domaine Supabase.

## Étape 7 — Vérifications après mise en service

- **Supabase → Advisors → Security Advisor** : aucun problème sur la table `progress`. Un
  avertissement sur `delete_my_account` (fonction *security definer* exécutable par les comptes
  connectés) est **attendu** : c’est voulu, elle ne supprime que le compte de la personne connectée.
- Connexion avec Google puis avec GitHub, sur le site **et** dans l’appli Windows.
- Deux comptes de test : le compte A ne doit voir que sa propre progression (la base le garantit, les
  tests automatiques le vérifient aussi).
- *Supprimer mon compte et mes données* : le compte disparaît de **Authentication → Users** et sa
  ligne de la table `progress`.

## En cas de fuite d’un secret

Si un secret a été publié par erreur (dépôt, message, capture) :

- **Google** : *Clients* → ton client → *Reset secret*, puis colle le nouveau dans Supabase.
- **GitHub** : *OAuth Apps* → ton appli → supprime l’ancien secret et génères-en un nouveau.
- **Supabase** : *Project Settings → API Keys* → fais tourner (*roll*) la clé secrète concernée.
