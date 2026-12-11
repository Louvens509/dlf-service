<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Les ventes et leurs lignes (un article = une ligne).
     * Les montants sont en gourdes (HTG), sans centimes.
     */
    public function up(): void
    {
        Schema::create('sales', function (Blueprint $table) {
            $table->id();
            $table->string('number')->nullable()->unique();          // V-00001, rempli après l'insertion
            $table->foreignId('customer_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete(); // le vendeur
            $table->unsignedInteger('subtotal');                       // avant remise
            $table->unsignedInteger('discount')->default(0);
            $table->unsignedInteger('total');                          // à payer
            $table->unsignedInteger('amount_paid')->default(0);        // déjà payé (crédit possible)
            $table->string('payment_method');                          // especes, moncash...
            $table->timestamp('sold_at');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('sold_at');
        });

        Schema::create('sale_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sale_id')->constrained()->cascadeOnDelete();
            // Si le produit est supprimé plus tard, la vente garde son nom (copie ci-dessous).
            $table->foreignId('product_variant_id')->nullable()->constrained()->nullOnDelete();
            $table->string('product_name');
            $table->string('variant_name');
            $table->unsignedInteger('quantity');
            $table->unsignedInteger('unit_price');                     // prix de vente au moment de la vente
            $table->unsignedInteger('unit_cost')->default(0);          // prix d'achat => calcul du bénéfice
            $table->unsignedInteger('total');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sale_items');
        Schema::dropIfExists('sales');
    }
};
