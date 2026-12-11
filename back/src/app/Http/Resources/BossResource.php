<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Representación pública de un jefe (entidad independiente, no carta).
 *
 * Expone la etiqueta traducida (`nombre`) y los efectos con su
 * `description` en el locale actual, con el mismo patrón que CartaResource.
 */
class BossResource extends JsonResource
{
    /** Sin envoltura "data": el front espera arrays/objetos planos. */
    public static $wrap = null;

    /**
     * Convierte el jefe a su representación pública según el locale actual.
     *
     * @param \Illuminate\Http\Request $request Petición entrante.
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            // `codigo` es el slug estable del jefe (identidad usada por el
            // seeder en `updateOrCreate`): nunca se traduce.
            'codigo' => $this->getAttribute('codigo'),
            'nombre' => $this->tr('nombre'),
            // Daño base del contraataque (PROPUESTA pendiente de aprobación).
            'dano_base' => $this->dano_base,
            // Vida mínima por jefe; el escalado por ronda sigue pendiente.
            'vida_minima' => $this->vida_minima,
            'imagen' => $this->imagen,
            'activo' => $this->activo,
            'efectos' => $this->translatedEfectos(),
            '_meta' => ['locale' => app()->getLocale()],
        ];
    }

    /**
     * Efectos con `description` en el locale actual (name/value intactos).
     * Sin traducción disponible se conserva la descripción legacy.
     *
     * @return array<int, mixed>|null
     */
    protected function translatedEfectos(): ?array
    {
        $efectos = $this->efectos;
        if ($efectos === null) {
            return null;
        }
        if (is_string($efectos)) {
            $efectos = json_decode($efectos, true) ?? [];
        }

        return collect($efectos)->map(function ($efecto) {
            if (isset($efecto['name'], $efecto['description'])) {
                $trad = $this->resource->trEfecto($efecto['name']);
                if ($trad !== null) {
                    $efecto['description'] = $trad;
                }
            }
            return $efecto;
        })->all();
    }
}
