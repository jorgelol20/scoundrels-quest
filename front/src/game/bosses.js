/**
 * Lógica pura de encuentros de Boss (spec 001, T1: RF-1/RF-2 esqueleto/RF-3;
 * T2: RF-4a/RF-4b daño V/2 con fraccionario exacto;
 * T4: RF-6/RF-7 contraataque + escalado parametrizados por `codigo`;
 * T5: RF-8 efectos únicos parametrizados por `codigo` + catálogo PROPUESTA;
 * T7: RF-2/RF-12 vida mínima efectiva 60/60/65 + fórmula parametrizada;
 * T8: RF-7 escalado en función de los enemigos;
 * T9: RF-4b redondeo floor (enemigos)/ceil (usuario), acumulación exacta;
 * T10: RF-10 derrota por Boss = derrota normal con ronda fija 10.
 * T11: RF-6 cadencia del contraataque cada 3 manos (`BOSS_COUNTER_CADENCE`,
 *   punto medio del rango pedido 2..4) + huida cuenta como mano.
 * T12: RF-4a/RF-11/RF-12 oro del Boss en función de su vida máxima
 *   (`calcBossGold` parametrizado + evento `bossGold` al vencer).
 * Spec 005 T1: RF-02 sorteo aleatorio del Boss en rondas múltiplo de 10
 *   (`BOSS_DRAW_POOL` + `selectBossForRound`; azar vía events/extras).
 *
 * El Boss es una ENTIDAD INDEPENDIENTE: no es Carta, no tiene `palo`
 * (ni `Boss` ni `Miniboss`) y nunca se mete como fila en la mano/baraja.
 * Solo guarda identidad (`codigo`/slug estable, la misma que el seeder usa
 * en `updateOrCreate`) y vida (`bossHp`/`bossMaxHp`) para la zona separada.
 *
 * Patrón: (state, effect, extra) => { state, handled, events }.
 * Sin React, sin setTimeout, sin document, sin Math.random y sin t():
 * el azar (cantidad variable de vida, RF-2 pendiente) lo inyecta el
 * adaptador vía `extra.variableHp`; si falta, se pide con un evento
 * `rollBossHp` que ejecuta el adaptador, nunca este módulo.
 */

import {
    calcCombatDamage,
    calcWeaponLifesteal,
    calcBarehandLifesteal,
} from './combat.js';

/** Paso de ronda Boss: múltiplos de 10 (10, 20, 30, ...). */
export const BOSS_ROUND_STEP = 10;

/**
 * Cadencia del contraataque del Boss (T11, RF-6): cada cuántas manos del
 * encuentro contraataca.
 *
 * PROPUESTA pendiente de aprobación explícita (spec.md RF-6/Dudas,
 * constitución principio 2; AGENTS.md Límites): punto medio del rango
 * pedido 2..4, interpretado como MANOS según el glosario (mano = cartas
 * en mesa). El adaptador la consume vía `isBossCounterRound` y cuenta
 * cada jugada válida como una mano (`bossHandsPlayed++`), incluida la
 * huida (`scape`). `extra.params.cadenceHands` puede sobreescribirla.
 */
export const BOSS_COUNTER_CADENCE = 3;

/**
 * Alias con el nombre usado en la spec (tasks.md T11: `CADENCE_COUNTER=3`).
 */
export const CADENCE_COUNTER = BOSS_COUNTER_CADENCE;

/**
 * Logro por Boss derrotado (patrón `MINIBOSS_ACHIEVEMENTS` de minibosses).
 * El adaptador lo registra vía `handleNewAchievement` al cerrar el
 * encuentro; sin fila en el back no hay toast (protegido) hasta aprobar
 * el seeder (principio 1, AGENTS.md Límites).
 */
export const BOSS_ACHIEVEMENTS = {
    rey_lich: 'boss_rey_lich',
    dracula: 'boss_dracula',
    zombie_putrefacto: 'boss_zombie_putrefacto',
    rey_conejo_asesino: 'victoria_rey_conejo',
};

/**
 * Snapshot plano del encuentro (sin palo).
 * @type {{bossCodigo: string|null, bossHp: number, bossMaxHp: number, bossActive: boolean, bossGoldPaid: boolean}}
 */
export const BOSS_DEFAULTS = {
    bossCodigo: null,
    bossHp: 0,
    bossMaxHp: 0,
    bossActive: false,
    bossGoldPaid: false,
};

/**
 * Predicado de disparo: ¿la ronda que va a iniciar es de Boss?
 * @param {number} round ronda que va a iniciar (1-based)
 * @returns {boolean} true solo en múltiplos enteros de 10 (10, 20, 30, ...)
 */
export const isBossRound = (round) =>
    Number.isInteger(round) && round >= BOSS_ROUND_STEP && round % BOSS_ROUND_STEP === 0;

/**
 * Catálogo CERRADO de Bosses entre los que se sortea el encuentro de una
 * ronda múltiplo de 10 (spec 005 T1, RF-02 §09-bosses/Selección de Boss):
 * Rey Lich, Drácula, Zombie putrefacto y Rey conejo asesino (orden de spec).
 *
 * Mismo `codigo`/slug estable que el seeder `Bosses` (`updateOrCreate`).
 *
 * @type {string[]}
 */
export const BOSS_DRAW_POOL = [
    'rey_lich',
    'dracula',
    'zombie_putrefacto',
    'rey_conejo_asesino',
];

/** Código del Boss cuyo encuentro aplica `sed_zanahorias` (spec 005 RF05). */
export const CARROT_CRAZE_BOSS = 'rey_conejo_asesino';

/**
 * ¿El código corresponde al Rey conejo asesino (`sed_zanahorias`)?
 * @param {string|null|undefined} codigo código estable del Boss
 * @returns {boolean}
 */
export const isCarrotCrazeBoss = (codigo) => codigo === CARROT_CRAZE_BOSS;

/**
 * Sorteo del Boss para la ronda que va a iniciar (spec 005 T1, RF-02).
 *
 * Predicado `(state, effect, extra) => { state, handled, events }` sin
 * `Math.random` ni `t()`: el azar lo inyecta el adaptador. Si trae
 * `extra.random01` (uniforme en [0, 1)) se reparte el índice a partes
 * iguales entre los 4 bosses del catálogo cerrado `BOSS_DRAW_POOL`
 * (cuartos iguales → sorteo uniforme). Si NO trae azar inyectado, se
 * devuelve el evento `drawBoss` con la lista para que el adaptador sortee
 * y vuelva a llamar con `random01` (mismo patrón que `rollBossHp`).
 *
 * Solo gestiona rondas de Boss (`isBossRound`: 10, 20, 30...); el resultado
 * únicamente fija `bossCodigo` — activar vida/encuentro sigue siendo tarea
 * de `initBossEncounter`.
 *
 * @param {object} state snapshot plano (ver `BOSS_DEFAULTS`)
 * @param {object|null|undefined} effect no usado (reservado por el patrón)
 * @param {object} [extra]
 * @param {number} [extra.round] ronda que va a iniciar
 * @param {number} [extra.random01] azar uniforme [0, 1) INYECTADO por el
 *   adaptador; fuera de rango se recorta al primer/último boss
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const selectBossForRound = (state, effect, extra = {}) => {
    const round = extra?.round;
    if (!isBossRound(round)) {
        return { state, handled: false, events: [] };
    }
    const raw = extra?.random01;
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
        return {
            state,
            handled: true,
            events: [{ type: 'drawBoss', round, pool: [...BOSS_DRAW_POOL] }],
        };
    }
    const lastIndex = BOSS_DRAW_POOL.length - 1;
    const index = Math.min(Math.max(Math.floor(raw * BOSS_DRAW_POOL.length), 0), lastIndex);
    return { state: { ...state, bossCodigo: BOSS_DRAW_POOL[index] }, handled: true, events: [] };
};

/**
 * Vida mínima efectiva por `codigo` (T7, RF-2/RF-12).
 *
 * Valores APROBADOS por el usuario el 2026-10-05 como aplicación efectiva
 * (dentro del margen 60-90): rey_lich 60 (quita vida máxima permanente, ya
 * es reto), dracula 60 (se cura, no sería justo el máximo),
 * zombie_putrefacto 65 y rey_conejo_asesino 65 (spec 005 RF04). Réplica del seeder `Bosses` (`updateOrCreate` por
 * `codigo` con `vida_minima`); el adaptador pasa la `vida_minima` del
 * `GET /bosses` vía `extra.minHp` y este catálogo solo es el repliegue
 * documentado cuando el catálogo aún no se ha consumido.
 *
 * @type {Record<string, number>}
 */
