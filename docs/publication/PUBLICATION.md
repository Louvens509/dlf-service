# Publication des images sur Docker Hub

Projet DLF-Service, BTI, Virtualisation et conteneurisation avec Docker, Groupe 5

Publication réalisée le 11/12/2026 (Windows 11 Pro, Docker Desktop 4.100.1, moteur 29.9.3).

Les sorties complètes des commandes sont dans les fichiers `01-…` à `04-…` de ce dossier.
Les captures d'écran sont dans `docs/captures/` (fichiers `pub-01` à `pub-03`).

## 1. Ce que demande l'énoncé

| Exigence | Fait | Partie |
|---|---|---|
| Publier au moins une image personnalisée sur Docker Hub | Les deux images : application et serveur web | 3 |
| Nom et tag explicites | `louvensky509/dlf-service-app:1.0` et `louvensky509/dlf-service-web:1.0` | 2 |
| Se connecter de manière sécurisée | Connexion dans Docker Desktop, aucun mot de passe tapé ni écrit | 2 |
| Donner la référence exacte de l'image | Tableau de la partie 5 | 5 |
| Montrer que `docker pull` fonctionne | Suppression de la copie locale, `docker pull`, lancement | 4 |
| Ne pas mettre le mot de passe du registre dans le rapport | Aucun mot de passe ni jeton dans ce dossier, les captures ou le rapport | 2 |

## 2. Connexion et nom des images

**Connexion.** Le compte Docker Hub `louvensky509` est connecté dans Docker Desktop. Docker Desktop
garde l'accès dans le gestionnaire d'identifiants de Windows (`credsStore: desktop`), pas dans un
fichier texte. Pour vérifier quel compte est connecté sans rien afficher de secret :

```powershell
(docker-credential-desktop list | ConvertFrom-Json).'https://index.docker.io/v1/'
```

Cette commande ne donne que le nom du compte. Nous n'avons jamais utilisé `docker login -p`,
qui laisserait le mot de passe dans l'historique de PowerShell.

**Nom.** Une image publiée sur Docker Hub doit porter le nom `compte/image:version`. Les images
construites par Compose s'appellent `dlf-service-app:1.0` et `dlf-service-web:1.0` ; `docker tag`
leur ajoute un second nom, sans les copier (même identifiant) :

```powershell
docker tag dlf-service-app:1.0 louvensky509/dlf-service-app:1.0
docker tag dlf-service-web:1.0 louvensky509/dlf-service-web:1.0
```

La version est `1.0` et pas `latest` : `latest` change de contenu à chaque publication, alors que
`1.0` désigne toujours la même image, celle qui a été testée à l'Étape 8.

Avant la publication, `scripts\verifier-secrets.ps1` a confirmé qu'aucun vrai secret ne se trouve
dans les deux images (historique, configuration et fichiers `.env`).

## 3. Envoi (`docker push`)

```powershell
docker push louvensky509/dlf-service-web:1.0
docker push louvensky509/dlf-service-app:1.0
```

| | |
|---|---|
| **Problème** | La connexion mobile est lente et coupe parfois les longs envois. |
| **Symptôme** | `failed commit on ref "layer-sha256:…": net/http: timeout awaiting response headers`, puis une fois `lookup registry-1.docker.io: no such host` (fichier 01). |
| **Solution** | Relancer `docker push`. Docker ne renvoie pas les couches déjà arrivées : chaque image a réussi au 3e essai (web en 2 minutes, application en 8 minutes). |

Résumé du premier envoi (fichier 01, capture pub-01) :

| Résultat dans `docker push` | Couches | Ce que cela veut dire |
|---|---|---|
| `Mounted from library/php` | 13 | Couche de l'image officielle PHP : Docker Hub l'a déjà, il la reprend sans transfert |
| `Mounted from library/nginx` | 7 | Même chose pour l'image officielle Nginx |
| `Mounted from louvensky509/tp7-web` | 3 | Couches déjà publiées par le même compte pendant le TP7 |
| `Pushed` | 9 | Couches propres à DLF-Service, vraiment envoyées depuis le PC |

