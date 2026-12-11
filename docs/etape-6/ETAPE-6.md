# Étape 6 : orchestrer l'application avec Docker Compose

Projet DLF-Service, BTI, Virtualisation et conteneurisation avec Docker, Groupe 5

Étape réalisée le 11/12/2026 (Windows 11 Pro, Docker Desktop 4.100.1, moteur 29.9.3, Docker Compose v5.7.1).

Les sorties complètes des commandes sont dans les fichiers `01-…` à `10b-…` de ce dossier.
Les captures d'écran sont dans `docs/captures/` (fichiers `e6-01` à `e6-15`).

## 1. Ce que demande l'énoncé

| Exigence de l'énoncé | Où c'est fait |
|---|---|
| Un fichier `compose.yaml` qui déclare les services | Partie 2 |
| Images utilisées ou construites | Partie 2 (`image:` et `build:`) |
| Ports | Partie 2 (un seul port publié) |
| Variables d'environnement et façon de les transmettre | Partie 3 |
| Volumes et réseaux | Partie 2 |
| Dépendances entre services et contrôles de santé | Partie 4 |
| Vérifier que la pile démarre, s'arrête et redémarre | Parties 7 et 8 |
| `docker compose up`, `up -d`, `down`, `build`, `ps`, `logs`, `exec`, `config` | Partie 8 |
| Test de reproductibilité obligatoire | Partie 6 |

## 2. Le fichier `compose.yaml`

Il est à la racine du projet, à côté du `Dockerfile`. Il remplace toutes les commandes `docker run`,
`docker network create` et `docker volume create` des Étapes 3 à 5.

| | `dlf-db` | `dlf-app` | `dlf-web` |
|---|---|---|---|
| Image | `mariadb:11.4` (officielle) | `dlf-service-app:1.0`, **construite** (`build:` cible `application`) | `dlf-service-web:1.0`, **construite** (`build:` cible `web`) |
| Variables | `env_file: .env.db` | `env_file: .env.docker` | aucune |
| Volume | `dlf-db-donnees:/var/lib/mysql` | aucun | aucun |
| Réseaux | `dlf-reseau-db` | `dlf-reseau-web` et `dlf-reseau-db` | `dlf-reseau-web` |
| Port publié | aucun | aucun | `127.0.0.1:8081:80` |
| Dépend de | rien | `dlf-db` en bonne santé | `dlf-app` en bonne santé |
| Contrôle de santé | `healthcheck.sh --connect --innodb_initialized` | port 9000 de PHP-FPM ouvert | page `/up` de Laravel |
| Redémarrage | `unless-stopped` | `unless-stopped` | `unless-stopped` |

En bas du fichier :

- `volumes:` déclare `dlf-db-donnees` avec `name: dlf-db-donnees`. Sans ce `name`, Compose ajouterait le nom
  du projet devant (`dlf-service_dlf-db-donnees`).
- `networks:` déclare `dlf-reseau-web` et `dlf-reseau-db`, ce dernier avec `internal: true` (pas d'Internet),
  comme à l'Étape 5.
- `name: dlf-service` en haut du fichier fixe le nom du projet, quel que soit le dossier où il est copié.
- `container_name:` garde les noms `dlf-db`, `dlf-app` et `dlf-web` des étapes précédentes.

`restart: unless-stopped` : Docker relance un conteneur qui s'arrête tout seul (plantage, redémarrage de
Docker Desktop), sauf si on l'a arrêté nous-mêmes.

## 3. Les variables d'environnement

| Fichier | Lu par | Contenu | Publié ? |
|---|---|---|---|
| `.env.db` | `dlf-db` | `MARIADB_ROOT_PASSWORD`, `MARIADB_DATABASE`, `MARIADB_USER`, `MARIADB_PASSWORD` | Non (`.gitignore`) |
| `.env.docker` | `dlf-app` | `APP_KEY`, `APP_URL`, `DB_PASSWORD`, `DLF_SEED`... | Non (`.gitignore`) |
| `.env.db.example`, `.env.docker.example` | personne | Les mêmes noms, **sans valeurs** | Oui |

