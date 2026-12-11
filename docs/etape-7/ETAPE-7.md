# Étape 7 : appliquer des pratiques de sécurité

Projet DLF-Service, BTI, Virtualisation et conteneurisation avec Docker, Groupe 5

Étape réalisée le 11/12/2026 (Windows 11 Pro, Docker Desktop 4.100.1, moteur 29.9.3, Docker Compose v5.7.1).

Les sorties complètes des commandes sont dans les fichiers `01-…` à `08-…` de ce dossier.
Les captures d'écran sont dans `docs/captures/` (fichiers `e7-01` à `e7-09`).

## 1. Ce que demande l'énoncé

| Exigence de l'énoncé | Mesure appliquée | Partie |
|---|---|---|
| Pas de mot de passe ni de clé dans le Dockerfile ou le dépôt | Secrets seulement dans `.env.docker` et `.env.db`, exclus de Git et des images ; vérification par un script | 2 |
| Fournir un `.env.example`, exclure le vrai `.env` | `.env.example`, `.env.docker.example`, `.env.db.example` sans valeur réelle ; `.env*` dans `.gitignore` | 2 |
| Images de sources fiables | Uniquement des images officielles, versions fixées | 3 |
| Ne pas exécuter l'application en root | PHP-FPM en `www-data`, Nginx en `nginx`, MariaDB en `mysql` ; privilèges retirés | 4 |
| N'exposer que les ports nécessaires | Un seul port, `127.0.0.1:8081` | 5 |
| Pas de données persistantes dans la couche inscriptible | Volume pour la base ; conteneurs en lecture seule | 6 |
| Documenter les comptes de démonstration sans secret réel | README, partie 4 | 8 |
| Au moins trois risques et leurs mesures | Tableau de 6 risques | 9 |

## 2. Les secrets

**Où ils sont.** Les seuls secrets du projet sont la clé `APP_KEY` de Laravel et les mots de passe de MariaDB.
Ils sont dans deux fichiers, et nulle part ailleurs :

| Fichier | Contenu | Dans Git ? | Dans les images ? |
|---|---|---|---|
| `.env.docker` | `APP_KEY`, `DB_PASSWORD` | Non (`.gitignore`) | Non (`.dockerignore` : `.env.*`) |
| `.env.db` | `MARIADB_ROOT_PASSWORD`, `MARIADB_PASSWORD` | Non (`.gitignore`) | Non (jamais copié) |
| `.env.docker.example`, `.env.db.example`, `.env.example` | Les noms des variables, des indications, des valeurs fictives | Oui | Les modèles seulement |

Le `Dockerfile` et `compose.yaml` ne contiennent que des noms de variables, jamais de valeurs secrètes. Les
secrets sont donnés aux conteneurs au démarrage (`env_file:`), pas pendant la construction : ils ne restent
donc dans aucune couche d'image.

`.env.example` (le modèle de Laravel) a reçu un en-tête qui renvoie aux deux modèles Docker. Il ne contient que
des valeurs vides, fictives (`null`, `hello@example.com`) ou de démonstration (`demo@stock.test`).

**Vérification automatique.** Le script `scripts/verifier-secrets.ps1` (fourni avec le projet) lit les vraies
valeurs dans `.env.docker` et `.env.db`, **sans jamais les afficher**, puis les cherche :

- dans tous les fichiers du projet (sauf `vendor`, `node_modules` et les deux fichiers secrets) ;
- dans l'historique de construction et la configuration des deux images (`docker history`, `docker image inspect`) ;
- et il liste les fichiers `.env*` présents dans l'image de l'application.

**Un vrai problème trouvé (capture e7-03).** Le script a trouvé les mots de passe de la base dans trois
documents de l'Étape 2 (`docs/etape-2`). À l'Étape 2, la base avait été lancée avec
`docker run -e MARIADB_PASSWORD=...` : le mot de passe était donc écrit en clair dans la commande, dans le
journal et dans le compte rendu. Et c'était toujours le mot de passe en service.

**Correction (captures e7-04 et e7-05)** : changer les mots de passe.

