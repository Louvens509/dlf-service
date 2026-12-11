# Étape 4 : gérer les volumes et assurer la persistance

Projet DLF-Service, BTI, Virtualisation et conteneurisation avec Docker, Groupe 5

Étape réalisée le 11/12/2026 sur le même poste que les étapes précédentes (Windows 11 Pro, Docker Desktop 4.100.1,
moteur Docker 29.9.3, conteneurs Linux dans WSL 2).

Les sorties complètes des commandes sont dans les fichiers `01-…` à `06-…` de ce dossier.
Les captures d'écran sont dans `docs/captures/` (fichiers `e4-01` à `e4-09`).

## 1. Ce que demande l'énoncé

| Exigence de l'énoncé | Où c'est fait |
|---|---|
| Créer et utiliser au moins un volume Docker nommé pour les données persistantes | Parties 3 et 4 |
| Associer le volume au service concerné | Partie 4 |
| Créer des données depuis l'application | Partie 5, étape 1 |
| Arrêter puis supprimer le conteneur sans supprimer volontairement le volume | Partie 5, étapes 3 et 4 |
| Recréer le service en réutilisant le volume | Partie 5, étape 5 |
| Démontrer que les données créées avant la suppression sont toujours là | Partie 5, étapes 6 et 7 |
| Expliquer la différence entre un volume nommé et un bind mount | Partie 6 |
| Utiliser `docker volume create`, `ls`, `inspect` et `rm` | Parties 3, 4 et 7 |

## 2. Le problème de départ

Toutes les données de DLF-Service (produits, clients, ventes, utilisateurs, sessions) sont dans la base MariaDB,
qui les écrit dans le dossier `/var/lib/mysql` du conteneur `dlf-db`.

Si ce dossier était dans la couche d'écriture du conteneur, un simple `docker rm dlf-db` effacerait toute la
boutique. L'image officielle `mariadb` prévoit ce risque : son Dockerfile déclare `VOLUME /var/lib/mysql`.
C'est pour cela qu'à l'Étape 2, Docker avait créé tout seul un **volume anonyme** (capture e4-01) :

```
DRIVER    VOLUME NAME
local     2181f6fa7eedca0ac3f6df7191751c9b4ca845994e38f29c6313114bdae6dbc5
```

Un volume anonyme garde les données sur le disque, mais il a deux défauts :

1. son nom est une suite de chiffres et de lettres : on ne sait pas à quoi il sert ;
2. un nouveau conteneur `dlf-db` ne le retrouve pas tout seul. Il recevrait un **nouveau** volume anonyme
   vide, et la boutique repartirait de zéro.

La solution : un **volume nommé**, qu'on rebranche volontairement à chaque création du conteneur.

## 3. Le volume nommé `dlf-db-donnees`

```powershell
docker volume create dlf-db-donnees
docker volume ls
docker volume inspect dlf-db-donnees
```

| Champ de `docker volume inspect` | Valeur | Signification |
|---|---|---|
| `Name` | `dlf-db-donnees` | Le nom choisi : on sait tout de suite que ce sont les données de la base de DLF |
| `Driver` | `local` | Les données sont sur le disque de la machine qui fait tourner Docker |
| `Mountpoint` | `/var/lib/docker/volumes/dlf-db-donnees/_data` | L'endroit réel des fichiers, **dans la machine virtuelle Linux de Docker Desktop** (WSL 2), pas dans un dossier de Windows |
| `CreatedAt` | `2026-12-11T06:18:07Z` | Date de création (heure universelle) |
| `Scope` | `local` | Le volume n'existe que sur ce poste |

## 4. Brancher le volume sur la base

On ne voulait pas perdre les données de l'Étape 3 (10 clients, 200 ventes, 8 produits). On a donc **copié**
l'ancien volume anonyme dans le volume nommé avant de recréer la base (fichier `02-…`, capture e4-02) :

