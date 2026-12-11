/**
 * Núcleo puro del modo admin de partida (spec 003, T1: RF-1 + CL-1/CL-3).
 *
 * Fijar ronda con recálculo de enemigos pendientes usando el crecimiento
 * vigente por ronda (§02-cartas/ENEMIGOS, fórmula en §03-personajes):
 * cantidad cíclica 5/7/9 (`enemyQuantityForRound` de `cards.js`, sin
 * duplicar ni cambiar balance), ventana de poder
 * `min(10, max(2, ronda))`–`min(ronda + 5, 14)` y daño
 * `ronda > 5 ? floor(valor + ronda / 5) : valor`.
 *
 * Patrón: (state, effect, extra) => { state, handled, events }.
 * Sin React, sin setTimeout, sin document, sin Math.random y sin t():
 * el azar (qué enemigos concretos entran) lo aporta el adaptador
 * barajando `extra.enemyCatalog` antes de llamar; aquí la selección es
 * determinista (orden del catálogo, con ciclo si faltan candidatos).
 * La baraja real (`matchDeck`) la aplica el adaptador (T5) con el evento
 * `adminRoundSet`; aquí solo se recalculan `rounds` + `pendingEnemies`.
 */

import { enemyQuantityForRound } from './cards.js';
import { applyPassiveToState, CHARACTER_DEFAULTS } from './characters.js';
import { planMinibossSpawn } from './minibosses.js';
import { calcBossMaxHp } from './bosses.js';

/** Palos de enemigo (Pica y Trébol, §02-cartas/ENEMIGOS). */
const ENEMY_SUITS = ['Pica', 'Trebol'];

/**
 * Ventana de poder de los enemigos para una ronda (§03-personajes).
 * @param {number} round ronda 1-based
 * @returns {{minPower: number, maxPower: number}}
 */
export const enemyPowerWindowForRound = (round) => ({
    minPower: Math.min(10, Math.max(2, round)),
    maxPower: Math.min(round + 5, 14),
});

/**
 * Daño del enemigo con el crecimiento por ronda (§03-personajes).
 * @param {number} valor valor base de la carta
 * @param {number} round ronda 1-based
 * @returns {number}
 */
export const enemyDamageForRound = (valor, round) =>
    (round > 5 ? Math.floor(valor + round / 5) : valor);

/**
 * ¿Es una ronda válida para fijar? (CL-1: 0, negativas y no numéricas
 * se rechazan; también NaN/Infinity/no enteros, sin tope inventado).
 * @param {*} round candidato a ronda
 * @returns {boolean} true solo con entero >= 1
 */
export const isSettableRound = (round) =>
    Number.isInteger(round) && round >= 1;

/**
 * Construye los enemigos de UNA ronda con su crecimiento propio
 * (ventana, daño y efecto de esa ronda): equivale a una inserción
 * natural (`addRandomEnemysToMatchDeck` en `MatchProvider.jsx`).
 * Sin azar propio: el efecto especial lo inyecta el adaptador con
 * `resolveEffect(indexGlobal, base, round)` (misma probabilidad y
 * fórmula vigentes, mitosis incluida si sale); por defecto sin efecto.
 * @param {Array} candidates candidatos ya filtrados a la ventana
 * @param {number} round ronda 1-based de ESTE conjunto
 * @param {number} quantity cuántos enemigos toma (cíclicos si faltan)
 * @param {(() => string)} nextUid genera claves frescas
 * @param {Function|null} resolve efecto inyectado o null
 * @param {number} startIndex índice global inicial para el resolver
 * @returns {Array} enemigos con `valor` crecido de su ronda
 */
const buildRoundEnemies = (candidates, round, quantity, nextUid, resolve, startIndex) => {
    const pending = [];
    for (let i = 0; i < quantity; i += 1) {
        const base = candidates[i % candidates.length];
        const injected = resolve ? resolve(startIndex + i, base, round) : null;
        const efectos = injected && typeof injected === 'object' && 'efectos' in injected
            ? injected.efectos
            : (injected ?? null);
        const especial = injected && typeof injected === 'object' && 'especial' in injected
            ? Boolean(injected.especial)
            : efectos !== null;
        pending.push({
            ...base,
            valor: enemyDamageForRound(Number(base.valor), round),
            x: 200,
            y: 0,
            key: base.key ?? nextUid(),
            especial,
            efectos,
        });
    }
    return pending;
};

/**
 * Candidatos enemigos del catálogo dentro de la ventana de una ronda.
 * @param {Array|null|undefined} catalog cartas base { palo, valor }
 * @param {number} round ronda 1-based ya validada
 * @returns {Array} candidatos (puede ser vacío)
 */
