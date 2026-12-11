# Étape 2 : gérer les images et les conteneurs

Projet DLF-Service, BTI, Virtualisation et conteneurisation avec Docker, Groupe 5

Étape réalisée le 11/12/2026 sur le même poste que l'Étape 1 (Windows 11 Pro, Docker Desktop 4.100.1,
moteur Docker 29.9.3, conteneurs Linux dans WSL 2).

Les sorties complètes de chaque commande sont dans les fichiers `01-…` à `10-…` de ce dossier.
Les captures d'écran sont dans `docs/captures/` (fichiers `e2-01` à `e2-12`).

## 1. Ce que demande l'énoncé

| Exigence de l'énoncé | Où c'est fait |
|---|---|
| Télécharger les images nécessaires à la solution | Partie 2 |
| Créer et lancer des conteneurs avec des noms explicites | Partie 3 |
| Configurer les ports pour accéder aux services depuis la machine hôte | Partie 3 |
| Afficher les conteneurs actifs et ceux qui sont arrêtés | Partie 4 |
| Arrêter, redémarrer et supprimer un conteneur | Parties 4 et 7 |
| Consulter les journaux et examiner la configuration | Partie 5 |
| Accéder à un terminal dans un conteneur | Partie 6 |
| Expliquer ce qui est conservé et ce qui est perdu à la suppression | Partie 7 |

## 2. Les images téléchargées

DLF-Service est une application Laravel (PHP). Pour la faire tourner dans Docker, il faut trois programmes :
une base de données, PHP pour exécuter le code, et un serveur web pour recevoir les visiteurs.

```powershell
docker pull mariadb:11.4
docker pull php:8.4-fpm-alpine
docker pull nginx:alpine
docker images
```

| Image | Rôle dans DLF-Service | Taille sur le disque | Taille téléchargée |
|---|---|---|---|
| `mariadb:11.4` | La base de données (produits, clients, ventes, utilisateurs) | 465 Mo | 110 Mo |
| `php:8.4-fpm-alpine` | Exécute le code Laravel | 131 Mo | 37,1 Mo |
| `nginx:alpine` | Le serveur web qui reçoit le navigateur | 103 Mo | 29,7 Mo |

Les trois téléchargements ont réussi du premier coup. `nginx:alpine` était déjà là depuis l'Étape 1 :
Docker a seulement vérifié qu'il était à jour (« Image is up to date »).

Pourquoi ces images :

- **MariaDB** est compatible avec MySQL, que Laravel sait utiliser. La version 11.4 est une version
  suivie longtemps (LTS), donc stable pour un projet de gestion.
- **PHP 8.4** : notre `composer.json` demande PHP 8.3 ou plus (`"php": "^8.3"`) pour Laravel 13.
  La variante **FPM** est faite pour fonctionner derrière un serveur web : elle attend les pages PHP sur
  le port 9000.
- **alpine** veut dire que l'image est construite sur Alpine Linux, un système très léger. Les images sont
  plus petites et se téléchargent plus vite.

## 3. Les trois conteneurs

```powershell
docker run -d --name dlf-db -e MARIADB_ROOT_PASSWORD=root-demo-etape2 -e MARIADB_DATABASE=dlf_service -e MARIADB_USER=dlf -e MARIADB_PASSWORD=dlf-demo-etape2 -p 127.0.0.1:3307:3306 mariadb:11.4
docker run -d --name dlf-web -p 127.0.0.1:8081:80 nginx:alpine
docker run -d --name dlf-php php:8.4-fpm-alpine
```

| Conteneur | Image | Port Windows vers port du conteneur | Rôle |
|---|---|---|---|
| `dlf-db` | `mariadb:11.4` | `127.0.0.1:3307` vers `3306` | Base de données `dlf_service` |
| `dlf-web` | `nginx:alpine` | `127.0.0.1:8081` vers `80` | Serveur web, page visible sur http://localhost:8081 |
| `dlf-php` | `php:8.4-fpm-alpine` | aucun (9000 reste interne) | Exécutera le code de l'application |

Explication des options :

- `-d` : le conteneur tourne en arrière-plan.
- `--name dlf-…` : un nom clair, qui commence par `dlf-` pour retrouver facilement les conteneurs du projet.
- `-e NOM=valeur` : une variable d'environnement donnée au conteneur. L'image MariaDB les lit au premier
  démarrage pour créer le mot de passe administrateur, la base `dlf_service` et l'utilisateur `dlf`.
