<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Concerns\HasTranslations;

/**
 * Modelo para la representación de un jefe.
 *
 * El jefe es una entidad independiente: no es una carta (sin palo ni valor
 * de baraja) y se expone mediante recurso propio (/bosses).
 *
 * @property int $id
 * @property string $codigo Código/slug estable del jefe
 * @property string $nombre Nombre del jefe
 * @property int $dano_base Daño base del contraataque (propuesta pendiente de aprobación)
 * @property int|null $vida_minima Vida mínima del jefe (escalado por ronda pendiente)
 * @property array|null $efectos Efectos únicos del jefe
 * @property string|null $imagen Ruta del sprite del jefe
 * @property bool $activo Indica si el jefe está activo
 * @property array|null $translations Traducciones es/en
 */
class Boss extends Model
{
    use HasFactory, HasTranslations;

    public $timestamps = false;

    protected $table = 'bosses';

    protected $fillable = [
        'codigo',
        'nombre',
        'dano_base',
        'vida_minima',
        'efectos',
        'imagen',
        'activo',
        'translations',
    ];

    /**
     * Obtiene los atributos que deben convertirse a tipos nativos.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'dano_base' => 'integer',
            'vida_minima' => 'integer',
            'activo' => 'boolean',
            'efectos' => 'array',
            'translations' => 'array',
        ];
    }
}