const candidatesForRound = (catalog, round) => {
    const source = Array.isArray(catalog) ? catalog : [];
    const { minPower, maxPower } = enemyPowerWindowForRound(round);
    return source.filter(
        (card) =>
            card &&
            ENEMY_SUITS.includes(card.palo) &&
            Number.isFinite(Number(card.valor)) &&
            Number(card.valor) >= minPower &&
            Number(card.valor) <= maxPower,
    );
};

/**
 * Resuelve el generador de claves: inyectado o determinista.
 * @param {(() => string)|null|undefined} uidFn generador del adaptador
 * @param {number} round ronda para el prefijo determinista
 * @returns {() => string} generador de claves
 */
const resolveUidFn = (uidFn, round) => {
    if (typeof uidFn === 'function') {
        return uidFn;
    }
    let i = 0;
    return () => `admin-${round}-${++i}`;
};

/**
 * Recalcula los enemigos pendientes de UNA ronda con su crecimiento
 * propio. Selección determinista sobre el catálogo (el adaptador lo
 * baraja). Cada pendiente equivale a una inserción natural de esa
 * ronda: la `baseDeck` del reset conserva sus valores originales y
 * solo estos pendientes llevan el crecimiento nuevo. Sin azar propio:
 * el efecto especial lo inyecta el adaptador con `resolveEffect`
 * (misma probabilidad/fórmula vigente, mitosis incluida si sale);
 * por defecto van sin efecto.
 * @param {Array|null|undefined} catalog cartas base { palo, valor }
 * @param {number} round ronda 1-based ya validada
 * @param {(() => string)|null|undefined} uidFn genera claves (inyectada
 *   por el adaptador; por defecto determinista `admin-ronda-indice`)
 * @param {((index: number, base: object, round: number) => ({especial?: boolean, efectos?: *}|*|null))|null|undefined} [resolveEffect] resuelve
 *   el efecto especial de cada pendiente (azar del adaptador)
 * @returns {Array} enemigos pendientes con `valor` crecido de su ronda
 */
export const buildPendingEnemies = (catalog, round, uidFn, resolveEffect) => {
    const candidates = candidatesForRound(catalog, round);
    if (candidates.length === 0) {
        return [];
    }
    return buildRoundEnemies(
        candidates,
        round,
        enemyQuantityForRound(round),
        resolveUidFn(uidFn, round),
        typeof resolveEffect === 'function' ? resolveEffect : null,
        0,
    );
};

/**
 * Recalcula TODOS los conjuntos que el flujo normal habría añadido
 * hasta la ronda objetivo (acumulado r=2..N: la ronda 1 parte de la
 * base barajada sin añadir enemigos). Cada conjunto lleva el valor
 * referencial de SU ronda (ventana, daño y probabilidad de efecto
 * propios), nunca el extra de la ronda objetivo para todas las cartas.
 * Minibosses y bosses quedan fuera (son eventos de spawn, no adiciones
 * al mazo futuro). Selección determinista; azar vía `resolveEffect`.
 * @param {Array|null|undefined} catalog cartas base { palo, valor }
 * @param {number} targetRound ronda objetivo 1-based ya validada
 * @param {(() => string)|null|undefined} uidFn genera claves (inyectada
 *   por el adaptador; por defecto determinista por ronda)
 * @param {((index: number, base: object, round: number) => ({especial?: boolean, efectos?: *}|*|null))|null|undefined} [resolveEffect] resuelve
 *   el efecto especial de cada pendiente (azar del adaptador)
 * @returns {{pending: Array, addedByRound: Array<{round: number, quantity: number}>}} pendientes
 *   acumulados y desglose por ronda
 */
export const buildCumulativePendingEnemies = (catalog, targetRound, uidFn, resolveEffect) => {
    const resolve = typeof resolveEffect === 'function' ? resolveEffect : null;
    const pending = [];
    const addedByRound = [];
    let startIndex = 0;
    for (let round = 2; round <= targetRound; round += 1) {
        const candidates = candidatesForRound(catalog, round);
        const quantity = enemyQuantityForRound(round);
        if (candidates.length === 0) {
            addedByRound.push({ round, quantity: 0 });
            continue;
        }
        pending.push(...buildRoundEnemies(
            candidates,
            round,
            quantity,
            resolveUidFn(uidFn, round),
            resolve,
            startIndex,
        ));
        addedByRound.push({ round, quantity });
        startIndex += quantity;
    }
    return { pending, addedByRound };
};

/**
 * Destinos válidos para hacer aparecer una carta (RF-2/RF-6): `hand` es la
 * mano actual (`room`); `deck` es el mazo (`dungeon`), al final porque el robo
 * coge del final (`slice(-n)`), es decir, la siguiente posición.
 */