export const BOSS_MIN_HP = {
    rey_lich: 60,
    dracula: 60,
    zombie_putrefacto: 65,
    rey_conejo_asesino: 65,
};

/**
 * Resuelve la vida mínima aplicable al encuentro.
 *
 * Prioridad: `extra.minHp` (la `vida_minima` del `GET /bosses`, fuente de
 * verdad) sobre el catálogo `BOSS_MIN_HP` por `codigo`.
 *
 * @param {{codigo?: string|null}|null|undefined} effect identidad del Boss
 * @param {object} [extra]
 * @param {number} [extra.minHp] `vida_minima` del `GET /bosses`
 * @returns {number} vida mínima (>= 0; 0 si no hay mínimo conocido)
 */
export const resolveBossMinHp = (effect, extra = {}) => {
    const fromCatalog = Number(extra?.minHp);
    if (Number.isFinite(fromCatalog) && fromCatalog > 0) {
        return fromCatalog;
    }
    const fallback = Number(BOSS_MIN_HP[effect?.codigo]);
    return Number.isFinite(fallback) && fallback > 0 ? fallback : 0;
};

/**
 * Daño base de contraataque por `codigo` (repliegue documentado).
 *
 * Réplica de la columna `dano_base` del seeder `Bosses`
 * (`updateOrCreate` por `codigo`): rey_lich 6, dracula 7,
 * zombie_putrefacto 6 y rey_conejo_asesino 10 (spec 005 RF03). El adaptador resuelve primero el `GET /bosses`
 * vía `resolveBossBaseDamage`; este catálogo solo cubre que el catálogo
 * aún no se haya consumido (sin fetch silencioso aquí).
 *
 * @type {Record<string, number>}
 */
export const BOSS_BASE_DAMAGE = {
    rey_lich: 6,
    dracula: 7,
    zombie_putrefacto: 6,
    rey_conejo_asesino: 10,
};

/**
 * Resuelve el daño base del Boss desde el catálogo `GET /bosses`.
 *
 * Prioridad: entrada del catálogo por `codigo` (`dano_base`) sobre el
 * repliegue `BOSS_BASE_DAMAGE`. Tolera las envolturas habituales del API
 * (array plano, `{ data: [...] }` o `{ data: { data: [...] } }`, con
 * `JsonResource` sin envoltura `$wrap = null`).
 *
 * @param {Array|object|null|undefined} catalog catálogo `GET /bosses`
 *   (lo posee el adaptador vía `useBosses`, aquí nunca hay fetch)
 * @param {string|null|undefined} codigo identidad del Boss del encuentro
 * @returns {number|null} daño base (> 0) o `null` sin base conocida
 */
export const resolveBossBaseDamage = (catalog, codigo) => {
    if (codigo === null || codigo === undefined || codigo === '') {
        return null;
    }
    const list = Array.isArray(catalog)
        ? catalog
        : Array.isArray(catalog?.data)
            ? catalog.data
            : Array.isArray(catalog?.data?.data)
                ? catalog.data.data
                : null;
    if (list !== null) {
        const entry = list.find((row) => (row?.codigo ?? row?.attributes?.codigo) === codigo);
        const raw = entry?.dano_base ?? entry?.danoBase ?? entry?.attributes?.dano_base;
        const base = Number(raw);
        if (Number.isFinite(base) && base > 0) {
            return base;
        }
    }
    const fallback = Number(BOSS_BASE_DAMAGE[codigo]);
    return Number.isFinite(fallback) && fallback > 0 ? fallback : null;
};

/**
 * Calcula la vida máxima del Boss (T7, RF-2).
 *
 * Fórmula parametrizada de la spec (sin valores efectivos para ALFA/MARGEN:
 * siguen [NECESITA ACLARACIÓN], ver spec.md RF-2):
 * `bossMaxHp = max(vida_minima, ceil(ALFA x E x 7 x MARGEN) + variable)`,
 * donde E = nº de enemigos (`hpParams.enemies`), 7 = daño medio V/2 por
 * enemigo (`hpParams.avgHalfDamage`) y `variable` la cantidad aleatoria
 * INYECTADA por el adaptador (aquí nunca hay `Math.random`). Sin `hpParams`
 * (o sin números finitos positivos) no hay escalado silencioso: se usa
 * `fijo + variable` como en T1. El resultado nunca baja de `vida_minima`.
 *
 * @param {number} minHp vida mínima por `codigo` (60/60/65 aprobados)
 * @param {number} [fixedHp=0] parte fija (esqueleto T1)
 * @param {number} [variableHp=0] cantidad variable INYECTADA por el adaptador
 * @param {{alfa?: number, enemies?: number, avgHalfDamage?: number, margin?: number}|null|undefined} [hpParams]
 *   parámetros de la fórmula (ninguno efectivo hasta aprobación)
 * @returns {number} vida máxima del encuentro (>= `minHp`)
 */
export const calcBossMaxHp = (minHp, fixedHp = 0, variableHp = 0, hpParams = null) => {
    const floor = Number(minHp);
    const floorHp = Number.isFinite(floor) && floor > 0 ? floor : 0;
    const fixed = Number(fixedHp);
    const variable = Number(variableHp);
    const fixedPart = Number.isFinite(fixed) ? fixed : 0;
    const variablePart = Number.isFinite(variable) ? variable : 0;
    const alfa = Number(hpParams?.alfa);
    const enemies = Number(hpParams?.enemies);
    const halfDamage = Number(hpParams?.avgHalfDamage);
    const margin = Number(hpParams?.margin);
    let raw = fixedPart + variablePart;
    if (
        Number.isFinite(alfa) && alfa > 0 &&
        Number.isFinite(enemies) && enemies > 0 &&
        Number.isFinite(halfDamage) && halfDamage > 0 &&
        Number.isFinite(margin) && margin > 0
    ) {
        raw = Math.ceil(alfa * enemies * halfDamage * margin) + variablePart;
    }
    return Math.max(floorHp, raw);
};

