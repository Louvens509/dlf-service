# Étape 8 : tests, dépannage et corrections

Projet DLF-Service, BTI, Virtualisation et conteneurisation avec Docker, Groupe 5

Étape réalisée le 11/12/2026 (Windows 11 Pro, Docker Desktop 4.100.1, moteur 29.9.3, Docker Compose v5.7.1).

Les sorties complètes des commandes sont dans les fichiers `01-…` à `09-…` de ce dossier.
Les captures d'écran sont dans `docs/captures/` (fichiers `e8-01` à `e8-18`). Quand une capture est coupée en
haut (sortie trop longue pour la fenêtre), le début se trouve dans le fichier texte correspondant.

## 1. Ce que demande l'énoncé

| Test demandé | Fait | Partie |
|---|---|---|
| Arrêter un service essentiel | Arrêt de la base `dlf-db` | 3 |
| Introduire une erreur de configuration de connexion à la base, puis la corriger | `DB_HOST=127.0.0.1` ajouté dans `.env.docker` | 4 |
| Provoquer un conflit de port et expliquer comment le résoudre | Un autre conteneur prend le port 8081 | 5 |
| Utiliser les journaux pour trouver une cause | Extension PHP `intl` manquante, puis données de langue manquantes | 2 |
| Supprimer puis recréer un conteneur et vérifier la persistance | Suppression de `dlf-db`, données intactes | 6 |
| Tout redémarrer avec Compose | `docker compose down` puis `up -d --wait` | 7 |
| En plus (extension) | Sauvegarde et restauration de la base | 8 |

## 2. Test 4 : utiliser les journaux pour trouver une cause

Ce test est un vrai problème, remarqué dès l'Étape 5 et corrigé ici.

| | |
|---|---|
| **Problème** | La commande `php artisan db:show` (vérification de la connexion à la base) se termine par une erreur. |
| **Symptôme** | `The "intl" PHP extension is required to use the [format] method.` (capture e8-01) |
| **Diagnostic** | Le message vient de Laravel. `php -m` dans le conteneur liste les extensions chargées : `intl presente : False`. |
| **Cause** | L'image officielle `php:8.4-fpm-alpine` ne contient pas l'extension `intl`, qui sert à formater les nombres et les dates. |
| **Correction** | Dans le `Dockerfile`, installer `intl` avec `pdo_mysql` (`docker-php-ext-install intl pdo_mysql`), avec la bibliothèque `icu-libs` gardée dans l'image et `icu-dev` (seulement pour compiler) supprimée dans la même instruction. Puis `docker compose build` et recréation des conteneurs (capture e8-02). |

Résultat (capture e8-03) : `intl presente : True`, et `db:show` affiche MariaDB 11.4.14, 22 tables, code de sortie 0.

**Un second problème trouvé en vérifiant la correction.** Un test de formatage en français a donné
`1,234,567.5`, c'est-à-dire le format anglais.

| | |
|---|---|
| **Diagnostic** | `apk info` dans le conteneur : seuls `icu-libs` et `icu-data-en` sont installés (capture e8-04). |
| **Cause** | Sur Alpine, `icu-libs` n'installe que les données de la langue anglaise. |
| **Correction** | Une ligne de plus dans le `Dockerfile` : `RUN apk add --no-cache icu-data-full`. Elle est **séparée** de la ligne qui compile `intl` : la compilation (20 minutes avec notre connexion) reste en cache, et la reconstruction n'a pris que 106 secondes. |

Résultat : `1 234 567,5` et « vendredi 11 décembre 2026 ». Prix à payer : l'image de l'application passe de
204 Mo à 273 Mo (données de toutes les langues, 33 Mo, plus `intl`, 15 Mo).

Nous avons aussi corrigé un **message trompeur** repéré à l'Étape 7 : quand la commande `migrate` échouait, le
script de démarrage disait toujours « La base ne répond pas encore », même quand la vraie cause était autre.
Il dit maintenant « Échec de migrate (cause : voir le message ci-dessus) » et, après 30 essais, indique quoi
vérifier (`DB_HOST`, `DB_PASSWORD`, état de `dlf-db`). Le test 2 montre le nouveau message.

## 3. Test 1 : arrêter un service essentiel

