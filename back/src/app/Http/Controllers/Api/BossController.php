<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Bosses\StoreBossRequest;
use App\Http\Requests\Bosses\UpdateBossRequest;
use App\Http\Resources\BossResource;
use App\Models\Boss;
use Illuminate\Http\Request;

/**
 * Catálogo de jefes como entidad independiente (no son cartas).
 *
 * Solo expone persistencia y consulta: sin lógica de encuentro.
 * La lectura (`index`/`show`) es pública; la escritura exige
 * `auth:sanctum` + `admin` (ver `routes/api.php`, sección Contenido del juego).
 */
class BossController extends Controller
{
    /**
     * Lista el catálogo de jefes.
     *
     * @return \Illuminate\Http\Resources\Json\AnonymousResourceCollection
     */
    public function index()
    {
        return BossResource::collection(Boss::all());
    }

    /**
     * Guarda un jefe nuevo (solo administradores).
     *
     * @param \App\Http\Requests\Bosses\StoreBossRequest $request Petición validada.
     * @return \App\Http\Resources\BossResource|\Illuminate\Http\JsonResponse
     */
    public function store(StoreBossRequest $request)
    {
        if (!$this->esAdmin($request)) {
            return $this->prohibido();
        }

        $data = $request->validated();

        if ($request->hasFile('imagen')) {
            $path = $request->file('imagen')->store('bosses');
            $data['imagen'] = $path;
        }

        $jefe = Boss::create($data);

        return (new BossResource($jefe))->response()->setStatusCode(201);
    }

    /**
     * Obtiene la información de un jefe.
     *
     * @param int $id Identificador del jefe.
     * @return \App\Http\Resources\BossResource
     */
    public function show($id)
    {
        return new BossResource(Boss::findOrFail($id));
    }

    /**
     * Actualiza la información de un jefe (solo administradores).
     *
     * @param \App\Http\Requests\Bosses\UpdateBossRequest $request Petición validada.
     * @param int $id Identificador del jefe.
     * @return \App\Http\Resources\BossResource|\Illuminate\Http\JsonResponse
     */
    public function update(UpdateBossRequest $request, $id)
    {
        if (!$this->esAdmin($request)) {
            return $this->prohibido();
        }

        $jefe = Boss::findOrFail($id);

        $data = $request->validated();

        if ($request->hasFile('imagen')) {
            $path = $request->file('imagen')->store('bosses');
            $data['imagen'] = $path;
        }

        $jefe->update($data);

        return new BossResource($jefe);
    }

    /**
     * Elimina un jefe (solo administradores).
     *
     * @param int $id Identificador del jefe.
     * @param \Illuminate\Http\Request $request Petición entrante.
     * @return \Illuminate\Http\JsonResponse
     */
    public function destroy($id, Request $request)
    {
        if (!$this->esAdmin($request)) {
            return $this->prohibido();
        }

        Boss::findOrFail($id)->delete();
        return response()->json(['message' => __('api.boss_deleted')]);
    }

    /**
     * Defensa en profundidad: las rutas ya exigen el middleware 'admin',
     * pero el controlador no confía solo en eso.
     *
     * @param \Illuminate\Http\Request $request Petición entrante.
     * @return bool
     */
    private function esAdmin(Request $request): bool
    {
        return (bool) $request->user()?->es_admin;
    }

    /**
     * Respuesta de acceso prohibido.
     *
     * @return \Illuminate\Http\JsonResponse
     */
    private function prohibido()
    {
        return response()->json(['message' => __('api.forbidden')], 403);
    }
}