Les réglages qui ne sont pas secrets (`DB_HOST=dlf-db`, `DB_DATABASE=dlf_service`, `APP_ENV=production`...)
sont déjà dans l'image (Étape 3). `compose.yaml` ne contient donc **aucun mot de passe**.

`env_file:` est utilisé plutôt que `environment:` : avec `environment:`, il faudrait écrire les valeurs dans
`compose.yaml`, ou utiliser des `${VARIABLE}`. Compose irait alors les chercher dans le fichier `.env` du
dossier, qui est ici le fichier de travail de Laravel sans Docker. Avec `env_file:`, chaque conteneur reçoit
seulement son propre fichier.

Attention : `docker compose config` affiche la configuration **avec le contenu des fichiers `env_file`**, donc
avec les mots de passe. Pour la montrer sans risque : `docker compose config --no-env-resolution`.

## 4. L'ordre de démarrage et les contrôles de santé

`depends_on` avec `condition: service_healthy` impose cet ordre :

1. `dlf-db` démarre. Il est « healthy » quand MariaDB accepte les connexions.
2. `dlf-app` démarre seulement à ce moment-là. Son script crée ou met à jour les tables, puis lance PHP-FPM.
   Il est « healthy » quand le port 9000 répond, donc après les migrations.
3. `dlf-web` démarre en dernier. Il est « healthy » quand la page `/up` répond, ce qui prouve que tout le chemin
   Nginx → PHP-FPM → Laravel fonctionne.

`depends_on` sans condition attendrait seulement que le conteneur soit **lancé**, pas qu'il soit **prêt**.
Le script de l'application garde quand même ses 30 essais de connexion à la base (Étape 3) : il marche aussi
sans Compose.

`start_period: 90s` pour l'application : au premier démarrage, les migrations et les données de
démonstration prennent du temps. Pendant cette période, un échec du contrôle ne compte pas.

## 5. Passer des objets faits à la main à Compose

Compose marque tout ce qu'il crée avec des étiquettes (`com.docker.compose.project=dlf-service`). Il refuse
d'utiliser un réseau du même nom créé à la main, et n'aime pas un volume créé à la main. Il fallait donc
retirer les objets des Étapes 4 et 5 **sans perdre les données** (captures e6-02 et e6-08) :

1. arrêter les trois conteneurs (une base arrêtée donne une copie propre) ;
2. copier le volume dans un volume de sauvegarde `dlf-db-sauvegarde` (même taille, 156 068 Ko, et mêmes 256
   fichiers des deux côtés), plus une archive `.tgz` de sécurité ;
3. supprimer les conteneurs, les deux réseaux et le volume `dlf-db-donnees` ;
4. faire le test de reproductibilité (partie 6) ;
5. `docker compose up --no-start` : Compose crée son volume `dlf-db-donnees`, ses réseaux et ses conteneurs,
   sans rien démarrer ;
6. recopier la sauvegarde dans ce nouveau volume, puis `docker compose up -d --wait`.

Résultat : le client « Client Test Étape 4 » (id 12) créé à l'Étape 4 est toujours là, avec les 11 clients
et les 200 ventes.

## 6. Le test de reproductibilité

Question de l'énoncé : quelqu'un qui n'a que le dépôt et le `README.md` peut-il tout démarrer ?

**Méthode** : une copie neuve du projet dans un autre dossier (`test-reproductibilite`), qui ne contient que
ce qu'il y aurait dans le dépôt Git : pas de `vendor`, pas de `node_modules`, pas de `public/build`, pas de
`.env`, `.env.docker` ni `.env.db` (capture e6-03). Ensuite, seulement les étapes du README, dans l'ordre.

