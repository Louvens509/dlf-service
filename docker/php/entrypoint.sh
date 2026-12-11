#!/bin/sh
# Script de démarrage du conteneur dlf-app (ENTRYPOINT de l'image dlf-service-app).
# Il prépare Laravel, puis lance la commande reçue : par défaut "php-fpm" (la CMD du Dockerfile).
set -e

# Une autre commande que php-fpm (par exemple "php artisan about") est lancée telle quelle.
if [ "$1" != "php-fpm" ]; then
    exec "$@"
fi

# 1. Sans clé de chiffrement, Laravel ne peut pas protéger les sessions : on s'arrête avec un message clair.
if [ -z "$APP_KEY" ]; then
    echo "ERREUR : la variable APP_KEY est vide. Donnez-la au conteneur (fichier .env.docker ou -e APP_KEY=...)." >&2
    exit 1
fi

# 2. Création ou mise à jour des tables. La base peut mettre quelques secondes à démarrer : on réessaie.
#    Le message ne devine pas la cause : l'erreur exacte est affichée juste au-dessus par Laravel
#    (base pas encore prête, mauvais mot de passe, nom d'hôte faux, dossier non inscriptible...).
if [ "$DLF_MIGRATE" = "true" ]; then
    essai=1
    until php artisan migrate --force --no-interaction; do
        if [ "$essai" -ge 30 ]; then
            echo "ERREUR : la commande migrate échoue toujours après 30 essais (base $DB_HOST:$DB_PORT)." >&2
            echo "Lire l'erreur ci-dessus, puis vérifier DB_HOST et DB_PASSWORD (.env.docker) et l'état de dlf-db (docker compose ps)." >&2
            exit 1
        fi
        echo "Échec de migrate (cause : voir le message ci-dessus). Nouvel essai dans 2 secondes ($essai/30)..."
        essai=$((essai + 1))
        sleep 2
    done
fi

# 3. Données de démonstration (comptes démo, produits, ventes) si DLF_SEED=true.
#    On peut le relancer sans risque : rien n'est créé en double.
if [ "$DLF_SEED" = "true" ]; then
    php artisan db:seed --force --no-interaction
fi

# 4. Mise en cache de la configuration, des routes et des vues (l'application répond plus vite).
#    C'est fait au démarrage et pas dans l'image, car les variables ne sont connues qu'à ce moment.
php artisan optimize --no-interaction

# 5. exec remplace ce script par php-fpm : php-fpm devient le processus principal du conteneur
#    et reçoit directement le signal d'arrêt envoyé par "docker stop".
exec "$@"