1. Deux nouveaux mots de passe de 32 caractères, tirés au hasard par l'ordinateur, jamais affichés.
2. `ALTER USER` dans MariaDB pour `dlf` et pour `root`.
3. Les mêmes valeurs dans `.env.db` et `.env.docker`.
4. `docker compose up -d --wait` : Compose voit que la configuration a changé et recrée `dlf-db` et `dlf-app`.

Résultat : l'ancien mot de passe est refusé (`ERROR 1045 Access denied`), l'application est connectée avec le
nouveau, et le script ne trouve plus aucun secret en dehors des deux fichiers protégés. Les valeurs visibles
dans les documents de l'Étape 2 ne servent plus à rien.

**Autre précaution.** `docker compose config` affiche le contenu des fichiers `env_file`, donc les mots de
passe. Pour montrer la configuration (capture, rapport, aide en ligne), on utilise
`docker compose config --no-env-resolution`. Dans toutes les captures, les mots de passe et la clé sont
masqués (`********`) ou coupés (`base64:qeIg0XL...`).

## 3. Des images de confiance

| Image | Origine | Version |
|---|---|---|
| `php:8.4-cli-alpine`, `php:8.4-fpm-alpine` | Image officielle Docker (« Docker Official Image ») | PHP 8.4 |
| `nginx:1.31-alpine` | Image officielle | Nginx 1.31 (**fixée à cette étape**, avant : `nginx:alpine`) |
| `mariadb:11.4` | Image officielle | MariaDB 11.4 |
| `composer/composer:2-bin` | Image publiée par l'équipe de Composer | Composer 2 |

- `docker search --filter is-official=true` confirme `[OK]` pour `mariadb`, `nginx` et `php` (capture e7-08).
- Aucune image en `latest` : une version fixée donne la même image à tout le monde et évite une mise à jour
  surprise. `nginx:1.31-alpine` a exactement la même empreinte (`sha256:15306c4d…`) que l'image `nginx:alpine`
  déjà utilisée : le changement n'a rien téléchargé.
- La construction en plusieurs étapes (Étape 3) laisse Node.js, npm et Composer dans l'étape de construction :
  l'image finale ne contient pas ces outils, donc moins de logiciels qui pourraient avoir des failles.

## 4. Pas de root, pas de privilèges inutiles

| Conteneur | Processus | Utilisateur (capture e7-06) |
|---|---|---|
| `dlf-app` | PHP-FPM (maître et ouvriers) | `www-data` (UID 82), fixé par `USER www-data` dans le Dockerfile |
| `dlf-web` | Nginx maître / ouvriers | `root` seulement pour le maître, `nginx` (UID 101) pour les ouvriers qui répondent aux visiteurs |
| `dlf-db` | `mariadbd` | `mysql` (UID 999) |

`docker compose top` affiche « statd » pour l'UID 101 : c'est le nom que la machine hôte donne à ce numéro.
Dans le conteneur, `id nginx` confirme que l'UID 101 est bien `nginx`.

Ajouts dans `compose.yaml` (capture e7-07) :

| Réglage | Effet | Services |
|---|---|---|
| `cap_drop: [ALL]` | Retire tous les « pouvoirs » spéciaux de root (capabilities Linux) | les trois |
| `cap_add:` | Rend seulement ceux dont le démarrage a besoin : changer de propriétaire (`CHOWN`), passer à un utilisateur limité (`SETUID`, `SETGID`) | `dlf-web`, `dlf-db` |
| `security_opt: no-new-privileges:true` | Un processus ne peut jamais gagner plus de droits qu'au départ | les trois |

Dans `dlf-app`, `/proc/1/status` montre `CapEff: 0000000000000000` (aucun privilège) et `NoNewPrivs: 1`.

## 5. Un seul port

`docker compose ps` (capture e7-08) : seul `dlf-web` a un port publié, `127.0.0.1:8081->80/tcp`. `9000/tcp` et
`3306/tcp` sont seulement déclarés par les images : ils ne sont pas ouverts sur la machine. La base est en plus
sur un réseau interne, invisible pour le serveur web et sans accès à Internet (Étape 5).

## 6. Rien dans la couche inscriptible

