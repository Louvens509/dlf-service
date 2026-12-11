<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Chaque compte reçoit un rôle :
     *  - users.role        : « seller » (vendeur) ou « customer » (client) ; l'administrateur voit tout.
     *  - customers.user_id : la fiche client reliée au compte d'un client (pour lui montrer SES achats).
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role', 20)->default('customer')->after('is_admin');
        });

        // Les comptes déjà validés avant ce changement travaillaient à la boutique : ils restent vendeurs.
        DB::table('users')->whereNotNull('approved_at')->update(['role' => 'seller']);

        Schema::table('customers', function (Blueprint $table) {
            $table->foreignId('user_id')->nullable()->after('id')->unique()->constrained()->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->dropForeign(['user_id']);
            $table->dropUnique(['user_id']);
            $table->dropColumn('user_id');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('role');
        });
    }
};