```powershell
docker stop dlf-db
docker run --rm -v "<ancien volume>:/ancien:ro" -v dlf-db-donnees:/nouveau mariadb:11.4 sh -c "cp -a /ancien/. /nouveau/"
docker rm dlf-db
docker run -d --name dlf-db --network dlf-reseau --env-file .env.db -v dlf-db-donnees:/var/lib/mysql -p 127.0.0.1:3307:3306 mariadb:11.4
```

1. `docker stop dlf-db` : on arrête MariaDB proprement, pour que ses fichiers soient complets avant la copie.
2. Un conteneur **temporaire** (`--rm` : il se supprime tout seul à la fin) reçoit les deux volumes et copie les
   fichiers. `:ro` (lecture seule) protège l'ancien volume pendant la copie. `cp -a` garde les propriétaires et
   les droits des fichiers, dont MariaDB a besoin.
3. `docker rm dlf-db` supprime l'ancien conteneur.
4. Le nouveau `dlf-db` reçoit le volume nommé : **`-v dlf-db-donnees:/var/lib/mysql`**.
   À gauche le nom du volume, à droite le dossier du conteneur où MariaDB écrit.

Résultat : `docker inspect dlf-db` montre `Type : volume   Nom : dlf-db-donnees   Destination : /var/lib/mysql`,
la page de connexion répond HTTP 200, et la base contient toujours **10 clients, 200 ventes et 8 produits**.
Même la session du navigateur a survécu : on est resté connecté, car Laravel range les sessions dans la base.

### Le fichier `.env.db`

