# Étape 3 : créer une image personnalisée avec un Dockerfile

Projet DLF-Service, BTI, Virtualisation et conteneurisation avec Docker, Groupe 5

Étape réalisée le 11/12/2026 sur le même poste que les Étapes 1 et 2 (Windows 11 Pro, Docker Desktop 4.100.1,
moteur Docker 29.9.3, conteneurs Linux dans WSL 2).

Les sorties complètes des commandes sont dans les fichiers `01-…` à `11-…` de ce dossier.
Les captures d'écran sont dans `docs/captures/` (fichiers `e3-01` à `e3-11`).

## 1. Ce que demande l'énoncé

| Exigence de l'énoncé | Où c'est fait |
|---|---|
| Choisir une image de base adaptée et justifier ce choix | Partie 3 |
| Définir le répertoire de travail, copier les fichiers, installer les dépendances | Partie 4 |
| Configurer les variables d'environnement sans secret | Parties 4 et 5 |
| Définir la commande de démarrage | Parties 4 et 6 |
| Construire l'image et lancer un conteneur à partir d'elle | Parties 8 et 9 |
| Vérifier que l'application fonctionne dans le conteneur | Partie 9 |
| Expliquer FROM, WORKDIR, COPY, ADD, RUN, ENV, EXPOSE, USER, CMD, ENTRYPOINT | Partie 4 |
| Utiliser `docker build`, `docker tag` et `docker image inspect` | Partie 8 |

## 2. Les fichiers créés

Tous les fichiers sont dans le dossier de l'application, `Louvensky-app`.

