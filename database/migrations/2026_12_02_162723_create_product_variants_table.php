<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Un "format" d'un produit : Gallon, Demi-gallon, Flacon 50 ml...
     * Chaque format a son propre prix et son propre stock.
     */
    public function up(): void
    {
        Schema::create('product_variants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->unsignedInteger('price');                         // prix de vente (HTG)
            $table->unsignedInteger('cost')->default(0);              // prix d'achat (HTG)
            $table->integer('stock')->default(0);                     // quantité disponible
            $table->unsignedInteger('low_stock_threshold')->default(5); // alerte "stock bas"
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('product_variants');
    }
};