Seules nos propres couches (code, extensions PHP, fichiers publics) ont donc traversé la connexion,
et non les 380 Mo affichés par `docker images` : Docker Hub stocke les couches compressées
(62 Mo pour l'application, 29 Mo pour le serveur web) et partage celles qui sont identiques.

À la fin, `docker push` donne l'empreinte (digest) de l'image publiée. Elle est identique à
l'identifiant local de l'image : c'est bien l'image testée qui a été publiée.

| Image | Empreinte publiée |
|---|---|
| `louvensky509/dlf-service-app:1.0` | `sha256:0d05d207eb2af4605a171e7d9b76ed931a901460f57a6093572d532b07f2d7d3` |
| `louvensky509/dlf-service-web:1.0` | `sha256:6001e388eb4f6992c381aa6a9371243e218a1e4f6d8f27fff57817116c9f203e` |

Sur la page Docker Hub (capture pub-03), le « Digest » affiché pour linux/amd64 (`f4fcdb26761b`)
est différent : Docker Desktop publie une liste d'images (celle de l'empreinte ci-dessus) qui
contient l'image pour la plateforme linux/amd64, et la page montre l'empreinte de cette dernière.

## 4. Vérification

**L'image est publique** (fichier 03, capture pub-02). Docker Hub répond sans aucune connexion :

```powershell
Invoke-RestMethod "https://hub.docker.com/v2/repositories/louvensky509/dlf-service-app/tags/1.0"
```

Résultat : `louvensky509/dlf-service-app:1.0  62 Mo` et `louvensky509/dlf-service-web:1.0  29 Mo`.

**`docker pull` fonctionne** (fichier 03, capture pub-02) :

```powershell
docker rmi louvensky509/dlf-service-app:1.0 louvensky509/dlf-service-web:1.0
docker pull louvensky509/dlf-service-app:1.0
docker pull louvensky509/dlf-service-web:1.0
```

`docker rmi` retire le nom Docker Hub du PC, puis `docker pull` le récupère depuis Docker Hub :
`Status: Downloaded newer image`, avec la même empreinte qu'à l'envoi. Les images téléchargées
démarrent : PHP 8.4.28 avec `intl` et `pdo_mysql`, Nginx 1.31.11.

**Limite de ce test et vérification complémentaire.** Les couches étaient encore sur le PC (elles
servent aux conteneurs qui tournent) : `docker pull` n'a donc téléchargé que la description de
l'image. Pour vérifier qu'un PC neuf pourrait tout télécharger, sans retélécharger 91 Mo sur une
connexion lente, nous avons demandé à Docker Hub, avec un jeton anonyme (sans compte), chaque
fichier de chaque image (fichier 04) :

| Image | Couches | Taille compressée | Fichiers disponibles sans compte |
|---|---|---|---|
| `louvensky509/dlf-service-app:1.0` | 20 | 62,1 Mo | 21 sur 21 (20 couches et la configuration) |
| `louvensky509/dlf-service-web:1.0` | 10 | 28,5 Mo | 11 sur 11 |

## 5. Références à donner

| Élément | Référence |
|---|---|
| Dépôt du code (GitHub, public) | https://github.com/Louvens509/dlf-service |
| Image de l'application | `louvensky509/dlf-service-app:1.0` |
| Image du serveur web | `louvensky509/dlf-service-web:1.0` |
| Page du compte | https://hub.docker.com/u/louvensky509 |
| Page de l'image application | https://hub.docker.com/r/louvensky509/dlf-service-app |
| Page de l'image serveur web | https://hub.docker.com/r/louvensky509/dlf-service-web |

Pour lancer DLF-Service à partir de ces images, voir la section 9 du README.

## 6. Questions possibles à l'oral

**Pourquoi `louvensky509/` devant le nom ?**
Sur Docker Hub, une image appartient à un compte. Sans compte devant le nom, Docker cherche une image
officielle (`library/...`), et nous n'avons pas le droit d'y publier.

**Pourquoi la taille sur Docker Hub (62 Mo) est-elle plus petite que dans `docker images` (273 Mo) ?**
`docker images` montre la taille décompressée sur le disque, Docker Hub la taille compressée des couches.

**Que se passe-t-il si on republie la même version ?**
Docker ne renvoie que les couches qui manquent. Si l'image a changé, le tag `1.0` pointe vers la
nouvelle image : c'est pour cela qu'une nouvelle version doit avoir un nouveau numéro (`1.1`).

**Où est le mot de passe Docker Hub ?**
Nulle part dans le projet : Docker Desktop le garde dans le gestionnaire d'identifiants de Windows.
Aucune commande ne l'a affiché, et il n'est dans aucun fichier, capture ou rapport.

## 7. Captures d'écran

| Fichier | Ce qu'elle montre |
|---|---|
| `pub-01-docker-push.png` | Les noms Docker Hub, le résumé du premier envoi et l'empreinte des deux images |
| `pub-02-docker-pull.png` | Images publiques, `docker rmi`, `docker pull` et lancement des images téléchargées |
| `pub-03-page-docker-hub.png` | La page publique de `louvensky509/dlf-service-app`, tag `1.0`, vue sans être connecté |