| Fichier | Rôle |
|---|---|
| `Dockerfile` | La recette qui fabrique nos deux images |
| `.dockerignore` | La liste de ce qui ne doit jamais entrer dans une image |
| `docker/php/entrypoint.sh` | Le script lancé à chaque démarrage du conteneur de l'application |
| `docker/php/dlf.ini` | Nos réglages PHP pour la production |
| `docker/nginx/default.conf` | La configuration du serveur web Nginx |
| `.env.docker.example` | Modèle des réglages à donner au conteneur (sans aucune valeur secrète) |
| `.env.docker` | Les vrais réglages (clé de l'application, mot de passe de la base). **Secret : jamais publié** |
| `.gitignore` | Modifié : on y a ajouté `.env.docker` pour qu'il ne parte jamais sur GitHub |

## 3. Le choix des images de base

DLF-Service a besoin de deux programmes pour répondre au navigateur : **PHP** pour exécuter le code
Laravel, et **Nginx** pour recevoir les visiteurs et envoyer les fichiers CSS, JavaScript et images.
La bonne pratique Docker est « un programme principal par conteneur ». Notre Dockerfile fabrique donc
**deux images personnalisées** :

| Image fabriquée | Image de base | Pourquoi cette base |
|---|---|---|
| `dlf-service-app:1.0` | `php:8.4-fpm-alpine` | Image **officielle** de PHP. Version **8.4**, car notre `composer.json` demande PHP 8.3 ou plus pour Laravel 13. Variante **FPM**, faite pour travailler derrière un serveur web (port 9000). Variante **alpine** : Alpine Linux est très léger, donc l'image est petite et a peu de programmes inutiles (moins de failles possibles) |
| `dlf-service-web:1.0` | `nginx:alpine` | Image officielle de Nginx, légère, déjà utilisée aux Étapes 1 et 2 |
| (étape de travail, pas d'image finale) | `php:8.4-cli-alpine` | Même PHP et même Alpine que l'image finale, en version « ligne de commande ». On y ajoute Node.js pour compiler l'interface React |

Pourquoi pas une image toute faite ? À l'Étape 2, la commande `php -m` a montré que l'image officielle de PHP
n'a pas **pdo_mysql**, l'extension qui permet à Laravel de parler à MariaDB. Et aucune image publique ne
contient le code de DLF-Service. Il fallait donc construire notre propre image.

Pourquoi pas `ubuntu` ou `debian` avec PHP installé à la main ? Ce serait plus lourd, plus long à construire,
et on devrait gérer nous-mêmes les mises à jour de PHP. Les images officielles sont suivies et corrigées
par les équipes de PHP et de Nginx.

## 4. Le Dockerfile expliqué

### 4.1 Trois étapes dans un seul fichier (multi-stage)

| Étape | Part de | Reçoit | Donne |
|---|---|---|---|
| `construction` | `php:8.4-cli-alpine` + Node.js + Composer | Le code de DLF-Service | Le code prêt (avec `vendor/` et l'interface compilée) |
| `web` | `nginx:alpine` | Seulement le dossier `public/` de l'étape construction | L'image `dlf-service-web:1.0` |
| `application` | `php:8.4-fpm-alpine` | Le code prêt de l'étape construction | L'image `dlf-service-app:1.0` |

1. **construction** : on installe les paquets PHP (Composer) et JavaScript (npm), puis on compile
   l'interface React avec Vite. Cette étape a besoin de Node.js, de npm et de Composer.
2. **web** : on prend Nginx et on y copie seulement le dossier `public/` déjà compilé.
3. **application** : on prend PHP-FPM, on ajoute `pdo_mysql`, et on y copie le code prêt à l'emploi.

L'intérêt : Node.js, npm, Composer et le dossier `node_modules` (277 paquets) servent seulement pendant la
construction. Ils **ne partent dans aucune image finale**. Les images sont plus petites et contiennent
moins de programmes, donc moins de risques.

On choisit l'image à fabriquer avec `--target` :

```powershell
docker build --target application -t dlf-service-app:1.0 .
docker build --target web -t dlf-service-web:1.0 .
```

### 4.2 Les instructions, une par une

| Instruction | À quoi elle sert | Dans notre Dockerfile |
|---|---|---|
| `FROM` | Choisit l'image de départ. Chaque `FROM` commence une nouvelle étape. `AS nom` lui donne un nom | `FROM php:8.4-cli-alpine AS construction`, `FROM nginx:alpine AS web`, `FROM php:8.4-fpm-alpine AS application` |
| `WORKDIR` | Choisit le dossier de travail dans l'image (il est créé s'il n'existe pas). Les commandes suivantes s'exécutent dedans | `WORKDIR /app` pour la construction, `WORKDIR /var/www/html` pour l'application |
| `COPY` | Copie des fichiers de notre PC (ou d'une autre étape avec `--from`) vers l'image | `COPY composer.json composer.lock ./`, `COPY . .`, `COPY --from=construction --chown=www-data:www-data /app /var/www/html` |
| `ADD` | Comme `COPY`, mais sait aussi télécharger une adresse web et décompresser une archive `.tar` | **Pas utilisé.** On n'a rien à télécharger ni à décompresser. `COPY` fait seulement ce qu'on lui demande : c'est plus clair et plus sûr. C'est la recommandation officielle de Docker |
| `RUN` | Exécute une commande **pendant la construction**. Le résultat est enregistré dans une nouvelle couche de l'image | `RUN apk add --no-cache nodejs npm`, `RUN composer install …`, `RUN npm ci …`, `RUN … npm run build`, `RUN docker-php-ext-install pdo_mysql` |
| `ENV` | Définit des variables d'environnement, présentes dans l'image et dans chaque conteneur | `APP_ENV=production`, `APP_DEBUG=false`, `DB_HOST=dlf-db`, `LOG_CHANNEL=stderr`… **Aucun mot de passe, aucune clé** (partie 5) |
| `EXPOSE` | Indique sur quel port le programme écoute. C'est une **information**, ça n'ouvre rien sur Windows (c'est `-p` qui publie un port) | `EXPOSE 9000` pour PHP-FPM, `EXPOSE 80` pour Nginx |
| `USER` | Choisit l'utilisateur qui fera tourner les commandes suivantes et le conteneur | `USER www-data` : l'application ne tourne **pas** en administrateur (root) |
| `ENTRYPOINT` | Le programme lancé **à chaque démarrage** du conteneur. Il reçoit `CMD` comme paramètres | `ENTRYPOINT ["dlf-entrypoint"]` : notre script de démarrage (partie 6) |
| `CMD` | La commande par défaut. On peut la remplacer en écrivant une autre commande après le nom de l'image dans `docker run` | `CMD ["php-fpm"]` : lancer PHP-FPM |

Autres éléments utilisés :

- `# syntax=docker/dockerfile:1` (première ligne) : demande la version récente du langage Dockerfile.
- `RUN --mount=type=cache,…` : garde les téléchargements de Composer et de npm d'une construction à l'autre.
  Ce cache n'entre **pas** dans l'image.
- `COPY --from=composer/composer:2-bin /composer /usr/bin/composer` : prend Composer directement dans son image
  officielle, sans script d'installation téléchargé sur Internet.
- `--chown=www-data:www-data` : les fichiers copiés appartiennent tout de suite à l'utilisateur `www-data`.
- La forme avec crochets `["…"]` pour `ENTRYPOINT` et `CMD` lance le programme directement, sans passer par
  un shell. Il reçoit ainsi correctement le signal d'arrêt de `docker stop`.

### 4.3 L'ordre des instructions et le cache

Docker garde chaque couche en cache. Si un fichier copié ne change pas, il réutilise la couche au lieu de
refaire la commande. C'est pour cela qu'on copie **d'abord** les listes de dépendances
(`composer.lock`, `package-lock.json`) et qu'on installe, **puis** seulement le reste du code :

```dockerfile
COPY composer.json composer.lock ./
RUN composer install …
COPY package.json package-lock.json .npmrc ./
RUN npm ci …
COPY . .
```

Si on modifie une page de l'application, Docker ne retélécharge pas les 101 paquets PHP ni les 277 paquets
JavaScript : il reprend tout de suite à `COPY . .`.

## 5. `.dockerignore` et sécurité

Le fichier `.dockerignore` dit à Docker quels fichiers ne doivent **jamais** être envoyés pour la construction :

| Exclu | Pourquoi |
|---|---|
| `.env` et `.env.*` (sauf les deux modèles `.example`) | Ils contiennent des secrets : clé de l'application, mots de passe, compte e-mail |
| `auth.json` | Identifiants éventuels de Composer |
| `database/*.sqlite*` | La base de test locale, avec de vraies données de travail |
| `storage/logs`, `storage/framework`, `storage/app` | Journaux, sessions et fichiers du poste de développement |
| `vendor`, `node_modules`, `public/build` | Ils sont refaits proprement dans l'image (partie 4) |
| `.git`, `.github`, `.claude`, `.idea`, `.vscode`, `tests`, `docs` | Inutiles pour faire tourner l'application |
| `Dockerfile`, `.dockerignore`, `compose.yaml` | Fichiers Docker eux-mêmes |
| `*.png` à la racine | Les captures d'écran de l'Étape 1 |

Les mesures de sécurité de cette étape :

1. **Aucun secret dans l'image.** Le Dockerfile ne contient ni clé ni mot de passe. La clé `APP_KEY` et le mot
   de passe de la base sont donnés **au démarrage** avec `--env-file .env.docker`. Vérifié dans
   `11-tests-http-securite.txt` : pas de fichier `.env` dans l'image, pas de base SQLite, et
   `docker image inspect` ne montre ni `APP_KEY`, ni `DB_PASSWORD`, ni `MAIL_PASSWORD`. (La seule variable
   qui contient « KEY » est `GPG_KEYS` : elle vient de l'image officielle de PHP et contient des empreintes
   **publiques** qui servent à vérifier les sources de PHP. Ce n'est pas un secret.)
2. **`.env.docker` ne quitte pas le PC** : il est dans `.gitignore` (pas sur GitHub) et dans `.dockerignore`
   (pas dans l'image). Seul le modèle vide `.env.docker.example` est partagé.
3. **Utilisateur limité** : `docker exec dlf-app whoami` répond `www-data`, pas `root`.
4. **Mode production** : `APP_ENV=production` et `APP_DEBUG=false`. En cas d'erreur, le visiteur ne voit pas
   le détail technique de l'application.
5. **Un seul port publié**, et seulement pour notre PC : `127.0.0.1:8081` vers Nginx. PHP-FPM (9000) et
   MariaDB restent dans le réseau Docker.
6. **Versions cachées** : `server_tokens off` (Nginx ne donne pas sa version) et `expose_php=Off`
   (pas d'en-tête `X-Powered-By`).

## 6. Le script de démarrage (`docker/php/entrypoint.sh`)

C'est l'`ENTRYPOINT` de l'image de l'application. À chaque démarrage du conteneur, il :

1. vérifie que `APP_KEY` a été donnée. Sinon il s'arrête avec un message clair (code de sortie 1) au lieu
   de lancer une application qui ne marcherait pas ;
2. crée ou met à jour les tables de la base (`php artisan migrate --force`). Si MariaDB n'est pas encore
   prête, il réessaie toutes les 2 secondes, jusqu'à 30 fois ;
3. si `DLF_SEED=true`, remplit la base avec les données de démonstration ;
4. prépare les caches de Laravel (`php artisan optimize`) pour aller plus vite ;
5. lance enfin la commande `CMD`, c'est-à-dire `php-fpm`.

Si on demande une autre commande que `php-fpm`, le script la lance directement, sans toucher à la base.
Exemple utile : créer une nouvelle clé avec `docker run --rm dlf-service-app:1.0 php artisan key:generate --show`.

Les deux comportements ont été testés (fichier `10-entrypoint.txt`, capture e3-08).

## 7. La configuration Nginx (`docker/nginx/default.conf`)

- Les fichiers du dossier `public/` (CSS, JavaScript, images) sont envoyés directement par Nginx.
  Ceux de `/build/` sont gardés un an dans le cache du navigateur : leur nom change à chaque compilation.
- Tout le reste passe par `index.php`, qui est transmis à PHP-FPM, c'est-à-dire au conteneur `dlf-app`
  sur le port 9000.
- `resolver 127.0.0.11` : c'est le DNS interne de Docker. Nginx retrouve `dlf-app` par son nom, même si ce
  conteneur est recréé avec une autre adresse IP.
- Les fichiers cachés (`.env`, `.git`…) sont refusés (403) et les autres fichiers `.php` donnent 404.
- `fastcgi_buffer_size 32k` : voir la remarque 1 de la partie 13.

## 8. Construire, nommer et inspecter les images

### `docker build`

```powershell
docker build --target application -t dlf-service-app:1.0 .
docker build --target web -t dlf-service-web:1.0 .
```

`-t` donne un nom et une version à l'image. Le point final `.` est le **contexte** : le dossier envoyé à Docker
(moins ce qu'exclut `.dockerignore`).

| Construction | Durée | Remarque |
|---|---|---|
| Première construction de `dlf-service-app` | 235 s | Téléchargement des images de base, de 101 paquets PHP et de 277 paquets JavaScript, compilation de l'interface (2 402 modules en 37,5 s) |
| Deuxième construction de `dlf-service-app` | Très courte | Toutes les étapes sont marquées **CACHED** (capture e3-01) |
| `dlf-service-web` | 14 s la première fois | L'étape construction était déjà en cache |

### `docker tag`

```powershell
docker tag dlf-service-app:1.0 louvensky509/dlf-service-app:1.0
docker tag dlf-service-web:1.0 louvensky509/dlf-service-web:1.0
```

| Nom | ID | Taille |
|---|---|---|
| `dlf-service-app:1.0` et `louvensky509/dlf-service-app:1.0` | `d972e68c4b5c` | 204 Mo |
| `dlf-service-web:1.0` et `louvensky509/dlf-service-web:1.0` | `cbc67d9f0a26` | 106 Mo |

`docker tag` ne copie rien : il donne un **deuxième nom** à la même image (même ID). Le nom
`compte/image:version` est celui qu'il faudra pour envoyer l'image sur Docker Hub.

### `docker image inspect`

| Ce qu'on demande | Résultat | Vient de l'instruction |
|---|---|---|
| `{{.Config.User}}` | `www-data` | `USER` |
| `{{.Config.WorkingDir}}` | `/var/www/html` | `WORKDIR` |
| `{{json .Config.Entrypoint}}` | `["dlf-entrypoint"]` | `ENTRYPOINT` |
| `{{json .Config.Cmd}}` | `["php-fpm"]` | `CMD` |
| `{{json .Config.ExposedPorts}}` | `{"9000/tcp":{}}` | `EXPOSE` |
| `{{.Os}}/{{.Architecture}}` | `linux/amd64` | |
| `{{len .RootFS.Layers}}` | 19 couches | Image de base + nos instructions |
| `{{range .Config.Env}}…` | `APP_NAME=DLF-Service`, `APP_ENV=production`, `DB_HOST=dlf-db`… sans aucun secret | `ENV` |

`docker history dlf-service-app:1.0` montre les couches ajoutées par notre Dockerfile : la plus grosse est la
copie du code (66,1 Mo, avec `vendor/` et l'interface compilée). L'extension `pdo_mysql` ne pèse que 188 ko.
Les instructions `ENV`, `USER`, `EXPOSE`, `ENTRYPOINT` et `CMD` font 0 octet : elles ne changent que la
configuration de l'image, pas ses fichiers (capture e3-04).

## 9. Lancer les conteneurs et vérifier l'application

### Préparer les réglages

On a copié `.env.docker.example` en `.env.docker`, puis on y a mis une clé neuve, créée par l'image elle-même :

```powershell
docker run --rm dlf-service-app:1.0 php artisan key:generate --show
```

### Lancer

```powershell
docker rm -f dlf-web dlf-php
docker network create dlf-reseau
docker network connect dlf-reseau dlf-db
docker run -d --name dlf-app --network dlf-reseau --env-file .env.docker dlf-service-app:1.0
docker run -d --name dlf-web --network dlf-reseau -p 127.0.0.1:8081:80 dlf-service-web:1.0
```

- On supprime les conteneurs de test `dlf-web` et `dlf-php` de l'Étape 2 (images officielles, sans notre code).
- `dlf-reseau` est un réseau Docker : les conteneurs s'y trouvent **par leur nom** (`dlf-db`, `dlf-app`).
  Il sera expliqué en détail à l'Étape 5.
- `dlf-db` est la base MariaDB de l'Étape 2, qu'on garde.
- `--env-file .env.docker` donne au conteneur la clé et le mot de passe, sans les écrire dans l'image.

### Vérifications

| N° | Vérification | Résultat |
|---|---|---|
| 1 | `docker ps` | `dlf-web` (127.0.0.1:8081), `dlf-app` (9000 interne) et `dlf-db` sont « Up » |
| 2 | `docker logs dlf-app` | 16 migrations « DONE », données de démonstration « DONE », caches préparés, puis « ready to handle connections » |
| 3 | `docker exec dlf-app whoami` | `www-data` |
| 4 | `docker exec dlf-app php -m` | `PDO`, **`pdo_mysql`** et `pdo_sqlite` |
| 5 | `docker exec dlf-app php artisan about` | DLF-Service, Laravel 13.40.0, PHP 8.4.28, production, Debug OFF, base `mariadb`, langue `fr`, fuseau America/Port-au-Prince |
| 6 | http://localhost:8081/login | HTTP 200, la page de connexion de DLF-Service s'affiche (capture e3-09) |
| 7 | http://localhost:8081/dashboard sans être connecté | HTTP 302 vers `/login` : la page est bien protégée |
| 8 | http://localhost:8081/.env et `/composer.json` | 403 et 404 : rien de privé n'est servi |
| 9 | Fichier JavaScript compilé | HTTP 200, `application/javascript` |
| 10 | Connexion avec le compte de démonstration `demo@stock.test` | Le tableau de bord s'affiche avec les ventes, le chiffre d'affaires et le stock lus dans MariaDB (capture e3-10) |
| 11 | Panneau « Infrastructure » du tableau de bord | « Conteneur Docker », nom d'hôte `f6cf143ed1db` (l'ID du conteneur `dlf-app`), base `mariadb → dlf-db:3306` version 11.4.14, environnement `production` (capture e3-11) |

Le point 11 est la meilleure preuve : c'est l'application elle-même qui dit qu'elle tourne **dans un
conteneur Docker** et qu'elle utilise la base du conteneur `dlf-db`.

Les comptes de démonstration (créés parce que `DLF_SEED=true`) sont `demo@stock.test` (administrateur),
`vendeur@stock.test` et `client@stock.test`, avec le mot de passe `demo1234`. Ce sont des comptes de test,
à ne pas garder sur un vrai serveur.

## 10. Questions possibles à l'oral

1. **Différence entre `CMD` et `ENTRYPOINT` ?** `ENTRYPOINT` est toujours lancé au démarrage. `CMD` est la
   commande par défaut, qu'on remplace facilement : `docker run dlf-service-app:1.0 php artisan key:generate --show`
   remplace `php-fpm` mais passe quand même par notre script.
2. **Différence entre `COPY` et `ADD` ?** `ADD` sait en plus télécharger une adresse web et décompresser une
   archive. On utilise `COPY`, plus prévisible, comme le conseille Docker.
3. **`RUN` ou `CMD` ?** `RUN` s'exécute une seule fois, pendant `docker build`. `CMD` s'exécute à chaque
   démarrage d'un conteneur.
4. **`EXPOSE 9000` ouvre-t-il le port sur Windows ?** Non. `EXPOSE` est une information. C'est `-p` qui
   publie un port. Ici seul Nginx est publié, sur 8081.
5. **Pourquoi `USER www-data` ?** Si quelqu'un trouvait une faille dans l'application, il n'aurait que les
   droits limités de `www-data`, pas ceux de l'administrateur du conteneur.
6. **Où sont les mots de passe ?** Dans `.env.docker`, donné au démarrage avec `--env-file`. Il n'est ni dans
   l'image, ni sur GitHub. `docker image inspect` le prouve.
7. **Pourquoi deux images et pas une seule ?** Un programme principal par conteneur : Nginx d'un côté,
   PHP-FPM de l'autre. On peut ainsi redémarrer ou mettre à jour l'un sans l'autre.
8. **À quoi sert le multi-stage ?** À construire avec des outils (Node.js, npm, Composer) qu'on ne garde pas
   dans l'image finale. L'image est plus petite et plus sûre.
9. **Pourquoi la deuxième construction est si rapide ?** Grâce au cache : les couches dont les fichiers
   n'ont pas changé sont réutilisées (« CACHED »).
10. **Que fait `docker tag` ?** Il donne un autre nom à la même image, sans la copier (même ID).

## 11. Captures d'écran pour le rapport

Toutes les captures sont dans `docs/captures/`.

| Fichier | Contenu |
|---|---|
| `e3-01-docker-build.png` | `docker build` de l'image de l'application, toutes les étapes en cache, nom `dlf-service-app:1.0` |
| `e3-02-images-et-tag.png` | Nos deux images, les deux `docker tag`, et les mêmes ID sous les deux noms |
| `e3-03-image-inspect.png` | `docker image inspect` : utilisateur, dossier, ENTRYPOINT, CMD, port, couches, variables |
| `e3-04-docker-history.png` | Les couches ajoutées par notre Dockerfile et leur taille |
| `e3-05-docker-run.png` | Suppression des conteneurs de l'Étape 2, réseau, `docker run` de `dlf-app` et `dlf-web`, `docker ps`, HTTP 200 |
| `e3-06-docker-logs-app.png` | Journal de `dlf-app` : migrations, données de démonstration, caches, PHP-FPM prêt |
| `e3-07-verif-dans-conteneur.png` | `whoami`, extensions PDO et `php artisan about` dans le conteneur |
| `e3-08-entrypoint-sans-cle.png` | Le script refuse de démarrer sans `APP_KEY`, puis crée une clé (masquée) |
| `e3-09-connexion-8081.png` | La page de connexion de DLF-Service sur http://localhost:8081 |
| `e3-10-tableau-de-bord.png` | Le tableau de bord après connexion avec le compte de démonstration |
| `e3-11-panneau-infrastructure.png` | Le panneau « Infrastructure » : conteneur Docker, base `dlf-db:3306` |

## 12. État laissé pour l'Étape 4

État vérifié le 11/12/2026 à la fin de l'étape :

| Élément | État | Remarque |
|---|---|---|
| `dlf-db` | Up, `127.0.0.1:3307` | MariaDB de l'Étape 2. Contient maintenant les tables de DLF-Service et les données de démonstration |
| `dlf-app` | Up, 9000 interne | Notre image `dlf-service-app:1.0` |
| `dlf-web` | Up, `127.0.0.1:8081` | Notre image `dlf-service-web:1.0` |
| Réseau `dlf-reseau` | Créé | Relie les trois conteneurs `dlf-` |
| `tp7-web` | Up, `127.0.0.1:8080` | Démo du TP7, pas touchée |

Pour tout relancer plus tard (après un redémarrage du PC, Docker Desktop ouvert) :

```powershell
docker start dlf-db dlf-app dlf-web
```

## 13. Remarques

1. **Une erreur trouvée et corrigée.** Le tableau de bord, ouvert directement, donnait « 502 Bad Gateway ».
   Le journal de `dlf-web` disait : « upstream sent too big header ». Laravel envoie un en-tête qui liste les
   fichiers JavaScript à précharger (3 784 caractères), plus grand que la mémoire prévue par défaut dans
   Nginx (4 Ko). On a ajouté `fastcgi_buffer_size 32k` et `fastcgi_buffers 16 16k` dans
   `docker/nginx/default.conf`, reconstruit l'image web et recréé `dlf-web`. Le tableau de bord répond
   maintenant HTTP 200. C'est pour cela que l'ID de `dlf-service-web:1.0` est passé de `ab23f2dfaa78` à
   `cbc67d9f0a26`, et que le fichier `02-docker-build-web.txt` montre cette deuxième construction : comme le
   dossier `docker/` fait partie du code copié par `COPY . .`, Docker a recompilé l'interface (55 s).
2. L'ID de `dlf-service-app:1.0` est passé de `b602353559b5` (première construction, fichier `01-…`) à
   `d972e68c4b5c` après la reconstruction en cache. Les couches sont les mêmes ; seule la fiche descriptive
   de l'image a été refaite.
3. Les conteneurs de test `dlf-web` et `dlf-php` de l'Étape 2 ont été remplacés par `dlf-web` et `dlf-app`,
   construits à partir de nos images.
4. Le réseau `dlf-reseau` a été créé dès cette étape, parce que Nginx doit trouver `dlf-app` par son nom. Il
   sera expliqué à l'Étape 5.
5. La base `dlf-db` range toujours ses données dans un **volume anonyme**. Le volume nommé est le travail de
   l'Étape 4. La table `test_etape2` de l'Étape 2 est toujours dans la base ; elle ne gêne pas l'application.
6. Les noms `louvensky509/…` existent seulement sur notre PC : les images n'ont **pas** été envoyées sur
   Docker Hub. Il faudra utiliser le vrai nom du compte Docker Hub du groupe au moment de l'envoi.
7. Le fichier `.env.docker` contient la vraie clé de l'application : il ne doit pas être rendu avec le
   rapport ni envoyé à qui que ce soit. Pour la correction, le modèle `.env.docker.example` suffit.