export const ADMIN_SPAWN_DESTINATIONS = ['hand', 'deck'];

/** Palos colocables: enemigos, armas, curaciones y minibosses (§02, §08). */
const SPAWNABLE_SUITS = ['Pica', 'Trebol', 'Diamante', 'Corazon', 'Miniboss'];

/**
 * ¿Es una carta vigente colocable? (CL-2: lo fuera de spec se rechaza).
 * Enemigos/arma/curación: palo conocido y valor finito; miniboss: palo
 * `Miniboss` con al menos un efecto con nombre (su mecánica, §08).
 * @param {*} card candidata
 * @returns {boolean} true solo si es vigente
 */
export const isSpawnableCard = (card) => {
    if (!card || typeof card !== 'object') {
        return false;
    }
    if (!SPAWNABLE_SUITS.includes(card.palo)) {
        return false;
    }
    if (!Number.isFinite(Number(card.valor))) {
        return false;
    }
    if (card.palo === 'Miniboss') {
        const raw = card.efectos;
        const list = Array.isArray(raw) ? raw : [raw];
        return list.some((effect) => typeof effect?.name === 'string');
    }
    return true;
};

/**
 * Busca la carta vigente en el catálogo por `id` (comparación tolerante
 * texto/número porque el back puede devolver ids como texto).
 * @param {Array|null|undefined} catalog cartas vigentes del adaptador
 * @param {*} id id buscado
 * @returns {object|null} la carta del catálogo o null
 */
const findCatalogCard = (catalog, id) => {
    if (!Array.isArray(catalog) || id === undefined || id === null) {
        return null;
    }
    return catalog.find((card) => card?.id === id || String(card?.id) === String(id)) ?? null;
};

/**
 * Hace aparecer una carta o miniboss vigente en el destino elegido
 * (RF-2 + RF-6, CL-2).
 *
 * La carta se resuelve SIEMPRE desde `extra.cardCatalog` por `id`
 * (`effect.cardId` o `effect.card.id`): los valores colocados son los
 * vigentes del catálogo, nunca los que traiga el efecto (RNF-2, sin
 * rebalanceo). Carta normal: se coloca una copia con clave fresca.
 * Miniboss: las cartas las construye `planMinibossSpawn` (mecánica vigente
 * de §08: slime, 9 partes de araña, chamán, ladrona, hada, guantes,
 * mímico); si el plan no lo maneja, se rechaza (fuera de spec, CL-2).
 *
 * Destinos: `deck` añade al final de `dungeon` (siguiente en robarse);
 * `hand` añade a `room` (máx. 4, como el robo) y las desplazadas vuelven a
 * la parte superior de `dungeon` en LIFO simple: se añaden al final (de
 * donde roba `slice(-n)`) en su orden, así la última desplazada queda
 * arriba del todo y es la siguiente en salir. Comportamiento firme
 * solo-dev (ver Dudas abiertas de la spec), no regla de juego.
 *
 * Inválido (CL-2: destino desconocido, id inexistente o carta fuera de
 * spec): `handled: false` con el mismo estado sin mutar.
 *
 * @param {object} state snapshot plano (`room`, `dungeon`, resto intacto)
 * @param {object} effect `{ cardId|card, destination: 'hand'|'deck' }`
 * @param {object} [extra]
 * @param {Array} [extra.cardCatalog] cartas vigentes para resolver por id
 * @param {(() => string)} [extra.uidFn] claves frescas del adaptador
 * @param {number} [extra.chamanPower] poder inyectado del chamán
 * @param {object|null} [extra.mimicDisguise] disfraz existente del mímico
 * @param {number} [extra.mimicRoll] valor 2-10 del disfraz si no hay
 * @param {string} [extra.mimicSuit] palo del disfraz (lo aporta la vista)
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const spawnAdminCard = (state, effect, extra = {}) => {
    const destination = effect?.destination;
    if (!ADMIN_SPAWN_DESTINATIONS.includes(destination)) {
        return { state, handled: false, events: [] };
    }
    const base = findCatalogCard(extra?.cardCatalog, effect?.cardId ?? effect?.card?.id);
    if (!base || !isSpawnableCard(base)) {
        return { state, handled: false, events: [] };
    }
    let n = 0;
    const nextUid = typeof extra?.uidFn === 'function'
        ? extra.uidFn
        : () => `admin-spawn-${++n}`;

    let spawnCards;
    let patch = {};
    let logs = [];
    let newDisguise;
    if (base.palo === 'Miniboss') {
        const plan = planMinibossSpawn(base, {
            uidFn: nextUid,
            chamanPower: extra?.chamanPower,
            mimicDisguise: extra?.mimicDisguise,
            mimicRoll: extra?.mimicRoll,
            mimicSuit: extra?.mimicSuit,
        });
        if (!plan.handled) {
            return { state, handled: false, events: [] };
        }
        spawnCards = [plan.lastCardBoss, plan.chamanCard, ...(plan.shuffleCards ?? [])]
            .filter(Boolean);
        patch = plan.patch ?? {};
        logs = plan.logs ?? [];
        newDisguise = plan.newDisguise;
    } else {
        spawnCards = [{ ...base, x: 200, y: 0, key: nextUid() }];
    }
    if (spawnCards.length === 0) {
        return { state, handled: false, events: [] };
    }

    const room = Array.isArray(state?.room) ? [...state.room] : [];
    const dungeon = Array.isArray(state?.dungeon) ? [...state.dungeon] : [];
    let nextRoom = room;
    let nextDungeon = dungeon;
    let displaced = [];
    if (destination === 'deck') {
        nextDungeon = [...dungeon, ...spawnCards];
    } else {
        const combined = [...room, ...spawnCards];
        nextRoom = combined.slice(-4);
        displaced = combined.slice(0, combined.length - nextRoom.length);
        nextDungeon = [...dungeon, ...displaced];
    }
    const event = {
        type: 'adminCardSpawned',
        destination,
        cards: spawnCards,
        displaced,
        patch,
        logs,
    };
    if (newDisguise !== undefined) {
        event.newDisguise = newDisguise;
    }
    return {
        state: { ...state, room: nextRoom, dungeon: nextDungeon, ...patch },
        handled: true,
        events: [event],
    };
};
/**
 * Normaliza `efectos` a lista: el back los sirve como JSON (texto) y el
 * adaptador como array ya parseado (§05-modificadores, como en
 * `MatchProvider.jsx`). Sin azar: se devuelven tal cual, sin sorteo.
 * @param {*} raw efectos crudos del catálogo
 * @returns {Array} lista de efectos (vacía si no parseables)
 */
