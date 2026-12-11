# Guide pas à pas — Étape 2 : gérer les images et les conteneurs

Projet DLF-Service · BTI · Groupe 5

**Comment utiliser ce guide :** fais les parties dans l'ordre. Chaque commande est dans un cadre gris :
copie-la **en entier**, colle-la dans PowerShell (clic droit = coller), puis appuie sur **Entrée**.
Après chaque commande, compare avec « **Résultat attendu** ». Si ce n'est pas pareil, arrête-toi et
préviens-moi (voir la partie 10).

**Durée :** environ 1 heure (le téléchargement des images peut être long si la connexion est faible).

---

## Ce que demande l'énoncé (Étape 2)

| Exigence de l'énoncé | Où c'est fait dans ce guide |
|---|---|
| Télécharger les images nécessaires à la solution | Partie 1 |
| Créer et lancer des conteneurs avec des noms explicites | Partie 2 |
| Configurer les ports pour accéder depuis la machine hôte | Partie 2 |
| Afficher les conteneurs actifs et ceux qui sont arrêtés | Partie 3 |
| Arrêter, redémarrer et supprimer un conteneur | Parties 4 et 7 |
| Consulter les journaux et examiner la configuration | Partie 5 |
| Accéder à un terminal dans un conteneur | Partie 6 |
| Expliquer ce qui est conservé et ce qui est perdu à la suppression | Partie 7 |

Commandes à connaître : `docker images`, `docker ps -a`, `docker run`, `docker stop`, `docker start`,
`docker restart`, `docker rm`, `docker logs`, `docker exec`, `docker inspect`.

---

## Partie 0 — Préparer ton poste

### 0.1 Démarrer Docker Desktop

