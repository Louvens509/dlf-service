# Étape 5 : créer et configurer les réseaux Docker

Projet DLF-Service, BTI, Virtualisation et conteneurisation avec Docker, Groupe 5

Étape réalisée le 11/12/2026 sur le même poste que les étapes précédentes (Windows 11 Pro, Docker Desktop 4.100.1,
moteur Docker 29.9.3, conteneurs Linux dans WSL 2).

Les sorties complètes des commandes sont dans les fichiers `01-…` à `07-…` de ce dossier.
Les captures d'écran sont dans `docs/captures/` (fichiers `e5-01` à `e5-08`).

## 1. Ce que demande l'énoncé

| Exigence de l'énoncé | Où c'est fait |
|---|---|
| Créer ou déclarer un réseau Docker personnalisé | Partie 3 |
| Connecter les services nécessaires à ce réseau | Parties 3 et 4 |
| Configurer l'application pour joindre la base par son nom | Partie 5 |
| Vérifier la communication entre les services | Partie 5 |
| Ne pas exposer inutilement les ports sur la machine hôte | Parties 4 et 6 |
| Expliquer le rôle du réseau dans l'isolation et la communication | Parties 2, 6 et 7 |
| Utiliser `docker network create`, `ls`, `inspect`, `connect`, `disconnect` | Parties 3 à 7 |

## 2. Le point de départ

Depuis l'Étape 3, les trois conteneurs étaient sur un seul réseau, `dlf-reseau` (capture e5-01). Cela
fonctionnait, mais avec deux défauts :

1. **le serveur web pouvait joindre la base** (`dlf-web -> dlf-db:3306 : ouvert`), alors qu'il n'en a jamais besoin.
   Si quelqu'un prenait le contrôle de Nginx, il serait à un pas des données ;
2. **le port 3307 de la base était publié** sur Windows. Aucun programme de Windows n'a besoin de parler
   directement à MariaDB.

## 3. Deux réseaux : un par besoin

| Réseau | Type | Conteneurs | À quoi il sert |
|---|---|---|---|
| `dlf-reseau-web` | bridge | `dlf-web`, `dlf-app` | Nginx transmet les pages PHP à PHP-FPM (port 9000) |
| `dlf-reseau-db` | bridge **interne** | `dlf-app`, `dlf-db` | Laravel lit et écrit dans MariaDB (port 3306) |

`dlf-app` est le **seul** conteneur branché sur les deux réseaux : c'est lui qui fait le lien entre le web et
les données. Le chemin d'une visite est donc :
navigateur → `127.0.0.1:8081` → `dlf-web` → (`dlf-reseau-web`) → `dlf-app` → (`dlf-reseau-db`) → `dlf-db`.

```powershell
docker network create dlf-reseau-web
docker network create --internal dlf-reseau-db
docker network connect dlf-reseau-web dlf-web
docker network connect dlf-reseau-web dlf-app
docker network connect dlf-reseau-db dlf-app
```

- **bridge** : le pilote par défaut, un réseau privé sur la machine. Chaque réseau a son propre sous-réseau
  (`172.20.0.0/16` pour le web, `172.21.0.0/16` pour la base).
- **`--internal`** : le réseau n'a aucune sortie vers l'extérieur. La base n'a aucune raison d'aller sur Internet ;
  si elle était piratée, elle ne pourrait rien envoyer dehors (vérifié en partie 6).
- Un réseau **personnalisé** (créé par nous) offre un **DNS interne** : chaque conteneur y est joignable par son
  nom. Le réseau `bridge` par défaut ne le fait pas.

## 4. La base sans port publié

```powershell
docker rm -f dlf-db
docker run -d --name dlf-db --network dlf-reseau-db --env-file .env.db -v dlf-db-donnees:/var/lib/mysql mariadb:11.4
```

Il n'y a plus de `-p 127.0.0.1:3307:3306`. `docker ps` affiche `3306/tcp` sans flèche : le port existe dans le
conteneur, mais il n'est pas publié sur Windows. Grâce au volume de l'Étape 4, la recréation de `dlf-db` ne perd
aucune donnée.

L'ancien réseau commun a ensuite été débranché puis supprimé :

```powershell
docker network disconnect dlf-reseau dlf-web
docker network disconnect dlf-reseau dlf-app
docker network rm dlf-reseau
```

## 5. La communication par les noms

`docker network inspect` (capture e5-04) :