/**
 * Inicia el encuentro de Boss (T1 esqueleto + T7 vida mínima efectiva).
 *
 * `bossMaxHp = max(vida_minima, fórmula)` vía `calcBossMaxHp`: cada `codigo`
 * arranca con su mínimo (rey_lich 60, dracula 60, zombie_putrefacto 65,
 * rey_conejo_asesino 65).
 *
 * @param {object} state snapshot plano (ver BOSS_DEFAULTS)
 * @param {{codigo?: string|null}|null|undefined} effect identidad del Boss
 *   (entrada de catálogo `GET /bosses` por `codigo`; null hasta que el
 *   adaptador consuma el catálogo — no se inventa slug aquí)
 * @param {object} [extra]
 * @param {number} [extra.round] ronda que va a iniciar
 * @param {number} [extra.fixedHp] mínimo fijo (esqueleto T1)
 * @param {number} [extra.variableHp] cantidad variable INYECTADA por el
 *   adaptador (azar vía events; nunca se tira aquí). Si falta, se devuelve
 *   el evento `rollBossHp` para que el adaptador la genere.
 * @param {number} [extra.minHp] `vida_minima` del `GET /bosses` (fuente de
 *   verdad; sin ella se usa el catálogo `BOSS_MIN_HP` por `codigo`)
 * @param {object} [extra.hpParams] parámetros de la fórmula
 *   `ceil(ALFA x E x 7 x MARGEN)` (ver `calcBossMaxHp`; sin valores
 *   efectivos hasta aprobación)
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const initBossEncounter = (state, effect, extra = {}) => {
    const round = extra?.round;
    if (!isBossRound(round)) {
        return { state, handled: false, events: [] };
    }
    const fixedHp = extra?.fixedHp ?? 0;
    const variableHp = extra?.variableHp;
    const minHp = resolveBossMinHp(effect, extra);
    const hpParams = extra?.hpParams ?? null;
    if (variableHp === undefined || variableHp === null) {
        return {
            state,
            handled: true,
            events: [{ type: 'rollBossHp', codigo: effect?.codigo ?? null, fixedHp, minHp, hpParams, round }],
        };
    }
    const bossMaxHp = calcBossMaxHp(minHp, fixedHp, variableHp, hpParams);
    const next = {
        ...state,
        bossCodigo: effect?.codigo ?? state?.bossCodigo ?? null,
        bossMaxHp,
        bossHp: bossMaxHp,
        bossActive: true,
        // Spec 004 T4 (RF-2): el encuentro nuevo aún no ha pagado el oro.
        bossGoldPaid: false,
    };
    return { state: next, handled: true, events: [] };
};

/** Palos de enemigo que dañan al Boss (el Boss no tiene palo y no es objetivo directo). */
const BOSS_DAMAGE_SUITS = ['Pica', 'Trebol'];

/**
 * Redondeo del daño INFLIGIDO POR enemigos (incl. Boss y contraataques):
 * siempre hacia abajo (floor). Regla PROPUESTA RF-4b pendiente de
 * aprobación (ver spec.md RF-4b/Dudas; sin editar SCOUNDRELSQUEST.md aquí).
 *
 * @param {number} value daño exacto acumulado en el estado puro
 * @returns {number} daño aplicado/mostrado (floor)
 */
export const roundEnemyDamage = (value) => Math.floor(Number(value));

/**
 * Redondeo del daño INFLIGIDO POR el usuario (incl. daño al Boss V/2):
 * siempre hacia arriba (ceil). Regla PROPUESTA RF-4b pendiente de
 * aprobación (ver spec.md RF-4b/Dudas; sin editar SCOUNDRELSQUEST.md aquí).
 *
 * @param {number} value daño exacto acumulado en el estado puro
 * @returns {number} daño aplicado/mostrado (ceil)
 */
export const roundUserDamage = (value) => Math.ceil(Number(value));

/**
 * Daño base al Boss: V/2 sobre el valor de la carta enemiga (RF-4a/RF-4b).
 *
 * Solo Pica/Trébol durante un encuentro activo; el Boss no es carta y nunca
 * es objetivo directo. La acumulación es exacta en el estado puro (13 -> 6,5;
 * 6,5 + 6,5 = 13 sin redondeo): el redondeo aplica solo en la
 * aplicación/visualización (T9, RF-4b PROPUESTA pendiente de aprobación).
 * El evento `bossDamaged` lleva el daño exacto (`damage`, `bossHp`) y el
 * redondeado (`appliedDamage` = ceil, `appliedBossHp`): el adaptador aplica
 * y muestra el redondeado (13 -> 7) con `fmtNum` en la vista; el oro
 * derivado (T12) usará el valor redondeado aplicado. Suelo 0 en `bossHp`
 * (el fin de partida lo decide T6/RF-9, aquí no se emite victoria).
 *
 * [NECESITA ACLARACIÓN] (spec.md RF-4a/RF-4b): si el daño usa el valor de la
 * carta o el daño efectivo (crítico, 3K-5K, plata/acero, herrero, alquimista,
 * vampiro, userExtraDmg); oro por dañar; regla de visualización del 6,5.
 *
 * @param {object} state snapshot plano (ver BOSS_DEFAULTS)
 * @param {{palo?: string|null, valor?: number|null}|null|undefined} effect
 *   carta enemiga atacada (Pica/Trébol con `valor` V)
 * @param {object} [extra] reservado (sin uso en T2)
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const applyBossDamage = (state, effect, extra = {}) => {
    if (!state?.bossActive) {
        return { state, handled: false, events: [] };
    }
    if (!BOSS_DAMAGE_SUITS.includes(effect?.palo)) {
        return { state, handled: false, events: [] };
    }
    const value = Number(effect?.valor);
    if (!Number.isFinite(value) || value <= 0) {
        return { state, handled: false, events: [] };
    }
    const damage = value / 2;
    const bossHp = Math.max(0, (Number(state.bossHp) || 0) - damage);
    const appliedDamage = roundUserDamage(damage);
    const appliedBossHp = Math.max(0, (Number(state.bossHp) || 0) - appliedDamage);
    const next = { ...state, bossHp };
    return {
        state: next,
        handled: true,
        events: [
            {
                type: 'bossDamaged',
                codigo: state.bossCodigo ?? null,
                damage,
                bossHp,
                bossMaxHp: state.bossMaxHp ?? 0,
                appliedDamage,
                appliedBossHp,
            },
        ],
    };
};

/**
 * Combate normal durante el encuentro (T3, RF-5): delega a `game/combat.js`
 * sin duplicar su matemática.
 *
 * El ataque se resuelve contra la carta enemiga (Pica/Trébol) con las reglas
 * normales de COMBATE: degradación de armas (nueva/usada, 11/12/13-Diamante
 * y Excalibur con degradación normal), MMA I/II/III (1/2/3 sin arma),
 * 3K/4K/5K (`pentakill_target_number` 3/4/5 + `pentakill_dmg` 3/4/5) y robo
 * de vida (tope del adaptador: 3 general, 10 Vampiro) con suelo 0.
 *
 * El Boss no tiene palo y nunca es objetivo directo: cualquier palo que no
 * sea Pica/Trébol (Corazón, Diamante, `Miniboss`, `Boss`, null) da
 * `handled=false`. El Boss NO hereda las exenciones ligadas a tipo-miniboss
 * (pasiva de Guardián, Abrojos, Toque espectral): `extra.combat.guardian` se
 * reenvía tal cual lo decidió el adaptador para la carta enemiga, sin inventar
 * exención propia (interacción explícita pendiente, ver spec.md RF-5).
 *
 * No toca `bossHp` (lo posee T2/`applyBossDamage`): solo planifica y devuelve
 * el evento `bossCombatResolved` (con `finalDmg` y `lifestealHeal`) para que
 * el adaptador lo aplique con las funciones existentes. La tirada de crítico
 * (`criticalRoll`) la inyecta el adaptador (aquí nunca hay `Math.random`).
 *
 * @param {object} state snapshot plano (ver BOSS_DEFAULTS)
 * @param {{palo?: string|null, valor?: number|null}|null|undefined} effect
 *   carta enemiga atacada (Pica/Trébol con `valor` V)
 * @param {object} [extra]
 * @param {object} [extra.combat] entrada de `calcCombatDamage` (arma, MMA,
 *   pentakill, multiplicadores, `criticalRoll` inyectado, `guardian`
 *   decidido por el adaptador); `enemyValor`/`palo` se fuerzan desde la carta
 * @param {object} [extra.lifesteal] `{ antiheal, healthSteal, isVampire,
 *   maxHealthSteal }` (topes 3/10 los posee el adaptador, aquí solo se aplican)
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const resolveBossEncounterCombat = (state, effect, extra = {}) => {
    if (!state?.bossActive) {
        return { state, handled: false, events: [] };
    }
    if (effect?.palo !== 'Pica' && effect?.palo !== 'Trebol') {
        return { state, handled: false, events: [] };
    }
    const enemyValor = Number(effect?.valor);
    if (!Number.isFinite(enemyValor) || enemyValor <= 0) {
        return { state, handled: false, events: [] };
    }
    const combatInput = extra?.combat;
    if (!combatInput || typeof combatInput !== 'object') {
        return { state, handled: false, events: [] };
    }
    const combat = calcCombatDamage({
        ...combatInput,
        enemyValor,
        palo: effect.palo,
    });
    const lifesteal = extra?.lifesteal ?? {};
    const cap = Number(lifesteal.maxHealthSteal);
    const maxHealthSteal = Number.isFinite(cap) ? cap : 0;
    const lifestealHeal = combat.canUseWeapon
        ? calcWeaponLifesteal({
            antiheal: Boolean(lifesteal.antiheal),
            healthSteal: Boolean(lifesteal.healthSteal),
            isVampire: Boolean(lifesteal.isVampire),
            enemyValor,
            weaponDmg: Number(combatInput.weaponDmg) || 0,
            userExtraDmg: Number(combatInput.userExtraDmg) || 0,
            maxHealthSteal,
        })
        : calcBarehandLifesteal({
            antiheal: Boolean(lifesteal.antiheal),
            isVampire: Boolean(lifesteal.isVampire),
            enemyValor,
            finalUserDmg: combat.finalUserDmg,
            maxHealthSteal,
        });
    return {
        state,
        handled: true,
        events: [
            {
                type: 'bossCombatResolved',
                codigo: state.bossCodigo ?? null,
                combat,
                lifestealHeal,
            },
        ],
    };
};

/**
 * Contraataque + escalado del Boss, parametrizados por `codigo` (T4, RF-6/RF-7).
 *
 * `dañoBase` lo aporta el adaptador desde la entrada de catálogo
 * `GET /bosses` por `codigo` (RF-11): aquí es solo un parámetro, sin valor
 * efectivo (los 6/7/6 de la spec son PROPUESTA pendiente de aprobación y no
 * se hardcodean). La fórmula de escalado (RF-7) también es parámetro
 * ([NECESITA ACLARACIÓN], ver spec.md RF-7): `params.damagePerStep`
 * (por tramo de 10 rondas) y `params.damagePerRound` (por ronda pasada de
 * la 10). Sin `params` (o sin números finitos) NO hay escalado silencioso:
 * se devuelve el `dañoBase` tal cual.
 *
 * Cálculo puro y determinista (sin `Math.random`, sin `t()`): la animación
 * y la aplicación al jugador las hace el adaptador vía `events`.
 * La cadencia (tras cada ataque, por mano, por turno) y las mitigaciones
 * (dmgReduction, invencibilidad, Guardián, Espectro) siguen
 * [NECESITA ACLARACIÓN] (ver spec.md RF-6): aquí no se mitiga nada.
 *
 * @param {number} baseDamage daño base del catálogo por `codigo` (parámetro)
 * @param {number} round ronda del encuentro (10, 20, 30, ...; el Boss invocado
 *   desde admin antes de tiempo usa su ronda real y pega la base sin escalado)
 * @param {{damagePerStep?: number, damagePerRound?: number}|null|undefined} params
 *   parámetros de escalado (valores solo de ejemplo en tests, nunca efectivos)
 * @returns {number|null} daño efectivo, o `null` con base/ronda inválidas
 */
