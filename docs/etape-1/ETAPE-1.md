# Étape 1 – Préparer et vérifier l'environnement Docker

Projet DLF-Service · BTI · Virtualisation et conteneurisation avec Docker · Groupe 5

Les sorties complètes de chaque commande sont dans les fichiers `01-…` à `09-…` de ce dossier.

## 1. Notre environnement

| Élément | Valeur |
|---|---|
| Système hôte | Windows 11 Pro 64 bits (version 10.0.26300) |
| Outil installé | Docker Desktop 4.100.1 |
| Version de Docker (client et moteur) | 29.9.3 |
| Docker Compose | v5.7.1 |
| Mode d'exécution | Conteneurs **Linux** (`linux/amd64`), moteur lancé dans la machine virtuelle légère **WSL 2** (`docker-desktop`) |
| Noyau Linux utilisé par les conteneurs | 6.6.87.2-microsoft-standard-WSL2 |
| Contexte Docker actif | `desktop-linux` |
| Ressources données à Docker | 8 processeurs, environ 7,7 Go de mémoire |
| Stockage des images | pilote `overlayfs`, dossier `/var/lib/docker` |

**Pourquoi « WSL 2 » ?** Les conteneurs Docker ont besoin d'un noyau Linux. Windows n'en a pas : Docker Desktop
utilise donc WSL 2, une petite machine virtuelle Linux fournie par Windows. C'est là que tournent le moteur
Docker et tous nos conteneurs. Les commandes `docker` tapées dans PowerShell sont envoyées à ce moteur.

## 2. Commandes réalisées

| N° | Commande | Ce qu'elle montre | Résultat |
|---|---|---|---|
| 1 | `docker --version` | La version du client Docker | `Docker version 29.9.3` |
| 2 | `docker version` | Le client **et** le moteur (serveur) | Client 29.9.3 (Windows) · Moteur 29.9.3 (Linux) |
| 3 | `docker info` | Tout l'environnement : conteneurs, images, CPU, mémoire, stockage | Moteur prêt, 8 CPU, overlayfs |
| 4 | `docker pull hello-world` puis `docker pull nginx:alpine` | Téléchargement d'images depuis le registre **Docker Hub** | Les deux images sont téléchargées |
| 5 | `docker run --name etape1-hello hello-world` | Premier conteneur : il affiche un message puis s'arrête | « Hello from Docker! » |
| 6 | `docker run -d --name etape1-web -p 8080:80 nginx:alpine` | Un conteneur serveur web qui reste allumé | Page « Welcome to nginx! » sur http://localhost:8080 |
| 7 | `docker ps` | Les conteneurs **en marche** | `etape1-web` est « Up » |
| 8 | `docker ps -a` | **Tous** les conteneurs, même arrêtés | `etape1-hello` est « Exited (0) » : il a fini normalement |
| 9 | `docker images` | Les images présentes sur le poste | `hello-world`, `nginx:alpine`… |

Explication de la commande 6 :

- `-d` : le conteneur tourne en arrière-plan (on récupère la main dans le terminal) ;
- `--name etape1-web` : on lui donne un nom clair au lieu d'un nom au hasard ;
- `-p 8080:80` : le port 8080 de Windows est relié au port 80 du conteneur, c'est pour ça que le navigateur
  voit la page sur `localhost:8080` ;
- `nginx:alpine` : l'image utilisée, `nginx` (serveur web) dans sa version `alpine` (très légère).

## 3. Image, conteneur, registre, volume : la différence

| Notion | Définition simple | Exemple dans notre projet |
|---|---|---|
| **Image** | Un modèle **en lecture seule** qui contient tout ce qu'il faut pour lancer un programme (système minimal, bibliothèques, code). On ne la modifie pas : on la construit. | `nginx:alpine`, et plus tard l'image de DLF-Service construite avec notre Dockerfile |
| **Conteneur** | Une **copie en marche** d'une image, isolée du reste. On peut le lancer, l'arrêter, le supprimer. Une même image peut donner plusieurs conteneurs. | `etape1-web` (lancé à partir de `nginx:alpine`) |
| **Registre** | Un **entrepôt en ligne** d'images. On y télécharge (`docker pull`) et on y publie (`docker push`). | Docker Hub (`docker.io`), d'où viennent `hello-world` et `nginx` |
| **Volume** | Un **espace de stockage géré par Docker**, en dehors du conteneur. Les données qu'il contient survivent quand le conteneur est supprimé. | Plus tard : la base de données de DLF-Service |

Une image comparée à un conteneur, c'est comme une **recette** comparée au **plat** : la recette ne change pas,
et on peut préparer plusieurs plats avec elle. Le volume, c'est le **frigo** : quand on jette le plat (le
conteneur), ce qui est rangé dans le frigo reste.

## 4. Captures d'écran pour le rapport

État vérifié le 10/12/2026. Les captures sont dans `docs/captures/` (la plupart dans le sous-dossier
`docs/captures/e1-01-docker-version/`).

| Preuve | Fichier | État |
|---|---|---|
| `docker --version` | `Screenshot 2026-12-10 111257.png` | ✅ fait |
| `docker version` (bloc Client **et** bloc Server) | `la version de docker.png` | ✅ fait (Server : Docker Desktop 4.100.1, moteur 29.9.3) — l'ancienne `Screenshot 2026-12-10 111447.png` ne sert plus |
| `docker info` filtré | — | ❌ manque |
| `docker compose version` | `docker compose.png` | ✅ fait (v5.7.1) |
| `Windows 11 Pro` | `windows version 11.png` | ✅ fait |
| `wsl -l -v` | `mode d'execution.png` | ✅ fait (mieux : refaire quand Docker tourne, `docker-desktop` = Running) |
| Suppression des anciens conteneurs | `suppression des conteneurs existant.png` | ✅ fait |
| `docker pull hello-world` | `telechargement aupres d'un regisytre.png` | ✅ fait |
| `docker pull nginx:alpine` | — | ➖ facultatif |
| `docker images` | `docker images.png` | ✅ fait |
| « Hello from Docker! » | `lancement du 1er conteneur.png` | ✅ fait |
| `docker run -d --name etape1-web -p 8080:80 nginx:alpine` | `conteneur qui reste allume.png` | ✅ fait |
| Navigateur sur http://localhost:8080 | `verification dans le navigateur.png` | ✅ fait |
| `docker ps` | `verifier si les conteneurs existe.png` | ✅ fait |
| `docker ps -a` (on voit `etape1-hello` « Exited (0) ») | `docker ps -a.png` | ✅ fait |
| Docker Desktop, onglet **Containers**, `etape1-web` | — | ❌ manque |

État Docker vérifié le même jour : `etape1-web` (nginx:alpine) est « Up » sur le port 8080 et
`etape1-hello` (hello-world) est « Exited (0) ». Les deux ont été créés le 10/12/2026.

## 5. Nettoyage (plus tard, après l'Étape 2)

On garde `etape1-web` pendant l'Étape 2 : c'est pour cela que l'Étape 2 utilise le port 8081.
Ces conteneurs servaient seulement à la vérification. Pour les supprimer ensuite :

```powershell
docker stop etape1-web
docker rm etape1-web etape1-hello
```

`docker stop` arrête le conteneur, `docker rm` le supprime. Les images restent sur le poste
(`docker images` les montre toujours).
