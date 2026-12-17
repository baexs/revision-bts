# Configurer la connexion facultative (Supabase + Google + GitHub)

La connexion sert **uniquement** à retrouver sa progression sur plusieurs appareils. Sans elle,
l’appli marche exactement comme avant. Ce guide se fait **une seule fois**, dans cet ordre.
Durée : environ 30 minutes.

> **Règle d’or** : seules deux informations publiques iront dans l’appli : l’**URL du projet** et
> la **clé publique** (*publishable* ou *anon*). Tout le reste (clé `service_role` / `sb_secret_…`,
> secrets Google et GitHub, mot de passe de la base) reste **uniquement** dans les tableaux de bord.
> Ne les colle jamais dans le code, un fichier du dépôt, un message ou une capture d’écran.
> (Un test de l’appli échoue si un secret apparaît dans le dépôt.)

## 100 % gratuit : aucune carte bancaire

Tout ce guide utilise **uniquement des offres gratuites**. Si un écran te demande une carte bancaire ou
un moyen de paiement, **c’est que tu n’es pas au bon endroit : arrête-toi et ne remplis rien.**

| Service | Offre | Ce qu’il faut savoir |
|---|---|---|
| **Supabase** | *Free* (0 €) | 50 000 comptes actifs par mois, base de 500 Mo (une progression fait au plus 512 Ko : largement assez pour la classe), 2 projets gratuits. **Le projet se met en pause après 1 semaine sans aucune utilisation** (vacances) : voir l’encadré plus bas. |
| **Google Cloud** (connexion Google) | gratuit | La connexion « Se connecter avec Google » ne demande **aucun compte de facturation**. N’accepte **pas** l’« essai gratuit » / *Free trial* ni *Activate billing* : ils demandent une carte. |
| **GitHub** (connexion GitHub) | gratuit | Une *OAuth App* est gratuite sur un compte GitHub normal. |
| **GitHub Pages** (le site) | gratuit | Déjà utilisé pour l’appli (dépôt public). |

> **Si la synchronisation s’arrête après des vacances** : le projet Supabase gratuit s’est mis en pause
> (l’étape 8 l’évite en grande partie).
> Les élèves ne perdent rien (leur progression reste sur leur appareil, l’appli affiche « Erreur de
> synchro » et réessaie toute seule). Ouvre <https://supabase.com/dashboard>, choisis le projet et clique
> sur **Restore project** (gratuit). Quelques minutes plus tard, tout se resynchronise automatiquement.

Dans ce guide, remplace `<ref>` par l’identifiant de ton projet Supabase (il apparaît dans son URL,
par exemple `abcdefghijklmnop` dans `https://abcdefghijklmnop.supabase.co`).

## Les adresses exactes à utiliser

| À quoi ça sert | Adresse exacte |
|---|---|
| Retour de Google et de GitHub vers Supabase (« callback ») | `https://<ref>.supabase.co/auth/v1/callback` |
| Site de l’appli (Site URL de Supabase) | `https://baexs.github.io/revision-bts/` |
| Retour vers l’appli Windows (page qui rouvre l’appli par `revision-e4://`) | `https://baexs.github.io/revision-bts/connexion-appli.html` |
| Tests sur ton PC (facultatif, à retirer ensuite) | `http://localhost:8765/` |

---

## Étape 1 — Créer le projet Supabase

1. Va sur <https://supabase.com>, crée un compte (bouton *Start your project*).
   Si Supabase te demande de créer une **organisation**, choisis le plan **Free — $0/month**
   (jamais *Pro* ni *Team*) : aucune carte n’est demandée.
2. *New project* :
   - **Name** : `revision-e4` ;
   - **Database Password** : clique sur *Generate a password* et range-le dans ton gestionnaire de mots
     de passe (on n’en aura pas besoin dans l’appli) ;
   - **Region** : choisis une région **en Europe** (par exemple *West EU (Paris)* ou *Central EU
     (Frankfurt)*) : les données restent dans l’Union européenne (RGPD) ;
   - **Compute size** (s’il est affiché) : laisse **Nano / Free**. Ne coche aucune option payante
     (*add-ons*, *PITR*, *Custom domain*, *IPv4*).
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

