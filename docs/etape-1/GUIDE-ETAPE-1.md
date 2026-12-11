# Guide pas à pas — Étape 1 : préparer et vérifier l'environnement Docker

Projet DLF-Service · BTI · Groupe 5

**Comment utiliser ce guide :** fais les parties **dans l'ordre**, en commençant par la Partie 0.
Chaque commande est dans un cadre gris : copie-la **en entier**, colle-la dans PowerShell
(**clic droit** = coller), puis appuie sur **Entrée**. Compare ensuite avec « **Résultat attendu** ».
Si ce n'est pas pareil, arrête-toi et préviens-moi (voir la Partie 9).

**Durée :** environ 30 minutes.

---

## Ce que demande l'énoncé (Étape 1)

| Exigence de l'énoncé | Où c'est fait dans ce guide |
|---|---|
| Vérifier que Docker fonctionne et relever la version | Partie 1 |
| Présenter l'environnement : système hôte, version de Docker, mode d'exécution | Partie 2 |
| Télécharger au moins une image depuis un registre | Partie 4 |
| Lancer un premier conteneur et vérifier qu'il fonctionne | Parties 5 et 6 |
| Expliquer la différence entre image, conteneur, registre et volume | Partie 7 |

Commandes à connaître : `docker --version`, `docker version`, `docker info`, `docker pull`, `docker run`, `docker ps`.

---

## Partie 0 — Démarrer Docker et ouvrir PowerShell  ← **COMMENCE ICI**

### 0.1 Démarrer Docker Desktop