export const calcBossCounterDamage = (baseDamage, round, params) => {
    const base = Number(baseDamage);
    if (!Number.isFinite(base) || base <= 0) {
        return null;
    }
    const currentRound = Number(round);
    if (!Number.isInteger(currentRound) || currentRound < 1) {
        return null;
    }
    const perStepRaw = Number(params?.damagePerStep);
    const perRoundRaw = Number(params?.damagePerRound);
    const perStep = Number.isFinite(perStepRaw) ? perStepRaw : 0;
    const perRound = Number.isFinite(perRoundRaw) ? perRoundRaw : 0;
    const steps = Math.max(0, Math.floor(currentRound / BOSS_ROUND_STEP) - 1);
    const roundsPast = Math.max(0, currentRound - BOSS_ROUND_STEP);
    return base + steps * perStep + roundsPast * perRound;
};

/**
 * Escalado del daño en función de los enemigos (T8, RF-7).
 *
 * PROPUESTA parametrizada pendiente de aprobación (spec.md RF-7, principio 2;
 * AGENTS.md Límites): `dañoEfectivo = dañoBase(codigo) + g(nEnemigos, vMedio,
 * ronda, params)`, con ejemplo ilustrativo NO efectivo `g = floor(kEnemigos x
 * nEnemigosEncuentro x vMedio/2 / divisor + porTramo x (ronda/10 - 1))`, donde
 * `nEnemigosEncuentro` = nº de enemigos disponibles en el encuentro
 * (composición aún [NECESITA ACLARACIÓN] en RF-1: mazo del encuentro, mano o
 * histórico 89..95) y `vMedio` = valor medio con `enemyDmg` de la ronda.
 * Ningún parámetro es efectivo hasta aprobación: se inyectan por `params`.
 *
 * Cálculo puro y determinista (sin `Math.random`, sin `t()`): con `params` o
 * enemigos ausentes/inválidos NO hay escalado silencioso (se devuelve la
 * base). Con base/ronda inválidas se devuelve `null` (sin valor inventado).
 *
 * @param {number} baseDamage daño base del catálogo por `codigo` (parámetro)
 * @param {number} round ronda del encuentro (10, 20, 30, ...; el Boss invocado
 *   desde admin antes de tiempo usa su ronda real y pega la base sin escalado)
 * @param {{count?: number, avgValue?: number, nEnemigos?: number, vMedio?: number}|number|null|undefined} enemies
 *   enemigos del encuentro: objeto `{ count, avgValue }` (se aceptan los
 *   alias de la spec `nEnemigos`/`vMedio`) o número = solo el conteo (la
 *   media se lee entonces de `params.avgValue`/`params.vMedio`)
 * @param {{kEnemies?: number, kEnemigos?: number, divisor?: number, perStep?: number, porTramo?: number, damagePerStep?: number, avgValue?: number, vMedio?: number}|null|undefined} params
 *   parámetros de la fórmula (ninguno efectivo hasta aprobación; `perStep`
 *   acepta los alias `porTramo` y `damagePerStep` de T4)
 * @returns {number|null} daño efectivo, o `null` con base/ronda inválidas
 */
export const calcBossScaledDamage = (baseDamage, round, enemies, params) => {
    const base = Number(baseDamage);
    if (!Number.isFinite(base) || base <= 0) {
        return null;
    }
    const currentRound = Number(round);
    if (!Number.isInteger(currentRound) || currentRound < 1) {
        return null;
    }
    const countRaw = typeof enemies === 'number'
        ? enemies
        : (enemies?.count ?? enemies?.nEnemigos);
    const avgRaw = typeof enemies === 'number'
        ? (params?.avgValue ?? params?.vMedio)
        : (enemies?.avgValue ?? enemies?.vMedio ?? params?.avgValue ?? params?.vMedio);
    const count = Number(countRaw);
    const avgValue = Number(avgRaw);
    const kRaw = Number(params?.kEnemies ?? params?.kEnemigos);
    const divisorRaw = Number(params?.divisor);
    const perStepRaw = Number(params?.perStep ?? params?.porTramo ?? params?.damagePerStep);
    const kEnemies = Number.isFinite(kRaw) ? kRaw : 0;
    const divisor = Number.isFinite(divisorRaw) ? divisorRaw : 0;
    const perStep = Number.isFinite(perStepRaw) ? perStepRaw : 0;
    const steps = Math.max(0, Math.floor(currentRound / BOSS_ROUND_STEP) - 1);
    let enemyPart = 0;
    if (
        Number.isFinite(count) && count > 0 &&
        Number.isFinite(avgValue) && avgValue > 0 &&
        kEnemies !== 0 && divisor > 0
    ) {
        enemyPart = (kEnemies * count * (avgValue / 2)) / divisor;
    }
    return base + Math.floor(enemyPart + perStep * steps);
};