| Réseau | Interne | Sous-réseau | Conteneurs et adresses |
|---|---|---|---|
| `dlf-reseau-web` | false | 172.20.0.0/16 | `dlf-web` 172.20.0.2, `dlf-app` 172.20.0.3 |
| `dlf-reseau-db` | true | 172.21.0.0/16 | `dlf-db` 172.21.0.3, `dlf-app` 172.21.0.2 |

Les adresses peuvent changer quand un conteneur est recréé. C'est pour cela que **l'application n'utilise
jamais d'adresse IP, seulement des noms** :

- dans l'image `dlf-service-app`, la variable `DB_HOST=dlf-db` (Étape 3) ;
- dans la configuration Nginx, `set $php_fpm dlf-app:9000` avec `resolver 127.0.0.11` (le DNS interne de Docker).

Vérifications :

| Test | Résultat |
|---|---|
| `docker exec dlf-app getent hosts dlf-db` | `172.21.0.3 dlf-db` : le nom est trouvé |
| `php artisan db:show` dans `dlf-app` | Laravel est connecté à MariaDB 11.4.14 sur `dlf-db:3306` (22 tables) |
| `getent hosts dlf-app` et `nc -z dlf-app 9000` dans `dlf-web` | `172.20.0.3 dlf-app`, port 9000 joignable |
| http://localhost:8081/login | HTTP 200 : le chemin complet navigateur → web → application → base fonctionne |

## 6. L'isolation et les ports

| Test | Résultat | Ce que ça prouve |
|---|---|---|
| `getent hosts dlf-db` dans `dlf-web` | « le nom dlf-db est inconnu » | Le web ne voit pas la base |
| `nc -z 172.21.0.3 3306` dans `dlf-web` | Injoignable, même avec l'adresse | L'isolation ne dépend pas seulement du nom : il n'y a aucune route |
| `getent hosts dlf-db` dans un conteneur du réseau par défaut | « le nom dlf-db est inconnu » | Un conteneur étranger au projet ne trouve pas la base |
| `nc -z 1.1.1.1 443` depuis `dlf-reseau-db` | « Internet injoignable » | Le réseau de la base est bien interne |
| `docker port dlf-app` et `docker port dlf-db` | « aucun port publié » | Seul Nginx est ouvert |
| Connexion à `127.0.0.1:3307` depuis Windows | Connexion refusée | L'ancien port de la base est fermé |
| http://127.0.0.1:8081/login | HTTP 200 | L'application reste accessible |

Le seul port publié est `127.0.0.1:8081`, et seulement pour ce PC (pas pour les autres appareils du Wi-Fi).

## 7. Expérience : débrancher puis rebrancher

```powershell
docker network disconnect dlf-reseau-db dlf-app
docker network connect dlf-reseau-db dlf-app
```

| Moment | `getent hosts dlf-db` dans `dlf-app` | Page de connexion |
|---|---|---|
| `dlf-app` débranché du réseau de la base | « le nom dlf-db est inconnu » | HTTP 500 |
| `dlf-app` rebranché | `172.21.0.3 dlf-db` | HTTP 200 |

Le réseau est donc bien ce qui permet aux conteneurs de se parler : sans lui, l'application ne trouve plus la
base ; avec lui, elle la retrouve immédiatement, sans redémarrer aucun conteneur.

## 8. Un problème rencontré et sa correction

Après la suppression de l'ancien réseau, la page répondait **HTTP 000** (aucune réponse, fin de la capture e5-04),
alors que Nginx répondait bien à l'intérieur de son conteneur.

- **Diagnostic** : `docker inspect dlf-web --format "{{.HostConfig.NetworkMode}}"` répondait `dlf-reseau`.
  Le réseau donné à `docker run --network` reste le **réseau principal** du conteneur : la redirection du port
  8081 passait par lui. `docker start dlf-web` échouait avec « network dlf-reseau not found ».
- **Cause** : on avait supprimé le réseau principal de `dlf-web` et de `dlf-app` alors qu'ils l'utilisaient encore.
- **Correction** : recréer les deux conteneurs directement sur les nouveaux réseaux (ils ne gardent aucune donnée) :

```powershell
docker rm -f dlf-web dlf-app
docker create --name dlf-app --network dlf-reseau-web --env-file .env.docker dlf-service-app:1.0
docker network connect dlf-reseau-db dlf-app
docker start dlf-app
docker run -d --name dlf-web --network dlf-reseau-web -p 127.0.0.1:8081:80 dlf-service-web:1.0
```