1. Clique sur le bouton **Démarrer** de Windows (le logo Windows en bas de l'écran).
2. Tape `Docker Desktop` et appuie sur **Entrée**.
3. Attends 1 à 2 minutes. La fenêtre Docker Desktop s'ouvre, avec le menu à gauche
   (**Containers**, **Images**, **Volumes**…).
4. Dans la barre des tâches, en bas à droite près de l'heure, l'icône de la **baleine** 🐳 apparaît.

ℹ️ Le texte vert « Engine running » est tout en bas à gauche de la fenêtre Docker Desktop. Chez toi, il peut
être caché par une petite fenêtre Adobe. Ce n'est pas grave : la commande de la Partie 1.2 sert de vraie
vérification.

### 0.2 Ouvrir PowerShell

1. Clique sur **Démarrer**, tape `PowerShell`, appuie sur **Entrée**.
2. Une fenêtre s'ouvre avec une ligne qui commence par `PS C:\Users\DELL>`.
3. Copie-colle cette commande pour aller dans le dossier du projet :

```powershell
Set-Location "C:\wamp64\www\Louvensky\Louvensky-app"
```

**Résultat attendu :** la ligne devient `PS C:\wamp64\www\Louvensky\Louvensky-app>`.

⚠️ Il faut copier `Set-Location` **et** le chemin entre guillemets. Si tu tapes seulement le chemin,
PowerShell affiche « is not recognized ».

### 0.3 Comment faire une capture d'écran (tu en feras 7)

> ℹ️ Au début, le dossier `docs\captures` est **vide** : c'est normal. Il se remplit au fur et à
> mesure, à chaque capture que tu enregistres pendant l'étape.

1. Appuie en même temps sur **Windows + Maj + S** (Maj = la flèche vers le haut ⇧).
2. L'écran devient gris : encadre la zone avec la souris.
3. Clique sur la petite fenêtre « Capture copiée dans le presse-papiers » en bas à droite.
4. Dans l'Outil Capture qui s'ouvre, appuie sur **Ctrl + S**.
5. Va dans le dossier `C:\wamp64\www\Louvensky\Louvensky-app\docs\captures`
   (colle ce chemin dans la barre d'adresse en haut de la fenêtre, puis **Entrée**).
6. Tape le nom indiqué (par exemple `e1-01-docker-version.png`) et clique sur **Enregistrer**.

---

## Partie 1 — Vérifier que Docker fonctionne et relever la version

### 1.1 La version courte

```powershell
docker --version
```

**Résultat attendu :** `Docker version 29.9.3, build …`

👉 C'est la version du **client** Docker, c'est-à-dire le programme qui reçoit tes commandes dans PowerShell.

### 1.2 La version complète (client **et** moteur)

```powershell
docker version
```

**Résultat attendu :** deux blocs.

| Bloc | Ligne à repérer | Valeur chez nous | Ce que ça veut dire |
|---|---|---|---|
| **Client** | `Version` | `29.9.3` | Le client Docker installé sur Windows |
| **Client** | `OS/Arch` | `windows/amd64` | Le client tourne sous **Windows** |
| **Client** | `Context` | `desktop-linux` | Il envoie les commandes au moteur Linux de Docker Desktop |
| **Server** | première ligne | `Docker Desktop 4.100.1` | La version de l'application Docker Desktop |
| **Server › Engine** | `Version` | `29.9.3` | Le **moteur** Docker, celui qui fait vraiment tourner les conteneurs |
| **Server › Engine** | `OS/Arch` | `linux/amd64` | Le moteur tourne sous **Linux** |

⚠️ S'il n'y a **pas** de bloc « Server » et que tu vois `failed to connect to the docker API`, Docker
Desktop n'est pas encore prêt : attends une minute et relance `docker version`.

📸 **Capture `e1-01-docker-version.png`** : `docker --version` et `docker version`.

### 1.3 Les informations détaillées

```powershell
docker info
```

C'est long : fais défiler vers le haut. Pour n'afficher que les lignes utiles, tape plutôt :

```powershell
docker info | Select-String "Server Version|Operating System|OSType|Architecture|CPUs|Total Memory|Storage Driver|Kernel Version"
```

**Résultat attendu (les chiffres peuvent un peu changer) :**

| Ligne | Valeur | Ce que ça veut dire |
|---|---|---|
| `Server Version` | `29.9.3` | Version du moteur |
| `Storage Driver` | `overlayfs` | La façon dont Docker range les images sur le disque, en couches |
| `Kernel Version` | `6.6.87.2-microsoft-standard-WSL2` | Le noyau **Linux** utilisé par les conteneurs, fourni par WSL 2 |
| `Operating System` | `Docker Desktop` | Le moteur est géré par Docker Desktop |
| `OSType` | `linux` | Nos conteneurs sont des conteneurs **Linux** |
| `Architecture` | `x86_64` | Processeur 64 bits classique (Intel/AMD) |
| `CPUs` | `8` | Nombre de processeurs donnés à Docker |
| `Total Memory` | environ `7.7GiB` | Mémoire donnée à Docker |

### 1.4 La version de Docker Compose (servira à l'Étape 6)

```powershell
docker compose version
```

**Résultat attendu :** `Docker Compose version v5.7.1`

📸 **Capture `e1-02-docker-info.png`** : le résultat filtré de `docker info` et `docker compose version`.

---

## Partie 2 — Présenter ton environnement (système hôte et mode d'exécution)

### 2.1 Le système hôte (ton Windows)

```powershell
(Get-CimInstance Win32_OperatingSystem).Caption
```

**Résultat attendu :** `Microsoft Windows 11 Pro`

### 2.2 Le mode d'exécution : WSL 2

```powershell
wsl -l -v
```

**Résultat attendu :** un petit tableau où l'on voit la ligne `docker-desktop`, avec `Running` dans la
colonne **STATE** et `2` dans la colonne **VERSION**. (Tu verras peut-être aussi `Ubuntu` : c'est normal.)

👉 **À savoir expliquer :** les conteneurs Docker ont besoin d'un **noyau Linux**. Windows n'en a pas.
Docker Desktop utilise donc **WSL 2**, une petite machine virtuelle Linux fournie par Windows (la ligne
`docker-desktop`). Le moteur Docker et tous nos conteneurs tournent dedans. Les commandes `docker` tapées dans
PowerShell sont envoyées à ce moteur.

📸 **Capture `e1-03-environnement.png`** : `Windows 11 Pro` et le tableau de `wsl -l -v`.

---

## Partie 3 — Faire de la place (supprimer les essais précédents)

Pendant la préparation du projet, deux conteneurs de test portant les noms qu'on va utiliser ont déjà été
créés. Il faut les supprimer pour pouvoir les recréer toi-même avec les mêmes noms :

```powershell
docker rm -f etape1-web etape1-hello
```

**Résultat attendu :** PowerShell répond `etape1-web` puis `etape1-hello`.
(Si tu vois `No such container`, c'est qu'ils n'existaient plus : pas de problème, continue.)

👉 `docker rm` supprime un conteneur. `-f` (« force ») l'arrête d'abord s'il est en marche.

---

## Partie 4 — Télécharger des images depuis un registre

Le **registre** utilisé est **Docker Hub** (`docker.io`), l'entrepôt d'images en ligne officiel de Docker.

### 4.1 La plus petite image possible : `hello-world`

```powershell
docker pull hello-world
```

**Résultat attendu :** à la fin, `docker.io/library/hello-world:latest` et une des deux lignes suivantes :
- `Status: Downloaded newer image for hello-world:latest` → l'image vient d'être téléchargée ;
- `Status: Image is up to date for hello-world:latest` → elle était déjà sur ton PC, Docker a vérifié sur
  Docker Hub qu'elle est à jour.

Les deux résultats sont bons.

### 4.2 Un serveur web : `nginx:alpine`

```powershell
docker pull nginx:alpine
```

**Résultat attendu :** `Status: … for nginx:alpine`.

👉 Ce qui est après les deux-points s'appelle le **tag** (l'étiquette). `nginx:alpine` = l'image `nginx` dans
sa variante `alpine`, construite sur Alpine Linux, très légère. Sans tag, Docker prend `latest`.

⏳ Si tu vois `unexpected EOF`, `no such host` ou `Client.Timeout exceeded`, c'est une coupure Internet :
relance simplement la même commande.

### 4.3 Voir les images présentes sur ton PC

```powershell
docker images
```

**Résultat attendu :** une liste avec au moins `hello-world` et `nginx` (tag `alpine`), avec leur taille.
Tu verras aussi `tp7-web`, `python`… : ce sont les images d'un ancien TP, c'est normal.

📸 **Capture `e1-04-pull-images.png`** : les deux `docker pull` et `docker images`.

---

## Partie 5 — Lancer un premier conteneur

### 5.1 Le conteneur « Hello from Docker! »

```powershell
docker run --name etape1-hello hello-world
```

**Résultat attendu :** un texte qui commence par **`Hello from Docker!`**, puis l'invite PowerShell revient.

Lis le texte : il explique les 4 choses que Docker vient de faire.
1. Le client a contacté le moteur Docker.
2. Le moteur a pris l'image `hello-world` (téléchargée depuis Docker Hub si besoin).
3. Le moteur a créé un **conteneur** à partir de cette image et l'a lancé.
4. Le moteur a renvoyé le message vers ton terminal.

👉 Ce conteneur affiche son message puis **s'arrête tout seul** : c'est normal, c'est son seul travail.

### 5.2 Un conteneur qui reste allumé : le serveur web

```powershell
docker run -d --name etape1-web -p 8080:80 nginx:alpine
```

**Résultat attendu :** une longue suite de lettres et de chiffres : c'est l'identifiant du conteneur.

| Morceau | Signification |
|---|---|
| `docker run` | Crée un nouveau conteneur à partir d'une image et le démarre |
| `-d` | En arrière-plan : on récupère la main dans PowerShell |
| `--name etape1-web` | Le nom du conteneur, au lieu d'un nom choisi au hasard par Docker |
| `-p 8080:80` | Le port **8080 de Windows** est relié au port **80 du conteneur** (le port web) |
| `nginx:alpine` | L'image utilisée |

### 5.3 Vérifier dans le navigateur

1. Ouvre ton navigateur (Chrome, Edge…).
2. Va à l'adresse **http://localhost:8080**

**Résultat attendu :** la page **« Welcome to nginx! »**.

📸 **Capture `e1-05-nginx-8080.png`** : le navigateur avec la page et l'adresse `localhost:8080` visible.

---

## Partie 6 — Vérifier que les conteneurs existent

### 6.1 Les conteneurs en marche

```powershell
docker ps
```

**Résultat attendu :** `etape1-web` avec `Up …` dans la colonne **STATUS** et `0.0.0.0:8080->80/tcp`
dans la colonne **PORTS**.

### 6.2 Tous les conteneurs, même arrêtés

```powershell
docker ps -a
```

**Résultat attendu :** en plus, `etape1-hello` avec `Exited (0)` : il s'est arrêté **normalement** (le `0`
veut dire « pas d'erreur »).

👉 `docker ps` = seulement ceux qui tournent ; `docker ps -a` (« all ») = tous.

### 6.3 La même chose dans Docker Desktop

1. Dans la fenêtre **Docker Desktop**, clique sur **Containers** dans le menu de gauche.
2. Dans la barre de recherche (la loupe), tape `etape1`.

**Résultat attendu :** `etape1-web` avec un **point vert** (en marche) et le port `8080:80`, et
`etape1-hello` sans point vert (arrêté).

📸 **Capture `e1-06-docker-ps.png`** : `docker ps` et `docker ps -a` dans PowerShell.
📸 **Capture `e1-07-docker-desktop.png`** : Docker Desktop avec les deux conteneurs `etape1`.

---

## Partie 7 — Savoir expliquer : image, conteneur, registre, volume

Lis la partie 3 du fichier [ETAPE-1.md](ETAPE-1.md) (même dossier). En résumé, à savoir dire avec tes mots :

| Notion | En une phrase | Notre exemple |
|---|---|---|
| **Image** | Un modèle en lecture seule qui contient tout pour lancer un programme | `nginx:alpine` |
| **Conteneur** | Une copie **en marche** d'une image, isolée du reste | `etape1-web` |
| **Registre** | Un entrepôt en ligne d'images, d'où on télécharge (`pull`) et où on publie (`push`) | Docker Hub |
| **Volume** | Un espace de stockage géré par Docker, **en dehors** du conteneur, qui survit à sa suppression | Plus tard : la base de données de DLF-Service |

Image et conteneur, c'est comme **recette** et **plat** : avec une même recette, on prépare plusieurs plats.
Le volume, c'est le **frigo** : quand on jette le plat (le conteneur), ce qui est dans le frigo reste.

### Questions possibles à l'oral

1. **Quelle version de Docker utilisez-vous ?** Docker Desktop 4.100.1, moteur et client 29.9.3,
   Docker Compose v5.7.1.
2. **Sur quel système tournent vos conteneurs ?** Sur Linux, dans la machine virtuelle WSL 2 de Docker
   Desktop, même si notre PC est sous Windows 11.
3. **Pourquoi `docker version` montre deux blocs ?** Le **client** (sous Windows) envoie les commandes ; le
   **serveur**, ou moteur (sous Linux), les exécute.
4. **Pourquoi `etape1-hello` est arrêté ?** Il affiche son message et termine son travail : `Exited (0)`
   veut dire qu'il s'est arrêté sans erreur.
5. **À quoi sert `-p 8080:80` ?** À relier le port 8080 de Windows au port 80 du conteneur, pour voir la
   page dans le navigateur.

---

## Partie 8 — Récapitulatif des captures

À ranger dans `C:\wamp64\www\Louvensky\Louvensky-app\docs\captures` :

| Fichier | Contenu |
|---|---|
| `e1-01-docker-version.png` | `docker --version` et `docker version` |
| `e1-02-docker-info.png` | `docker info` filtré et `docker compose version` |
| `e1-03-environnement.png` | `Windows 11 Pro` et `wsl -l -v` |
| `e1-04-pull-images.png` | `docker pull` et `docker images` |
| `e1-05-nginx-8080.png` | Navigateur sur localhost:8080 |
| `e1-06-docker-ps.png` | `docker ps` et `docker ps -a` |
| `e1-07-docker-desktop.png` | Docker Desktop, onglet Containers, filtre `etape1` |

Et une capture du message « Hello from Docker! » si tu veux : `e1-08-hello.png`.

---

## Partie 9 — Si tu bloques

Préviens-moi en m'envoyant :

1. **Le numéro de la partie** où tu es (par exemple « Partie 4.2 »).
2. **Le message d'erreur complet** : sélectionne le texte avec la souris (clic gauche maintenu), appuie sur
   **Entrée** pour le copier, puis colle-le ici avec **Ctrl + V**. Ou envoie une capture d'écran.

| Message | Cause | Solution |
|---|---|---|
| `is not recognized as the name of a cmdlet` | La commande a été mal copiée | Recopie **toute** la ligne du cadre gris |
| `failed to connect to the docker API` ou `Cannot connect to the Docker daemon` | Docker Desktop n'est pas démarré ou pas encore prêt | Partie 0.1, attends 1 minute, puis `docker version` |
| `Conflict. The container name "/etape1-…" is already in use` | Le conteneur existe déjà | Refais la Partie 3, puis relance la commande |
| `port is already allocated` | Le port 8080 de Windows est déjà pris | Remplace `8080:80` par `8082:80` et ouvre http://localhost:8082 |
| `unexpected EOF`, `no such host`, `Client.Timeout exceeded` | Coupure Internet | Relance la même commande `docker pull` |
| La page localhost:8080 ne s'affiche pas | Le conteneur n'est pas en marche | `docker ps` : `etape1-web` doit être `Up` ; sinon `docker start etape1-web` |

---

## Partie 10 — Quand tu as terminé

1. **Ne supprime pas** `etape1-web` tout de suite : le guide de l'Étape 2 en tient compte (il utilise le
   port 8081 parce que 8080 est pris par `etape1-web`).
2. Dis-moi « **Étape 1 terminée** », puis passe au guide de l'Étape 2 :
   `docs\etape-2\GUIDE-ETAPE-2.md`.