/**
 * Planifica el contraataque del Boss durante el encuentro (T4, RF-6/RF-7).
 *
 * Patrón `(state, effect, extra) => { state, handled, events }`: no muta el
 * estado (la vida del jugador la aplica el adaptador) y devuelve el evento
 * `bossCounterattack` (`{ codigo, damage, appliedDamage, round }`) para
 * animación/aplicación. El daño exacto (`damage`) se acumula sin redondeo;
 * el aplicado/mostrado (`appliedDamage` = floor, T9 RF-4b PROPUESTA) es el
 * que el adaptador resta a la vida y registra con `fmtNum` en la vista
 * (6,5 -> aplicado 6).
 * `handled=false` (documentado, sin escalado silencioso): sin encuentro
 * activo, con `dañoBase` inválido/ausente (catálogo RF-11 pendiente), con
 * ronda inválida (no entera o < 1; el Boss invocado desde admin usa su ronda
 * real, sin exigir múltiplo de 10), o fuera de cadencia cuando el
 * adaptador inyecta `extra.handsPlayed` (T11, RF-6: el Boss solo
 * contraataca cada `cadenceHands` manos; sin contador inyectado se conserva
 * el comportamiento T4 para no romper el cableado previo).
 *
 * @param {object} state snapshot plano (ver BOSS_DEFAULTS)
 * @param {{baseDamage?: number|null, codigo?: string|null}|null|undefined} effect
 *   daño base del catálogo por `codigo` (lo resuelve el adaptador vía
 *   `GET /bosses`; ausente hasta que se consuma el catálogo)
 * @param {object} [extra]
 * @param {number} [extra.round] ronda del encuentro (real; en admin temprano
 *   pega la base sin escalado)
 * @param {number} [extra.handsPlayed] manos jugadas en el encuentro (T11:
 *   las cuenta el adaptador, incluida la huida; sin él no hay puerta de
 *   cadencia)
 * @param {object} [extra.params] parámetros de escalado (ver `calcBossCounterDamage`;
 *   con `extra.enemies` se usa `calcBossScaledDamage` de T8/RF-7;
 *   `params.cadenceHands` sobreescribe `BOSS_COUNTER_CADENCE`)
 * @param {object|number} [extra.enemies] enemigos del encuentro para el
 *   escalado T8 (`{ count, avgValue }`, alias `nEnemigos`/`vMedio`, o número;
 *   composición aún [NECESITA ACLARACIÓN], ver spec.md RF-7/RF-1)
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const applyBossCounterattack = (state, effect, extra = {}) => {
    if (!state?.bossActive) {
        return { state, handled: false, events: [] };
    }
    // Spec 004 T2 (RF-1): Boss derrotado no contraataca.
    if (isBossDefeated(state?.bossHp)) {
        return { state, handled: false, events: [] };
    }
    // Ronda real del encuentro (el Boss invocado desde admin usa la suya y
    // pega la base sin escalado; ya no se exige múltiplo de 10 aquí).
    const round = extra?.round;
    const roundNum = Number(round);
    if (!Number.isInteger(roundNum) || roundNum < 1) {
        return { state, handled: false, events: [] };
    }
    const params = extra?.params;
    // T11 (RF-6): puerta de cadencia. Solo cuando el adaptador inyecta el
    // contador de manos (cada jugada válida + cada huida); sin contador se
    // conserva el comportamiento T4 (disparo directo).
    const handsPlayed = extra?.handsPlayed;
    if (handsPlayed !== undefined && handsPlayed !== null) {
        const cadenceRaw = Number(params?.cadenceHands);
        const cadence = Number.isInteger(cadenceRaw) && cadenceRaw > 0
            ? cadenceRaw
            : BOSS_COUNTER_CADENCE;
        if (!isBossCounterRound(handsPlayed, cadence)) {
            return { state, handled: false, events: [] };
        }
    }
    const hasEnemyScale = extra?.enemies !== undefined && extra?.enemies !== null
        || params?.kEnemies !== undefined || params?.kEnemigos !== undefined
        || params?.divisor !== undefined || params?.perStep !== undefined
        || params?.porTramo !== undefined;
    const damage = hasEnemyScale
        ? calcBossScaledDamage(effect?.baseDamage, round, extra?.enemies, params)
        : calcBossCounterDamage(effect?.baseDamage, round, params);
    if (damage === null) {
        return { state, handled: false, events: [] };
    }
    return {
        state,
        handled: true,
        events: [
            {
                type: 'bossCounterattack',
                codigo: state.bossCodigo ?? effect?.codigo ?? null,
                damage,
                appliedDamage: roundEnemyDamage(damage),
                round,
            },
        ],
    };
};

/**
 * Catálogo de efectos únicos por `codigo` (T5, RF-8).
 *
 * PROPUESTA pendiente de aprobación explícita (spec.md RF-8/RF-12,
 * constitución principio 2; AGENTS.md Límites): los números (pérdida 2,
 * robo 3, umbral 7, veneno 1, penalización 2, cadencia cada 5 manos) copian
 * la PROPUESTA del seeder `Bosses` y solo sirven como parámetros de
 * ejemplo para tests y valores por defecto documentados. El adaptador los
 * resuelve desde `GET /bosses` (RF-11); aquí nunca se fijan como balance
 * efectivo (`extra.params` puede sobreescribirlos).
 *
 * @type {Record<string, {effectName: string, maxHealthLoss?: number, cadenceHands: number, fleeRecoveryHands?: number, poisonGain?: number, healPenalty?: number}>}
 */
export const BOSS_EFFECT_CATALOG = {
    rey_lich: {
        effectName: 'plaga_muerte',
        maxHealthLoss: 2,
        cadenceHands: 5,
        fleeRecoveryHands: 1,
    },
    dracula: {
        effectName: 'vampirismo',
        cadenceHands: 5,
    },
    zombie_putrefacto: {
        effectName: 'corrosion',
        poisonGain: 1,
        healPenalty: 2,
        cadenceHands: 5,
    },
};

/**
 * ¿Toca tick de efecto en esta mano? (cadencia "cada N manos": 5, 10, 15...).
 *
 * @param {number} handsPlayed manos jugadas en el encuentro (inyectadas por
 *   el adaptador, que posee el contador; aquí nunca se cuenta nada)
 * @param {number} cadence cada cuántas manos (parámetro, PROPUESTA 5)
 * @returns {boolean} true solo en múltiplos enteros de la cadencia (5, 10, ...)
 */
export const isBossEffectRound = (handsPlayed, cadence) => {
    const played = Number(handsPlayed);
    const every = Number(cadence);
    if (!Number.isInteger(played) || !Number.isInteger(every) || every <= 0) {
        return false;
    }
    return played >= every && played % every === 0;
};

/**
 * ¿Toca contraataque del Boss en esta mano? (T11, RF-6: cadencia "cada N
 * manos", por defecto `BOSS_COUNTER_CADENCE=3`: 3, 6, 9...).
 *
 * La cadencia cuenta MANOS jugadas del encuentro, incluida la huida
 * (`bossHandsPlayed++` también en `scape`, ver adaptador en `GamePage.jsx`).
 * Cálculo puro y determinista (sin `Math.random`, sin `t()`); las
 * mitigaciones (`dmgReduction`, invencibilidad, Guardián, Espectro) siguen
 * [NECESITA ACLARACIÓN] (ver spec.md RF-6): aquí no se mitiga nada.
 *
 * @param {number} handsPlayed manos jugadas en el encuentro (inyectadas por
 *   el adaptador, que posee el contador; aquí nunca se cuenta nada)
 * @param {number} [cadence=BOSS_COUNTER_CADENCE] cada cuántas manos
 *   (parámetro, PROPUESTA 3 pendiente de aprobación)
 * @returns {boolean} true solo en múltiplos enteros de la cadencia
 */
export const isBossCounterRound = (handsPlayed, cadence = BOSS_COUNTER_CADENCE) =>
    isBossEffectRound(handsPlayed, cadence);

