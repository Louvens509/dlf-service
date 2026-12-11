# DLF-Service

DLF-Service est une application web de gestion commerciale : produits et stock, ventes, clients, factures,
fournisseurs et tableau de bord. Elle est écrite avec Laravel (PHP 8.4) et React, et utilise une base MariaDB.

Ce dépôt contient tout ce qu'il faut pour la lancer avec Docker. C'est le projet final du cours
« Virtualisation et conteneurisation avec Docker » (BTI, groupe 5).

## 1. Comment c'est organisé

L'application est découpée en trois services, un par conteneur :

| Service | Image | Rôle | Port ouvert sur la machine |
|---|---|---|---|
| `dlf-web` | `dlf-service-web:1.0` (construite à partir de `nginx:alpine`) | Serveur web, seule porte d'entrée | `127.0.0.1:8081` |
| `dlf-app` | `dlf-service-app:1.0` (construite à partir de `php:8.4-fpm-alpine`) | L'application Laravel (PHP-FPM) | aucun |
| `dlf-db` | `mariadb:11.4` (image officielle) | La base de données | aucun |

Le chemin d'une visite : navigateur → `dlf-web` → `dlf-app` → `dlf-db`.

- Deux réseaux séparent les services : `dlf-reseau-web` (web et application) et `dlf-reseau-db`
  (application et base, réseau interne sans accès à Internet). Le serveur web ne voit jamais la base.
- Les données de la base sont dans le volume nommé `dlf-db-donnees` : elles restent même si les conteneurs
  sont supprimés.
- Le fichier `compose.yaml` décrit tout cela. Le fichier `Dockerfile` fabrique les deux images personnalisées.

## 2. Ce qu'il faut avant de commencer

- **Docker Desktop** (Windows ou macOS), ou Docker Engine avec le plugin Compose v2 (Linux).
  Testé avec Docker Desktop 4.100.1, moteur 29.9.3 et Docker Compose v5.7.1 sous Windows 11.
- Le port **8081** libre sur la machine.
- Une connexion Internet pour la première construction (téléchargement des images de base et des
  dépendances PHP et JavaScript). Les fois suivantes, Docker réutilise ce qu'il a déjà.
- Environ 2 Go d'espace disque.

Il n'est pas nécessaire d'installer PHP, Composer, Node.js ou MariaDB : tout se passe dans les conteneurs.

## 3. Installation pas à pas

Les commandes ci-dessous sont pour PowerShell (Windows). Sous Linux ou macOS, remplacer `Copy-Item` par `cp`.

