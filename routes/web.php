<?php

use App\Http\Controllers\AccessController;
use App\Http\Controllers\ClientAreaController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ExpenseController;
use App\Http\Controllers\MailTestController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\PurchaseController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\SaleController;
use App\Http\Controllers\SalePaymentController;
use App\Http\Controllers\StockController;
use App\Http\Controllers\StockMovementController;
use App\Http\Controllers\SupplierController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

// ── Accès ──
// Un compte qui vient d'être créé attend ici que l'administrateur lui donne accès.
Route::get('acces-en-attente', [AccessController::class, 'pending'])
    ->middleware('auth')
    ->name('access.pending');

// Les liens envoyés par e-mail à l'administrateur : ils sont signés (infalsifiables) et expirent.
Route::middleware(['signed', 'throttle:30,1'])->group(function () {
    Route::get('acces/{user}', [AccessController::class, 'review'])->whereNumber('user')->name('access.review');
    Route::post('acces/{user}/accorder', [AccessController::class, 'approve'])->whereNumber('user')->name('access.approve');
    Route::post('acces/{user}/refuser', [AccessController::class, 'decline'])->whereNumber('user')->name('access.decline');
});
Route::get('acces/termine', [AccessController::class, 'done'])->name('access.done');

Route::middleware(['auth', 'approved', 'verified'])->group(function () {
    // Tableau de bord : l'administrateur voit tout, le vendeur ses ventes, le client est envoyé vers son espace.
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    // ── Espace client ── (un client ne voit que ceci : catalogue, ses achats, ce qu'il doit)
    Route::middleware('access:customer')->prefix('mon-espace')->name('client.')->group(function () {
        Route::get('/', [ClientAreaController::class, 'home'])->name('home');
        Route::get('catalogue', [ClientAreaController::class, 'catalogue'])->name('catalogue');
        Route::get('achats/{sale}', [ClientAreaController::class, 'receipt'])->name('receipt');
    });

    // ── Équipe : administrateur et vendeurs ──
    Route::middleware('access:admin,seller')->group(function () {
        // Ventes : historique, caisse (/ventes/create), reçu. Un vendeur ne voit que SES ventes.
        Route::resource('ventes', SaleController::class)
            ->only(['index', 'create', 'store', 'show'])
            ->parameters(['ventes' => 'sale'])
            ->names('sales');
        // Un client rembourse une vente à crédit
        Route::post('ventes/{sale}/paiements', [SalePaymentController::class, 'store'])->name('sales.payments.store');

        // Clients (ajout et modification dans une fenêtre, sans page dédiée)
        Route::resource('clients', CustomerController::class)
            ->only(['index', 'store', 'show', 'update'])
            ->parameters(['clients' => 'customer'])
            ->names('customers');

        // La liste des produits (sans les prix d'achat pour un vendeur)
        Route::get('produits', [ProductController::class, 'index'])->name('products.index');
    });
});

// ── Administrateur seulement : chiffres, achats, dépenses, réglages, comptes ──
Route::middleware(['auth', 'approved', 'verified', 'admin'])->group(function () {
    Route::delete('ventes/{sale}', [SaleController::class, 'destroy'])->name('sales.destroy');
    Route::delete('clients/{customer}', [CustomerController::class, 'destroy'])->name('customers.destroy');

    // ── Stock ──
    // Produits : création, modification, suppression (/produits/create, /produits/3/edit...)
    Route::resource('produits', ProductController::class)
        ->except(['index', 'show'])
        ->parameters(['produits' => 'product'])
        ->names('products');

    // Entrée ou sortie rapide de stock sur un format
    Route::post('formats/{variant}/stock', [StockController::class, 'store'])->name('stock.store');

    // Approvisionnements (achats chez un fournisseur)
    Route::resource('approvisionnements', PurchaseController::class)
        ->except(['edit', 'update'])
        ->parameters(['approvisionnements' => 'purchase'])
        ->names('purchases');

    Route::resource('fournisseurs', SupplierController::class)
        ->except(['create', 'edit'])
        ->parameters(['fournisseurs' => 'supplier'])
        ->names('suppliers');

    // Journal de toutes les entrées et sorties de stock
    Route::get('mouvements', [StockMovementController::class, 'index'])->name('stock-movements.index');

    // ── Gestion ──
    Route::resource('depenses', ExpenseController::class)
        ->only(['index', 'store', 'update', 'destroy'])
        ->parameters(['depenses' => 'expense'])
        ->names('expenses');

    Route::get('rapports', [ReportController::class, 'index'])->name('reports.index');
    Route::get('rapports/export', [ReportController::class, 'export'])->name('reports.export');

    // Utilisateurs : l'administrateur accorde ou retire l'accès, et choisit Client ou Vendeur
    Route::get('utilisateurs', [UserController::class, 'index'])->name('users.index');
    // Vérifier que les e-mails de demande d'accès partent bien (Gmail).
    Route::post('utilisateurs/e-mail-de-test', MailTestController::class)
        ->middleware('throttle:5,1')
        ->name('users.test-mail');
    Route::post('utilisateurs/{user}/acces', [UserController::class, 'approve'])->name('users.approve');
    Route::delete('utilisateurs/{user}/acces', [UserController::class, 'revoke'])->name('users.revoke');
    Route::patch('utilisateurs/{user}/role', [UserController::class, 'updateRole'])->name('users.role');
    Route::patch('utilisateurs/{user}/admin', [UserController::class, 'toggleAdmin'])->name('users.admin');
    Route::delete('utilisateurs/{user}', [UserController::class, 'destroy'])->name('users.destroy');
});

require __DIR__.'/settings.php';
