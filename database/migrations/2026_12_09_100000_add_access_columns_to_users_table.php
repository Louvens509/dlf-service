<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Contrôle d'accès : un nouveau compte attend que l'administrateur lui donne accès.
 *  - approved_at : date à laquelle l'accès a été accordé (null = en attente) ;
 *  - is_admin    : peut accorder ou retirer l'accès aux autres.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_admin')->default(false)->after('password');
            $table->timestamp('approved_at')->nullable()->after('is_admin');
        });

        // Les comptes qui existent déjà gardent leur accès ; le plus ancien devient administrateur.
        DB::table('users')->whereNull('approved_at')->update(['approved_at' => now()]);

        $firstId = DB::table('users')->min('id');

        if ($firstId !== null) {
            DB::table('users')->where('id', $firstId)->update(['is_admin' => true]);
        }
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['is_admin', 'approved_at']);
        });
    }
};
