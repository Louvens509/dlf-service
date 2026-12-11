<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Le journal du stock : chaque entrée ou sortie est enregistrée ici
     * (qui, quand, combien, pourquoi). Le stock d'un format ne change
     * jamais sans laisser de trace.
     */
    public function up(): void
    {
        Schema::create('stock_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_variant_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('product_name');
            $table->string('variant_name');
            $table->string('type');                    // initial, entree, sortie, vente, achat, annulation, ajustement
            $table->integer('quantity');               // + entrée / - sortie
            $table->integer('stock_after');            // le stock juste après le mouvement
            $table->string('reference')->nullable();   // ex. : V-00012
            $table->string('note')->nullable();
            $table->timestamps();

            $table->index(['type', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_movements');
    }
};