/**
 * Identidad del Boss del encuentro (la del snapshot o la del effect).
 * @param {object} state snapshot plano (ver BOSS_DEFAULTS)
 * @param {object} effect identidad del Boss por `codigo`
 * @returns {string|null} codigo del Boss o null si no hay
 */
const bossEffectCodigo = (state, effect) => state?.bossCodigo ?? effect?.codigo ?? null;

/**
 * Plaga de la muerte del Rey Lich (T5, RF-8).
 *
 * Dos cláusulas (spec.md RF-8.1): (a) cada 5 manos, −2 vida máxima
 * permanente hasta derrotarlo; (b) al huir, la recuperación tarda una mano
 * más. Solo durante el encuentro con `codigo` rey_lich; el contador de
 * manos (`extra.handsPlayed`) y la cadencia (`extra.params.cadenceHands`)
 * los inyecta el adaptador.
 *
 * La pérdida de vida máxima es aritmética pura sobre `state.maxHealth`
 * (suelo 1; el adaptador la refleja con sus setters). La penalización de
 * huida no muta nada: se planifica vía evento `bossLichFleePenalty` para
 * que el adaptador retrase su temporizador ([NECESITA ACLARACIÓN] qué
 * significa "recuperación", ver spec.md RF-8).
 *
 * `handled=false` (documentado, sin efecto silencioso): sin encuentro
 * activo, con otro `codigo`, sin contador inyectado, fuera de cadencia o
 * sin `maxHealth` finito en el snapshot.
 *
 * @param {object} state snapshot plano (ver BOSS_DEFAULTS + `maxHealth`)
 * @param {{codigo?: string|null}|null|undefined} effect identidad del Boss
 * @param {object} [extra]
 * @param {number} [extra.handsPlayed] manos jugadas en el encuentro
 * @param {boolean} [extra.flee] true al resolver una huida (cláusula b)
 * @param {object} [extra.params] sobreescribe al catálogo PROPUESTA
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const applyLichPlague = (state, effect, extra = {}) => {
    if (!state?.bossActive) {
        return { state, handled: false, events: [] };
    }
    // Spec 004 T2 (RF-1): Boss derrotado no aplica efectos.
    if (isBossDefeated(state?.bossHp)) {
        return { state, handled: false, events: [] };
    }
    if (bossEffectCodigo(state, effect) !== 'rey_lich') {
        return { state, handled: false, events: [] };
    }
    const params = { ...BOSS_EFFECT_CATALOG.rey_lich, ...extra?.params };
    if (extra?.flee === true) {
        return {
            state,
            handled: true,
            events: [
                {
                    type: 'bossLichFleePenalty',
                    codigo: 'rey_lich',
                    extraRecoveryHands: params.fleeRecoveryHands ?? 1,
                },
            ],
        };
    }
    const handsPlayed = extra?.handsPlayed;
    if (handsPlayed === undefined || handsPlayed === null) {
        return { state, handled: false, events: [] };
    }
    if (!isBossEffectRound(handsPlayed, params.cadenceHands)) {
        return { state, handled: false, events: [] };
    }
    const loss = Number(params.maxHealthLoss);
    const currentMax = Number(state?.maxHealth);
    if (!Number.isFinite(loss) || loss <= 0 || !Number.isFinite(currentMax)) {
        return { state, handled: false, events: [] };
    }
    const maxHealth = Math.max(1, currentMax - loss);
    return {
        state: { ...state, maxHealth },
        handled: true,
        events: [{ type: 'bossLichPlague', codigo: 'rey_lich', loss, maxHealth }],
    };
};

/**
 * Vampirismo de Drácula: solo festín cada 5 manos (sin robo al jugador).
 *
 * Cláusula única: cada 5 manos, un enemigo Pica/Trébol de la mano visible es
 * derrotado (a descartes, sin V/2 al Boss ni oro de tienda ni daño al jugador)
 * y Drácula se cura puntos igual a su valor (tope `bossMaxHp`). Solo durante
 * el encuentro con `codigo` dracula. El contraataque sigue su propia cadencia
 * cada 3 manos (ver `applyBossCounterattack`); aquí solo va el festín.
 *
 * Sin enemigo: espera pendiente. Si la cadencia toca pero no viene inyectado
 * `extra.randomEnemyValor`, se devuelve `pickRandomEnemy` (azar vía events,
 * nunca `Math.random` aquí) y `state.bossFeastPending: true`. Mientras siga
 * pendiente, las manos siguientes (aunque no sean múltiplo de 5, huidas
 * incluidas ya que el adaptador cuenta cada mano en `handsPlayed`) reintentan
 * el festín hasta que haya enemigo; al curarse se limpia a `false`.
 *
 * `handled=false` (documentado): sin encuentro, Boss derrotado, con otro
 * `codigo`, fuera de cadencia y sin pendiente, o sin `handsPlayed` inyectado.
 *
 * @param {object} state snapshot plano (ver BOSS_DEFAULTS + `bossFeastPending`)
 * @param {{codigo?: string|null}|null|undefined} effect identidad del Boss
 * @param {object} [extra]
 * @param {number} [extra.handsPlayed] manos jugadas en el encuentro (las
 *   cuenta el adaptador, incluida la huida)
 * @param {number} [extra.randomEnemyValor] valor del enemigo de la mano (b)
 * @param {boolean} [extra.feastPending] pendiente inyectado por el adaptador
 *   (alternativa a `state.bossFeastPending`)
 * @param {object} [extra.params] sobreescribe al catálogo (`cadenceHands`)
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const applyDraculaVampirism = (state, effect, extra = {}) => {
    if (!state?.bossActive) {
        return { state, handled: false, events: [] };
    }
    // Spec 004 T2 (RF-1): Boss derrotado no aplica efectos (ni se cura).
    if (isBossDefeated(state?.bossHp)) {
        return { state, handled: false, events: [] };
    }
    if (bossEffectCodigo(state, effect) !== 'dracula') {
        return { state, handled: false, events: [] };
    }
    const params = { ...BOSS_EFFECT_CATALOG.dracula, ...extra?.params };
    const handsPlayed = extra?.handsPlayed;
    if (handsPlayed === undefined || handsPlayed === null) {
        return { state, handled: false, events: [] };
    }
    const pending = state?.bossFeastPending === true || extra?.feastPending === true;
    const due = isBossEffectRound(handsPlayed, params.cadenceHands);
    if (!due && !pending) {
        return { state, handled: false, events: [] };
    }
    const enemyValor = Number(extra?.randomEnemyValor);
    if (!Number.isFinite(enemyValor) || enemyValor <= 0) {
        return {
            state: { ...state, bossFeastPending: true },
            handled: true,
            events: [{ type: 'pickRandomEnemy', codigo: 'dracula' }],
        };
    }
    const bossHp = Math.min(
        Number(state?.bossMaxHp) || 0,
        (Number(state?.bossHp) || 0) + enemyValor,
    );
    return {
        state: { ...state, bossHp, bossFeastPending: false },
        handled: true,
        events: [{ type: 'bossDraculaFeast', codigo: 'dracula', enemyValor, bossHp }],
    };
};

/**
 * ¿El Boss está derrotado? (T6, RF-9).
 *
 * @param {number} bossHp vida actual del Boss en la zona separada
 * @returns {boolean} true solo con número finito <= 0
 */
export const isBossDefeated = (bossHp) => {
    if (bossHp === null || bossHp === undefined || bossHp === '') {
        return false;
    }
    const hp = Number(bossHp);
    return Number.isFinite(hp) && hp <= 0;
};

/**
 * ¿El jugador está derrotado? (T6, RF-10).
 *
 * @param {number} health vida actual del jugador
 * @returns {boolean} true solo con número finito <= 0
 */
export const isPlayerDefeated = (health) => {
    if (health === null || health === undefined || health === '') {
        return false;
    }
    const hp = Number(health);
    return Number.isFinite(hp) && hp <= 0;
};

