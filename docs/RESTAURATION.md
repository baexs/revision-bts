# Revenir en arrière

Ce guide explique comment récupérer une version qui marchait, sans rien effacer de l'historique.

## Les sauvegardes qui existent

| Sauvegarde | Où | Contenu |
|---|---|---|
| Tag `sauvegarde-2027-01-01` | GitHub et ton PC | l'application 2.1.0, exactement comme publiée |
| Branche `sauvegarde-2027-01-01-v2.1.0` | GitHub et ton PC | la même chose, sous forme de branche |
| Tag `sauvegarde-2027-01-01-avant-refonte` | GitHub et ton PC | l'application 2.5.0, juste avant la refonte 3.0 |
| Branche `sauvegarde-2027-01-01-v2.5.0` | GitHub et ton PC | la même chose, sous forme de branche |
| Tag `sauvegarde-2027-01-01-avant-local` | GitHub et ton PC | l'application 3.0.0, juste avant la 3D |
| Branche `sauvegarde-2027-01-01-v3.0.0` | GitHub et ton PC | la même chose, sous forme de branche |
| Dossier `revision-sauvegarde-2027-01-01` | sur ton Bureau, à côté de `revision` | tout le projet, **y compris `cours/`** qui n'est pas dans git |

Les sauvegardes suivantes portent le même genre de nom, avec leur date. Pour les voir toutes :

```powershell
git tag --list "sauvegarde-*"
```

Un tag de sauvegarde ne commence **jamais** par `v` : un tag `v…` lance la compilation Windows.
Les versions publiées (`v2.1.0`, `v2.0.1`…) servent aussi de points de retour.

## Cas 1 : une version publiée a un problème

On ne supprime rien. On publie une **nouvelle** version qui remet l'ancien contenu. C'est obligatoire
pour l'appli Windows : elle n'installe une mise à jour que si le numéro **augmente**.

Exemple : la 2.3.0 est cassée, on veut revenir au contenu de la 2.2.0.

1. Ouvre PowerShell dans le dossier du projet.

```powershell
cd "$HOME\Desktop\revision"
```

2. Vérifie qu'il n'y a pas de travail en cours (la commande ne doit rien lister).

```powershell
git status --short
```

3. Remets les fichiers de la bonne version. L'historique reste intact.

```powershell
git restore --source v2.2.0 --staged --worktree .
```

4. Dans `changelog.json`, ajoute en haut un bloc `2.3.1` qui dit simplement « Retour à la version
   précédente, le temps de corriger un problème ». Garde les anciens blocs.
5. Dans `package.json` et `package-lock.json`, remets le numéro de la version cassée (`2.3.0`), sinon
   l'étape 7 ne part pas du bon numéro.
6. Enregistre.

```powershell
git add -A
```

```powershell
git commit -m "Retour au contenu de la 2.2.0"
```

7. Lance les tests, puis crée la version.

```powershell
npm test
```

```powershell
npm version 2.3.1 -m "2.3.1"
```

8. Envoie le tout. Le site se met à jour en quelques minutes, l'appli Windows au prochain lancement.

```powershell
git push origin main
```

```powershell
git push origin v2.3.1
```

**La progression des élèves ne bouge pas** : elle est dans leur navigateur (ou leur compte), pas dans
ces fichiers. Attention quand même si la version cassée avait changé le *format* de la progression :
le changelog le dirait, et il faut alors corriger vers l'avant au lieu de revenir en arrière.

## Cas 2 : juste regarder ou essayer une ancienne version

Ceci crée un dossier à part, sans toucher au projet.

```powershell
git worktree add "$HOME\Desktop\revision-ancienne" sauvegarde-2027-01-01
```

Quand tu as fini :

```powershell
git worktree remove "$HOME\Desktop\revision-ancienne"
```

## Cas 3 : le dossier du projet est abîmé ou supprimé

1. Ne supprime pas le dossier abîmé : renomme-le (par exemple `revision-abime`).
2. Copie `revision-sauvegarde-2027-01-01` et renomme la copie `revision`. Garde l'original.
3. Dans ce dossier, récupère ce qui a été publié depuis, puis réinstalle les outils.

```powershell
git pull
```

```powershell
npm ci
```

Si la sauvegarde locale a disparu aussi, tout est sur GitHub sauf `cours/` :

```powershell
git clone https://github.com/baexs/revision-bts.git "$HOME\Desktop\revision"
```

`cours/` n'existe **que** sur ton PC et dans le dossier de sauvegarde : mets une copie de ce dossier sur
une clé USB ou un disque externe.

## Cas 4 : la base Supabase (comptes et progressions)

Le code et la base sont séparés : revenir en arrière dans git ne change rien dans Supabase.

Avant **toute** modification de la base, exporte la table `progress` :

1. Ouvre le projet sur <https://supabase.com/dashboard>.
2. **SQL Editor** → nouvelle requête → `select * from public.progress;` → **Run**.
3. Au-dessus des résultats : **Export** → **Download CSV**. Si l'éditeur a limité le nombre de lignes,
   choisis **No limit** avant de relancer.
4. Vérifie que le nombre de lignes du fichier correspond à `select count(*) from public.progress;`.
5. Range le fichier **hors** du dossier `revision` (par exemple `Documents\sauvegardes-supabase`).

Ce fichier contient les données des élèves : il ne va **jamais** dans le dépôt, ni dans un message. Supprime-le
quand la modification est validée.

La structure de la base (table, règles de sécurité, fonctions) est dans `supabase/schema.sql`, qu'on peut
relancer sans risque pour les données.