- `-p 127.0.0.1:3307:3306` : le premier nombre est le port de Windows, le second celui du conteneur.
  On a pris **3307** parce que le port 3306 de Windows est déjà utilisé par le MySQL de Wamp.
  On a pris **8081** parce que le port 8080 était déjà pris par d'autres conteneurs (Étape 1 et TP7).
- `127.0.0.1` : le service n'est joignable que depuis notre PC, pas par les autres appareils du Wi-Fi.
- Pas de `-p` pour `dlf-php` : le navigateur ne parle jamais directement à PHP. Plus tard, c'est Nginx qui
  lui passera les pages par le réseau Docker. On n'ouvre que les ports nécessaires.

Les mots de passe ci-dessus sont des **valeurs de démonstration** pour cette étape seulement. À partir de
l'Étape 3, les vrais réglages seront dans un fichier `.env` qui ne sera ni copié dans une image, ni publié.

Vérification : http://localhost:8081 répond « HTTP 200 » avec la page « Welcome to nginx! » (capture e2-02).

## 4. Commandes réalisées

| N° | Commande | Ce qu'elle montre | Résultat |
|---|---|---|---|
| 1 | `docker ps` | Les conteneurs **en marche** | `dlf-db`, `dlf-web`, `dlf-php` (et `tp7-web` du TP7) sont « Up » |
| 2 | `docker ps -a` | **Tous** les conteneurs, même arrêtés | On voit aussi `etape1-hello` « Exited (0) » et `etape1-web` « Exited (255) » |
| 3 | `docker stop dlf-web` | Arrêter un conteneur | `dlf-web` passe à « Exited (0) », la page 8081 ne répond plus (HTTP 000) |
| 4 | `docker start dlf-web` | Rallumer le **même** conteneur | « Up », la page répond de nouveau (HTTP 200) |
| 5 | `docker restart dlf-web` | Arrêter puis rallumer en une seule commande | « Up 1 second » |
| 6 | `docker logs --tail 5 dlf-db` | Les dernières lignes du journal de la base | « mariadbd: ready for connections » |
| 7 | `docker logs --tail 2 dlf-web` | Le journal du serveur web | Deux lignes « GET / HTTP/1.1 200 » (nos deux visites) |
| 8 | `docker inspect dlf-db --format …` | La configuration détaillée du conteneur | Voir partie 5 |
| 9 | `docker exec …` | Lancer une commande **dans** un conteneur en marche | Voir partie 6 |
| 10 | `docker rm dlf-web` | Supprimer un conteneur | Refusé tant qu'il tourne, accepté après `docker stop` (partie 7) |

Différence entre `docker run` et `docker start` : `run` **crée un nouveau** conteneur à partir d'une image,
`start` rallume un conteneur **qui existe déjà**.