**1. Récupérer le projet** depuis son dépôt GitHub (https://github.com/Louvens509/dlf-service), puis
ouvrir un terminal dans le dossier qui contient `compose.yaml` :

```powershell
git clone https://github.com/Louvens509/dlf-service.git
cd dlf-service
```

**2. Créer les deux fichiers de configuration** à partir des modèles :

```powershell
Copy-Item .env.db.example .env.db
Copy-Item .env.docker.example .env.docker
```

**3. Choisir les mots de passe.** Ouvrir `.env.db` (par exemple avec `notepad .env.db`) et remplir :

- `MARIADB_ROOT_PASSWORD` : le mot de passe de l'administrateur de MariaDB ;
- `MARIADB_PASSWORD` : le mot de passe de l'utilisateur `dlf` utilisé par l'application.

Puis ouvrir `.env.docker` et mettre dans `DB_PASSWORD` **exactement le même mot de passe** que
`MARIADB_PASSWORD`.

**4. Construire les images :**

```powershell
docker compose build
```

La première fois, cela prend plusieurs minutes (téléchargement des dépendances, compilation de l'extension
PHP `intl` : jusqu'à 20 minutes avec une connexion lente). Les fois suivantes, Docker réutilise son cache.
Pour éviter de construire : récupérer les images publiées sur Docker Hub (partie 9).

**5. Créer la clé de chiffrement de Laravel :**

```powershell
docker compose run --rm --no-deps dlf-app php artisan key:generate --show
```

La commande affiche une ligne qui commence par `base64:`. La copier en entier dans `.env.docker`, après
`APP_KEY=`.

**6. Démarrer l'application :**

```powershell
docker compose up -d --wait
```

`--wait` attend que les trois services soient en bonne santé. Au premier démarrage, l'application crée les
tables et les données de démonstration : compter une à deux minutes.

**7. Ouvrir http://localhost:8081** et se connecter avec un des comptes de démonstration ci-dessous.

## 4. Comptes de démonstration

Ils sont créés automatiquement quand `DLF_SEED=true` dans `.env.docker` (valeur du modèle).

| Rôle | Adresse e-mail | Mot de passe |
|---|---|---|
| Administrateur | `demo@stock.test` | `demo1234` |
| Vendeur | `vendeur@stock.test` | `demo1234` |
| Client | `client@stock.test` | `demo1234` |

Ce sont des comptes fictifs, pour la démonstration seulement. Pour une vraie utilisation, mettre
`DLF_SEED=false` avant le premier démarrage et créer ses propres comptes.

## 5. Commandes utiles

Toutes ces commandes se lancent dans le dossier `Louvensky-app`.

| Commande | Ce qu'elle fait |
|---|---|
| `docker compose up -d --wait` | Démarre tout en arrière-plan et attend que ce soit prêt |
| `docker compose ps` | Montre l'état et la santé (`healthy`) de chaque service |
| `docker compose logs -f dlf-app` | Affiche les journaux de l'application en direct (Ctrl+C pour quitter) |
| `docker compose exec dlf-app php artisan about` | Lance une commande dans le conteneur de l'application |
| `docker compose stop` puis `docker compose start` | Arrête puis relance les conteneurs sans les supprimer |
| `docker compose restart dlf-app` | Redémarre un seul service |
| `docker compose down` | Arrête et supprime les conteneurs et les réseaux. **Les données restent** dans le volume |
| `docker compose up -d --build` | Reconstruit les images après une modification du code, puis redémarre |
| `docker compose config --no-env-resolution` | Affiche la configuration complète, sans afficher les mots de passe |

**Attention :** `docker compose down -v` supprime aussi le volume, donc **toutes les données** de la base.

## 6. Sauvegarder et restaurer la base

Sauvegarde dans le dossier `sauvegardes` (exclu de Git et des images, car il contient les vraies données) :

```powershell
New-Item -ItemType Directory -Force sauvegardes
cmd /c 'docker compose exec -T dlf-db sh -c "mariadb-dump --no-tablespaces -u dlf -p$MARIADB_PASSWORD dlf_service" > sauvegardes\dlf-service.sql'
```

Restauration (remplace le contenu actuel de la base par celui de la sauvegarde) :

```powershell
cmd /c 'docker compose exec -T dlf-db sh -c "mariadb -u dlf -p$MARIADB_PASSWORD dlf_service" < sauvegardes\dlf-service.sql'
```

Le mot de passe est lu dans le conteneur : il n'apparaît pas dans la commande. `cmd /c` sert à garder le
fichier intact (les redirections `>` et `<` de PowerShell 5.1 changent son encodage). Procédure testée à
l'Étape 8 (`docs/etape-8`).

## 7. Sécurité

- Aucun mot de passe ni aucune clé n'est écrit dans le `Dockerfile`, dans `compose.yaml` ou dans les images.
  Ils sont dans `.env.docker` et `.env.db`, deux fichiers exclus de Git (`.gitignore`) et de la construction
  des images (`.dockerignore`). Seuls les modèles `.example`, sans valeurs, sont publiés.
- Le fichier `.env.example` est le modèle de Laravel pour travailler sans Docker. Avec Docker, ce sont
  `.env.docker.example` et `.env.db.example` qui servent.
- Un seul port est ouvert : `8081`, et seulement pour la machine elle-même (`127.0.0.1`).
- Aucun service ne tourne en administrateur (root) : PHP-FPM tourne avec `www-data`, les processus Nginx qui
  répondent aux visiteurs avec `nginx`, MariaDB avec `mysql`.
- Les trois conteneurs sont en lecture seule (`read_only`), sans privilèges particuliers (`cap_drop: ALL`,
  `no-new-privileges`) et avec une limite de mémoire. Les données ne sont écrites que dans le volume.
- La base est sur un réseau interne, sans accès à Internet, et invisible pour le serveur web.
- Images officielles uniquement, avec une version fixée (`mariadb:11.4`, `nginx:1.31-alpine`, `php:8.4-...`).
- Ne jamais partager la sortie de `docker compose config` sans `--no-env-resolution` : elle contiendrait les
  mots de passe.
- Pour vérifier qu'aucun vrai secret n'a fui dans le projet ou les images (les valeurs ne sont jamais
  affichées) :

```powershell
powershell -ExecutionPolicy Bypass -File scripts\verifier-secrets.ps1
```

## 8. En cas de problème

| Ce qu'on voit | Cause probable | Solution |
|---|---|---|
| `Bind for 127.0.0.1:8081 failed: port is already allocated` | Un autre programme utilise déjà le port 8081 (`docker ps --filter publish=8081` ou `Get-NetTCPConnection -LocalPort 8081`) | Arrêter ce programme, ou changer `127.0.0.1:8081:80` en `127.0.0.1:8082:80` dans `compose.yaml`. Puis **recréer** le conteneur : `docker compose up -d --wait --force-recreate dlf-web` |
| `dlf-web` reste `unhealthy` après un conflit de port, `docker port dlf-web` ne montre rien | Le conteneur a été créé pendant le conflit, son réseau est incomplet | `docker compose up -d --wait --force-recreate dlf-web` |
| Erreur 502, `dlf-app` reste en `health: starting`, les journaux disent `Connection refused` | `DB_HOST` remplacé par `127.0.0.1` ou `localhost` dans `.env.docker` : dans un conteneur, c'est le conteneur lui-même | Retirer cette ligne (la valeur de l'image, `dlf-db`, est la bonne), puis `docker compose up -d --wait` |
| `dlf-app` reste `unhealthy`, les journaux disent `Access denied for user 'dlf'` | `DB_PASSWORD` (`.env.docker`) différent de `MARIADB_PASSWORD` (`.env.db`) | Mettre le même mot de passe, puis `docker compose up -d` |
| Même erreur alors que les deux mots de passe sont identiques | Le mot de passe a été changé après le premier démarrage : MariaDB garde celui du premier jour | Sur une installation neuve sans données à garder : `docker compose down -v`, puis `docker compose up -d --wait` |
| `dlf-app` s'arrête avec `ERREUR : la variable APP_KEY est vide` | L'étape 5 de l'installation a été oubliée | Générer la clé, la mettre dans `.env.docker`, puis `docker compose up -d` |
| `env file ... .env.docker not found` | L'étape 2 de l'installation a été oubliée | Créer `.env.docker` et `.env.db` à partir des modèles |
| `error during connect` ou `cannot find the file specified` | Docker Desktop n'est pas démarré | Lancer Docker Desktop et attendre qu'il soit prêt |
| La page de connexion met 20 secondes puis affiche une erreur 500, `docker compose ps -a` montre `dlf-db` arrêté | La base est arrêtée | `docker compose up -d --wait` |
| La construction s'arrête sur `getaddrinfo EAI_AGAIN fonts.bunny.net` ou `registry-1.docker.io` | Connexion Internet coupée ou trop lente pendant la construction | Vérifier la connexion, puis relancer `docker compose build` |

Pour trouver la cause d'un problème : `docker compose ps` (qui va mal ?), puis `docker compose logs dlf-app`
(pourquoi ?).

## 9. Images publiées sur Docker Hub

Les deux images personnalisées sont publiques sur Docker Hub (compte `louvensky509`) :

| Image | Référence exacte | Taille compressée |
|---|---|---|
| Application (PHP-FPM) | `louvensky509/dlf-service-app:1.0` | 62 Mo |
| Serveur web (Nginx) | `louvensky509/dlf-service-web:1.0` | 29 Mo |

Page Docker Hub : https://hub.docker.com/u/louvensky509

Pour lancer DLF-Service avec ces images, sans rien construire (après avoir créé `.env.docker` et
`.env.db`, voir la section 2) :

```powershell
docker pull louvensky509/dlf-service-app:1.0
docker pull louvensky509/dlf-service-web:1.0
docker tag louvensky509/dlf-service-app:1.0 dlf-service-app:1.0
docker tag louvensky509/dlf-service-web:1.0 dlf-service-web:1.0
docker compose up -d --wait --no-build
```

Les deux commandes `docker tag` donnent aux images le nom utilisé dans `compose.yaml`, et `--no-build`
empêche Compose de les reconstruire.

Pour publier une nouvelle version (le compte doit être connecté dans Docker Desktop, jamais de mot de
passe dans une commande) : `docker compose build`, puis `docker tag` vers `louvensky509/...:1.1` et
`docker push`. Les commandes et les vérifications faites pour la version 1.0 sont dans `docs/publication/`.

## 10. Contenu du dépôt

| Fichier ou dossier | Rôle |
|---|---|
| `Dockerfile` | Fabrique les images `dlf-service-app` et `dlf-service-web` (construction en plusieurs étapes) |
| `compose.yaml` | Décrit les trois services, les deux réseaux et le volume |
| `.dockerignore` | Ce qui n'entre jamais dans les images (secrets, `vendor`, `node_modules`...) |
| `scripts/verifier-secrets.ps1` | Vérifie qu'aucun vrai secret n'apparaît dans le projet ou les images |
| `.env.docker.example`, `.env.db.example` | Modèles des fichiers de configuration, sans secret |
| `docker/php/` | Script de démarrage de l'application et réglages PHP |
| `docker/nginx/default.conf` | Configuration du serveur web |
| `docs/` | Comptes rendus de chaque étape et de la publication, journaux des commandes, captures d'écran, rapport technique (`rapport-technique.pdf` et `.docx`) |
| `app/`, `resources/`, `routes/`, `database/`... | Le code de l'application Laravel et React |