/**
 * Cierre del encuentro Boss (T6, RF-9/RF-10).
 *
 * Patrón `(state, effect, extra) => { state, handled, events }`: no muta
 * nada (el cierre y el guardado los hace el adaptador) y planifica el fin
 * vía `events` para que el adaptador lo ejecute con los setters y el
 * guardado existentes (`saveAuto` al apagarse el timer, con su bandera
 * anti-duplicados; recarga/cierre con personaje → `saveLossOnUnload`
 * keepalive sin logros, vía SALIDA Y DERROTAS).
 *
 * - `bossHp=0` → `bossDefeated` (spec 004 T2, RF-1): el Boss NUNCA
 *   dispara victoria ni fin de partida (ronda 10/20/30 o Boss invocado
 *   desde admin); queda marcado derrotado (`state.bossDefeated`), el
 *   evento lleva su `achievement` (`BOSS_ACHIEVEMENTS`) y la
 *   ronda continúa (oro y cierre de ronda, en T3/T4).
 * - `health=0` → `bossDefeat`: derrota normal (la genérica del adaptador).
 * - Ambos a 0 → `bossSimultaneous`: [NECESITA ACLARACIÓN] orden de
 *   resolución (ver spec.md RF-9); el adaptador ya no lo trata como
 *   victoria (spec 004 RF-1) y el Boss no contraataca. Caso documentado,
 *   no inventado.
 *
 * `handled=false` (documentado): sin encuentro activo o sin fin que cerrar.
 *
 * @param {object} state snapshot plano (ver BOSS_DEFAULTS)
 * @param {{health?: number|null, codigo?: string|null}|null|undefined} effect
 *   vida actual del jugador (la posee el adaptador)
 * @param {object} [extra] alternativa para `health`/`codigo` si el adaptador
 *   los pasa por aquí (`extra.health ?? effect.health`)
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const resolveBossEnd = (state, effect, extra = {}) => {
    if (!state?.bossActive) {
        return { state, handled: false, events: [] };
    }
    const rawHealth = effect?.health ?? extra?.health;
    const codigo = state?.bossCodigo ?? effect?.codigo ?? extra?.codigo ?? null;
    const bossDown = isBossDefeated(state?.bossHp);
    const playerDown = isPlayerDefeated(rawHealth);
    if (bossDown && playerDown) {
        return {
            state,
            handled: true,
            events: [{
                type: 'bossSimultaneous',
                codigo,
                bossHp: Number(state.bossHp),
                health: Number(rawHealth),
            }],
        };
    }
    if (bossDown) {
        return {
            state: { ...state, bossDefeated: true },
            handled: true,
            events: [{ type: 'bossDefeated', codigo, achievement: BOSS_ACHIEVEMENTS[codigo] ?? null }],
        };
    }
    if (playerDown) {
        return {
            state,
            handled: true,
            events: [{ type: 'bossDefeat', codigo }],
        };
    }
    return { state, handled: false, events: [] };
};
/**
 * Corrosión del Zombie putrefacto (T5, RF-8).
 *
 * Dos cláusulas (spec.md RF-8.3): (a) cada 5 manos, +1 veneno permanente;
 * (b) −2 a la curación general. Solo durante el encuentro con `codigo`
 * zombie_putrefacto.
 *
 * El veneno se acumula en el snapshot (`state.bossPoisonStacks`, veneno que
 * el Boss aplica al jugador; el adaptador lo refleja en su estado de veneno
 * con animación/log vía `bossZombiePoison`). La penalización de cura se
 * calcula en puro (`finalHeal = max(0, cura − penalización)`) cuando el
 * adaptador resuelve cualquier cura (`extra.healAmount`) durante el
 * encuentro ([NECESITA ACLARACIÓN] alcance exacto, ver spec.md RF-8).
 *
 * `handled=false` (documentado): sin encuentro, con otro `codigo`, fuera
 * de cadencia o sin `handsPlayed`/`healAmount` inyectados.
 *
 * @param {object} state snapshot plano (ver BOSS_DEFAULTS + `bossPoisonStacks`)
 * @param {{codigo?: string|null}|null|undefined} effect identidad del Boss
 * @param {object} [extra]
 * @param {number} [extra.handsPlayed] manos jugadas en el encuentro (a)
 * @param {number} [extra.healAmount] cura a resolver durante el encuentro (b)
 * @param {object} [extra.params] sobreescribe al catálogo PROPUESTA
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const applyZombieCorrosion = (state, effect, extra = {}) => {
    if (!state?.bossActive) {
        return { state, handled: false, events: [] };
    }
    // Spec 004 T2 (RF-1): Boss derrotado no aplica efectos.
    if (isBossDefeated(state?.bossHp)) {
        return { state, handled: false, events: [] };
    }
    if (bossEffectCodigo(state, effect) !== 'zombie_putrefacto') {
        return { state, handled: false, events: [] };
    }
    const params = { ...BOSS_EFFECT_CATALOG.zombie_putrefacto, ...extra?.params };
    const handsPlayed = extra?.handsPlayed;
    if (handsPlayed !== undefined && handsPlayed !== null) {
        if (!isBossEffectRound(handsPlayed, params.cadenceHands)) {
            return { state, handled: false, events: [] };
        }
        const gain = Number(params.poisonGain);
        if (!Number.isFinite(gain) || gain <= 0) {
            return { state, handled: false, events: [] };
        }
        const poisonStacks = (Number(state?.bossPoisonStacks) || 0) + gain;
        return {
            state: { ...state, bossPoisonStacks: poisonStacks },
            handled: true,
            events: [{
                type: 'bossZombiePoison',
                codigo: 'zombie_putrefacto',
                poisonGain: gain,
                poisonStacks,
            }],
        };
    }
    const healAmount = extra?.healAmount;
    if (healAmount === undefined || healAmount === null) {
        return { state, handled: false, events: [] };
    }
    const heal = Number(healAmount);
    const penalty = Number(params.healPenalty);
    if (!Number.isFinite(heal) || heal < 0 || !Number.isFinite(penalty)) {
        return { state, handled: false, events: [] };
    }
    const finalHeal = Math.max(0, heal - penalty);
    return {
        state,
        handled: true,
        events: [{
            type: 'bossZombieHealPenalty',
            codigo: 'zombie_putrefacto',
            healAmount: heal,
            healPenalty: penalty,
            finalHeal,
        }],
    };
};

/**
 * Ronda registrada al morir por Boss (T10, RF-10).
 *
 * La derrota durante el encuentro es una derrota normal en ronda
 * intermedia (igual que morir por enemigo/miniboss): el `POST /partidas`
 * guarda `victoria=false` con esta ronda fija.
 */
export const BOSS_DEFEAT_ROUND = 10;

/**
 * Resuelve la ronda a registrar en el `POST /partidas` al morir por Boss
 * (T10, RF-10).
 *
 * Elección documentada (spec.md RF-10 [NECESITA ACLARACIÓN]): se fija la
 * ronda del primer Boss (10) en lugar de la ronda real del encuentro
 * (10/20/30 si se mantiene la periodicidad). Si la aclaración decide la
 * ronda real, solo cambia esta función (el adaptador la usa en el guardado
 * automático y en el `keepalive` de recarga/cierre, sin tocar
 * `routes/api.php` ni `auth`).
 *
 * Función sin parámetros a propósito: la ronda real del encuentro NO se
 * usa (fijar 10 es la decisión, no un cálculo). Sin React, sin azar y sin
 * `t()`: el adaptador aplica el valor con los setters/guardado existentes.
 *
 * @returns {number} ronda a registrar (siempre 10)
 */
export const resolveBossDefeatRounds = () => BOSS_DEFEAT_ROUND;

