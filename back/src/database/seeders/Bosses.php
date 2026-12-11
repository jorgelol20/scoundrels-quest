<?php

namespace Database\Seeders;

use App\Models\Boss as ModeloBoss;
use Illuminate\Database\Seeder;

class Bosses extends Seeder
{
    /**
     * Crea o actualiza el catálogo de jefes (vida mínima efectiva T7).
     *
     * El jefe es una entidad independiente: no es carta (sin palo ni valor
     * de baraja), así que la idempotencia se logra con `updateOrCreate` por
     * `codigo`/slug estable (NO por `palo`+`valor` como Minibosses.php).
     *
     * Daños base 6/7/6/10, efectos y cadencias: PROPUESTA aprobada por el
     * usuario (spec 005 incluye al Rey conejo asesino con daño 10/vida 65).
     * La vida mínima por jefe (dentro del margen 60-90) se aplica efectiva en
     * T7: rey_lich 60, dracula 60, zombie_putrefacto 65,
     * rey_conejo_asesino 65; el escalado por ronda/enemigos sigue pendiente
     * (RF-7).
     *
     * La columna `efectos` conserva el formato legacy (solo ES); las
     * traducciones van en `translations` (mismo patrón que Minibosses.php).
     * Los sprites los aporta el usuario: la ruta `/storage/bosses/{codigo}.webp`
     * es la convención; el sprite del Rey conejo está en
     * `rey_conejo_asesino.webp` (spec 005 T9). La URL absoluta con
     * `config('app.backend_url')` se mantiene a propósito: es el patrón
     * mayoritario de seeders de contenido (Cartas, Minibosses, Habilidades,
     * Logros); solo Modificadores usa ruta relativa.
     */
    public function run(): void
    {
        $jefes = [
            // Rey Lich
            [
                'codigo' => 'rey_lich',
                'nombre' => 'Rey Lich',
                'nombre_en' => 'Lich King',
                'dano_base' => 6,
                'vida_minima' => 60,
                'efectos' => [[
                    'name' => 'plaga_muerte',
                    'value' => 2,
                    'description' => 'Plaga de la muerte: cada 5 manos, −2 a la vida máxima hasta derrotarlo; al huir, la recuperación tarda una mano más.',
                    'description_en' => 'Death Plague: every 5 hands, −2 max health until it is defeated; fleeing delays recovery by one extra hand.',
                ]],
            ],
            // Drácula
            [
                'codigo' => 'dracula',
                'nombre' => 'Drácula',
                'nombre_en' => 'Dracula',
                'dano_base' => 7,
                'vida_minima' => 60,
                'efectos' => [[
                    'name' => 'vampirismo',
                    'value' => 3,
                    'description' => 'Vampirismo: si tu arma es menor que 7, roba hasta 3 de vida; cada 5 manos, un enemigo aleatorio es derrotado y Drácula se cura puntos igual a su valor.',
                    'description_en' => 'Vampirism: if your weapon is lower than 7, it steals up to 3 health; every 5 hands, a random enemy is defeated and Dracula heals that value.',
                ]],
            ],
            // Zombie putrefacto
            [
                'codigo' => 'zombie_putrefacto',
                'nombre' => 'Zombie putrefacto',
                'nombre_en' => 'Putrid Zombie',
                'dano_base' => 6,
                'vida_minima' => 65,
                'efectos' => [[
                    'name' => 'corrosion',
                    'value' => 1,
                    'description' => 'Corrosión: cada 5 manos, +1 veneno permanente; −2 a la curación general.',
                    'description_en' => 'Corrosion: every 5 hands, +1 permanent poison; −2 to all healing.',
                ]],
            ],
            // Rey conejo asesino (spec 005)
            [
                'codigo' => 'rey_conejo_asesino',
                'nombre' => 'Rey conejo asesino',
                'nombre_en' => 'Mad Rabbit King',
                'dano_base' => 10,
                'vida_minima' => 65,
                'efectos' => [[
                    'name' => 'sed_zanahorias',
                    'value' => true,
                    'description' => 'Sed de zanahorias: bloquea curaciones, restauración de habilidades y reducción de daño salvo las cartas de curación; el Vampiro conserva su robo de vida.',
                    'description_en' => 'Carrot Craze: healing, ability restoration and damage reduction are disabled except healing cards; the Vampire keeps its life steal.',
                ]],
            ],
        ];

        foreach ($jefes as $jefe) {
            $efectosEs = [];
            $efectosEn = [];
            $efectosLimpios = [];
            foreach ($jefe['efectos'] as $efecto) {
                if (isset($efecto['description'])) {
                    $efectosEs[$efecto['name']] = $efecto['description'];
                }
                if (isset($efecto['description_en'])) {
                    $efectosEn[$efecto['name']] = $efecto['description_en'];
                }
                unset($efecto['description_en']);
                $efectosLimpios[] = $efecto;
            }

            ModeloBoss::updateOrCreate(
                [
                    'codigo' => $jefe['codigo'],
                ],
                [
                    'nombre' => $jefe['nombre'],
                    'dano_base' => $jefe['dano_base'],
                    'vida_minima' => $jefe['vida_minima'],
                    'imagen' => config('app.backend_url') . "/storage/bosses/{$jefe['codigo']}.webp",
                    'activo' => true,
                    'efectos' => $efectosLimpios,
                    'translations' => [
                        'es' => ['nombre' => $jefe['nombre'], 'efectos' => $efectosEs],
                        'en' => ['nombre' => $jefe['nombre_en'], 'efectos' => $efectosEn],
                    ],
                ]
            );
        }
    }
}