- La base écrit ses fichiers dans le volume `dlf-db-donnees` (`docker inspect` : `volume dlf-db-donnees monte sur
  /var/lib/mysql`).
- L'application n'a aucune donnée à elle : sessions, cache et données sont dans la base.
- `read_only: true` sur les trois services : le système de fichiers du conteneur est en **lecture seule**.
  Les seuls endroits où l'on peut écrire sont le volume et quelques dossiers temporaires en mémoire (`tmpfs`) :
  `/tmp`, les caches de Laravel, les fichiers temporaires de Nginx, le fichier de socket de MariaDB. Ils sont
  vidés à chaque redémarrage, ce qui est voulu.
- Preuves (captures e7-07 et e7-09) : `docker diff` ne montre **aucun** fichier modifié dans la couche des trois
  conteneurs, et `touch /var/www/html/public/pirate.php` répond `Read-only file system` : quelqu'un qui entrerait
  dans un conteneur ne pourrait pas modifier le site.

## 7. Limites de mémoire

`deploy.resources.limits.memory` : 768 Mo pour la base, 512 Mo pour l'application, 128 Mo pour Nginx.
`docker stats` (capture e7-07) : 86,6 Mo / 768 Mo, 33,2 Mo / 512 Mo, 9,4 Mo / 128 Mo. Un service qui
s'emballerait (boucle, attaque) ne peut pas prendre toute la mémoire de la machine et faire tomber les autres.

## 8. Les comptes de démonstration

Ils sont documentés dans le README (partie 4) : `demo@stock.test` (administrateur), `vendeur@stock.test`,
`client@stock.test`, mot de passe `demo1234`. Ce sont des comptes **fictifs**, créés seulement si `DLF_SEED=true`.
Le README explique de mettre `DLF_SEED=false` pour une vraie utilisation. Aucun vrai mot de passe (base, clé,
messagerie) n'est écrit dans le README ni dans ce rapport.

## 9. Les risques et les mesures

| Risque ou mauvaise pratique | Ce qui pourrait arriver | Mesure retenue | Preuve |
|---|---|---|---|
| Secrets écrits dans le Dockerfile, le dépôt ou une commande | Quiconque lit le dépôt ou l'image obtient l'accès à la base | Secrets seulement dans `.env.docker` et `.env.db`, exclus de Git et des images ; modèles `.example` ; script de vérification ; mots de passe changés quand une fuite est trouvée | e7-03, e7-04, e7-05 |
| Application exécutée en root | Une faille dans l'application donne tous les droits dans le conteneur, plus de risques d'en sortir | `USER www-data`, ouvriers Nginx en `nginx`, MariaDB en `mysql`, `cap_drop: [ALL]`, `no-new-privileges` | e7-06, e7-07 |
| Ports ouverts inutilement | La base serait attaquable depuis le réseau (Wi-Fi) | Un seul port, sur `127.0.0.1` ; base sur un réseau interne, sans port | e7-08, Étape 5 |
| Images inconnues ou en `latest` | Image piégée, ou mise à jour qui change tout sans prévenir | Images officielles, versions fixées, empreintes vérifiées | e7-08 |
| Données dans la couche du conteneur | Données perdues à la suppression du conteneur ; fichiers du site modifiables par un intrus | Volume nommé ; `read_only: true` ; `docker diff` vide | e7-07, e7-09 |
| Un service qui consomme toute la mémoire | Toute la machine ralentit ou tombe | Limites de mémoire par service | e7-07 |

## 10. Un problème rencontré et sa correction

Avec `read_only: true`, l'application n'a plus démarré (capture e7-01) : `dependency failed to start:
container dlf-app is unhealthy`, et la page ne répondait plus (HTTP 000).

- **Diagnostic** : `docker compose logs dlf-app` (fichier `02-diagnostic-lecture-seule.txt`) :
  `The /var/www/html/bootstrap/cache directory must be present and writable.` Puis
  `stat` dans le conteneur : les dossiers temporaires appartenaient à `root` avec les droits `755`.
- **Cause** : Docker crée les dossiers `tmpfs` au nom de `root`. L'application tourne avec `www-data` : elle ne
  pouvait pas y écrire ses caches.