`docker create` prépare le conteneur sans le démarrer : on a pu le brancher sur le réseau de la base **avant**
son premier démarrage, pour que son script trouve MariaDB tout de suite. Résultat : HTTP 200 (capture e5-05).

Leçon : on change le réseau principal d'un conteneur en le recréant, pas en supprimant son réseau. À l'Étape 6,
Docker Compose s'en occupera tout seul.

## 9. Les commandes `docker network`

| Commande | Rôle |
|---|---|
| `docker network create dlf-reseau-web` | Créer un réseau (bridge par défaut) |
| `docker network create --internal dlf-reseau-db` | Créer un réseau sans sortie vers l'extérieur |
| `docker network ls` | Lister les réseaux (`bridge`, `host` et `none` existent toujours) |
| `docker network inspect dlf-reseau-db` | Voir le sous-réseau, les conteneurs branchés et leurs adresses |
| `docker network connect dlf-reseau-db dlf-app` | Brancher un conteneur en marche sur un réseau |
| `docker network disconnect dlf-reseau-db dlf-app` | Le débrancher |
| `docker network rm dlf-reseau` | Supprimer un réseau |

## 10. Questions possibles à l'oral

1. **Pourquoi deux réseaux et pas un seul ?** Pour que chaque conteneur ne voie que ce dont il a besoin. Le web
   n'a pas besoin de la base : il ne la voit pas.
2. **Comment l'application trouve-t-elle la base ?** Par son nom `dlf-db`, grâce au DNS interne de Docker
   (`127.0.0.11`) présent sur les réseaux personnalisés.
3. **Pourquoi ne pas écrire l'adresse IP de la base ?** Elle peut changer à chaque recréation du conteneur. Le
   nom, lui, ne change pas.
4. **Que veut dire `--internal` ?** Le réseau n'a aucune sortie vers Internet. La base n'en a pas besoin.
5. **Pourquoi le port 3306 apparaît encore dans `docker ps` ?** Il est seulement déclaré par l'image (`EXPOSE`).
   Sans `-p`, il n'est pas publié sur Windows.
6. **Différence entre `EXPOSE` et `-p` ?** `EXPOSE` est une information dans l'image. `-p` ouvre vraiment un port
   de la machine hôte vers le conteneur.
7. **Que se passe-t-il si on débranche `dlf-app` du réseau de la base ?** L'application ne trouve plus `dlf-db` et
   répond HTTP 500. On le rebranche avec `docker network connect` et tout repart.
8. **Pourquoi `127.0.0.1:8081` et pas seulement `8081` ?** Avec `127.0.0.1`, seul ce PC peut ouvrir l'application.
   Sans adresse, Docker l'ouvrirait à tout le réseau Wi-Fi.

## 11. Captures d'écran pour le rapport

| Fichier | Contenu |
|---|---|
| `e5-01-avant.png` | Un seul réseau `dlf-reseau`, le port 3307 publié, et `dlf-web` qui joint la base |
| `e5-02-creer-connecter.png` | `docker network create` (dont `--internal`), les trois `connect` et `network ls` |
| `e5-03-base-sans-port.png` | La base recréée sans `-p`, l'ancien réseau débranché puis supprimé |
| `e5-04-inspect-communication.png` | `network inspect` des deux réseaux, les tests par les noms, et le HTTP 000 du problème |
| `e5-05-probleme-et-correction.png` | Le diagnostic (NetworkMode) et la correction, avec HTTP 200 à la fin |
| `e5-06-isolation.png` | Le web ne voit pas la base, un conteneur étranger non plus, le réseau de la base n'a pas Internet |
| `e5-07-ports.png` | Seul `dlf-web` est publié, le port 3307 est fermé, la page répond |
| `e5-08-disconnect-connect.png` | `disconnect` (HTTP 500) puis `connect` (HTTP 200) |

Sur la capture e5-05, la première ligne (le commentaire « Problème ») est sortie du haut de la fenêtre ; elle est
au début du fichier `05-probleme-et-correction.txt`.

## 12. État laissé pour l'Étape 6

| Conteneur | Réseaux | Port publié |
|---|---|---|
| `dlf-web` | `dlf-reseau-web` | `127.0.0.1:8081` |
| `dlf-app` | `dlf-reseau-web`, `dlf-reseau-db` | aucun |
| `dlf-db` | `dlf-reseau-db` (interne) | aucun |

Volume `dlf-db-donnees` inchangé. `tp7-web` (TP7) n'a pas été touché.