| | |
|---|---|
| **Problème** | La base de données s'arrête (simulé avec `docker stop dlf-db`, comme si elle plantait). |
| **Symptôme** | `/up` répond encore (200), mais la page de connexion met **20 secondes** puis affiche une **erreur 500** (capture e8-05). |
| **Diagnostic** | `docker compose ps -a` : `dlf-db  Exited (0)`. Le journal de l'application (`docker compose logs dlf-app`) : `SQLSTATE[HY000] [2002] php_network_getaddresses: getaddrinfo for dlf-db failed: Try again`. |
| **Cause** | Le conteneur arrêté n'a plus d'adresse sur le réseau : le nom `dlf-db` ne se résout plus. Le réseau de la base étant interne (sans Internet), la recherche du nom attend son délai maximal avant d'échouer, d'où les 20 secondes. La page `/up` ne touche pas la base, elle reste à 200. |
| **Correction** | `docker compose up -d --wait` : Compose voit que `dlf-db` manque, le redémarre et attend qu'il soit en bonne santé (capture e8-06). Page de connexion de nouveau à 200 en 0,04 s, données intactes (11 clients, 200 ventes). |

À retenir : le contrôle de santé de `dlf-app` vérifie seulement que PHP-FPM écoute. Il est resté « healthy »
pendant la panne de la base. C'est voulu (redémarrer PHP ne réparerait pas la base), mais il faut regarder
l'état de **tous** les services avec `docker compose ps`.

## 4. Test 2 : erreur de configuration de la connexion à la base

| | |
|---|---|
| **Problème** | Quelqu'un ajoute à la fin de `.env.docker` le réglage habituel de Laravel hors Docker : `DB_HOST=127.0.0.1`. |
| **Symptôme** | Après `docker compose up -d dlf-app`, le site répond **502 Bad Gateway** et `dlf-app` reste en `health: starting` (capture e8-07). |
| **Diagnostic** | Le journal de `dlf-app` : `SQLSTATE[HY000] [2002] Connection refused`, suivi de `Échec de migrate (cause : voir le message ci-dessus). Nouvel essai dans 2 secondes (12/30)`. Puis `docker compose exec dlf-app sh -c "echo DB_HOST=$DB_HOST; getent hosts dlf-db"` : `DB_HOST=127.0.0.1`, alors que `dlf-db` existe bien (172.20.0.2). |
| **Cause** | Dans un conteneur, `127.0.0.1` désigne **le conteneur lui-même**, où il n'y a pas de MariaDB. La base est un autre conteneur, joignable par son nom `dlf-db`. Comme les migrations échouent, le script ne lance jamais PHP-FPM : Nginx ne peut pas lui transmettre les pages, d'où le 502. Une valeur de `.env.docker` remplace celle de l'image (`DB_HOST=dlf-db`). |
| **Correction** | Retirer la ligne fausse de `.env.docker` puis `docker compose up -d --wait dlf-app` (capture e8-08). `printenv DB_HOST` affiche de nouveau `dlf-db`, le site répond 200. Le fichier `.env.docker` a été vérifié identique à l'original (empreinte SHA-256). |

Un mauvais mot de passe (`DB_PASSWORD` différent de `MARIADB_PASSWORD`) donne le même symptôme avec une autre
erreur : `SQLSTATE[HY000] [1045] Access denied for user 'dlf'` (vu à l'Étape 7 avec l'ancien mot de passe).

## 5. Test 3 : conflit de port

| | |
|---|---|
| **Problème** | Pendant que le site est arrêté, un autre programme prend le port 8081 (simulé avec `docker run -d --name autre-programme -p 127.0.0.1:8081:80 nginx:alpine`). |
| **Symptôme** | `docker compose up -d` échoue : `Bind for 127.0.0.1:8081 failed: port is already allocated`. `dlf-web` reste à l'état `Created` (capture e8-09). |
| **Diagnostic** | `docker ps --filter "publish=8081"` montre `autre-programme`. Pour un programme qui n'est pas un conteneur : `Get-NetTCPConnection -LocalPort 8081 -State Listen` donne le processus qui écoute (ici `com.docker.backend`, le programme de Docker Desktop qui publie les ports des conteneurs). |
| **Cause** | Un port de la machine ne peut être utilisé que par un seul programme à la fois. |
| **Correction 1** | Libérer le port : `docker rm -f autre-programme`, puis relancer (capture e8-10). |
| **Correction 2** | Si l'autre programme doit rester : changer le port **de gauche** dans `compose.yaml` (ligne 119), par exemple `"127.0.0.1:8082:80"`, puis ouvrir `http://localhost:8082`. C'est ce que nous avons fait dès l'Étape 2 : 8080 était déjà pris, d'où 8081. |

**Un problème de plus, découvert pendant ce test** (capture e8-11). Après avoir libéré le port,
`docker compose up -d --wait` a démarré `dlf-web`, mais il est resté « unhealthy » et le site ne répondait pas
(HTTP 000).