| Étape du README | Commande | Résultat |
|---|---|---|
| 2. Fichiers de configuration | `Copy-Item .env.db.example .env.db`, idem pour `.env.docker` | Fichiers créés |
| 3. Mots de passe | Remplis (ici par un petit script, pour ne pas les montrer) | `DB_PASSWORD` identique à `MARIADB_PASSWORD` : True |
| 4. Construire | `docker compose build` | `Image dlf-service-web:1.0 Built`, `Image dlf-service-app:1.0 Built` |
| 5. Clé Laravel | `docker compose run --rm --no-deps dlf-app php artisan key:generate --show` | Clé de 51 caractères, copiée dans `.env.docker` |
| 6. Démarrer | `docker compose up -d --wait` | Les trois services « healthy » en **105 secondes** |
| 7. Ouvrir | http://localhost:8081 | HTTP 200, connexion avec `demo@stock.test`, tableau de bord affiché (e6-06) |

Données créées automatiquement sur la base vide : 3 comptes, 8 produits, 10 clients, 201 ventes.

Le test a ensuite été effacé avec `docker compose down -v` (conteneurs, réseaux **et volume** de test).

Remarque honnête : le test a été fait sur le même PC. Les images de base et les dépendances déjà téléchargées
ont été réutilisées par le cache de Docker. Sur un PC neuf, la première construction télécharge tout et prend
plusieurs minutes, comme l'indique le README.

## 7. Démarrer, arrêter, redémarrer

| Action | Commande | Résultat |
|---|---|---|
| Arrêter sans supprimer | `docker compose stop` | Les 3 conteneurs « Exited (0) », la page ne répond plus (HTTP 000) |
| Relancer | `docker compose start --wait` | Les 3 « healthy », HTTP 200 |
| Redémarrer un seul service | `docker compose restart dlf-app` | `dlf-app` « healthy » 24 s après, les autres n'ont pas bougé |
| Tout supprimer sauf les données | `docker compose down` | Plus aucun conteneur, plus aucun réseau `dlf`, le volume `dlf-db-donnees` est toujours là |
| Tout recréer | `docker compose up -d --wait` | Nouveaux conteneurs, même volume : client 12, 11 clients et 200 ventes toujours là, HTTP 200 |

## 8. Les commandes Compose utilisées

| Commande | Rôle | Capture |
|---|---|---|
| `docker compose config --quiet` | Vérifier que le fichier est valide | e6-01 |
| `docker compose config --services`, `--volumes`, `--networks`, `--images` | Lister ce que le fichier déclare | e6-01 |
| `docker compose build` | Construire les deux images personnalisées | e6-04 |
| `docker compose run --rm --no-deps dlf-app ...` | Lancer une commande unique dans un conteneur jetable | e6-04 |
| `docker compose up` | Créer et démarrer, terminal **attaché** aux journaux des 3 services | e6-14 |
| `docker compose up -d --wait` | Créer et démarrer **en arrière-plan**, et attendre la bonne santé | e6-05, e6-08, e6-15 |
| `docker compose up --no-start` | Créer sans démarrer | e6-08 |
| `docker compose ps` | État et santé des services | e6-05, e6-09 à e6-11, e6-15 |
| `docker compose logs --tail 9 dlf-app` | Les journaux d'un service | e6-11 |
| `docker compose exec dlf-app ...` | Lancer une commande dans un conteneur en marche | e6-12 |
| `docker compose stop` / `start` / `restart` | Arrêter, relancer, redémarrer | e6-09 à e6-11 |
| `docker compose down` | Supprimer conteneurs et réseaux, garder le volume | e6-13 |
| `docker compose down -v` | Tout supprimer, volume compris | e6-07 |

Différence entre `up` et `up -d` : `up` garde le terminal attaché et affiche les journaux des trois services
mêlés (préfixés `dlf-db |`, `dlf-app |`...) ; Ctrl+C arrête tout. `up -d` rend la main tout de suite et laisse
tourner les conteneurs en arrière-plan. Pour la capture e6-14, les conteneurs ont été arrêtés au bout d'une
minute depuis un autre terminal, ce qui a terminé `up` ; la sortie complète (164 lignes) est dans
`10b-up-attache-complet.txt`.

