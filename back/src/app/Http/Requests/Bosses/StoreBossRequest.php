<?php

namespace App\Http\Requests\Bosses;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validación para la creación de un jefe.
 */
class StoreBossRequest extends FormRequest
{
    /**
     * Determina si el usuario está autorizado a realizar esta petición.
     *
     * @return bool
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Obtiene las reglas de validación aplicables a la petición.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'codigo' => 'required|string|max:50|unique:bosses,codigo',
            'nombre' => 'required|string|max:100',
            'dano_base' => 'required|integer|min:0',
            'vida_minima' => 'sometimes|nullable|integer|min:0',
            'efectos' => 'sometimes|nullable|array',
            'imagen' => 'nullable|image|max:2048',
            'activo' => 'sometimes|boolean',
            'translations' => 'sometimes|nullable|array',
        ];
    }
}