export const normalizeAdminEffects = (raw) => {
    if (typeof raw === 'string') {
        try {
            return normalizeAdminEffects(JSON.parse(raw));
        } catch {
            return [];
        }
    }
    if (Array.isArray(raw)) {
        return raw;
    }
    return raw ? [raw] : [];
};

/**
 * ¿Es un modificador vigente aplicable? (CL-2, RNF-2: §05-modificadores).
 * Exige `id` y al menos un efecto con nombre en sus `efectos` vigentes.
 * @param {*} modifier candidato del catálogo
 * @returns {boolean} true solo si es vigente
 */
export const isAdminModifier = (modifier) => {
    if (!modifier || typeof modifier !== 'object') {
        return false;
    }
    if (modifier.id === undefined || modifier.id === null) {
        return false;
    }
    return normalizeAdminEffects(modifier.efectos)
        .some((effect) => typeof effect?.name === 'string');
};

/**
 * Busca por `id` con comparación tolerante texto/número.
 * @param {Array|null|undefined} catalog catálogo vigente del adaptador
 * @param {*} id id buscado
 * @returns {object|null} la entrada del catálogo o null
 */
const findCatalogEntry = (catalog, id) => {
    if (!Array.isArray(catalog) || id === undefined || id === null) {
        return null;
    }
    return catalog.find((entry) => entry?.id === id || String(entry?.id) === String(id)) ?? null;
};

/**
 * Aplica un modificador concreto de los 32 sin pasar por el azar
 * (RF-3, CL-2, RNF-2).
 *
 * El modificador se resuelve SIEMPRE desde `extra.modifierCatalog` por
 * `id` (`effect.modifierId`, `effect.modifier.id` o número directo): queda
 * activo en `activeModifiers` con sus `efectos` vigentes tal cual, sin
 * sorteo ni probabilidades por nivel/ronda. Los efectos con contexto
 * (mazo/DOM) salen en el evento `adminModifierApplied` para que el
 * adaptador los ejecute con las funciones existentes (T5). Sin duplicados:
 * si ya está activo, no se añade otra vez.
 *
 * Inválido (CL-2: id inexistente o modificador fuera de spec):
 * `handled: false` con el mismo estado sin mutar.
 *
 * @param {object} state snapshot plano (`activeModifiers`, resto intacto)
 * @param {object|number} effect `{ modifierId|modifier }` o id directo
 * @param {object} [extra]
 * @param {Array} [extra.modifierCatalog] modificadores vigentes
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const applyAdminModifier = (state, effect, extra = {}) => {
    const id = typeof effect === 'number' || typeof effect === 'string'
        ? effect
        : (effect?.modifierId ?? effect?.modifier?.id ?? effect?.id);
    const base = findCatalogEntry(extra?.modifierCatalog, id);
    if (!base || !isAdminModifier(base)) {
        return { state, handled: false, events: [] };
    }
    const active = Array.isArray(state?.activeModifiers) ? state.activeModifiers : [];
    const already = active.some((item) => item?.id === base.id || String(item?.id) === String(base.id));
    const modifier = { ...base, efectos: normalizeAdminEffects(base.efectos) };
    if (already) {
        return { state, handled: true, events: [] };
    }
    return {
        state: { ...state, activeModifiers: [...active, modifier] },
        handled: true,
        events: [{ type: 'adminModifierApplied', modifier, efectos: modifier.efectos }],
    };
};

/**
 * ¿Es un personaje vigente cambiable? (CL-2: §03-personajes, §04-habilidades).
 * Exige `id` y `habilidad_personaje` con `codigo` (el resto de campos de la
 * habilidad —`coste_oro`, `usos_por_ronda`— viajan en la copia, RNF-2).
 * @param {*} character candidato del catálogo
 * @returns {boolean} true solo si es vigente
 */
