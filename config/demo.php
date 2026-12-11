<?php

/*
|--------------------------------------------------------------------------
| Compte de démonstration
|--------------------------------------------------------------------------
|
| Utilisé par DatabaseSeeder pour créer un compte de test. Ce n'est PAS un
| secret réel : il sert uniquement à la démonstration et peut être changé
| dans le fichier .env (DEMO_EMAIL / DEMO_PASSWORD).
|
*/

return [
    'email' => env('DEMO_EMAIL', 'demo@stock.test'),
    'password' => env('DEMO_PASSWORD', 'demo1234'),

    // Deux comptes de plus, pour montrer ce que voient un vendeur et un client
    // (même mot de passe que le compte démo).
    'seller_email' => env('DEMO_SELLER_EMAIL', 'vendeur@stock.test'),
    'customer_email' => env('DEMO_CUSTOMER_EMAIL', 'client@stock.test'),
];