## 9. Questions possibles à l'oral

1. **Qu'apporte Compose par rapport aux `docker run` ?** Toute l'application est décrite dans un seul fichier.
   Une commande la démarre, une autre l'arrête, et n'importe qui obtient la même chose.
2. **Différence entre `docker compose stop` et `down` ?** `stop` arrête les conteneurs sans les supprimer.
   `down` les supprime avec les réseaux. Aucun des deux ne touche au volume, sauf `down -v`.
3. **À quoi sert `depends_on: condition: service_healthy` ?** À attendre qu'un service soit prêt, pas seulement
   lancé. Sinon l'application démarrerait avant que MariaDB accepte les connexions.
4. **Comment Compose sait-il qu'un service est en bonne santé ?** Il lance régulièrement la commande
   `healthcheck`. Code 0 : sain. Plusieurs échecs de suite : « unhealthy ».
5. **Où sont les mots de passe ?** Dans `.env.db` et `.env.docker`, jamais publiés. `compose.yaml` et l'image
   n'en contiennent aucun.
6. **Pourquoi `build:` et `image:` ensemble ?** `build:` dit comment construire l'image, `image:` le nom à lui
   donner. Ce nom servira pour la publier sur Docker Hub.
7. **Comment les services se trouvent-ils ?** Par leur nom, grâce au DNS des réseaux créés par Compose, comme à
   l'Étape 5.
8. **Comment prouver la reproductibilité ?** Une copie neuve du dépôt, sans secrets ni dépendances, démarrée en
   suivant seulement le README : elle fonctionne (partie 6).

## 10. Captures d'écran pour le rapport

| Fichier | Contenu |
|---|---|
| `e6-01-config.png` | `docker compose config` : fichier valide, services, volume, réseaux, images |
| `e6-02-sauvegarde-nettoyage.png` | Copie du volume, vérification, retrait des objets faits à la main |
| `e6-03-reproductibilite-preparation.png` | Copie neuve sans secrets ni dépendances, étapes 2 et 3 du README |
| `e6-04-reproductibilite-build-cle.png` | `docker compose build` et création de la clé (masquée) |
| `e6-05-reproductibilite-demarrage.png` | `up -d --wait` en 105 s, 3 services « healthy », HTTP 200, données créées |
| `e6-06-reproductibilite-navigateur.png` | Le tableau de bord de l'installation neuve |
| `e6-07-reproductibilite-down-v.png` | `docker compose down -v` efface le test |
| `e6-08-vrai-projet-sous-compose.png` | Le vrai projet sous Compose, avec ses données de l'Étape 4 |
| `e6-09-stop.png` | `docker compose stop` |
| `e6-10-start.png` | `docker compose start --wait` |
| `e6-11-restart-logs.png` | `docker compose restart dlf-app` et `docker compose logs` |
| `e6-12-exec.png` | `docker compose exec` (utilisateur `www-data`, environnement de production) |
| `e6-13-down.png` | `docker compose down` : conteneurs et réseaux supprimés, volume conservé |
| `e6-14-up-attache.png` | `docker compose up` attaché (début et fin des journaux) |
| `e6-15-up-d-persistance.png` | `up -d --wait` après `down` : les données sont toujours là |

Les captures e6-02, e6-05, e6-07 et e6-08 ont des sorties plus longues que la fenêtre : leurs premières lignes
sont sorties par le haut. Elles sont complètes dans les fichiers texte correspondants.

## 11. État laissé pour l'Étape 7

L'application tourne sous Compose (projet `dlf-service`), les trois services « healthy », sur
http://localhost:8081. Le volume `dlf-db-sauvegarde` est gardé jusqu'à la fin des tests de l'Étape 8.
`tp7-web` (TP7) n'a pas été touché.