> **Erreur `FATAL: 28P01: password authentication failed for user "postgres"` au clic sur Run ?**
> Ce n’est pas le script : le tableau de bord n’arrive pas à se connecter à ta base.
> 1. Si le projet vient d’être créé, attends qu’il soit prêt (plus de *Setting up project* sur la page
>    d’accueil du projet, 2 à 5 minutes), recharge la page (F5) et relance **Run**.
> 2. Si l’erreur continue : **Project Settings** → **Database** → **Reset database password**
>    (ou bouton **Connect** en haut → *Reset database password*). Clique sur *Generate a password*, valide,
>    attends une minute, recharge la page puis relance **Run**. Ce mot de passe ne sert ni à l’appli ni à
>    moi : garde-le pour toi (gestionnaire de mots de passe) et **ne le mets jamais dans le dépôt**.
> 3. Si le projet est en pause (*Paused*), clique sur **Restore project** et attends qu’il redémarre.
>
> Le script peut être relancé autant de fois que nécessaire : il ne crée que ce qui manque et remplace
> les règles à l’identique, sans rien effacer.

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
   nom : `Révision E4`. Si un bandeau propose *Start free trial* / *Essai gratuit* ou *Activate
   billing*, **ferme-le** : c’est inutile ici et cela demande une carte bancaire. Si Google demande un
   « compte de facturation » pour le projet, choisis *No billing account* / *Aucun*.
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
     - `https://baexs.github.io/revision-bts/connexion-appli.html` (retour de l’appli Windows)
     - `http://localhost:8765/` (pour les tests sur ton PC ; tu pourras la retirer ensuite)

   Supabase refusera tout retour vers une autre adresse.

> **Après la connexion, tu arrives sur `localhost:3000` (« Rien ne s’exécute sur localhost:3000 ») ?**
> C’est l’adresse par défaut de Supabase : la *Site URL* ou les *Redirect URLs* ci-dessus ne sont pas
> enregistrées. Vérifie-les, clique sur **Save**, puis relance la connexion depuis l’appli.
>
> **Avec GitHub, tu restes sur ton tableau de bord GitHub au lieu de revenir dans l’appli ?**
> Ça arrive quand on se connecte à GitHub par une étape intermédiaire (« Continue with Google »,
> double authentification). Tu es maintenant connecté à GitHub : retourne dans l’appli et clique de
> nouveau sur *Continuer avec GitHub*, puis sur **Authorize**.

## Étape 6 — Me donner les deux informations publiques

*Project Settings → API Keys* (ou *Data API*) :

- l’**URL du projet** : `https://<ref>.supabase.co` ;
- la **clé publique** : *Publishable key* (`sb_publishable_…`) ou, à défaut, la clé **anon**
  (*Legacy API keys → anon public*).

Ne me donne **jamais** la clé *service_role* ni une clé `sb_secret_…` : elles contournent toutes les
règles de sécurité. Je les mettrai dans `sync-config.js` ; la CSP de l’appli n’autorisera alors que ce
domaine Supabase.

## Étape 7 — Vérifications après mise en service

- **Supabase → Advisors → Security Advisor** : aucun problème sur la table `progress`. Une seule
  alerte est **attendue et acceptée** : `authenticated_security_definer_function_executable` sur
  `public.delete_my_account()` (voir l’encadré ci-dessous).
- Connexion avec Google puis avec GitHub, sur le site **et** dans l’appli Windows.
- Deux comptes de test : le compte A ne doit voir que sa propre progression (la base le garantit, les
  tests automatiques le vérifient aussi).
- *Supprimer mon compte et mes données* : le compte disparaît de **Authentication → Users** et sa
  ligne de la table `progress`.

### Pourquoi l’alerte du linter sur `delete_my_account` est acceptée

Le linter de Supabase signale toute fonction *security definer* (qui s’exécute avec les droits de son
propriétaire) appelable par un compte connecté, parce qu’une telle fonction **mal écrite** pourrait
laisser quelqu’un agir sur les données des autres. Ici c’est **voulu** : le bouton *Supprimer mon compte
et mes données* doit pouvoir effacer le compte dans `auth.users`, ce qu’un compte connecté n’a pas le
droit de faire lui-même. La seule autre solution serait un serveur ou une *Edge Function* utilisant la
clé `service_role`, donc un secret de plus à protéger.

La fonction reste sûre parce que :

1. elle **ne prend aucun argument** : impossible de lui donner l’identifiant de quelqu’un d’autre ;
2. elle ne supprime **que `auth.uid()`**, c’est-à-dire le compte de la personne connectée (et refuse si
   personne n’est connecté) ;