/**
 * Oro del Boss en función de su vida máxima (T12, RF-4a/RF-11/RF-12).
 *
 * PROPUESTA parametrizada pendiente de aprobación (spec.md RF-4a/Dudas,
 * constitución principio 2; AGENTS.md Límites): ejemplo ilustrativo NO
 * efectivo `ceil(bossMaxHp x RATIO_ORO)`. El ratio es SOLO parámetro
 * (`params.goldRatio`, alias `RATIO_ORO`/`ratio` de la spec): sin ratio
 * finito positivo NO hay oro silencioso (se devuelve `null`).
 *
 * Cálculo puro y determinista (sin `Math.random`, sin `t()`): el pago lo
 * hace el adaptador al vencer (victoria = FIN DE PARTIDA, ver
 * `planBossGold`) con el flujo de oro existente. No toca
 * `calculateWeaponPrice`/`calculateHealPrice` (están en tienda, no aquí).
 *
 * El oro base de TIENDA (5 por enemigo con arma, 10 con Apostador) sigue
 * para las Pica/Trébol del encuentro salvo decisión contraria (spec.md
 * RF-4a): este oro es ADICIONAL y solo se paga al vencer al Boss.
 *
 * Persistencia (ver spec.md RF-11/RF-12): la tabla `bosses` NO tiene
 * columna de oro (solo `vida_minima` + `efectos`); si el oro/ratio vive en
 * backend, iría en `efectos[].value` o en columna nueva (requiere
 * migración + aprobación previa, principios 1 y 2) — esta tarea NO crea
 * migración.
 *
 * @param {number} bossMaxHp vida máxima del encuentro
 * @param {{goldRatio?: number, RATIO_ORO?: number, ratio?: number}|null|undefined} params
 *   ratio parametrizado (ninguno efectivo hasta aprobación)
 * @returns {number|null} oro (entero ceil >= 1), o `null` sin base/ratio válidos
 */
export const calcBossGold = (bossMaxHp, params) => {
    const maxHp = Number(bossMaxHp);
    if (!Number.isFinite(maxHp) || maxHp <= 0) {
        return null;
    }
    const ratio = Number(params?.goldRatio ?? params?.RATIO_ORO ?? params?.ratio);
    if (!Number.isFinite(ratio) || ratio <= 0) {
        return null;
    }
    return Math.ceil(maxHp * ratio);
};

/**
 * Planifica el pago del oro al vencer al Boss (T12, RF-4a; spec 004 T4,
 * RF-2/RF-5: oro SIN victoria y la ronda continúa).
 *
 * Patrón `(state, effect, extra) => { state, handled, events }`: no muta
 * nada (el oro lo suma el adaptador con `setGold`/`coinAnimation` y el
 * acumulado `totalEarnedGold`, igual que el oro normal de TIENDA) y
 * devuelve el evento `bossGold` (`{ codigo, amount, bossMaxHp }`) para que
 * el adaptador lo ejecute al resolver el Boss a 0 (sin victoria ni fin,
 * ver `resolveBossEnd` de spec 004 T2/RF-1).
 *
 * Momento de pago documentado (spec.md RF-4a [NECESITA ACLARACIÓN]): AL
 * LLEGAR A 0 (no por tramo de daño). Solo con encuentro activo y Boss
 * derrotado (`bossHp <= 0`); en derrota o a mitad del encuentro
 * `handled=false`.
 *
 * Idempotencia (spec 004 T4, RF-2): el oro se paga UNA sola vez por
 * encuentro. Con `state.bossGoldPaid === true` (re-resolución o recarga
 * con el flag ya aplicado) `handled=false` sin eventos; al planificar el
 * pago se devuelve `state.bossGoldPaid: true` para que el adaptador lo
 * persista con sus setters. Sin `bossGoldPaid` previo (snapshots
 * antiguos) se paga con normalidad una vez.
 *
 * Balance bloqueado (spec 004 RF-4): el ratio es SOLO parámetro
 * (`extra.params`, ver `calcBossGold`); sin ratio válido no hay pago
 * silencioso (`handled=false`, se mantiene el no-pago actual).
 *
 * @param {object} state snapshot plano (ver BOSS_DEFAULTS)
 * @param {{bossMaxHp?: number|null, codigo?: string|null}|null|undefined} [effect]
 *   alternativa para `bossMaxHp` si el adaptador lo pasa por aquí
 * @param {object} [extra]
 * @param {object} [extra.params] ratio parametrizado (ver `calcBossGold`;
 *   sin ratio válido no hay pago silencioso: `handled=false`)
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const planBossGold = (state, effect, extra = {}) => {
    if (!state?.bossActive) {
        return { state, handled: false, events: [] };
    }
    if (!isBossDefeated(state?.bossHp)) {
        return { state, handled: false, events: [] };
    }
    if (state?.bossGoldPaid === true) {
        return { state, handled: false, events: [] };
    }
    const bossMaxHp = Number(state?.bossMaxHp ?? effect?.bossMaxHp);
    const amount = calcBossGold(bossMaxHp, extra?.params);
    if (amount === null) {
        return { state, handled: false, events: [] };
    }
    return {
        state: { ...state, bossGoldPaid: true },
        handled: true,
        events: [{
            type: 'bossGold',
            codigo: state?.bossCodigo ?? effect?.codigo ?? null,
            amount,
            bossMaxHp,
        }],
    };
};

/**
 * Ronda cuya baraja completa dispara victoria (spec 004 T3, RF-3).
 *
 * Único trigger de victoria: completar la baraja de la ronda 10 para
 * pasar de ronda (paso efectivo a ronda 11). Las rondas 11+ son postgame
 * (fuera de esta victoria) y un Boss invocado desde admin antes de tiempo
 * tampoco la dispara (RF-5: la ronda debe completarse entera igualmente,
 * y solo la ronda 10 real cuenta).
 */
export const ROUND_TEN_VICTORY_ROUND = 10;

/**
 * Resuelve la victoria por completar la baraja de la ronda 10 (spec 004
 * T3, RF-3, §10-salida-derrotas).
 *
 * Patrón `(state, effect, extra) => { state, handled, events }`: no muta
 * nada (el fin y el guardado los hace el adaptador con el `saveAuto`
 * existente al apagarse el timer, con su bandera anti-duplicados) y
 * planifica la victoria vía el evento `roundTenVictory`
 * (`{ rounds, nextRound }`) para que el adaptador la ejecute junto al
 * efecto de mazo agotado, sin `POST /partidas` duplicado al recargar.
 *
 * Solo baraja completa (`dungeonCount` y `roomCount` a 0) en ronda 10
 * devuelve `handled=true`. Rondas 9/11 u otras con baraja completa NO
 * disparan esta victoria (11+ es postgame), ronda 10 incompleta tampoco,
 * y el encuentro Boss (activo, derrotado o invocado desde admin) no
 * altera el resultado: a 0 nunca hay victoria (RF-1, ver `resolveBossEnd`).
 *
 * @param {object} state snapshot plano (`{ rounds }`: ronda completada)
 * @param {{dungeonCount?: number|null, roomCount?: number|null}|null|undefined} [effect]
 *   cartas restantes en mazmorra y sala (baraja completa = ambas a 0)
 * @param {object} [extra] alternativa para los conteos si el adaptador
 *   los pasa por aquí (`extra.dungeonCount ?? effect.dungeonCount`)
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const resolveRoundTenVictory = (state, effect, extra = {}) => {
    const rounds = Number(state?.rounds);
    if (!Number.isInteger(rounds) || rounds !== ROUND_TEN_VICTORY_ROUND) {
        return { state, handled: false, events: [] };
    }
    const dungeonCount = Number(effect?.dungeonCount ?? extra?.dungeonCount);
    const roomCount = Number(effect?.roomCount ?? extra?.roomCount);
    if (dungeonCount !== 0 || roomCount !== 0) {
        return { state, handled: false, events: [] };
    }
    return {
        state,
        handled: true,
        events: [{ type: 'roundTenVictory', rounds, nextRound: rounds + 1 }],
    };
};
