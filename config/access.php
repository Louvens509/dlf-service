<?php

/*
|--------------------------------------------------------------------------
| Accès à l'application
|--------------------------------------------------------------------------
|
| Quand une personne crée un compte, elle ne peut rien faire tant que
| l'administrateur ne lui a pas donné accès. Un e-mail de demande est
| envoyé à l'adresse ci-dessous (ADMIN_EMAIL dans le fichier .env), avec
| un bouton pour accorder ou refuser l'accès.
|
| Un compte créé avec cette adresse devient directement administrateur.
|
*/

return [
    'admin_email' => env('ADMIN_EMAIL'),

    // Durée de validité du lien envoyé par e-mail.
    'review_link_days' => (int) env('ACCESS_REVIEW_LINK_DAYS', 7),
];