Les mots de passe de MariaDB ne sont plus écrits dans la commande (comme à l'Étape 2) : ils sont dans le fichier
`.env.db`, donné avec `--env-file`. Ce fichier est secret : il est dans `.gitignore` et ne part jamais sur GitHub.
Le modèle sans mot de passe est `.env.db.example`.

Les variables `MARIADB_…` ne servent qu'au **tout premier démarrage**, quand le volume est vide : MariaDB crée
alors la base `dlf_service`, l'utilisateur `dlf` et les mots de passe. Ici le volume contenait déjà une base,
donc MariaDB n'a rien recréé : il a simplement ouvert les données existantes.

### L'ancien volume anonyme

Une fois la copie vérifiée, l'ancien volume ne servait plus à rien. On l'a supprimé (fichier `03-…`, capture e4-03) :

```powershell
docker volume rm 2181f6fa7eedca0ac3f6df7191751c9b4ca845994e38f29c6313114bdae6dbc5
```

Il ne reste que `dlf-db-donnees` (et `tp7-visites` du TP7). On a aussi essayé de supprimer le volume nommé
pendant que la base l'utilisait :

```
docker volume rm dlf-db-donnees
Error response from daemon: remove dlf-db-donnees: volume is in use - [9a99e0fd9181…]
```

Docker **refuse** : un volume branché sur un conteneur est protégé. `docker system df -v` donne sa taille :
**172 Mo**, avec 1 conteneur qui l'utilise.

## 5. Le test de persistance

| N° | Action | Résultat | Preuve |
|---|---|---|---|
| 1 | Dans l'application, page Clients, bouton « Nouveau client » : nom « Client Test Étape 4 », téléphone +509 30 00 0004, adresse « Créé avant la suppression de dlf-db » | Message « Client « Client Test Étape 4 » ajouté. », la page passe de 10 à **11 clients** | e4-04, e4-05 |
| 2 | On lit la table `customers` directement dans MariaDB | Ligne `id 12, Client Test Étape 4, +509 30 00 0004, 2026-12-11 01:22:35` | e4-06 |
| 3 | `docker stop dlf-db` | Sans base, l'application répond **HTTP 500** (page d'erreur) | e4-06 |
| 4 | `docker rm dlf-db` (sans l'option `-v`) | `docker ps -a` ne montre plus que `dlf-web` et `dlf-app`. `docker volume ls` montre toujours **`dlf-db-donnees`** | e4-06 |
| 5 | On recrée le service avec **la même commande** `docker run … -v dlf-db-donnees:/var/lib/mysql … mariadb:11.4` | Nouveau conteneur `dlf-db` « Up » | e4-07 |
| 6 | On relit la table `customers` | La même ligne : `id 12, Client Test Étape 4`, créée à 01:22:35, **avant** la suppression | e4-07 |
| 7 | On ouvre la fiche du client dans l'application | Toutes les informations sont là (téléphone, adresse, notes) ; l'application répond HTTP 200. Les compteurs sont les mêmes : 11 clients, 200 ventes, 8 produits | e4-08 et fichier `04-…` |

Conclusion : le conteneur `dlf-db` a été **supprimé** puis **recréé**, et rien n'a été perdu. Les données ne
vivent pas dans le conteneur mais dans le volume `dlf-db-donnees`, qui a une vie indépendante.

Pendant que la base était absente, le journal de `dlf-app` a noté la cause de l'erreur 500
(fichier `06-…`) : `getaddrinfo for dlf-db failed`. Le nom `dlf-db` n'existait plus dans le réseau Docker.
Dès que le conteneur a été recréé, l'application l'a retrouvé par son nom, sans rien changer à sa configuration.

## 6. Volume nommé ou bind mount ?

On a fait l'essai avec un **bind mount** (fichier `05-…`, capture e4-09) :

```powershell
docker run --rm -v "C:\wamp64\www\Louvensky\Louvensky-app\docs\etape-4\demo-bind:/partage" nginx:alpine sh -c "cat /partage/depuis-windows.txt && echo 'Ecrit par un conteneur Linux' > /partage/depuis-le-conteneur.txt && ls -x /partage"
```

- Le conteneur a lu `depuis-windows.txt`, un fichier écrit sous Windows.
- Il a écrit `depuis-le-conteneur.txt`. Le conteneur a été supprimé (`--rm`), mais le fichier est resté dans le
  dossier Windows `docs\etape-4\demo-bind` : on peut l'ouvrir avec le Bloc-notes.

Avec le volume nommé, au contraire, on ne voit les fichiers de MariaDB (`dlf_service`, `ibdata1`, `mysql`…)
qu'en passant par Docker : `docker run --rm -v dlf-db-donnees:/donnees:ro nginx:alpine ls -x -w 100 /donnees`.

| | Volume nommé | Bind mount |
|---|---|---|
| Syntaxe | `-v dlf-db-donnees:/var/lib/mysql` (un **nom** à gauche) | `-v C:\chemin\dossier:/partage` (un **chemin** à gauche) |
| Qui choisit l'emplacement | Docker (`/var/lib/docker/volumes/…`, dans sa machine virtuelle) | Nous : un dossier précis de Windows |
| Commandes | `docker volume create / ls / inspect / rm` | Aucune : c'est un dossier ordinaire |
| Si l'emplacement n'existe pas | Docker crée le volume tout seul | Avec `-v`, Docker crée un dossier vide sur la machine ; avec `--mount type=bind`, il refuse |
| Portabilité | Le même nom marche sur Windows, Linux et Mac | Le chemin dépend de la machine (`C:\…` n'existe pas sous Linux) |
| Droits des fichiers | Gérés par Docker, adaptés à Linux | Ceux de Windows : source fréquente de problèmes de permissions |
| Vitesse sous Windows | Rapide (dans la machine virtuelle Linux) | Plus lent (chaque accès traverse Windows et WSL 2) |
| Risque | On ne modifie pas les fichiers par erreur | Un fichier supprimé dans Windows disparaît aussi pour le conteneur |
| Bon usage | **Données d'une base**, données qui doivent durer | Code source en développement, fichier de configuration, sauvegarde à récupérer sous Windows |

C'est pour cela que la base de DLF-Service utilise un **volume nommé** : ses fichiers ne sont faits que pour
MariaDB, ils doivent être rapides, durer, et ne pas dépendre d'un chemin propre à notre PC.

Remarque : `--mount type=volume,source=dlf-db-donnees,target=/var/lib/mysql` fait exactement la même chose que
`-v dlf-db-donnees:/var/lib/mysql`, avec une écriture plus longue mais plus explicite.

## 7. Les commandes `docker volume`

| Commande | Rôle | Utilisée ici |
|---|---|---|
| `docker volume create dlf-db-donnees` | Créer un volume nommé | Partie 3 |
| `docker volume ls` | Lister les volumes (`--filter name=dlf` pour trier) | Parties 3, 4 et 5 |
| `docker volume inspect dlf-db-donnees` | Voir le pilote, l'emplacement et la date | Parties 3 et 6 |
| `docker volume rm <volume>` | Supprimer un volume, **et ses données, définitivement** | Partie 4 (ancien volume anonyme) |
| `docker system df -v` | Voir la place prise par chaque volume | Partie 4 (172 Mo) |

Attention aux suppressions :

- `docker rm dlf-db` supprime le conteneur et **garde** le volume nommé (c'est ce qu'on a vérifié).
- `docker rm -v dlf-db` supprime aussi les volumes **anonymes** du conteneur, mais jamais un volume nommé.
- `docker volume rm dlf-db-donnees` effacerait toute la boutique. Docker le refuse tant qu'un conteneur
  utilise le volume, même arrêté.
- `docker volume prune -a` supprime **tous** les volumes qu'aucun conteneur n'utilise : à ne jamais lancer
  sans savoir ce qu'il y a dedans.

## 8. Questions possibles à l'oral

1. **Différence entre un volume nommé et un bind mount ?** Le volume nommé est géré par Docker, qui choisit où
   ranger les fichiers. Le bind mount branche un dossier précis de notre machine. Voir le tableau de la partie 6.
2. **Pourquoi un volume pour `dlf-db` et pas pour `dlf-app` ?** Le code de l'application est dans l'image : on peut
   la reconstruire à tout moment. Les journaux partent dans `docker logs`, et les sessions et le cache sont dans
   la base. La seule chose qui change et qu'il faut garder, ce sont les données de MariaDB.
3. **Que fait `docker rm dlf-db` au volume ?** Rien. Le conteneur disparaît, le volume reste (partie 5, étape 4).
4. **Comment être sûr de rebrancher les mêmes données ?** En redonnant le même nom : `-v dlf-db-donnees:/var/lib/mysql`.
5. **Pourquoi les mots de passe de `.env.db` n'ont rien changé ?** Les variables `MARIADB_…` servent seulement
   quand le volume est vide. Avec des données existantes, MariaDB garde les utilisateurs déjà enregistrés.
6. **Où sont les données sur le disque ?** Dans la machine virtuelle de Docker Desktop, dans
   `/var/lib/docker/volumes/dlf-db-donnees/_data` (donné par `docker volume inspect`).
7. **Pourquoi l'application affichait une erreur 500 ?** Parce que la base était arrêtée : Laravel ne pouvait pas
   lire les sessions. Le journal de `dlf-app` le dit : `getaddrinfo for dlf-db failed`.
8. **Pourquoi avoir copié l'ancien volume au lieu de repartir de zéro ?** Pour garder les données de l'Étape 3.
   C'est la méthode à connaître pour déplacer des données d'un volume à un autre.

## 9. Captures d'écran pour le rapport

Toutes les captures sont dans `docs/captures/`.

| Fichier | Contenu |
|---|---|
| `e4-01-volume-create.png` | L'ancien volume anonyme, puis `docker volume create`, `ls` et `inspect` de `dlf-db-donnees` |
| `e4-02-migration-volume-nomme.png` | La copie vers le volume nommé, `docker rm`, le nouveau `docker run -v`, le montage et les compteurs (10 clients, 200 ventes, 8 produits) |
| `e4-03-volume-rm.png` | Suppression de l'ancien volume anonyme, refus de supprimer le volume utilisé, taille de 172 Mo |
| `e4-04-formulaire-client.png` | Le formulaire « Nouveau client » rempli dans l'application |
| `e4-05-client-cree.png` | La liste des clients : 11 clients, « Client Test Étape 4 » en tête, message « ajouté » |
| `e4-06-suppression-dlf-db.png` | Le client dans la base, `docker stop` (HTTP 500), `docker rm`, plus de `dlf-db` mais le volume est là |
| `e4-07-recreation-dlf-db.png` | La recréation avec le même volume, le client toujours là, HTTP 200 |
| `e4-08-client-apres-recreation.png` | La fiche du client dans l'application après la recréation |
| `e4-09-bind-mount-et-volume.png` | Le bind mount sur `docs\etape-4\demo-bind` et le contenu du volume nommé |

Sur la capture e4-02, la première commande (`docker stop dlf-db`) est sortie du haut de la fenêtre ; elle est
au début du fichier `02-migration-vers-volume-nomme.txt`. Même chose pour la première ligne de la capture e4-03.

## 10. État laissé pour l'Étape 5

État vérifié le 11/12/2026 à la fin de l'étape (fichier `06-…`) :

| Élément | État | Remarque |
|---|---|---|
| `dlf-db` | Up, `127.0.0.1:3307` | Volume **`dlf-db-donnees`** sur `/var/lib/mysql`, réseau `dlf-reseau` seulement |
| `dlf-app` | Up, 9000 interne | Pas modifié |
| `dlf-web` | Up, `127.0.0.1:8081` | Pas modifié |
| Volume `dlf-db-donnees` | 172 Mo | Contient toute la boutique (11 clients, 200 ventes, 8 produits) |
| Réseau `dlf-reseau` | `dlf-db`, `dlf-web`, `dlf-app` | Sera expliqué à l'Étape 5 |
| `tp7-web` et volume `tp7-visites` | Pas touchés | Démo du TP7 |

## 11. Remarques

1. Le client de test a l'identifiant 12 et non 11. Un premier essai, fait par un script, avait mal enregistré les
   accents (« Ã‰tape » au lieu de « Étape ») à cause de l'encodage du fichier du script. Cette ligne ratée
   (identifiant 11) a été supprimée, puis le client a été recréé correctement depuis l'application.
2. L'étape 5 du test (la recréation) a été rejouée une fois : la première capture avait pris une autre fenêtre
   à la place du terminal. Les deux fois, le résultat était le même (le client toujours présent). Le fichier
   `04-test-persistance.txt` contient la version rejouée.
3. L'ancien volume anonyme n'a été supprimé qu'**après** avoir vérifié que la copie était complète.
4. La commande de nettoyage écrite à la fin de l'Étape 2 (`docker rm -f -v dlf-db dlf-web dlf-php`) ne doit plus
   servir telle quelle : `dlf-php` n'existe plus, et les données sont maintenant dans `dlf-db-donnees`.
5. Le port `127.0.0.1:3307` de la base est encore publié. Seul `dlf-app` a besoin de joindre la base, par le réseau
   Docker : ce port sera retiré à l'Étape 5 (« n'exposer que les ports nécessaires »).
6. Pour l'Étape 6 (Docker Compose), il faudra déclarer le volume avec `name: dlf-db-donnees`. Sinon Compose
   ajoute le nom du projet devant (par exemple `louvensky-app_dlf-db-donnees`) et créerait un volume neuf, vide.
7. Les fichiers `.env.db` (secret) et `.env.db.example` (modèle) sont nouveaux. `.env.db` est exclu de Git par
   `.gitignore` et des images par `.dockerignore` (règle `.env.*`).
8. Amélioration possible (facultative dans l'énoncé) : une sauvegarde régulière de la base, par exemple avec
   `mariadb-dump`, rangée dans un dossier Windows grâce à un bind mount.