- **Diagnostic** : le journal de `dlf-web` montrait `recv() failed (111: Connection refused) while resolving,
  resolver: 127.0.0.11:53` (le DNS interne de Docker ne répondait pas dans ce conteneur), et
  `docker port dlf-web` ne montrait **aucun port**.
- **Cause** : le conteneur `dlf-web` avait été créé pendant le conflit. Son démarrage avait échoué en pleine
  configuration du réseau, et cette configuration est restée incomplète au démarrage suivant.
- **Correction** : recréer le conteneur : `docker compose up -d --wait --force-recreate dlf-web`. Résultat :
  `80/tcp -> 127.0.0.1:8081`, trois services « healthy », HTTP 200.
- **Leçon** : après un échec de démarrage lié au réseau ou aux ports, on recrée le conteneur au lieu de
  simplement le relancer. Cette règle a été ajoutée au README.

## 6. Test 5 : supprimer puis recréer un conteneur, vérifier la persistance

| | |
|---|---|
| **Avant** | 11 clients, 200 ventes, client n° 12 « Client Test Étape 4 » (créé depuis l'application à l'Étape 4). Conteneur `673ecccf…` (capture e8-12). |
| **Action** | `docker rm -f dlf-db` : le conteneur est supprimé. `docker ps -a` ne le montre plus ; `docker volume ls` montre que le volume `dlf-db-donnees` est toujours là. |
| **Recréation** | `docker compose up -d --wait` crée un **nouveau** conteneur (`ac4d7f99…`) qui monte le même volume (capture e8-13). |
| **Après** | Exactement les mêmes données : 11 clients, 200 ventes, client n° 12. |

Les données ne sont pas dans le conteneur mais dans le volume : supprimer le conteneur ne perd rien.

## 7. Test 6 : tout redémarrer avec Compose

1. `docker compose down` arrête et supprime les trois conteneurs et les deux réseaux (capture e8-14).
   `docker compose ps -a` est vide, il n'y a plus de réseau `dlf-reseau-*`, mais le volume `dlf-db-donnees` est
   toujours là : `down` ne supprime jamais les volumes (seul `down -v` le ferait).
2. `docker compose up -d --wait` recrée les réseaux puis les conteneurs **dans l'ordre** grâce à `depends_on` et
   aux contrôles de santé : base, puis application, puis Nginx (capture e8-15).
3. Vérification (capture e8-16) : `/up` et `/login` à 200, 11 clients, 200 ventes, client n° 12, réseaux recréés.
   Le tableau de bord s'affiche normalement dans le navigateur (capture e8-18).

## 8. Extension : sauvegarde et restauration de la base

Avec les conteneurs en lecture seule, l'ancienne méthode du README (écrire la sauvegarde dans le conteneur puis
la copier avec `docker compose cp`) ne convient plus : le dossier `/tmp` du conteneur est en mémoire et
`docker cp` ne le voit pas. La nouvelle méthode envoie directement la sauvegarde vers un fichier du PC
(capture e8-17) :

```powershell
# Sauvegarde (le mot de passe est lu dans le conteneur, il n'apparaît pas dans la commande)
cmd /c 'docker compose exec -T dlf-db sh -c "mariadb-dump --no-tablespaces -u dlf -p$MARIADB_PASSWORD dlf_service" > sauvegardes\dlf-service-2026-12-11.sql'

# Restauration
cmd /c 'docker compose exec -T dlf-db sh -c "mariadb -u dlf -p$MARIADB_PASSWORD dlf_service" < sauvegardes\dlf-service-2026-12-11.sql'
```

`cmd /c` est utilisé parce que les redirections `>` et `<` de PowerShell 5.1 changent l'encodage du fichier.

Test : sauvegarde de 167 Ko (22 tables, « Dump completed »), puis « accident » (`DELETE FROM customers WHERE
id = 12` : 10 clients), puis restauration : de nouveau 11 clients et le client n° 12. Le dossier `sauvegardes`
est exclu de Git (`.gitignore`) et des images (`.dockerignore`), car une sauvegarde contient les vraies données.

## 9. Tableau récapitulatif pour le rapport

