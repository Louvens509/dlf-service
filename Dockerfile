# syntax=docker/dockerfile:1

# Dockerfile de DLF-Service (projet final Docker, BTI, groupe 5)
#
# Ce fichier fabrique DEUX images personnalisées, en trois étapes (multi-stage build) :
#   construction : prépare le code (dépendances PHP et JavaScript, interface compilée).
#                  Elle sert seulement pendant la construction et ne part dans aucune image finale.
#   web          : le serveur Nginx avec les fichiers publics          -> image dlf-service-web
#   application  : l'application Laravel exécutée par PHP-FPM           -> image dlf-service-app
#
# Construire les deux images (dans le dossier Louvensky-app) :
#   docker build --target application -t dlf-service-app:1.0 .
#   docker build --target web -t dlf-service-web:1.0 .
#
# Aucun secret dans ce fichier : APP_KEY, DB_PASSWORD, MAIL_PASSWORD... sont donnés au
# démarrage du conteneur (fichier .env.docker ou Docker Compose), jamais écrits dans l'image.


# 1. Étape "construction"
# Image de base : PHP 8.4 en ligne de commande sur Alpine Linux (image officielle et légère).
# PHP est nécessaire ici aussi : la compilation de l'interface lance "php artisan wayfinder:generate".
FROM php:8.4-cli-alpine AS construction

# Node.js et npm, pour compiler l'interface React avec Vite
RUN apk add --no-cache nodejs npm

# Composer (gestionnaire de paquets PHP), copié depuis son image officielle
COPY --from=composer/composer:2-bin /composer /usr/bin/composer

# Dossier de travail dans l'image : les commandes suivantes s'exécutent ici
WORKDIR /app

# Les listes de dépendances d'abord, le code ensuite : tant que composer.lock et package-lock.json
# ne changent pas, Docker réutilise ces couches et ne retélécharge rien.
# "--mount=type=cache" garde aussi les téléchargements entre deux constructions.
COPY composer.json composer.lock ./
RUN --mount=type=cache,target=/tmp/cache-composer \
    COMPOSER_CACHE_DIR=/tmp/cache-composer \
    composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction --no-progress

COPY package.json package-lock.json .npmrc ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund

# Tout le reste du code. Le fichier .dockerignore écarte ce qui ne doit pas entrer :
# .env, vendor, node_modules, la base SQLite locale, les journaux, les tests...
COPY . .

# Nom de l'application affiché par l'interface (ce n'est pas un secret)
ENV VITE_APP_NAME=DLF-Service

# Dossiers d'écriture de Laravel (vidés par .dockerignore), chargement automatique des classes PHP,
# compilation de l'interface dans public/build, puis suppression de node_modules (inutile ensuite)
RUN mkdir -p storage/app/public storage/app/private storage/framework/cache/data \
        storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && composer dump-autoload --optimize --no-dev --no-interaction \
    && npm run build \
    && rm -rf node_modules


# 2. Étape "web" : le serveur Nginx de DLF-Service
# Image de base : Nginx officiel sur Alpine, déjà utilisé aux Étapes 1 et 2.
# Version fixée (1.31) plutôt que "alpine" tout court : tout le monde construit avec la même version.
FROM nginx:1.31-alpine AS web

# Notre configuration : les fichiers publics sont envoyés directement,
# les pages PHP sont transmises au conteneur dlf-app (PHP-FPM, port 9000)
COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf

# Les fichiers publics préparés par l'étape "construction" (CSS et JavaScript compilés, images)
COPY --from=construction /app/public /var/www/html/public

EXPOSE 80


# 3. Étape "application" : l'image de l'application
# Image de base : PHP 8.4 FPM sur Alpine. FPM attend sur le port 9000 les pages PHP envoyées par Nginx.
# Même version de PHP et même système que l'étape de construction, pour éviter les surprises.
FROM php:8.4-fpm-alpine AS application

# Extensions PHP qui manquent dans l'image officielle :
#   pdo_mysql : indispensable pour que Laravel parle à MariaDB (vu à l'Étape 2 avec "php -m") ;
#   intl      : formatage des nombres et des dates (ajoutée à l'Étape 8, "php artisan db:show" la réclamait).
# icu-libs reste dans l'image (intl en a besoin pour fonctionner) ; icu-dev ne sert qu'à compiler,
# il est supprimé dans la même instruction pour ne pas alourdir l'image.
RUN apk add --no-cache icu-libs \
    && apk add --no-cache --virtual .deps-compilation icu-dev \
    && docker-php-ext-install intl pdo_mysql \
    && apk del .deps-compilation

# Données de toutes les langues pour intl. Sans elles, Alpine n'installe que l'anglais (icu-data-en)
# et les nombres restent au format anglais même en français : 1,234,567.5 au lieu de 1 234 567,5
# (vu à l'Étape 8). Instruction séparée : la couche précédente (intl, longue à compiler) reste en cache.
RUN apk add --no-cache icu-data-full

# Réglages PHP de production : le php.ini "production" fourni par l'image, plus nos réglages
RUN cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
COPY docker/php/dlf.ini /usr/local/etc/php/conf.d/zz-dlf.ini

# Script lancé à chaque démarrage du conteneur (voir docker/php/entrypoint.sh).
# sed retire les fins de ligne Windows, au cas où le fichier aurait été modifié sous Windows.
COPY docker/php/entrypoint.sh /usr/local/bin/dlf-entrypoint
RUN sed -i 's/\r$//' /usr/local/bin/dlf-entrypoint && chmod +x /usr/local/bin/dlf-entrypoint

WORKDIR /var/www/html

# Le code préparé par l'étape "construction" (avec vendor/ et public/build/), sans Node ni Composer.
# Les fichiers appartiennent à www-data, l'utilisateur qui fera tourner l'application.
COPY --from=construction --chown=www-data:www-data /app /var/www/html

# Variables d'environnement par défaut. AUCUN secret ici : la clé APP_KEY et les mots de passe
# (DB_PASSWORD, MAIL_PASSWORD...) sont donnés au démarrage du conteneur.
ENV APP_NAME=DLF-Service \
    APP_ENV=production \
    APP_DEBUG=false \
    APP_LOCALE=fr \
    LOG_CHANNEL=stderr \
    LOG_LEVEL=info \
    DB_CONNECTION=mariadb \
    DB_HOST=dlf-db \
    DB_PORT=3306 \
    DB_DATABASE=dlf_service \
    DB_USERNAME=dlf \
    SESSION_DRIVER=database \
    CACHE_STORE=database \
    QUEUE_CONNECTION=sync \
    MAIL_MAILER=log \
    DLF_MIGRATE=true \
    DLF_SEED=false

# L'application ne tourne pas en administrateur (root) mais avec l'utilisateur limité www-data
USER www-data

# Port de PHP-FPM. Seul Nginx l'utilise, à l'intérieur du réseau Docker : il n'est pas publié sur Windows.
EXPOSE 9000

# ENTRYPOINT : le script lancé à chaque démarrage. CMD : la commande qu'il exécute à la fin.
ENTRYPOINT ["dlf-entrypoint"]
CMD ["php-fpm"]