3. son `search_path` est **vide** (`''`) et tous les noms sont écrits en entier (`public.progress`,
   `auth.users`) : on ne peut pas la détourner avec une table ou une fonction piège ;
4. le droit de l’exécuter est **retiré à `public` et `anon`** et donné **seulement à `authenticated`**.

Pour le vérifier dans le projet : **SQL Editor** → *New query*, colle cette requête (elle ne modifie
rien) puis **Run**. Toutes les colonnes `ok_…` doivent valoir `true`.

```sql
select
  p.oid::regprocedure                                          as fonction,
  p.pronargs = 0                                               as ok_sans_argument,
  p.prosecdef                                                  as security_definer,
  coalesce(p.proconfig, '{}') = array['search_path=""']        as ok_search_path_vide,
  p.proacl is not null and not exists (
    select 1 from aclexplode(p.proacl) a
    where a.grantee = 0 and a.privilege_type = 'EXECUTE')      as ok_revoque_public,
  not has_function_privilege('anon', p.oid, 'EXECUTE')         as ok_refuse_anon,
  has_function_privilege('authenticated', p.oid, 'EXECUTE')    as ok_autorise_authenticated,
  regexp_replace(pg_get_functiondef(p.oid), '\s+', ' ', 'g')
    ~ 'uid uuid := auth\.uid\(\);.*delete from public\.progress where user_id = uid; delete from auth\.users where id = uid;'
                                                               as ok_supprime_seulement_auth_uid,
  p.proacl::text                                               as droits
from pg_proc p
where p.oid = 'public.delete_my_account()'::regprocedure;
```

## Étape 8 — Éviter la mise en pause du projet (conseillé)

Supabase met en pause un projet gratuit qui reçoit trop peu de requêtes sur 7 jours (il prévient par
e-mail environ une semaine avant). Un petit workflow GitHub appelle la base régulièrement.

1. **SQL Editor** → *New query* : colle ce bloc (il est aussi à la fin de `supabase/schema.sql`) → **Run**.

   ```sql
   create or replace function public.keepalive()
   returns timestamptz
   language sql
   stable
   security invoker
   set search_path = ''
   as $$ select pg_catalog.now() $$;

   revoke execute on function public.keepalive() from public;
   grant execute on function public.keepalive() to anon;
   ```

   La fonction ne lit ni n’écrit aucune donnée : elle renvoie seulement l’heure du serveur.
2. **GitHub** → dépôt `revision-bts` → **Settings** → **Secrets and variables** → **Actions** → onglet
   *Secrets* → **New repository secret**, deux fois :
   - **Name** `SUPABASE_URL`, **Secret** : l’URL du projet (`https://<ref>.supabase.co`) ;
   - **Name** `SUPABASE_PUBLISHABLE_KEY`, **Secret** : la clé publique `sb_publishable_…`
     (jamais la clé `service_role` ni une clé `sb_secret_…`).
3. **Actions** → *Supabase keepalive* → **Run workflow** pour tester : le job doit être vert
   (« Réponse HTTP 200 »). Ensuite il tourne tout seul deux fois par jour (06:17 et 18:17 UTC) ; s’il échoue, GitHub t’envoie un e-mail.

**Règle des 60 jours de GitHub** : dans un dépôt public, les workflows planifiés sont désactivés
automatiquement après 60 jours **sans activité sur le dépôt** (aucun commit, etc. ; les exécutions du
workflow lui-même ne comptent pas). Pour l’éviter :
- pousse au moins un commit tous les 2 mois (une nouvelle version de l’appli suffit) ;
- s’il a été désactivé : **Actions** → *Supabase keepalive* → **Enable workflow**, puis **Run workflow** ;
- dernier filet de sécurité : l’e-mail d’avertissement de Supabase une semaine avant la pause
  (ouvrir le projet dans le tableau de bord suffit alors à le réveiller).

## En cas de fuite d’un secret

Si un secret a été publié par erreur (dépôt, message, capture) :

- **Google** : *Clients* → ton client → *Reset secret*, puis colle le nouveau dans Supabase.
- **GitHub** : *OAuth Apps* → ton appli → supprime l’ancien secret et génères-en un nouveau.
- **Supabase** : *Project Settings → API Keys* → fais tourner (*roll*) la clé secrète concernée.