| Test | Symptôme | Commande de diagnostic | Cause | Correction |
|---|---|---|---|---|
| Journaux (intl) | `db:show` : « The intl PHP extension is required » | `docker compose exec dlf-app php -m` | Extension absente de l'image officielle | `docker-php-ext-install intl` dans le Dockerfile, reconstruction |
| Journaux (langue) | Format anglais `1,234,567.5` en français | `docker compose exec dlf-app apk info` | Alpine n'installe que `icu-data-en` | `apk add icu-data-full` (couche séparée) |
| Arrêt de la base | Connexion : 20 s puis erreur 500 | `docker compose ps -a`, `docker compose logs dlf-app` | `dlf-db` arrêté, nom introuvable | `docker compose up -d --wait` |
| Mauvaise configuration | 502, `dlf-app` en `health: starting` | `docker compose logs dlf-app`, `exec ... echo $DB_HOST` | `DB_HOST=127.0.0.1` désigne le conteneur lui-même | Retirer la ligne, `up -d --wait dlf-app` |
| Conflit de port | `port is already allocated` | `docker ps --filter publish=8081`, `Get-NetTCPConnection` | Port déjà pris par un autre programme | Libérer le port ou changer le port de gauche |
| Conteneur à moitié configuré | `dlf-web` unhealthy, HTTP 000 | `docker compose logs dlf-web`, `docker port dlf-web` | Réseau incomplet après l'échec | `up -d --force-recreate dlf-web` |
| Suppression d'un conteneur | Aucun (données intactes) | Requête SQL avant et après | Données dans le volume | Aucune correction nécessaire |
| Redémarrage complet | Aucun (tout revient) | `docker compose ps`, `curl`, SQL | Compose recrée tout dans l'ordre | Aucune correction nécessaire |

## 10. Questions possibles à l'oral

1. **Comment trouvez-vous la cause d'une panne ?** `docker compose ps` pour voir quel service ne va pas, puis
   `docker compose logs <service>` pour lire l'erreur exacte, puis `docker compose exec` pour vérifier dans le
   conteneur (variables, noms sur le réseau).
2. **Pourquoi `127.0.0.1` ne marche pas pour la base ?** Dans un conteneur, c'est le conteneur lui-même. On
   joint un autre conteneur par son nom de service sur le réseau Docker.
3. **Que faire si le port 8081 est déjà pris ?** Trouver qui l'utilise, l'arrêter, ou changer le port de gauche
   dans `compose.yaml`. Après un échec, recréer le conteneur (`--force-recreate`).
4. **Pourquoi l'erreur 502 et pas 500 ?** 502 vient de Nginx : il n'arrive pas à joindre PHP-FPM. 500 vient de
   Laravel : PHP tourne, mais l'application a une erreur (par exemple la base arrêtée).
5. **Les données survivent-elles à `docker compose down` ?** Oui, le volume reste. Seul `down -v` le supprime.
6. **Pourquoi deux lignes `RUN` pour intl et ses données ?** Pour garder la longue compilation de `intl` en
   cache : seule la nouvelle couche est reconstruite.

## 11. Captures d'écran pour le rapport

| Fichier | Contenu |
|---|---|
| `e8-01-journaux-intl-avant.png` | L'erreur « intl PHP extension is required » et `intl presente : False` |
| `e8-02-nouvelles-images.png` | Images reconstruites, conteneurs recréés, trois services « healthy » |
| `e8-03-intl-chargee-format-anglais.png` | `intl` chargée, `db:show` sans erreur, mais format anglais |
| `e8-04-donnees-langue-corrigees.png` | `icu-data-en` seulement, ajout de `icu-data-full`, format et date en français |
| `e8-05-arret-base-panne.png` | Base arrêtée : 500 en 20 s, `Exited`, erreur trouvée dans le journal |
| `e8-06-arret-base-correction.png` | `docker compose up -d --wait`, 200, données intactes |
| `e8-07-erreur-config-panne.png` | `DB_HOST=127.0.0.1` : 502, `Connection refused`, nouveau message du script |
| `e8-08-erreur-config-correction.png` | Ligne retirée, `dlf-app` recréé, 200, `DB_HOST` = `dlf-db` |
| `e8-09-conflit-de-port.png` | `port is already allocated`, qui utilise le port 8081 |
| `e8-10-conflit-port-liberer.png` | Port libéré, mais `dlf-web` unhealthy ; changement de port possible |
| `e8-11-conflit-port-recreer-web.png` | Diagnostic du DNS interne, recréation de `dlf-web`, 200 |
| `e8-12-supprimer-conteneur-base.png` | Données avant, suppression du conteneur, volume toujours là |
| `e8-13-recreer-donnees-intactes.png` | Nouveau conteneur, mêmes données |
| `e8-14-compose-down.png` | `docker compose down` : conteneurs et réseaux supprimés, volume conservé |
| `e8-15-compose-up.png` | `docker compose up -d --wait` : tout recréé dans l'ordre |
| `e8-16-tout-fonctionne.png` | 200, données intactes, réseaux recréés |
| `e8-17-sauvegarde-restauration.png` | Sauvegarde, suppression accidentelle, restauration |
| `e8-18-tableau-de-bord-final.png` | Le tableau de bord après tous les tests |