- **Correction** : dans `compose.yaml`, `uid=82,gid=82,mode=0755` sur ces deux dossiers, pour qu'ils
  appartiennent à `www-data`. Résultat : les trois services « healthy », HTTP 200 (capture e7-02), et toutes les
  pages de l'application s'ouvrent (tableau de bord, produits, ventes, caisse, clients, rapports, boutique).
- **Remarque** : pendant la panne, le script de démarrage répétait « La base ne répond pas encore », alors que
  la base allait bien. La vraie cause était écrite juste au-dessus. Ce message trompeur est corrigé à l'Étape 8.

Avant d'appliquer `read_only` à la base, elle a été testée à part sur un volume vide (première installation) :
initialisation complète et contrôle de santé réussi.

## 11. Limites connues

- Les variables d'environnement d'un conteneur (donc les mots de passe) restent lisibles avec `docker inspect`
  par quelqu'un qui a accès à Docker sur la machine. Amélioration possible : les « secrets » de Docker Compose
  (fichiers montés dans `/run/secrets`).
- Le processus maître de Nginx et le script de démarrage de MariaDB commencent en root, puis passent à un
  utilisateur limité. Amélioration possible : l'image `nginxinc/nginx-unprivileged`.
- Aucun scanner de failles (Docker Scout, Trivy) n'a été lancé sur les images.
- Pas de HTTPS : l'application n'est ouverte que sur la machine elle-même (`127.0.0.1`).

## 12. Questions possibles à l'oral

1. **Où sont les mots de passe ?** Dans `.env.docker` et `.env.db`, jamais publiés. Le dépôt contient seulement
   les modèles `.example`.
2. **Comment être sûr qu'aucun secret n'a fui ?** Le script `scripts/verifier-secrets.ps1` cherche les vraies
   valeurs partout sans les afficher. Il a d'ailleurs trouvé une fuite (Étape 2), corrigée en changeant les mots
   de passe.
3. **Pourquoi changer un mot de passe plutôt que l'effacer des documents ?** Un secret qui a été écrit quelque
   part doit être considéré comme connu. Le changer le rend inutile, où qu'il soit.
4. **Que fait `cap_drop: [ALL]` ?** Il retire à root ses pouvoirs spéciaux. On ne rend que ceux qui sont
   vraiment nécessaires.
5. **À quoi sert `read_only: true` ?** Le conteneur ne peut rien écrire, sauf dans le volume et les dossiers
   temporaires. Les données ne peuvent pas se perdre dans le conteneur, et un intrus ne peut pas modifier le site.
6. **Pourquoi des images officielles avec une version ?** Elles sont vérifiées et maintenues par Docker et
   l'éditeur. La version fixée évite les changements surprises.
7. **Pourquoi `127.0.0.1:8081` ?** Seul ce PC peut ouvrir l'application, pas les autres appareils du réseau.

## 13. Captures d'écran pour le rapport

| Fichier | Contenu |
|---|---|
| `e7-01-probleme-lecture-seule.png` | Après `read_only` : `dlf-app is unhealthy`, HTTP 000 |
| `e7-02-correction-lecture-seule.png` | Dossiers temporaires à `www-data`, trois services « healthy », HTTP 200 |
| `e7-03-recherche-secrets-avant.png` | Le script trouve les mots de passe de la base dans `docs/etape-2` |
| `e7-04-changer-mots-de-passe.png` | Nouveaux mots de passe (masqués), `ALTER USER`, recréation par Compose |
| `e7-05-verification-secrets.png` | Ancien mot de passe refusé, application connectée, plus aucun secret trouvé |
| `e7-06-utilisateurs.png` | `docker compose top` : `www-data`, `mysql`, `nginx` |
| `e7-07-protections.png` | `docker inspect` (lecture seule, `cap_drop`, `no-new-privileges`, mémoire), `CapEff` à zéro, `Read-only file system`, `docker stats` |
| `e7-08-ports-images.png` | Un seul port, images officielles à version fixée, empreintes |
| `e7-09-couche-et-volume.png` | `docker diff` vide pour les trois conteneurs, la base dans le volume |