1. Clique sur le bouton **Démarrer** de Windows (le logo Windows en bas de l'écran).
2. Tape `Docker Desktop` et appuie sur **Entrée**.
3. Attends 1 à 2 minutes que la fenêtre Docker Desktop s'ouvre complètement.

### 0.2 Ouvrir PowerShell dans le dossier du projet

1. Clique sur **Démarrer**, tape `PowerShell`, appuie sur **Entrée**.
2. Une fenêtre bleue (ou noire) s'ouvre. Copie-colle cette commande :

```powershell
Set-Location "C:\wamp64\www\Louvensky\Louvensky-app"
```

**Résultat attendu :** la ligne de début devient `PS C:\wamp64\www\Louvensky\Louvensky-app>`.

⚠️ Il faut bien copier `Set-Location` **et** le chemin entre guillemets. Si tu tapes seulement le chemin,
PowerShell affiche « is not recognized ».

### 0.3 Vérifier que le moteur Docker répond

```powershell
docker version
```

**Résultat attendu :** deux blocs, **Client:** puis **Server: Docker Desktop 4.100.1**.
S'il n'y a pas de bloc « Server », Docker Desktop n'est pas encore prêt : attends une minute et recommence.

### 0.4 Comment faire une capture d'écran (tu en feras plusieurs)

1. Appuie en même temps sur **Windows + Maj + S** (la touche Maj est la flèche vers le haut ⇧).
2. L'écran devient gris : avec la souris, encadre la zone à capturer.
3. Une petite fenêtre « Capture copiée dans le presse-papiers » apparaît en bas à droite : **clique dessus**.
4. L'Outil Capture s'ouvre : appuie sur **Ctrl + S**.
5. Dans la fenêtre d'enregistrement, va dans le dossier
   `C:\wamp64\www\Louvensky\Louvensky-app\docs\captures`
   (tu peux coller ce chemin dans la barre d'adresse en haut de la fenêtre et appuyer sur Entrée).
6. Donne le nom indiqué dans ce guide (par exemple `e2-01-docker-images.png`) et clique sur **Enregistrer**.

---

## Partie 1 — Télécharger les images nécessaires

Notre application DLF-Service aura besoin de **trois** images officielles :

| Image | Rôle dans notre projet | Pourquoi ce choix |
|---|---|---|
| `mariadb:11.4` | La **base de données** (clients, produits, ventes…) | MariaDB est compatible MySQL (c'est la même famille que le MySQL de XAMPP/Wamp que vous connaissez). La version 11.4 est une version « LTS » (maintenue longtemps). Elle pèse environ 100 Mo, deux fois moins que `mysql:8.4` (220 Mo) : c'est important avec notre connexion. |
| `php:8.4-fpm-alpine` | La **base de notre future image** DLF-Service (Étape 3) | Notre application Laravel 13 demande PHP 8.3 ou plus. « fpm » = PHP qui tourne comme un service, prêt à recevoir les pages envoyées par Nginx. « alpine » = système très léger (environ 35 Mo). |
| `nginx:alpine` | Le **serveur web** qui recevra le navigateur et transmettra à PHP | Déjà téléchargée à l'Étape 1. Serveur web très répandu, léger et officiel. |

### 1.1 Télécharger MariaDB

```powershell
docker pull mariadb:11.4
```

**Résultat attendu :** plusieurs lignes `Pull complete`, puis à la fin
`Status: Downloaded newer image for mariadb:11.4`.

⏳ Cela peut prendre plusieurs minutes. Ne ferme pas la fenêtre.
Si tu vois `unexpected EOF` ou `no such host` (coupure Internet), **relance simplement la même commande** :
Docker reprend là où il s'était arrêté.

### 1.2 Télécharger PHP

```powershell
docker pull php:8.4-fpm-alpine
```

**Résultat attendu :** `Status: Downloaded newer image for php:8.4-fpm-alpine`.

### 1.3 Vérifier Nginx (déjà présent)

```powershell
docker pull nginx:alpine
```

**Résultat attendu :** `Status: Image is up to date for nginx:alpine` (ou « Downloaded newer image » s'il y
avait une mise à jour). Les deux sont bons.

### 1.4 Lister les images

```powershell
docker images
```

**Résultat attendu :** tu vois au moins `mariadb` (tag `11.4`), `php` (tag `8.4-fpm-alpine`) et `nginx`
(tag `alpine`). Tu verras aussi `hello-world`, `tp7-web`… : c'est normal, ce sont les anciens TP.

📸 **Capture `e2-01-docker-images.png`** : la fenêtre PowerShell avec la liste des images.

---

## Partie 2 — Lancer des conteneurs avec des noms clairs et des ports

On lance **trois conteneurs**, un par image. Leurs noms commencent tous par `dlf-` pour qu'on les
reconnaisse tout de suite.

⚠️ **Attention aux ports déjà pris sur ton PC :**
- le port **3306** est déjà utilisé par le MySQL de WampServer → notre base Docker utilisera le port **3307** ;
- le port **8080** est déjà utilisé par le conteneur `etape1-web` → notre serveur web utilisera le port **8081**.

### 2.1 Le conteneur de base de données : `dlf-db`

Copie toute la commande (c'est **une seule ligne**) :

```powershell
docker run -d --name dlf-db -e MARIADB_ROOT_PASSWORD=root-demo-etape2 -e MARIADB_DATABASE=dlf_service -e MARIADB_USER=dlf -e MARIADB_PASSWORD=dlf-demo-etape2 -p 127.0.0.1:3307:3306 mariadb:11.4
```

**Résultat attendu :** une longue suite de lettres et de chiffres (l'identifiant du conteneur), par exemple
`8f3c2a…`. Rien d'autre : c'est normal, `-d` lance le conteneur en arrière-plan.

Ce que veut dire chaque morceau :

| Morceau | Signification |
|---|---|
| `docker run` | Crée un nouveau conteneur à partir d'une image et le démarre |
| `-d` | En arrière-plan (« detached ») : on récupère la main dans PowerShell |
| `--name dlf-db` | Le nom du conteneur (« db » = database = base de données) |
| `-e MARIADB_ROOT_PASSWORD=…` | `-e` donne une **variable d'environnement** au conteneur. Ici : le mot de passe de l'administrateur `root` de MariaDB |
| `-e MARIADB_DATABASE=dlf_service` | MariaDB crée automatiquement une base appelée `dlf_service` au premier démarrage |
| `-e MARIADB_USER=dlf` et `-e MARIADB_PASSWORD=…` | MariaDB crée un utilisateur `dlf` avec ce mot de passe, qui a tous les droits sur `dlf_service` |
| `-p 127.0.0.1:3307:3306` | Le port **3307 de Windows** est relié au port **3306 du conteneur** (le port normal de MariaDB). `127.0.0.1` = accessible seulement depuis ton PC, pas depuis le réseau Wi-Fi |
| `mariadb:11.4` | L'image utilisée |

🔐 Les mots de passe `root-demo-etape2` et `dlf-demo-etape2` sont des **valeurs de test** pour cette étape
seulement. À l'Étape 7, les vrais mots de passe iront dans le fichier `.env`, qui n'est jamais publié.

### 2.2 Le conteneur serveur web : `dlf-web`

```powershell
docker run -d --name dlf-web -p 127.0.0.1:8081:80 nginx:alpine
```

**Résultat attendu :** un identifiant de conteneur.

Puis ouvre ton navigateur (Chrome, Edge…) et va à l'adresse : **http://localhost:8081**

**Résultat attendu :** la page « **Welcome to nginx!** ».

`-p 127.0.0.1:8081:80` : le port **8081 de Windows** → le port **80 du conteneur** (le port web normal).
Pour l'instant Nginx affiche sa page par défaut ; à l'Étape 6, il affichera DLF-Service.

📸 **Capture `e2-02-nginx-8081.png`** : le navigateur avec « Welcome to nginx! » et l'adresse `localhost:8081` visible.

### 2.3 Le conteneur PHP : `dlf-php`

```powershell
docker run -d --name dlf-php php:8.4-fpm-alpine
```

**Résultat attendu :** un identifiant de conteneur.

Ici, **pas de `-p`** : PHP-FPM n'a pas besoin d'être joint par le navigateur. Plus tard, c'est Nginx qui lui
parlera, par le réseau Docker (Étape 5). Moins on ouvre de ports, plus c'est sûr.

---

## Partie 3 — Afficher les conteneurs actifs et arrêtés

### 3.1 Les conteneurs en marche

```powershell
docker ps
```

**Résultat attendu :** une ligne pour `dlf-db`, `dlf-web`, `dlf-php` (et `etape1-web`), avec dans la colonne
**STATUS** le mot `Up` (= en marche). Dans la colonne **PORTS** :
- `dlf-db` → `127.0.0.1:3307->3306/tcp`
- `dlf-web` → `127.0.0.1:8081->80/tcp`
- `dlf-php` → `9000/tcp` (port interne seulement, pas relié à Windows)

### 3.2 Tous les conteneurs, même arrêtés

```powershell
docker ps -a
```

**Résultat attendu :** la même liste **plus** les conteneurs arrêtés, avec `Exited (…)` dans STATUS
(par exemple `etape1-hello`, `tp7-web`).

👉 À retenir : `docker ps` = seulement ceux qui tournent ; `docker ps -a` (« all ») = tous.

📸 **Capture `e2-03-docker-ps-a.png`** : la fenêtre avec `docker ps` puis `docker ps -a`.

### 3.3 La même chose dans Docker Desktop

1. Va dans la fenêtre **Docker Desktop**.
2. Dans le menu de gauche, clique sur **Containers**.
3. Dans la barre de recherche (en haut de la liste, avec la loupe), tape `dlf`.

**Résultat attendu :** les trois conteneurs `dlf-db`, `dlf-web`, `dlf-php`, avec un **point vert** (= en marche).

📸 **Capture `e2-04-docker-desktop.png`** : Docker Desktop avec les trois conteneurs `dlf-`.

---

## Partie 4 — Arrêter, démarrer, redémarrer

On s'entraîne sur `dlf-web` (le serveur web), car on voit tout de suite l'effet dans le navigateur.

### 4.1 Arrêter

```powershell
docker stop dlf-web
```

**Résultat attendu :** PowerShell répond `dlf-web`.

Vérifications :
1. Actualise http://localhost:8081 (touche **F5**) → la page **ne s'affiche plus** (« Ce site est inaccessible »).
2. Tape :

```powershell
docker ps -a
```

→ `dlf-web` est maintenant `Exited (0)` : il est **arrêté mais pas supprimé**. Le `0` veut dire « arrêt normal ».

### 4.2 Démarrer à nouveau

```powershell
docker start dlf-web
```

**Résultat attendu :** `dlf-web`. Actualise http://localhost:8081 → la page revient.

👉 `docker start` relance un conteneur **qui existe déjà**. `docker run`, lui, en **crée un nouveau**.

### 4.3 Redémarrer

```powershell
docker restart dlf-web
```

**Résultat attendu :** `dlf-web`. Puis :

```powershell
docker ps
```

→ dans STATUS, `dlf-web` affiche `Up 5 seconds` (ou un petit nombre) : il vient de redémarrer.

👉 `docker restart` = `docker stop` + `docker start` en une seule commande.

📸 **Capture `e2-05-stop-start-restart.png`** : la fenêtre avec ces commandes et `Exited (0)` visible.

---

## Partie 5 — Lire les journaux et examiner la configuration

### 5.1 Les journaux (logs) de la base de données

```powershell
docker logs --tail 15 dlf-db
```

`--tail 15` = seulement les 15 dernières lignes (sinon c'est très long).

**Résultat attendu :** vers la fin, une ligne qui contient **`ready for connections`**.
Cela prouve que MariaDB a bien démarré et attend les connexions.

### 5.2 Les journaux du serveur web

1. Actualise 2 ou 3 fois http://localhost:8081 dans le navigateur.
2. Puis tape :

```powershell
docker logs --tail 10 dlf-web
```

**Résultat attendu :** des lignes avec `"GET / HTTP/1.1" 200` : chaque ligne = une visite de la page.
`200` veut dire « page envoyée correctement ».

**Bonus (suivre en direct) :**

```powershell
docker logs -f dlf-web
```

Actualise la page dans le navigateur : une nouvelle ligne apparaît à chaque fois.
Pour sortir, appuie sur **Ctrl + C**.

📸 **Capture `e2-06-docker-logs.png`** : la ligne « ready for connections » et les lignes « GET / … 200 ».

### 5.3 Examiner la configuration avec `docker inspect`

La commande complète affiche **tout** (des centaines de lignes). Essaie-la une fois, puis fais défiler :

```powershell
docker inspect dlf-db
```

Ensuite, on demande seulement les informations utiles avec `--format` :

**L'état du conteneur :**

```powershell
docker inspect dlf-db --format "{{.State.Status}}"
```

→ Résultat attendu : `running`

**L'image utilisée :**

```powershell
docker inspect dlf-db --format "{{.Config.Image}}"
```

→ Résultat attendu : `mariadb:11.4`

**Les ports publiés :**

```powershell
docker inspect dlf-db --format "{{json .HostConfig.PortBindings}}"
```

→ Résultat attendu : `{"3306/tcp":[{"HostIp":"127.0.0.1","HostPort":"3307"}]}`

**L'adresse IP du conteneur dans le réseau Docker :**

```powershell
docker inspect dlf-db --format "{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}"
```

→ Résultat attendu : une adresse comme `172.17.0.3` (le chiffre de la fin peut changer). C'est l'adresse du
conteneur dans le réseau Docker par défaut, appelé `bridge`.

**Les variables d'environnement :**

```powershell
docker inspect dlf-db --format "{{range .Config.Env}}{{println .}}{{end}}"
```

→ Tu vois `MARIADB_PASSWORD=dlf-demo-etape2`… **en clair** !
🔐 Leçon de sécurité : toute personne qui a accès à Docker sur le poste peut lire ces variables. C'est pour
ça qu'on ne met **jamais** de vrai mot de passe dans une commande ou dans un Dockerfile publié (Étape 7).
⚠️ Ne fais **pas** de capture de cette commande pour le rapport.

**Où MariaDB range ses données :**

```powershell
docker inspect dlf-db --format "{{json .Mounts}}"
```

→ Tu vois `"Type":"volume"`, un `"Name"` très long (une suite de lettres et chiffres) et
`"Destination":"/var/lib/mysql"`. L'image MariaDB crée **toute seule** un volume **anonyme** (sans nom) pour ses
données. On en reparle dans la partie 7.

📸 **Capture `e2-07-docker-inspect.png`** : les résultats de `State.Status`, `Config.Image`, `PortBindings`,
`IPAddress` et `Mounts` (pas celui des variables d'environnement).

---

## Partie 6 — Entrer dans un conteneur (terminal)

`docker exec` lance une commande **à l'intérieur** d'un conteneur qui tourne.
`-it` = mode interactif : tu peux taper au clavier dedans.

### 6.1 Ouvrir la base de données et créer des données

```powershell
docker exec -it dlf-db mariadb -u dlf -p dlf_service
```

1. Le message `Enter password:` s'affiche. Tape `dlf-demo-etape2` puis **Entrée**.
   ⚠️ **Rien ne s'affiche pendant que tu tapes le mot de passe** : c'est normal, c'est une sécurité.
2. **Résultat attendu :** `Welcome to the MariaDB monitor` et l'invite `MariaDB [dlf_service]>`.

Tu es maintenant **dans** la base de données du conteneur. Copie ces lignes **une par une**
(Entrée après chacune) :

```sql
CREATE TABLE test_etape2 (id INT AUTO_INCREMENT PRIMARY KEY, produit VARCHAR(50), prix DECIMAL(10,2));
```

→ `Query OK, 0 rows affected`

```sql
INSERT INTO test_etape2 (produit, prix) VALUES ('Riz 25 lb', 1500), ('Huile 1 gallon', 950);
```

→ `Query OK, 2 rows affected`

```sql
SELECT * FROM test_etape2;
```

→ un petit tableau avec tes 2 produits.

```sql
exit
```

→ `Bye` : tu es revenu dans PowerShell.

📸 **Capture `e2-08-exec-mariadb.png`** : l'invite `MariaDB [dlf_service]>` et le tableau du `SELECT`.

### 6.2 Regarder dans le conteneur PHP

Sans `-it` cette fois, car on lance juste une commande et on récupère la réponse :

```powershell
docker exec dlf-php php -v
```

→ Résultat attendu : `PHP 8.4.…` : c'est la version de PHP **dans le conteneur** (pas celle de Wamp).

```powershell
docker exec dlf-php php -m | Select-String pdo
```

→ Résultat attendu : `PDO` et `pdo_sqlite`, mais **pas** `pdo_mysql`.

👉 **Conclusion importante pour l'Étape 3 :** l'image PHP officielle ne sait pas parler à MySQL/MariaDB.
Notre Dockerfile devra donc **installer l'extension `pdo_mysql`**. C'est une bonne justification à donner
à l'oral pour dire pourquoi on construit notre propre image.

### 6.3 Ouvrir un terminal dans le serveur web

```powershell
docker exec -it dlf-web sh
```

L'invite devient `/ #` : tu es dans le système Linux (Alpine) du conteneur. Tape une par une :

```sh
cat /etc/os-release
```

→ `NAME="Alpine Linux"` : le conteneur tourne sous Alpine, même si ton PC est sous Windows.

```sh
ls /usr/share/nginx/html
```

→ `50x.html  index.html` : les pages que Nginx affiche.

```sh
exit
```

→ retour dans PowerShell.

📸 **Capture `e2-09-exec-php-nginx.png`** : `php -v`, la liste `pdo`, et le terminal `/ #` de `dlf-web`.

---

## Partie 7 — Ce qui est conservé et ce qui est perdu quand on supprime un conteneur

On fait une expérience avec `dlf-web`.

### 7.1 Ajouter un fichier dans le conteneur

```powershell
docker exec dlf-web sh -c "echo 'Bonjour DLF-Service' > /usr/share/nginx/html/test.html"
```

Ouvre **http://localhost:8081/test.html** → tu vois « Bonjour DLF-Service ».

### 7.2 Redémarrer : le fichier est **conservé**

```powershell
docker restart dlf-web
```

Actualise http://localhost:8081/test.html (**F5**) → « Bonjour DLF-Service » est **toujours là**.

👉 Arrêter ou redémarrer un conteneur **ne perd rien** : le conteneur garde ses fichiers.

### 7.3 Supprimer le conteneur

D'abord, essaie de le supprimer pendant qu'il tourne :

```powershell
docker rm dlf-web
```

→ **Erreur attendue :** `cannot remove container … container is running` : Docker refuse de supprimer un
conteneur en marche. C'est une protection.

Donc on l'arrête, puis on le supprime :

```powershell
docker stop dlf-web
```

```powershell
docker rm dlf-web
```

→ PowerShell répond `dlf-web`. Vérifie :

```powershell
docker ps -a
```

→ `dlf-web` **n'apparaît plus du tout**.

### 7.4 Recréer un conteneur avec le même nom : le fichier est **perdu**

```powershell
docker run -d --name dlf-web -p 127.0.0.1:8081:80 nginx:alpine
```

Ouvre http://localhost:8081/test.html → **404 Not Found** : le fichier a disparu.
Mais http://localhost:8081 affiche toujours « Welcome to nginx! ».

📸 **Capture `e2-10-fichier-perdu.png`** : la page 404 de `test.html`.

### 7.5 Ce qu'il faut savoir expliquer

| Après `docker rm` … | Conservé ou perdu ? | Pourquoi |
|---|---|---|
| L'**image** `nginx:alpine` | ✅ **Conservée** | `docker rm` supprime le conteneur, jamais l'image (`docker images` la montre toujours) |
| Les fichiers **ajoutés dans le conteneur** (`test.html`) | ❌ **Perdus** | Ils étaient dans la « couche d'écriture » du conteneur, qui disparaît avec lui |
| Les journaux (`docker logs`) et la configuration (`docker inspect`) | ❌ **Perdus** | Ils appartiennent au conteneur |
| Les données dans un **volume** | ✅ **Conservées** sur le disque | Le volume est en dehors du conteneur. **Mais** le volume anonyme de MariaDB n'est **pas** rebranché automatiquement sur un nouveau conteneur : un nouveau `dlf-db` repartirait avec une base vide |

👉 **Conclusion :** pour que les ventes et les produits de DLF-Service ne soient jamais perdus, il faudra un
**volume nommé** branché sur `/var/lib/mysql`. C'est exactement l'Étape 4.

---

## Partie 8 — Questions possibles à l'oral (avec réponses)

1. **Différence entre `docker run` et `docker start` ?**
   `run` crée un **nouveau** conteneur à partir d'une image. `start` rallume un conteneur **qui existe déjà**.
2. **Différence entre `docker stop` et `docker rm` ?**
   `stop` arrête le conteneur, qui reste dans `docker ps -a` (Exited). `rm` le supprime définitivement.
3. **Pourquoi le port 3307 et pas 3306 pour la base ?**
   Parce que 3306 est déjà pris par le MySQL de Wamp sur le PC. Dans `-p 3307:3306`, le premier nombre est le
   port Windows, le second est le port dans le conteneur. Deux programmes ne peuvent pas utiliser le même port
   Windows.
4. **Pourquoi `127.0.0.1` dans `-p` ?**
   Pour que le service ne soit joignable que depuis notre PC, pas par les autres appareils du réseau.
5. **Pourquoi pas de `-p` pour `dlf-php` ?**
   Le navigateur n'a pas besoin de parler à PHP directement : c'est Nginx qui le fera par le réseau Docker.
   On n'ouvre que les ports nécessaires.
6. **À quoi sert `docker exec` ?**
   À lancer une commande dans un conteneur en marche (ici : le client `mariadb`, `php -v`, un terminal `sh`).
7. **Que perd-on quand on supprime un conteneur ?**
   Tout ce qui a été écrit dans le conteneur lui-même (fichiers, journaux). L'image reste. Les données mises
   dans un volume restent aussi.

---

## Partie 9 — Récapitulatif des captures

À ranger dans `C:\wamp64\www\Louvensky\Louvensky-app\docs\captures` :

| Fichier | Contenu |
|---|---|
| `e2-01-docker-images.png` | `docker images` avec mariadb, php, nginx |
| `e2-02-nginx-8081.png` | Navigateur sur localhost:8081 |
| `e2-03-docker-ps-a.png` | `docker ps` et `docker ps -a` |
| `e2-04-docker-desktop.png` | Docker Desktop, onglet Containers, filtre `dlf` |
| `e2-05-stop-start-restart.png` | stop / start / restart avec `Exited (0)` |
| `e2-06-docker-logs.png` | « ready for connections » et « GET / … 200 » |
| `e2-07-docker-inspect.png` | Résultats de `docker inspect --format` (sans les mots de passe) |
| `e2-08-exec-mariadb.png` | Le `SELECT` dans MariaDB |
| `e2-09-exec-php-nginx.png` | `php -v`, extensions pdo, terminal `/ #` |
| `e2-10-fichier-perdu.png` | La page 404 de test.html après recréation |

---

## Partie 10 — Si tu bloques

Préviens-moi en m'envoyant :

1. **Le numéro de l'étape** où tu es (par exemple « Partie 2.1 »).
2. **Le message d'erreur complet**. Pour le copier depuis PowerShell : sélectionne le texte avec la souris
   (clic gauche maintenu), puis appuie sur **Entrée** : le texte est copié. Colle-le ici avec **Ctrl + V**.
   Tu peux aussi m'envoyer une capture d'écran.

Erreurs fréquentes et solution rapide :

| Message | Cause | Solution |
|---|---|---|
| `is not recognized as the name of a cmdlet` | La commande a été mal copiée | Recopie **toute** la ligne du cadre gris |
| `Cannot connect to the Docker daemon` ou `failed to connect to the docker API` | Docker Desktop n'est pas démarré | Partie 0.1, attends 1 minute, puis `docker version` |
| `Conflict. The container name "/dlf-…" is already in use` | Un conteneur porte déjà ce nom | `docker rm -f dlf-…` (avec le bon nom), puis relance la commande `docker run` |
| `port is already allocated` ou `bind: … address already in use` | Le port Windows est déjà pris | Change le **premier** nombre de `-p` (par exemple 8082 au lieu de 8081) |
| `unexpected EOF`, `no such host`, `Client.Timeout exceeded` | Coupure Internet pendant un téléchargement | Relance la même commande `docker pull` |
| `lookup registry-1.docker.io: no such host` **à chaque essai** | Le DNS du routeur Wi-Fi est trop lent (12 s, vérifié le 10/12/2026) : il ne trouve pas l'adresse de Docker Hub à temps | Mets le DNS du Wi-Fi sur `8.8.8.8` et `1.1.1.1` (voir la partie 10.1), puis relance `docker pull` |
| `Unable to find image 'mariadb:11.4' locally` | L'image n'est pas encore téléchargée : `docker run` essaie de la télécharger lui-même | Fais d'abord la Partie 1 (`docker pull mariadb:11.4`) |
| `ERROR 1045 (28000): Access denied` dans MariaDB | Mauvais mot de passe | Relance `docker exec -it dlf-db mariadb -u dlf -p dlf_service` et tape `dlf-demo-etape2` |
| `ERROR 2002 … Can't connect to local server` | MariaDB n'a pas fini de démarrer | Attends 20 secondes et recommence |
| `template parsing error` après `docker inspect --format` | Le texte entre guillemets a été mal copié | Recopie toute la ligne, guillemets et accolades `{{ }}` compris |

### 10.1 Changer le DNS du Wi-Fi (si Docker Hub est introuvable)

Le DNS est l'« annuaire » qui transforme un nom (`registry-1.docker.io`) en adresse. Celui du routeur
répond trop lentement, alors on utilise celui de Google (`8.8.8.8`) et celui de Cloudflare (`1.1.1.1`).

**Méthode simple (une seule commande) :**

1. Clique sur **Démarrer**, tape `PowerShell`.
2. **Clic droit** sur « Windows PowerShell » → **Exécuter en tant qu'administrateur** → **Oui**.
3. Dans cette fenêtre bleue (le titre commence par « Administrateur »), colle et appuie sur **Entrée** :

   ```powershell
   Set-DnsClientServerAddress -InterfaceAlias "Wi-Fi 4" -ServerAddresses 8.8.8.8,1.1.1.1
   ```

   Rien ne s'affiche : c'est normal, ça veut dire que c'est fait. Ferme cette fenêtre.
4. Continue au point 6 ci-dessous.

Pour revenir comme avant (dans un PowerShell administrateur) :
`Set-DnsClientServerAddress -InterfaceAlias "Wi-Fi 4" -ResetServerAddresses`

**Ou par les Paramètres de Windows :**

1. **Démarrer** → **Paramètres** (la roue dentée) → **Réseau et Internet** → **Wi-Fi**.
2. Clique sur **Propriétés de « … »** (le nom de ton Wi-Fi).
3. À la ligne **Attribution du serveur DNS**, clique sur **Modifier**.
4. Choisis **Manuel**, puis active **IPv4**.
5. **DNS préféré** : `8.8.8.8` — **DNS auxiliaire** : `1.1.1.1`. Clique sur **Enregistrer**.
6. Dans PowerShell, vide l'ancien annuaire puis teste :

   ```powershell
   ipconfig /flushdns
   ```

   ```powershell
   Resolve-DnsName registry-1.docker.io
   ```

   **Résultat attendu :** des lignes avec des adresses en moins de 2 secondes, sans « timeout ».
7. Relance `docker pull mariadb:11.4`. Si l'erreur continue : clic droit sur la baleine Docker
   (en bas à droite) → **Restart**, attends 1 minute et recommence.

Pour revenir comme avant : même endroit, choisis **Automatique (DHCP)**.

---

## Partie 11 — Quand tu as terminé

1. Dis-moi « **Étape 2 terminée** ». Je vérifierai l'état de Docker et je rédigerai le fichier
   `docs/etape-2/ETAPE-2.md` pour le rapport (comme pour l'Étape 1).
2. **Ne supprime pas encore** `dlf-db`, `dlf-web` et `dlf-php` : on décidera ensemble quoi garder pour
   l'Étape 3.