Sur `etape1-web` : le code 255 veut dire que le moteur Docker s'est arrêté pendant que le conteneur tournait
(Docker Desktop fermé ou PC éteint après l'Étape 1). Docker l'a noté en redémarrant le 11/12. Ce n'est pas
une erreur de Nginx. On ne l'a pas relancé : il servait seulement à l'Étape 1.

## 5. Journaux et configuration

### Les journaux (`docker logs`)

Le journal d'un conteneur, c'est tout ce que le programme écrit pendant qu'il tourne.

- Dans `dlf-db`, la ligne **« ready for connections »** prouve que MariaDB 11.4.14 a fini de démarrer et
  attend des connexions sur le port 3306.
- Dans `dlf-web`, chaque visite laisse une ligne. `172.17.0.1` est l'adresse par laquelle Windows arrive
  dans le réseau Docker, `200` veut dire que la page a été servie sans erreur.

### La configuration (`docker inspect`)

| Ce qu'on demande | Commande (avec `--format`) | Résultat |
|---|---|---|
| État | `{{.State.Status}}` | `running` |
| Image utilisée | `{{.Config.Image}}` | `mariadb:11.4` |
| Ports publiés | `{{json .HostConfig.PortBindings}}` | `3306/tcp` publié sur `127.0.0.1:3307` |
| Adresse dans le réseau Docker | `{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}` | `172.17.0.2` (réseau `bridge` par défaut) |
| Stockage | `{{json .Mounts}}` | Un **volume anonyme** (nom en chiffres et lettres) monté sur `/var/lib/mysql` |

Attention : `docker inspect` affiche aussi les variables d'environnement **avec les mots de passe en clair**.
C'est pour cela qu'elles ne sont pas sur la capture e2-07, et qu'ils sont masqués par des étoiles dans le
fichier `07-docker-inspect.txt`. C'est aussi une raison pour ne jamais mettre de vrai mot de passe dans une
commande `docker run` en production.

## 6. Entrer dans un conteneur (`docker exec`)

### Dans la base de données

On a envoyé le petit fichier `test-etape2.sql` au client `mariadb` qui se trouve dans le conteneur :

```powershell
Get-Content docs\etape-2\test-etape2.sql | docker exec -i dlf-db sh -c 'mariadb -u dlf -p$MARIADB_PASSWORD dlf_service -t -vvv'
```

Le mot de passe est lu dans la variable `MARIADB_PASSWORD` du conteneur : il ne s'affiche ni à l'écran ni
dans l'historique de PowerShell. Le fichier crée une table `test_etape2`, ajoute deux produits, puis les
affiche :

| id | produit | prix |
|---|---|---|
| 1 | Riz 25 lb | 1500.00 |
| 2 | Huile 1 gallon | 950.00 |

À l'oral, on peut aussi le montrer de façon interactive avec `docker exec -it dlf-db mariadb -u dlf -p dlf_service`
(`-it` ouvre un terminal où l'on tape soi-même ; le mot de passe est demandé sans être affiché).

### Dans le conteneur PHP

- `docker exec dlf-php php -v` : **PHP 8.4.28**.
- `docker exec dlf-php php -m | Select-String pdo` : seulement **PDO** et **pdo_sqlite**.

Il manque **pdo_mysql**, l'extension dont Laravel a besoin pour parler à MariaDB. L'image officielle de PHP ne
suffit donc pas pour DLF-Service : à l'Étape 3, notre Dockerfile partira de cette image et ajoutera
`pdo_mysql` (et les autres extensions de l'application). C'est la preuve qu'il faut construire notre propre
image.

### Dans le serveur web

`docker exec dlf-web sh -c "head -n 2 /etc/os-release && ls /usr/share/nginx/html"` montre que le conteneur
tourne sous **Alpine Linux** et que le dossier du site contient seulement `50x.html` et `index.html`
(la page « Welcome to nginx! »).

## 7. Ce qui est conservé et ce qui est perdu

L'expérience a été faite avec `dlf-web` :

| N° | Action | Résultat |
|---|---|---|
| 1 | On crée un fichier **dans** le conteneur : `docker exec dlf-web sh -c "echo 'Bonjour DLF-Service' > /usr/share/nginx/html/test.html"` | http://localhost:8081/test.html affiche « Bonjour DLF-Service » |
| 2 | `docker restart dlf-web` | Le fichier est **toujours là** |
| 3 | `docker rm dlf-web` alors qu'il tourne | **Refusé** : « container is running: stop the container before removing » |
| 4 | `docker stop dlf-web` puis `docker rm dlf-web` | Le conteneur est supprimé, `docker ps -a` ne le montre plus |
| 5 | `docker run -d --name dlf-web -p 127.0.0.1:8081:80 nginx:alpine` | Un **nouveau** conteneur, avec le même nom |
| 6 | On rouvre http://localhost:8081/test.html | **404 Not Found** : le fichier est perdu |
| 7 | `docker images nginx` | L'image `nginx:alpine` est toujours là |

Ce qu'il faut retenir :

| Après `docker rm` | Conservé ou perdu | Pourquoi |
|---|---|---|
| L'**image** (`nginx:alpine`) | Conservée | `docker rm` supprime le conteneur, jamais l'image |
| Les fichiers écrits **dans le conteneur** (`test.html`) | Perdus | Ils étaient dans la couche d'écriture du conteneur, qui disparaît avec lui |
| Les journaux et la configuration | Perdus | Ils appartiennent au conteneur supprimé |
| Les données rangées dans un **volume** | Conservées sur le disque | Le volume est en dehors du conteneur |

Un redémarrage (`restart`) ne perd rien : c'est le **même** conteneur. Une suppression (`rm`) puis un
nouveau `run` donnent un conteneur **neuf**, propre, comme sorti de l'image.

Point important pour notre projet : MariaDB range ses données dans un volume anonyme (`docker volume ls`
le montre avec un long nom). Ce volume reste sur le disque, mais un nouveau conteneur `dlf-db` ne le
retrouverait pas tout seul : il repartirait avec une base vide. Pour que les produits et les ventes de
DLF-Service ne soient jamais perdus, il faudra un **volume nommé** branché sur `/var/lib/mysql`.
C'est le travail de l'Étape 4.

## 8. Questions possibles à l'oral

1. **Différence entre `docker stop` et `docker rm` ?** `stop` arrête le conteneur, qui reste visible dans
   `docker ps -a` avec l'état « Exited ». `rm` le supprime définitivement.
2. **Pourquoi `docker rm` a été refusé ?** Parce que le conteneur tournait. Il faut d'abord `docker stop`,
   ou forcer avec `docker rm -f`.
3. **Pourquoi le port 3307 pour la base ?** Le port 3306 de Windows est pris par le MySQL de Wamp. Deux
   programmes ne peuvent pas écouter sur le même port de Windows. Dans le conteneur, MariaDB reste sur 3306.
4. **À quoi sert `docker exec` ?** À lancer une commande dans un conteneur qui tourne déjà : le client
   `mariadb`, `php -v`, ou un terminal `sh`.
5. **Pourquoi construire notre propre image PHP ?** L'image officielle n'a pas `pdo_mysql`, et il faudra y
   mettre le code de DLF-Service. C'est l'Étape 3.
6. **Pourquoi ne pas capturer `docker inspect` en entier ?** Il montre les mots de passe en clair.

## 9. Captures d'écran pour le rapport

Toutes les captures sont dans `docs/captures/`.

| Fichier | Contenu |
|---|---|
| `e2-01-docker-images.png` | `docker images` avec mariadb, php et nginx |
| `e2-02-nginx-8081.png` | Le navigateur sur http://localhost:8081 (« Welcome to nginx! ») |
| `e2-03-docker-ps-a.png` | `docker ps` puis `docker ps -a` |
| `e2-04-docker-desktop.png` | Docker Desktop, page Containers, recherche `dlf` : les trois conteneurs en marche |
| `e2-05-stop-start-restart.png` | stop (Exited (0), HTTP 000), start (HTTP 200), restart |
| `e2-06-docker-logs.png` | « ready for connections » et les lignes « GET / … 200 » |
| `e2-07-docker-inspect.png` | État, image, ports, adresse IP et volume de `dlf-db` (sans les mots de passe) |
| `e2-08-exec-mariadb.png` | Création de la table `test_etape2` et le `SELECT` avec les deux produits |
| `e2-09-exec-php-nginx.png` | `php -v`, les extensions pdo, Alpine Linux et le dossier du site |
| `e2-10-fichier-perdu.png` | La page 404 de `test.html` après la recréation de `dlf-web` |
| `e2-11-fichier-conserve-restart.png` | `test.html` créé, puis toujours présent après `docker restart` |
| `e2-12-rm-et-recreation.png` | `rm` refusé, stop, rm, nouveau `run`, HTTP 404, image et volumes toujours là |

Sur la capture e2-04, `dlf-web` a l'identifiant `e872738197b0`. Après la partie 7, le conteneur `dlf-web`
a l'identifiant `58b7d9157ab2` : c'est normal, c'est un conteneur neuf qui porte le même nom.

La partie 7 a été jouée deux fois, parce qu'une notification de Windows cachait le bas de la première
capture. Les résultats étaient les mêmes les deux fois.

## 10. État laissé pour l'Étape 3

État vérifié le 11/12/2026 à la fin de l'étape :

| Conteneur | État | Remarque |
|---|---|---|
| `dlf-db` | Up, `127.0.0.1:3307` | La table `test_etape2` contient toujours ses 2 lignes |
| `dlf-web` | Up, `127.0.0.1:8081` | Conteneur neuf de la partie 7, la page répond HTTP 200 |
| `dlf-php` | Up, 9000 interne | Pas modifié |
| `tp7-web` | Up, `127.0.0.1:8080` | Démo du TP7, on n'y touche pas avant la note |

On garde les trois conteneurs `dlf-` pour l'instant. Quand on n'en aura plus besoin (après l'Étape 3),
une seule commande les supprimera, avec le volume anonyme de la base de test :

```powershell
docker rm -f -v dlf-db dlf-web dlf-php
```

`-f` arrête et supprime en même temps, `-v` supprime aussi les volumes anonymes de ces conteneurs.
Les images restent sur le poste pour les étapes suivantes.