export const isAdminCharacter = (character) => {
    if (!character || typeof character !== 'object') {
        return false;
    }
    if (character.id === undefined || character.id === null) {
        return false;
    }
    return typeof character.habilidad_personaje?.codigo === 'string';
};

/**
 * Claves pasivas de `characters.js` de propiedad exclusiva de la pasiva
 * (ningún modificador ni efecto las toca): al cambiar de personaje se
 * reinician a `CHARACTER_DEFAULTS` y se aplica la del entrante con
 * `applyPassiveToState` (igual que al elegirlo al inicio, §04).
 * `health` y `gold` quedan FUERA: RF-7 los conserva. `maxHealth` también
 * queda fuera (lo tocan sello/souleater/modificadores): solo entra/sale
 * el 25 del paladín intacto (si lo alteró otro efecto, se respeta).
 */
export const ADMIN_PASSIVE_RESET_KEYS = [
    'isWarrior',
    'isWizard',
    'isGambler',
    'isVampire',
    'isSpectre',
    'isAlchemist',
    'isGuardian',
    'blacksmithDmg',
    'maxHealthSteal',
    'tameDamage',
    'maxScapes',
    'actualScapes',
];

/** Vida máxima intacta del paladín (pasiva, §04; ver `characters.js`). */
const PALADIN_MAX_HEALTH = 25;

