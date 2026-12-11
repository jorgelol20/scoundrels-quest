<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Crea la tabla de jefes (entidad independiente, no carta).
     */
    public function up(): void
    {
        Schema::create('bosses', function (Blueprint $table) {
            $table->id();
            // Código/slug estable: identidad del jefe (el seeder usa updateOrCreate por este campo).
            $table->string('codigo', 50)->unique();
            $table->string('nombre', 100);
            // Daño base del contraataque (PROPUESTA pendiente de aprobación de balance).
            $table->integer('dano_base')->default(0);
            // Vida mínima por jefe; el escalado por ronda sigue pendiente (RF-2/RF-7).
            $table->integer('vida_minima')->nullable();
            $table->json('efectos')->nullable();
            $table->string('imagen', 400)->nullable();
            $table->boolean('activo')->default(false);
            $table->json('translations')->nullable();
        });
    }

    /**
     * Elimina la tabla de jefes.
     */
    public function down(): void
    {
        Schema::dropIfExists('bosses');
    }
};