/**
 * Cambia el personaje en curso sin reiniciar la partida (RF-7, CL-2).
 *
 * El personaje se resuelve SIEMPRE desde `extra.characterCatalog` por `id`
 * (`effect.characterId`, `effect.character.id` o número directo): se
 * sustituye `character` con la entrada vigente (con su `habilidad_id`,
 * `codigo`, `coste_oro` y `usos_por_ronda`, RNF-2) y se dejan los usos de
 * la nueva habilidad a tope (`abilityUsesLeft = usos_por_ronda`,
 * `availableAbility = true`). La pasiva del entrante se aplica igual que
 * al elegirlo al inicio (`applyPassiveToState` de `characters.js`, §04:
 * banderas, daño de herrero/domador, robo máximo del vampiro, huidas del
 * elfo, vida máxima del paladín) tras limpiar la del saliente; la vida y
 * el oro corrientes se conservan (RF-7) y `maxHealth` solo cambia al
 * entrar/salir del paladín intacto. Todo lo demás —modificadores, arma y
 * resto del estado— se conserva intacto: decisión solo-dev de depuración
 * (ver Dudas abiertas de la spec), no regla de juego. `usos_por_ronda`
 * nulo = usos ilimitados (`abilityUsesLeft: null`, §05-modificadores).
 *
 * Inválido (CL-2: id inexistente o personaje fuera de spec):
 * `handled: false` con el mismo estado sin mutar.
 *
 * @param {object} state snapshot plano (`character`, claves pasivas,
 *   resto intacto)
 * @param {object|number} effect `{ characterId|character }` o id directo
 * @param {object} [extra]
 * @param {Array} [extra.characterCatalog] personajes vigentes
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const setAdminCharacter = (state, effect, extra = {}) => {
    const id = typeof effect === 'number' || typeof effect === 'string'
        ? effect
        : (effect?.characterId ?? effect?.character?.id ?? effect?.id);
    const base = findCatalogEntry(extra?.characterCatalog, id);
    if (!base || !isAdminCharacter(base)) {
        return { state, handled: false, events: [] };
    }
    const character = {
        ...base,
        habilidad_personaje: { ...base.habilidad_personaje },
    };
    const abilityUsesLeft = character.habilidad_personaje.usos_por_ronda ?? null;
    const prevCode = state?.character?.habilidad_personaje?.codigo;
    const nextCode = character.habilidad_personaje.codigo;
    const passiveBase = { ...CHARACTER_DEFAULTS };
    for (const key of [...ADMIN_PASSIVE_RESET_KEYS, 'maxHealth', 'health', 'gold']) {
        if (state?.[key] !== undefined) {
            passiveBase[key] = state[key];
        }
    }
    for (const key of ADMIN_PASSIVE_RESET_KEYS) {
        passiveBase[key] = CHARACTER_DEFAULTS[key];
    }
    if (
        prevCode === 'paladin'
        && nextCode !== 'paladin'
        && Number(state?.maxHealth) === PALADIN_MAX_HEALTH
    ) {
        passiveBase.maxHealth = CHARACTER_DEFAULTS.maxHealth;
    }
    const { state: withPassive } = applyPassiveToState(passiveBase, nextCode);
    const passive = {};
    for (const key of [...ADMIN_PASSIVE_RESET_KEYS, 'maxHealth']) {
        if (withPassive[key] !== state?.[key]) {
            passive[key] = withPassive[key];
        }
    }
    return {
        state: {
            ...state,
            ...passive,
            health: state?.health,
            gold: state?.gold,
            character,
            abilityUsesLeft,
            availableAbility: true,
        },
        handled: true,
        events: [{ type: 'adminCharacterChanged', character, abilityUsesLeft, passive }],
    };
};
/**
 * Fija la ronda de la partida y recalcula los pendientes (RF-1).
 *
 * Válida: establece `rounds`, acumula TODOS los conjuntos que el flujo
 * normal habría añadido hasta la nueva ronda (r=2..N, cada uno con el
 * valor referencial de su ronda; minibosses/bosses fuera) y vacía la
 * mano (`room: []`, las cartas se sueltan sin ir a descartes) para
 * simular un cambio de ronda real; el adaptador rebaraja el mazo y el
 * dungeon desde `baseDeck` + acumulado con el evento `adminRoundSet`.
 * No toca el resto del estado (encuentro Boss, timers: CL-3).
 *
 * Inválida (CL-1): `handled: false` con el mismo estado sin mutar.
 *
 * @param {object} state snapshot plano (`rounds`, `room`,
 *   `pendingEnemies`, resto intacto)
 * @param {{round?: number}|number|null|undefined} effect ronda a fijar
 * @param {object} [extra]
 * @param {Array} [extra.enemyCatalog] cartas base para el recálculo
 * @param {(() => string)} [extra.uidFn] generador de claves del adaptador
 * @param {Function} [extra.resolveEnemyEffect] efecto especial por
 *   pendiente (azar del adaptador, misma fórmula vigente)
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const setAdminRound = (state, effect, extra = {}) => {
    const round = typeof effect === 'number' ? effect : effect?.round;
    if (!isSettableRound(round)) {
        return { state, handled: false, events: [] };
    }
    const { pending, addedByRound } = buildCumulativePendingEnemies(
        extra?.enemyCatalog,
        round,
        extra?.uidFn,
        extra?.resolveEnemyEffect,
    );
    const { minPower, maxPower } = enemyPowerWindowForRound(round);
    return {
        state: { ...state, rounds: round, room: [], pendingEnemies: pending },
        handled: true,
        events: [
            {
                type: 'adminRoundSet',
                round,
                quantity: pending.length,
                minPower,
                maxPower,
                pendingEnemies: pending,
                addedByRound,
            },
        ],
    };
};

/**
 * ¿Es un Boss vigente elegible? (CL-2, RNF-2: §09-bosses en
 * `10-salida-derrotas.md`, catálogo `GET /bosses` del seeder `Bosses`).
 * Exige `codigo` (slug estable: `rey_lich`, `dracula`,
 * `zombie_putrefacto`) y `vida_minima` finita > 0. El daño
 * (`dano_base`) y los `efectos` viajan vigentes en el evento sin
 * validarse aquí: los aplica el adaptador (T5) con el flujo existente.
 * @param {*} entry candidato del catálogo
 * @returns {boolean} true solo si es vigente
 */
export const isAdminBoss = (entry) => {
    if (!entry || typeof entry !== 'object') {
        return false;
    }
    if (typeof entry.codigo !== 'string' || entry.codigo.length === 0) {
        return false;
    }
    const minHp = Number(entry.vida_minima);
    return Number.isFinite(minHp) && minHp > 0;
};

/**
 * Busca el Boss vigente en el catálogo por `codigo` (o `id` como
 * alternativa tolerante texto/número).
 * @param {Array|null|undefined} catalog catálogo vigente del adaptador
 * @param {*} id codigo o id buscado
 * @returns {object|null} la entrada del catálogo o null
 */
const findCatalogBoss = (catalog, id) => {
    if (!Array.isArray(catalog) || id === undefined || id === null) {
        return null;
    }
    return catalog.find(
        (entry) => entry?.codigo === id || entry?.id === id || String(entry?.id) === String(id),
    ) ?? null;
};

/**
 * Arranca el encuentro del Boss elegido sustituyendo el previo
 * (RF-4, CL-2/CL-3, RNF-2).
 *
 * El Boss se resuelve SIEMPRE desde `extra.bossCatalog` por `codigo`
 * (`effect.bossCodigo`, `effect.codigo` o texto directo): arranca con
 * su `vida_minima` vigente como `bossHp`/`bossMaxHp` (vía
 * `calcBossMaxHp` de `bosses.js`, sin duplicar ni cambiar balance; el
 * escalado por ronda/enemigos solo aplica si el adaptador inyecta
 * `hpParams`, sin valores efectivos hasta aprobación). El encuentro
 * previo queda sustituido/interrumpido: se pisan `bossCodigo`,
 * `bossHp`, `bossMaxHp`, `bossActive` y se reinician los
 * `bossPoisonStacks`; el contador de manos (`bossHandsPlayed`, ref del
 * adaptador) se reinicia vía `resetHandsPlayed` del evento
 * `adminBossStarted`, que además lleva `baseDamage` (`dano_base`) y
 * `efectos` vigentes para el cableado del contraataque (T5). No toca
 * el resto del estado (mano, timers: CL-3, la partida sigue jugable).
 *
 * Inválido (CL-2: codigo inexistente o Boss fuera de spec):
 * `handled: false` con el mismo estado sin mutar.
 *
 * @param {object} state snapshot plano (`bossCodigo`, `bossHp`,
 *   `bossMaxHp`, `bossActive`, resto intacto)
 * @param {object|string} effect `{ bossCodigo|codigo }` o codigo directo
 * @param {object} [extra]
 * @param {Array} [extra.bossCatalog] bosses vigentes (`GET /bosses`)
 * @param {number} [extra.fixedHp] parte fija (por defecto 0)
 * @param {number} [extra.variableHp] cantidad determinista (por defecto
 *   0; aquí nunca hay azar: el adaptador la inyecta o no hay escalado)
 * @param {object} [extra.hpParams] parámetros de la fórmula (ver
 *   `calcBossMaxHp`; sin valores efectivos hasta aprobación)
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const startAdminBoss = (state, effect, extra = {}) => {
    const id = typeof effect === 'string'
        ? effect
        : (effect?.bossCodigo ?? effect?.codigo ?? effect?.id);
    const base = findCatalogBoss(extra?.bossCatalog, id);
    if (!base || !isAdminBoss(base)) {
        return { state, handled: false, events: [] };
    }
    const minHp = Number(base.vida_minima);
    const bossMaxHp = calcBossMaxHp(
        minHp,
        extra?.fixedHp ?? 0,
        extra?.variableHp ?? 0,
        extra?.hpParams ?? null,
    );
    const rawDamage = Number(base.dano_base);
    return {
        state: {
            ...state,
            bossCodigo: base.codigo,
            bossMaxHp,
            bossHp: bossMaxHp,
            bossActive: true,
            bossPoisonStacks: 0,
        },
        handled: true,
        events: [
            {
                type: 'adminBossStarted',
                codigo: base.codigo,
                previousCodigo: state?.bossCodigo ?? null,
                bossMaxHp,
                bossHp: bossMaxHp,
                baseDamage: Number.isFinite(rawDamage) && rawDamage > 0 ? rawDamage : null,
                efectos: normalizeAdminEffects(base.efectos),
                resetHandsPlayed: true,
            },
        ],
    };
};

/**
 * Activa o desactiva la supresión de daño solo en sesión (RF-5).
 *
 * Guarda el flag `adminNoDamage` en el estado; el adaptador (T5) lo
 * lee al resolver cada golpe y el robo de vida sigue curando (ver
 * `resolveAdminDamage`). Supresión solo local, sin cambio de reglas
 * ni de balance. Veneno de Zombie / nota Guardián: fuera de alcance
 * hasta aclaración (ver Dudas abiertas de la spec).
 *
 * @param {object} state snapshot plano (resto intacto)
 * @param {object|boolean} effect `{ disabled }` o booleano directo
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const setAdminNoDamage = (state, effect) => {
    const disabled = typeof effect === 'boolean'
        ? effect
        : effect?.disabled ?? effect?.value ?? effect?.noDamage;
    if (typeof disabled !== 'boolean') {
        return { state, handled: false, events: [] };
    }
    return {
        state: { ...state, adminNoDamage: disabled },
        handled: true,
        events: [{ type: 'adminNoDamageChanged', disabled }],
    };
};

/**
 * Resuelve un golpe al jugador respetando el flag sin-daño (RF-5,
 * CL-4, RNF-2).
 *
 * `damage` es el daño de §06-combate ya calculado por el adaptador
 * (enemigos, contraataque del Boss con floor, redondeo incluido); aquí
 * no se calcula ni se mitiga nada más. Con `adminNoDamage` activo el
 * daño se ignora (la vida no baja) pero `heal` —el robo de vida de
 * §06-combate/ROBO DE VIDA, ya calculado por el adaptador con sus
 * topes 3/10— sigue curando con tope en `maxHealth`. Con el flag
 * inactivo se aplica el daño (suelo 0) y luego la cura (mismo tope).
 * Veneno / nota Guardián / otros efectos futuros: fuera de alcance
 * hasta aclaración, el adaptador los resuelve por su flujo normal.
 *
 * @param {object} state snapshot plano (`health`, `maxHealth`,
 *   `adminNoDamage`, resto intacto)
 * @param {object} [effect]
 * @param {number} [effect.damage] daño §06-combate a aplicar
 * @param {number} [effect.heal] robo de vida que sigue curando
 *   (alias `lifestealHeal`)
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const resolveAdminDamage = (state, effect) => {
    const health = Number(state?.health);
    if (!Number.isFinite(health)) {
        return { state, handled: false, events: [] };
    }
    const damage = Math.max(0, Number(effect?.damage) || 0);
    const heal = Math.max(0, Number(effect?.heal ?? effect?.lifestealHeal) || 0);
    const capRaw = Number(state?.maxHealth);
    const cap = Number.isFinite(capRaw) && capRaw > 0 ? capRaw : Infinity;
    if (state?.adminNoDamage === true) {
        const nextHealth = Math.min(cap, health + heal);
        return {
            state: { ...state, health: nextHealth },
            handled: true,
            events: [
                {
                    type: 'adminDamageSuppressed',
                    incomingDamage: damage,
                    lifestealHeal: heal,
                    health: nextHealth,
                },
            ],
        };
    }
    const nextHealth = Math.min(cap, Math.max(0, health - damage) + heal);
    return {
        state: { ...state, health: nextHealth },
        handled: true,
        events: [
            {
                type: 'adminDamageApplied',
                damage,
                lifestealHeal: heal,
                health: nextHealth,
            },
        ],
    };
};

/**
 * Fija el oro visible de la sesión sin tocar reglas (solo-dev, §07-tienda).
 *
 * Fijación exacta: establece `gold` al valor indicado con suelo en 0
 * (`max(0, floor(valor))`; los negativos fijan 0, el total nunca queda
 * negativo). No toca `totalEarnedGold` (misiones/guardado intactos) ni
 * precios (`calculateWeaponPrice`/`calculateHealPrice`); lo fijado sigue
 * sujeto a interés, robo y costes vigentes (RNF-2). Registra la fijación
 * en el log de partida con `logs.adminGoldSet` solo-dev.
 *
 * Inválido (no-numérico, `NaN`/`Infinity`/`null`, sin estado válido):
 * `handled: false` con el mismo estado sin mutar.
 *
 * @param {object} state snapshot plano (`gold`, resto intacto)
 * @param {object|number} effect `{ gold }` o cantidad directa
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const setAdminGold = (state, effect) => {
    if (!state || typeof state !== 'object') {
        return { state, handled: false, events: [] };
    }
    const raw = typeof effect === 'number' ? effect : effect?.gold;
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
        return { state, handled: false, events: [] };
    }
    const gold = Math.max(0, Math.floor(raw));
    return {
        state: { ...state, gold },
        handled: true,
        events: [{
            type: 'adminGoldSet',
            gold,
            previousGold: state?.gold ?? null,
            logs: [{ key: 'logs.adminGoldSet', params: { amount: gold } }],
        }],
    };
};

/**
 * Abre la tienda vigente a petición en dev (RF-10, §07-tienda).
 *
 * Solo marca `shopAvailable: true` para que el adaptador muestre el
 * flujo/render vigente con `setShopAvailable`; no calcula ni toca
 * precios (`calculateWeaponPrice`/`calculateHealPrice`, precio de
 * modificadores) ni efectos: sin cambio de reglas ni de balance
 * (RNF-2). El gating solo-dev vive en la vista (RF-9, CL-6).
 *
 * @param {object} state snapshot plano (`shopAvailable`, resto intacto)
 * @param {object} [effect] sin parámetros
 * @returns {{state: object, handled: boolean, events: Array}}
 */
export const openAdminShop = (state) => {
    if (!state || typeof state !== 'object') {
        return { state, handled: false, events: [] };
    }
    return {
        state: { ...state, shopAvailable: true },
        handled: true,
        events: [{ type: 'adminShopOpened' }],
    };
};
